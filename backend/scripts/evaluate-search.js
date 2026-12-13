require('dotenv').config();
const mongoose = require('mongoose');
const { extractPreferences } = require('../services/geminiService');
const { searchHosts } = require('../services/searchService');
const HostProfile = require('../models/HostProfile');

(async () => {
  const timeout = setTimeout(() => { console.error('Evaluation unavailable: database connection timed out.'); process.exit(2); }, 10000);
  await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  const knownHost = await HostProfile.findOne({ isPublic: { $ne: false } }).select('kitchenName city offersMeal').lean();
  const samples = [
    knownHost ? { label: 'known-match', query: `Find a stay in ${knownHost.city}${knownHost.offersMeal ? ' with a meal' : ''}` } : { label: 'known-match', query: 'Find a local family stay with a meal' },
    { label: 'no-match', query: 'Find a stay in NoSuchTouristCity with a meal' },
  ];
  for (const sample of samples) {
    const started = Date.now();
    const preferences = await extractPreferences(sample.query);
    const meta = {};
    const results = await searchHosts(preferences, { query: sample.query, limit: 3, meta });
    console.log(JSON.stringify({
      label: sample.label,
      query: sample.query,
      knownListing: knownHost ? { kitchenName: knownHost.kitchenName, city: knownHost.city } : null,
      top3: results.map((host) => host._id),
      hardFilterViolations: results.filter((host) => preferences.maxNightlyBudget && host.stayPrice > preferences.maxNightlyBudget).length,
      citationCorrectness: results.length ? results.every((host) => (host.evidence || []).every((source) => source.text)) : 'not evaluated',
      searchMode: meta.searchMode,
      latencyMs: Date.now() - started,
    }));
  }
  await mongoose.disconnect();
  clearTimeout(timeout);
})().catch((error) => { console.error(error); process.exitCode = 1; });
