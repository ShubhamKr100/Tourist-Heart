import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ListingCard from '../components/ListingCard';

export default function HomePage() {
  const [hosts, setHosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/host/featured').then(({ data }) => setHosts(data)).catch(() => setError('Could not load listings. Please try again.')).finally(() => setLoading(false));
  }, []);

  return <div className="page-content discovery-page">
    <section className="discovery-hero reveal"><span className="eyebrow">LOCAL STAYS · HOME-COOKED MEALS</span><h1>Find a place that feels like home.</h1><p>Meet local hosts, share a meal, and plan your next stay.</p><div className="hero-actions"><Link className="cta-button" to="/meals">Find meals and stays</Link><Link className="button-secondary" to="/trip-planner">Plan a trip</Link></div></section>
    <section className="discovery-section reveal"><div className="section-heading"><div><span className="eyebrow">EXPLORE</span><h2>Local meals and stays</h2></div><Link className="text-link" to="/meals">Browse all <span aria-hidden="true">→</span></Link></div>
      {loading && <p className="state-panel">Loading listings...</p>}
      {error && <p className="state-panel error-message" role="alert">{error}</p>}
      {!loading && !error && (hosts.length ? <div className="listing-grid">{hosts.map((host) => <ListingCard key={host._id} host={host} />)}</div> : <p className="state-panel">No public listings yet.</p>)}
    </section>
  </div>;
}
