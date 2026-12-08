const STATUS_COLORS = {
  booked: '#2563eb',
  'checked-in': '#0d9488',
  'in-consultation': '#ea580c',
  completed: '#16a34a',
  cancelled: '#6b7280',
};

function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
}) {
  const formattedDate = date ? date.slice(0, 10).split('-').reverse().join('/') : '';
  const badgeColor = STATUS_COLORS[status] || '#6b7280';

  return (
    <div className="appointment-card">
      <div className="card-header">
        <strong>{appointmentNo}</strong>
        <div className="badge-group">
          {visitType === 'video' && <span className="video-tag">VIDEO</span>}
          <span className="status-pill" style={{ backgroundColor: badgeColor }}>
            {status}
          </span>
        </div>
      </div>

      <div className="card-body">
        <p><strong>Doctor:</strong> {doctorName}</p>
        <p><strong>Date:</strong> {formattedDate}</p>
        <p><strong>Time Slot:</strong> {timeSlot}</p>
        <p><strong>Visit Type:</strong> {visitType}</p>
        <p><strong>Fee:</strong> ₹{fee}</p>
      </div>

      {status === 'booked' && (
        <div className="card-actions">
          <button type="button" className="btn-danger" onClick={() => onCancel(appointmentNo)}>
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}

export default AppointmentCard;
