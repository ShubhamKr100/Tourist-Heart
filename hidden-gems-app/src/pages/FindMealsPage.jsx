import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ListingCard from '../components/ListingCard';

export default function FindMealsPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [searched, setSearched] = useState(false);

  async function search(event) {
    event.preventDefault();
    if (!query.trim()) { setMessage('Enter a place or describe what you need.'); return; }
    setLoading(true); setSearched(true); setMessage('');
    try {
      const { data } = await api.post('/ai/recommend', { query: query.trim() });
      setResults(data.results || []);
      if (data.fallback) setMessage('AI search is unavailable. Showing filtered results.');
    } catch (err) { setResults([]); setMessage(err.response?.data?.message || 'Search is unavailable. Please try again.'); }
    finally { setLoading(false); }
  }

  return <div className="page-content discovery-page">
    <section className="search-intro reveal"><span className="eyebrow">DISCOVER</span><h1>Find local meals and stays.</h1><p>Search by city, budget, guests, or meal preference.</p><form className="discovery-search" onSubmit={search}><label className="sr-only" htmlFor="listing-search">Search listings</label><input id="listing-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Try a stay in Ranchi with a meal" /><button className="cta-button" disabled={loading}>{loading ? 'Searching...' : 'Search'}</button></form></section>
    <section className="discovery-section reveal"><div className="section-heading"><div><span className="eyebrow">RESULTS</span><h2>{searched ? 'Matching hosts' : 'Start your search'}</h2></div></div>
      {message && <p className="state-panel" role="status">{message}</p>}
      {loading && <p className="state-panel">Finding hosts...</p>}
      {!loading && searched && (results.length ? <div className="listing-grid">{results.map((host) => <ListingCard key={host._id} host={host}>
        {host.evidence?.length > 0 && <div className="listing-evidence"><strong>Why this matches</strong>{host.evidence.map((source) => <p key={`${source.sourceType}-${source.id}`}><Link to={`/host/${host._id}${source.sourceType === 'review' ? '#reviews' : ''}`}>{source.sourceType === 'review' ? 'Guest feedback' : source.sourceType}</Link>: {source.text}</p>)}</div>}
      </ListingCard>)}</div> : <p className="state-panel">No hosts match this search. Try another place or preference.</p>)}
      {!searched && <p className="state-panel">Enter a search to see real hosts.</p>}
    </section>
  </div>;
}
