const appointmentEvents = require('../events/appointmentEvents');

appointmentEvents.on('appointment-booked', async ({ appointmentNo, doctorName, date, timeSlot }) => {
  try {
    console.log(`[REMINDER] start ${new Date().toISOString()} (${appointmentNo} - ${doctorName} on ${date} at ${timeSlot})`);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    console.log(`[REMINDER] done ${new Date().toISOString()} (${appointmentNo})`);
  } catch (err) {
    console.error('[REMINDER] error:', err.message);
  }
});
