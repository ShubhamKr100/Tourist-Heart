import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FaCheck } from 'react-icons/fa';
import { api } from '../api';
import ImageSlider from '../components/ImageSlider';
import { formatINR } from '../utils/bookingFormat';

export default function MyKitchenPage() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const userInfo = JSON.parse(localStorage.getItem('userInfo'));
    if (!userInfo || userInfo.role !== 'host') { setError('This page is for hosts.'); setLoading(false); return; }
    api.get('/host/myprofile', { headers: { Authorization: `Bearer ${userInfo.token}` } })
      .then(({ data }) => setProfile(data))
      .catch((err) => setError(err.response?.data?.message || 'Could not load your kitchen.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="page-content"><p className="state-panel">Loading your kitchen...</p></div>;
  if (error) return <div className="page-content"><p className="state-panel error-message" role="alert">{error}</p></div>;
  if (!profile) return <div className="page-content"><p className="state-panel">Host profile not found.</p></div>;

  return <div className="page-content kitchen-page">
    <span className="eyebrow">HOST SPACE</span><h1>My Kitchen</h1><h2>{profile.kitchenName}</h2><p>{profile.description}</p>
    <ImageSlider images={profile.images} />
    <section className="discovery-section"><div className="section-heading"><div><span className="eyebrow">YOUR OFFERINGS</span><h2>What you offer</h2></div><Link className="cta-button" to="/my-kitchen/edit">Edit Listing</Link></div>
      <div className="offering-grid">{profile.offersMeal && <article className="service-card"><h3><FaCheck aria-hidden="true" /> Home-cooked meal</h3><p><strong>{formatINR(profile.mealPrice)} per person</strong></p><p>{profile.mealDescription}</p></article>}
        {profile.offersStay && <article className="service-card"><h3><FaCheck aria-hidden="true" /> Homestay</h3><p><strong>{formatINR(profile.stayPrice)} per night</strong></p><p>{profile.stayDescription}</p></article>}
        {!profile.offersMeal && !profile.offersStay && <p className="state-panel">You are not offering any services yet.</p>}
      </div>
    </section>
  </div>;
}
