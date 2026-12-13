import React, { useState, useEffect } from 'react';
import { api } from '../api';
import { formatDate, formatINR } from '../utils/bookingFormat';
import '../booking.css';

function HostBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Function to fetch bookings
  const fetchHostBookings = async () => {
    try {
      setLoading(true);
      setError('');
      const userInfo = JSON.parse(localStorage.getItem('userInfo'));

      if (!userInfo || userInfo.role !== 'host') {
        setError('You are not authorized to view this page.');
        setLoading(false);
        return;
      }

      const config = {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      // Fetch bookings for the host
      const { data } = await api.get(
        '/bookings/host',
        config
      );

      setBookings(data);
      setLoading(false);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch bookings');
      setLoading(false);
    }
  };

  // Fetch bookings when the component mounts
  useEffect(() => {
    fetchHostBookings();
  }, []);

  // Function to handle updating booking status (Confirm/Cancel)
  const handleStatusUpdate = async (bookingId, newStatus) => {
    // Optional: Add a confirmation dialog
    if (!window.confirm(`Are you sure you want to ${newStatus === 'Confirmed' ? 'confirm' : 'cancel'} this booking?`)) {
      return;
    }

    try {
      const userInfo = JSON.parse(localStorage.getItem('userInfo'));
      const config = {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
      };

      // Send PUT request to update status
      await api.put(
        `/bookings/${bookingId}/status`,
        { status: newStatus }, // Send the new status in the body
        config
      );

      // Refresh the bookings list after successful update
      fetchHostBookings();

    } catch (err) {
      alert(`Failed to update status: ${err.response?.data?.message || err.message}`);
    }
  };

  if (loading) {
    return <div className="page-content"><p className="state-panel">Loading booking requests...</p></div>;
  }

  if (error) {
    return <div className="page-content"><p className="state-panel error-message" role="alert">{error}</p></div>;
  }

  return (
    <div className="page-content">
      <span className="eyebrow">HOST SPACE</span><h1>Booking requests</h1>

      {bookings.length === 0 ? (
        <p className="state-panel">You have no booking requests yet.</p>
      ) : (
        <div className="bookings-list">
          {bookings.map((booking) => (
            <article className="service-card booking-card" key={booking._id}>
              {/* Populate gives us user details */}
              <h3>Booking from {booking.user?.name || 'Traveller'}</h3>
              <p><strong>Contact:</strong> {booking.user?.phoneNumber || 'Not provided'} | {booking.user?.email}</p>


              <p><strong>Dates:</strong> {formatDate(booking.checkInDate)}{booking.bookedStay ? ` to ${formatDate(booking.checkOutDate)}` : ''}</p>

              
              <p><strong>Guests:</strong> {booking.guestCount}</p>

              <ul style={{ paddingLeft: '20px', margin: '1rem 0' }}>
                {booking.bookedMeal && (
                  <li>Meal: {formatINR(booking.mealPrice)} per person</li>
                )}
                {booking.bookedStay && (
                  <li>Stay: {formatINR(booking.stayPrice)} per night for {booking.stayDuration} night{booking.stayDuration === 1 ? '' : 's'}</li>
                )}
              </ul>

              <p><strong>Total: {formatINR(booking.totalPrice)}</strong></p>
              <p>
                <strong>Status:</strong>
                <span className={`status-indicator ${booking.status.toLowerCase()}`}>
                  {` ${booking.status}`}
                </span>
              </p>
              <p style={{fontSize: '0.8rem', color: '#777'}}>
                Requested {formatDate(booking.createdAt)}
              </p>

              {/* Action Buttons only for Pending requests */}
              {booking.status === 'Pending' && (
                <div className="booking-actions">
                  <button
                    className="cta-button"
                    onClick={() => handleStatusUpdate(booking._id, 'Confirmed')}
                  >
                    Confirm
                  </button>
                  <button
                    className="button-secondary button-danger"
                    onClick={() => handleStatusUpdate(booking._id, 'Cancelled')}
                  >
                    Cancel
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default HostBookingsPage;
