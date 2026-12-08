import { useEffect, useState } from 'react';
import { apiFetch } from '../api';

const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];

function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState('');
  const [timeSlot, setTimeSlot] = useState('09:00');
  const [visitType, setVisitType] = useState('in-person');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function fetchDoctors() {
      try {
        const res = await apiFetch('/doctors');
        setDoctors(res.data || []);
        const firstAvailable = (res.data || []).find((d) => d.isAvailable);
        if (firstAvailable) {
          setDoctorId(firstAvailable._id);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoadingDoctors(false);
      }
    }
    fetchDoctors();
  }, []);

  // Derive payable fee during render from selected doctor and visit type
  const selectedDoctor = doctors.find((d) => d._id === doctorId);
  const payableFee = selectedDoctor
    ? visitType === 'video'
      ? Math.round(selectedDoctor.consultationFee * 0.8)
      : selectedDoctor.consultationFee
    : 0;

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage('');
    setError('');
    setSubmitting(true);

    try {
      const res = await apiFetch('/appointments', {
        method: 'POST',
        body: JSON.stringify({ doctorId, date, timeSlot, visitType }),
      });
      setMessage(`Appointment booked! Appointment No: ${res.data.appointmentNo}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-container">
      <div className="card form-card">
        <h1>Book Appointment</h1>
        {loadingDoctors ? (
          <p>Loading doctors...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <label htmlFor="doctor">Doctor</label>
            <select
              id="doctor"
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              required
            >
              <option value="">Select a doctor</option>
              {doctors.map((doc) => (
                <option key={doc._id} value={doc._id} disabled={!doc.isAvailable}>
                  {doc.name} ({doc.specialization}) - ₹{doc.consultationFee}
                  {!doc.isAvailable ? ' [Unavailable]' : ''}
                </option>
              ))}
            </select>

            <label htmlFor="date">Date</label>
            <input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />

            <label htmlFor="timeSlot">Time Slot</label>
            <select
              id="timeSlot"
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              required
            >
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>

            <label htmlFor="visitType">Visit Type</label>
            <select
              id="visitType"
              value={visitType}
              onChange={(e) => setVisitType(e.target.value)}
            >
              <option value="in-person">in-person</option>
              <option value="video">video (20% off)</option>
            </select>

            <p className="fee-preview">Payable fee: ₹{payableFee}</p>

            {message && <p className="success-msg">{message}</p>}
            {error && <p className="error-msg">{error}</p>}

            <button type="submit" disabled={submitting}>
              {submitting ? 'Booking...' : 'Book Appointment'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default BookAppointmentPage;
