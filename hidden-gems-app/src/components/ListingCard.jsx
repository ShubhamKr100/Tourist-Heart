import { Link } from 'react-router-dom';
import { formatINR } from '../utils/bookingFormat';

export default function ListingCard({ host, children }) {
  return <article className="listing-card">
    <Link to={`/host/${host._id}`} className="listing-cover" aria-label={`View ${host.kitchenName}`}>
      {host.images?.find(Boolean) ? <img src={host.images.find(Boolean)} alt={host.kitchenName} loading="lazy" /> : <div className="listing-no-photo">Photo unavailable</div>}
    </Link>
    <div className="listing-content">
      <span className="listing-city">{host.city?.trim() || 'Location unavailable'}</span>
      <h3>{host.kitchenName}</h3>
      <div className="listing-prices">
        {host.offersMeal && <p>Meal · {formatINR(host.mealPrice)} per person</p>}
        {host.offersStay && <p>Stay · {formatINR(host.stayPrice)} per night</p>}
      </div>
      {children}
      <Link className="listing-link" to={`/host/${host._id}`}>View listing <span aria-hidden="true">→</span></Link>
    </div>
  </article>;
}
