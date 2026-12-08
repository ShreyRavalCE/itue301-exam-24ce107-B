const mongoose = require('mongoose');
const { ALLOWED_SLOTS } = require('../models/Appointment');

function validateAppointment(req, res, next) {
  const body = req.body || {};
  const { doctorId, date, timeSlot } = body;
  const visitType = body.visitType === undefined ? 'in-person' : body.visitType;

  if (typeof doctorId !== 'string' || !mongoose.isValidObjectId(doctorId)) {
    return res.status(400).json({ success: false, message: 'Valid doctorId is required' });
  }

  const match = typeof date === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) {
    return res.status(400).json({ success: false, message: 'Date must be in YYYY-MM-DD format' });
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() + 1 !== month ||
    utcDate.getUTCDate() !== day
  ) {
    return res.status(400).json({ success: false, message: 'Invalid calendar date' });
  }

  const now = new Date();
  const todayLocal = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (date < todayLocal) {
    return res.status(400).json({ success: false, message: 'Appointment date cannot be in the past' });
  }

  if (!ALLOWED_SLOTS.includes(timeSlot)) {
    return res.status(400).json({ success: false, message: 'Invalid or missing timeSlot' });
  }

  if (!['in-person', 'video'].includes(visitType)) {
    return res.status(400).json({ success: false, message: 'visitType must be in-person or video' });
  }

  req.validatedAppointment = { doctorId, date, timeSlot, visitType };
  next();
}

module.exports = validateAppointment;
