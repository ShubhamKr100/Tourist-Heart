const HostProfile = require('../models/HostProfile');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const SearchDocument = require('../models/SearchDocument');
const { embedText } = require('./geminiService');

function overlaps(start, end, booking) {
  return booking.checkInDate < end && booking.checkOutDate && booking.checkOutDate > start && booking.status !== 'Cancelled';
}

async function availability(hostId, preferences) {
  if (!preferences.checkInDate || !preferences.checkOutDate) return { status: 'needs_dates' };
  const start = new Date(preferences.checkInDate);
  const end = new Date(preferences.checkOutDate);
  if (!(start < end)) return { status: 'invalid_dates' };
  const bookings = await Booking.find({ host: hostId, status: { $in: ['Pending', 'Confirmed'] }, checkInDate: { $lt: end } }).select('checkInDate checkOutDate status');
  const conflict = bookings.find((booking) => overlaps(start, end, booking));
  if (conflict) return { status: conflict.status === 'Pending' ? 'pending_host_confirmation' : 'booking_conflict', bookingStatus: conflict.status };
  return { status: 'available' };
}

async function searchHosts(preferences = {}, options = {}) {
  let searchMode = process.env.ATLAS_VECTOR_INDEX && process.env.GEMINI_API_KEY ? 'atlas-hybrid-attempted' : 'fallback';
  const query = {};
  if (preferences.city) query.city = { $regex: preferences.city, $options: 'i' };
  if (preferences.guestCount) query.maxGuests = { $gte: preferences.guestCount };
  if (preferences.maxNightlyBudget) query.stayPrice = { $lte: preferences.maxNightlyBudget };
  if (preferences.mealRequirements) query.offersMeal = true;
  query.isPublic = { $ne: false };
  const hosts = await HostProfile.find(query).lean();
  const docs = await SearchDocument.find({ 'filterMetadata.isPublic': { $ne: false }, ...(preferences.city ? { 'filterMetadata.city': { $regex: preferences.city, $options: 'i' } } : {}) }).limit(100).lean();
  const semanticHostIds = new Set();
  if (options.query && process.env.ATLAS_VECTOR_INDEX) {
    try {
      const vector = await embedText(options.query);
      if (vector) {
        const semanticDocs = await SearchDocument.aggregate([{ $vectorSearch: { index: process.env.ATLAS_VECTOR_INDEX, path: 'embedding', queryVector: vector, numCandidates: 100, limit: 20, filter: { 'filterMetadata.isPublic': { $ne: false } } } }, { $project: { hostId: 1 } }]);
        semanticDocs.forEach((doc) => semanticHostIds.add(String(doc.hostId)));
        searchMode = 'atlas-hybrid';
      }
    } catch (error) {
      // Atlas Search is optional; lexical MongoDB filtering remains the fallback.
    }
  }
  if (options.meta) options.meta.searchMode = searchMode;
  const terms = String(options.query || '').toLowerCase().split(/\s+/).filter((term) => term.length > 2);
  const reviewSourceIds = docs.filter((doc) => doc.sourceType === 'review').map((doc) => doc.sourceRecordId);
  const existingReviews = new Set((await Review.find({ _id: { $in: reviewSourceIds } }).select('_id').lean()).map((review) => String(review._id)));
  const scored = hosts.map((host) => {
    const text = `${host.kitchenName} ${host.city} ${host.description} ${host.mealDescription || ''} ${host.stayDescription || ''}`.toLowerCase();
    const matchedDocs = docs.filter((doc) => String(doc.hostId) === String(host._id) && (doc.sourceType !== 'review' || existingReviews.has(String(doc.sourceRecordId))) && terms.some((term) => doc.text.toLowerCase().includes(term))).slice(0, 3);
    const keywordScore = terms.reduce((sum, term) => sum + (text.includes(term) ? 1 : 0), 0);
    const priceScore = preferences.maxNightlyBudget && host.stayPrice ? Math.max(0, preferences.maxNightlyBudget - host.stayPrice) / preferences.maxNightlyBudget : 0;
    return { ...host, score: keywordScore + priceScore + (host.rating || 0) / 5 + (semanticHostIds.has(String(host._id)) ? 2 : 0), evidence: matchedDocs.map((doc) => ({ id: doc.sourceRecordId, sourceType: doc.sourceType, text: doc.text })) };
  });
  const results = [];
  for (const host of scored.sort((a, b) => b.score - a.score).slice(0, options.limit || 10)) {
    const bookingStatus = await availability(host._id, preferences);
    if (bookingStatus.status === 'booking_conflict' || bookingStatus.status === 'pending_host_confirmation') host.availability = bookingStatus;
    if (bookingStatus.status === 'available' || bookingStatus.status === 'needs_dates' || !preferences.checkInDate) results.push(host);
  }
  return results;
}

async function syncHost(host) {
  const sources = [
    { sourceType: 'listing', sourceRecordId: host._id, text: `${host.kitchenName}. ${host.description}. ${host.city}. ${host.stayDescription || ''}`, metadata: { city: host.city, stayAvailable: host.offersStay, stayPrice: host.stayPrice, maxGuests: host.maxGuests, isPublic: true } },
    ...(host.offersMeal ? [{ sourceType: 'menu', sourceRecordId: host._id, text: `${host.kitchenName} menu: ${host.mealDescription || 'local meal'}`, metadata: { city: host.city, mealAvailable: true, mealPrice: host.mealPrice, isPublic: true } }] : []),
  ];
  for (const source of sources) await SearchDocument.updateOne({ hostId: host._id, sourceType: source.sourceType, sourceRecordId: source.sourceRecordId }, { $set: { text: source.text, filterMetadata: source.metadata, embedding: await embedText(source.text) || undefined } }, { upsert: true });
}

async function syncReview(review) {
  const host = await HostProfile.findById(review.host).lean();
  if (!host) return;
  await SearchDocument.updateOne({ hostId: review.host, sourceType: 'review', sourceRecordId: review._id }, { $set: { text: `Guest feedback: ${review.comment}`, filterMetadata: { city: host.city, isPublic: true } } }, { upsert: true });
}

async function backfill() {
  const hosts = await HostProfile.find({}).lean();
  for (const host of hosts) await syncHost(host);
  const reviews = await Review.find({}).lean();
  for (const review of reviews) await syncReview(review);
  return { hosts: hosts.length, reviews: reviews.length };
}

module.exports = { availability, backfill, searchHosts, syncHost, syncReview };
