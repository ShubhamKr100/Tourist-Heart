import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ListingCard from '../components/ListingCard';
import { formatINR } from '../utils/bookingFormat';

export default function TripPlannerPage() {
  const [query, setQuery] = useState('Find a stay in Ranchi with a meal.');
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [dates, setDates] = useState({ checkInDate: '', checkOutDate: '', guestCount: 2, bookedMeal: true, bookedStay: true });
  const [quote, setQuote] = useState(null);

  async function createPlan(event) {
    event.preventDefault(); setLoading(true); setError(''); setSelected(null); setQuote(null);
    try {
      const { data } = await api.post('/ai/trip-plan', { query });
      const results = await Promise.all((data.results || []).map(async (host) => {
        try {
          const { data: listing } = await api.get(`/host/${host._id}`);
          return { ...host, ...listing, evidence: host.evidence };
        } catch { return null; }
      }));
      setPlan({ ...data, results: results.filter(Boolean) });
    }
    catch (err) { setError(err.response?.data?.message || 'Planner unavailable. Try regular search.'); }
    finally { setLoading(false); }
  }

  async function reviewPlan(host) {
    setSelected(host); setQuote(null); setError('');
    try {
      const availability = await api.post('/trip/checkAvailability', { hostId: host._id, ...dates });
      if (availability.data.status !== 'available') { setQuote({ availability: availability.data }); return; }
      const { data } = await api.post('/trip/getBookingQuote', { hostId: host._id, ...dates });
      setQuote({ availability: availability.data, ...data });
    } catch (err) { setError(err.response?.data?.message || 'Could not verify this plan.'); }
  }

  function changeDate(field, value) { setDates((current) => ({ ...current, [field]: value })); setQuote(null); }

  return <div className="page-content planner-page">
    <section className="search-intro reveal"><span className="eyebrow">TRIP PLANNER</span><h1>Plan your stay and meals.</h1><p>Tell us what you need. Then choose a host and check your dates.</p>
      <form onSubmit={createPlan} className="planner-search"><label htmlFor="trip-request">Your trip request</label><textarea id="trip-request" value={query} onChange={(e) => setQuery(e.target.value)} rows="3" /><button className="cta-button" disabled={loading}>{loading ? 'Building plan...' : 'Find hosts'}</button></form>
    </section>
    {error && <p className="state-panel error-message" role="alert">{error}</p>}
    {plan?.fallback && <p className="fallback-state">AI is unavailable. Tourist Heart used regular filters.</p>}
    {plan?.preferences?.wantsAvailabilityCheck && !plan.preferences.checkInDate && <p className="fallback-state">Add check-in and check-out dates to check availability.</p>}
    {plan && <section className="discovery-section reveal"><div className="section-heading"><div><span className="eyebrow">SHORTLIST</span><h2>Choose a host</h2></div></div>
      {plan.results.length === 0 ? <p className="state-panel">No matching hosts were found.</p> : <div className="listing-grid">{plan.results.map((host) => <ListingCard host={host} key={host._id}>
        <div className="listing-evidence"><strong>Why this matches</strong><p>{host.city?.trim()}{host.offersMeal ? ', meal available' : ''}{host.evidence?.length ? `, ${host.evidence.length} source${host.evidence.length > 1 ? 's' : ''} found` : ''}.</p>
          {host.evidence?.map((source) => <p key={`${source.sourceType}-${source.id}`}><Link to={`/host/${host._id}${source.sourceType === 'review' ? '#reviews' : ''}`}>{source.sourceType === 'review' ? 'Guest feedback' : source.sourceType}</Link>: {source.text}</p>)}
        </div><button className="button-secondary" type="button" onClick={() => reviewPlan(host)}>Select and check</button>
      </ListingCard>)}</div>}
    </section>}
    {selected && <section className="planner-review service-card reveal"><span className="eyebrow">YOUR PLAN</span><h2>{selected.kitchenName}</h2><p>Edit your choices, then recheck the plan.</p>
      <div className="planner-fields"><label>Check-in<input type="date" value={dates.checkInDate} onChange={(e) => changeDate('checkInDate', e.target.value)} /></label><label>Check-out<input type="date" value={dates.checkOutDate} onChange={(e) => changeDate('checkOutDate', e.target.value)} /></label><label>Guests<input type="number" min="1" value={dates.guestCount} onChange={(e) => changeDate('guestCount', Number(e.target.value))} /></label></div>
      <div className="planner-options"><label><input type="checkbox" checked={dates.bookedStay} onChange={(e) => changeDate('bookedStay', e.target.checked)} /> Stay</label><label><input type="checkbox" checked={dates.bookedMeal} onChange={(e) => changeDate('bookedMeal', e.target.checked)} /> Meal</label></div>
      <button className="cta-button" type="button" onClick={() => reviewPlan(selected)}>Recheck plan</button>
      {quote?.availability?.status && <p className="status-line">Availability: {quote.availability.status.replaceAll('_', ' ')}</p>}
      {quote?.total !== undefined && <div className="planner-quote"><h3>Estimated price</h3><p>Stay <strong>{formatINR(quote.stay)}</strong></p><p>Meals <strong>{formatINR(quote.meal)}</strong></p><p className="quote-total">Total estimate <strong>{formatINR(quote.total)}</strong></p><Link className="cta-button" to={`/host/${selected._id}`} state={{ bookingDraft: { hostId: selected._id, ...dates } }}>Review booking</Link></div>}
    </section>}
  </div>;
}
