import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import ReviewForm from '../components/ReviewForm';
import { formatDate, formatINR } from '../utils/bookingFormat';
import '../booking.css';

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentError, setPaymentError] = useState({});
  const [paying, setPaying] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [reviewed, setReviewed] = useState(new Set());

  useEffect(() => {
    if (!localStorage.getItem('userInfo')) { setError('Please log in to see your bookings.'); setLoading(false); return; }
    api.get('/bookings/mybookings').then(({ data }) => setBookings(data)).catch((err) => setError(err.response?.data?.message || 'Could not load bookings.')).finally(() => setLoading(false));
  }, []);

  async function pay(bookingId) {
    setPaying(bookingId); setPaymentError((current) => ({ ...current, [bookingId]: '' }));
    try {
      const { data } = await api.post(`/bookings/${bookingId}/checkout`, {});
      if (!data.url) throw new Error('Checkout is unavailable. Please try again later.');
      window.location.assign(data.url);
    } catch (err) {
      setPaymentError((current) => ({ ...current, [bookingId]: err.response?.data?.message || err.message || 'Checkout is unavailable.' }));
      setPaying(null);
    }
  }

  if (loading) return <div className="page-content"><p className="state-panel">Loading bookings...</p></div>;
  if (error) return <div className="page-content"><p className="state-panel error-message" role="alert">{error}</p></div>;
  return <div className="page-content"><span className="eyebrow">YOUR TRIPS</span><h1>My Bookings</h1>
    {!bookings.length ? <p className="state-panel">You have no bookings yet. <Link to="/meals">Find a meal or stay</Link>.</p> : <div className="bookings-list">{bookings.map((booking) => <article className="service-card booking-card" key={booking._id}>
      <div className="booking-card-main">
        <h3>{booking.host?.kitchenName || 'Listing unavailable'}</h3>
        <p>{booking.host?.city || 'Location unavailable'}</p>
        <p><strong>Dates:</strong> {formatDate(booking.checkInDate)}{booking.bookedStay ? ` to ${formatDate(booking.checkOutDate)}` : ''}</p>
        <p><strong>Guests:</strong> {booking.guestCount}</p>
        <ul>{booking.bookedStay && <li>Stay: {formatINR(booking.stayPrice)} per night for {booking.stayDuration} night{booking.stayDuration === 1 ? '' : 's'}</li>}{booking.bookedMeal && <li>Meal: {formatINR(booking.mealPrice)} per person</li>}</ul>
        <p><strong>Total: {formatINR(booking.totalPrice)}</strong></p>
        <p><strong>Status:</strong> {booking.status === 'Pending' ? 'Waiting for host confirmation' : booking.status === 'Confirmed' ? 'Confirmed' : 'Cancelled'}{booking.isPaid ? ' · Paid' : ''}</p>
        <p className="booking-muted">Requested {formatDate(booking.createdAt)}</p>
      </div>
      <div className="booking-actions">
        {booking.status === 'Confirmed' && !booking.isPaid && <button type="button" className="cta-button" disabled={paying === booking._id} onClick={() => pay(booking._id)}>{paying === booking._id ? 'Opening Checkout...' : `Pay via Stripe · ${formatINR(booking.totalPrice)}`}</button>}
        {booking.status === 'Confirmed' && !reviewed.has(booking._id) && booking.host && <button type="button" className="cta-button" onClick={() => setReviewing(booking._id)}>Leave a Review</button>}
        {reviewed.has(booking._id) && <span>Review submitted</span>}
      </div>
      {paymentError[booking._id] && <p className="error-message" role="alert">{paymentError[booking._id]}</p>}
      {reviewing === booking._id && booking.host && <ReviewForm hostId={booking.host._id} bookingId={booking._id} onReviewSubmit={() => { setReviewing(null); setReviewed((current) => new Set(current).add(booking._id)); }} />}
    </article>)}</div>}
  </div>;
}
