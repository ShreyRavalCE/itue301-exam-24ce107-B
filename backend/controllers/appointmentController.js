const Doctor = require('../models/Doctor');
const Appointment = require('../models/Appointment');
const appointmentEvents = require('../events/appointmentEvents');

const STATUS_FLOW = ['booked', 'checked-in', 'in-consultation', 'completed'];

async function bookAppointment(req, res, next) {
  try {
    const { doctorId, date, timeSlot, visitType } = req.validatedAppointment;

    // 1. Verify doctor exists and is available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isAvailable) {
      return res.status(400).json({ success: false, message: 'Doctor is missing or unavailable' });
    }

    // 2. Store date at UTC midnight so bookings for the same day compare equal
    const appointmentDate = new Date(`${date}T00:00:00.000Z`);
    const existing = await Appointment.findOne({
      doctorId,
      date: appointmentDate,
      timeSlot,
      status: { $ne: 'cancelled' },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'This slot is already booked' });
    }

    // 3. Calculate fee on server, ignoring any client-supplied fee/status/patientId/appointmentNo
    const fee =
      visitType === 'video' ? Math.round(doctor.consultationFee * 0.8) : doctor.consultationFee;

    // 4. Generate unique appointment number
    const randomDigits = Math.floor(100 + Math.random() * 900);
    const appointmentNo = `MS${Date.now()}${randomDigits}`;

    // 5. Save and emit async reminder event without awaiting
    const appointment = await Appointment.create({
      appointmentNo,
      patientId: req.user.id,
      doctorId,
      date: appointmentDate,
      timeSlot,
      visitType,
      fee,
      status: 'booked',
    });

    appointmentEvents.emit('appointment-booked', {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date,
      timeSlot,
    });

    return res.status(201).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

async function getMyAppointments(req, res, next) {
  try {
    const appointments = await Appointment.find({ patientId: req.user.id })
      .sort({ date: -1 })
      .populate('doctorId', 'name specialization');

    return res.status(200).json({ success: true, data: appointments });
  } catch (err) {
    next(err);
  }
}

async function cancelAppointment(req, res, next) {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    if (appointment.patientId.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Forbidden: you can only cancel your own appointment' });
    }

    if (appointment.status !== 'booked') {
      return res.status(400).json({ success: false, message: 'Only booked appointments can be cancelled' });
    }

    appointment.status = 'cancelled';
    await appointment.save();
    await appointment.populate('doctorId', 'name specialization');

    return res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

async function updateStatus(req, res, next) {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    const { status } = req.body || {};
    const currentIndex = STATUS_FLOW.indexOf(appointment.status);
    if (currentIndex === -1 || !status || status !== STATUS_FLOW[currentIndex + 1]) {
      return res.status(400).json({
        success: false,
        message: 'Invalid status transition: must move forward one step at a time',
      });
    }

    appointment.status = status;
    await appointment.save();

    return res.status(200).json({ success: true, data: appointment });
  } catch (err) {
    next(err);
  }
}

module.exports = { bookAppointment, getMyAppointments, cancelAppointment, updateStatus };
