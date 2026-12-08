require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Doctor = require('./models/Doctor');

async function seed() {
  if (!process.env.SEED_PASSWORD) {
    throw new Error('SEED_PASSWORD is required in .env');
  }

  await connectDB();
  const hashedPassword = await bcrypt.hash(process.env.SEED_PASSWORD, 10);

  const doctors = [
    { name: 'Dr. Aarav Mehta', specialization: 'General Medicine', consultationFee: 500, isAvailable: true },
    { name: 'Dr. Priya Nair', specialization: 'Cardiology', consultationFee: 1200, isAvailable: true },
    { name: 'Dr. Vikram Joshi', specialization: 'Orthopedics', consultationFee: 800, isAvailable: false },
    { name: 'Dr. Sneha Patel', specialization: 'Dermatology', consultationFee: 600, isAvailable: true },
  ];

  for (const doc of doctors) {
    await Doctor.findOneAndUpdate({ name: doc.name }, doc, {
      upsert: true,
      new: true,
      runValidators: true,
    });
  }

  const users = [
    {
      name: 'Dr. Clinic Admin',
      email: 'doctor@medislot.com',
      password: hashedPassword,
      phone: '9876543210',
      role: 'doctor',
    },
    {
      name: 'Riya Sharma',
      email: 'patient1@medislot.com',
      password: hashedPassword,
      phone: '9876543211',
      role: 'patient',
    },
    {
      name: 'Karan Verma',
      email: 'patient2@medislot.com',
      password: hashedPassword,
      phone: '9876543212',
      role: 'patient',
    },
  ];

  for (const user of users) {
    await User.findOneAndUpdate({ email: user.email }, user, {
      upsert: true,
      new: true,
      runValidators: true,
    });
  }

  console.log('Seed completed successfully');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
