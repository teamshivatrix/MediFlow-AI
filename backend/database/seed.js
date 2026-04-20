require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const Hospital = require('../models/Hospital');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const Appointment = require('../models/Appointment');
const Ambulance = require('../models/Ambulance');
const Medicine = require('../models/Medicine');
const User = require('../models/User');

const MONGO_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/mediflow';

async function seed() {
  await mongoose.connect(MONGO_URI);
  console.log('Connected to MongoDB');

  // Clear existing data
  await Promise.all([
    Hospital.deleteMany({}),
    Doctor.deleteMany({}),
    Patient.deleteMany({}),
    Appointment.deleteMany({}),
    Ambulance.deleteMany({}),
    Medicine.deleteMany({}),
    User.deleteMany({})
  ]);
  console.log('Cleared existing data');

  // Create admin user
  const admin = await User.create({
    name: 'System Admin',
    email: 'admin@mediflow.com',
    password: 'Admin@123',
    role: 'admin'
  });
  console.log('Admin user created: admin@mediflow.com / Admin@123');

  // Create hospitals
  const hospitalsData = [
    {
      name: 'MediFlow Central Hospital',
      address: '123 Healthcare Blvd, Downtown',
      city: 'New York',
      phone: '+1-555-0101',
      email: 'central@mediflow.com',
      type: 'General',
      location: { type: 'Point', coordinates: [-74.006, 40.7128] },
      beds: { total: 200, available: 45, icu: 30, icuAvailable: 8, emergency: 20, emergencyAvailable: 5 },
      departments: ['Cardiology', 'Neurology', 'Orthopedics', 'Emergency', 'ICU', 'General Medicine'],
      currentPatients: 155,
      waitingTime: 25,
      rating: 4.5
    },
    {
      name: 'St. Mary Medical Center',
      address: '456 Wellness Ave, Midtown',
      city: 'New York',
      phone: '+1-555-0102',
      email: 'stmary@mediflow.com',
      type: 'Specialty',
      location: { type: 'Point', coordinates: [-73.985, 40.748] },
      beds: { total: 150, available: 80, icu: 20, icuAvailable: 12, emergency: 15, emergencyAvailable: 8 },
      departments: ['Oncology', 'Cardiology', 'Pediatrics', 'Emergency', 'ICU'],
      currentPatients: 70,
      waitingTime: 15,
      rating: 4.7
    },
    {
      name: 'Riverside Trauma Center',
      address: '789 River Road, East Side',
      city: 'New York',
      phone: '+1-555-0103',
      email: 'riverside@mediflow.com',
      type: 'Trauma',
      location: { type: 'Point', coordinates: [-73.944, 40.678] },
      beds: { total: 100, available: 10, icu: 25, icuAvailable: 2, emergency: 30, emergencyAvailable: 3 },
      departments: ['Trauma', 'Emergency', 'Surgery', 'ICU', 'Orthopedics'],
      currentPatients: 90,
      waitingTime: 45,
      rating: 4.2
    },
    {
      name: 'Children\'s Health Institute',
      address: '321 Kids Lane, Uptown',
      city: 'New York',
      phone: '+1-555-0104',
      email: 'childrens@mediflow.com',
      type: 'Children',
      location: { type: 'Point', coordinates: [-73.962, 40.785] },
      beds: { total: 80, available: 35, icu: 15, icuAvailable: 7, emergency: 10, emergencyAvailable: 4 },
      departments: ['Pediatrics', 'Neonatology', 'Pediatric Surgery', 'Emergency'],
      currentPatients: 45,
      waitingTime: 20,
      rating: 4.8
    },
    {
      name: 'Brooklyn General Hospital',
      address: '555 Atlantic Ave, Brooklyn',
      city: 'New York',
      phone: '+1-555-0105',
      email: 'brooklyn@mediflow.com',
      type: 'General',
      location: { type: 'Point', coordinates: [-73.989, 40.634] },
      beds: { total: 180, available: 60, icu: 22, icuAvailable: 10, emergency: 18, emergencyAvailable: 6 },
      departments: ['General Medicine', 'Surgery', 'Cardiology', 'Emergency', 'ICU', 'Gynecology'],
      currentPatients: 120,
      waitingTime: 30,
      rating: 4.3
    }
  ];

  const hospitals = await Hospital.insertMany(hospitalsData);
  console.log(`Created ${hospitals.length} hospitals`);

  // Create doctors
  const specializations = ['Cardiologist', 'Neurologist', 'Orthopedic Surgeon', 'General Physician',
    'Pediatrician', 'Oncologist', 'Emergency Physician', 'Pulmonologist', 'Gastroenterologist'];

  const doctorsData = [];
  const names = ['Dr. James Wilson', 'Dr. Sarah Chen', 'Dr. Michael Torres', 'Dr. Emily Johnson',
    'Dr. Robert Kim', 'Dr. Lisa Patel', 'Dr. David Brown', 'Dr. Maria Garcia', 'Dr. John Smith',
    'Dr. Anna Lee', 'Dr. Chris Martin', 'Dr. Rachel Green', 'Dr. Tom Harris', 'Dr. Susan White'];

  for (let i = 0; i < names.length; i++) {
    doctorsData.push({
      name: names[i],
      specialization: specializations[i % specializations.length],
      hospital: hospitals[i % hospitals.length]._id,
      phone: `+1-555-${String(200 + i).padStart(4, '0')}`,
      email: `${names[i].toLowerCase().replace(/[^a-z]/g, '')}@mediflow.com`,
      experience: 5 + (i % 15),
      qualification: 'MD, MBBS',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      availableHours: { start: '09:00', end: '17:00' },
      consultationFee: 100 + (i * 25),
      isAvailable: i % 5 !== 0,
      rating: 3.8 + (Math.random() * 1.2)
    });
  }

  const doctors = await Doctor.insertMany(doctorsData);
  console.log(`Created ${doctors.length} doctors`);

  // Update hospitals with doctor references
  for (let i = 0; i < doctors.length; i++) {
    await Hospital.findByIdAndUpdate(
      hospitals[i % hospitals.length]._id,
      { $push: { doctors: doctors[i]._id } }
    );
  }

  // Create patients
  const patientsData = [];
  const patientNames = ['Alice Johnson', 'Bob Smith', 'Carol Davis', 'Daniel Wilson', 'Eva Martinez',
    'Frank Brown', 'Grace Lee', 'Henry Taylor', 'Iris Anderson', 'Jack Thompson'];
  const statuses = ['admitted', 'outpatient', 'discharged', 'emergency'];
  const bloodGroups = ['A+', 'B+', 'O+', 'AB+', 'A-', 'O-'];

  for (let i = 0; i < patientNames.length; i++) {
    patientsData.push({
      name: patientNames[i],
      age: 20 + (i * 5),
      gender: i % 2 === 0 ? 'Female' : 'Male',
      phone: `+1-555-${String(300 + i).padStart(4, '0')}`,
      email: `${patientNames[i].toLowerCase().replace(' ', '.')}@email.com`,
      bloodGroup: bloodGroups[i % bloodGroups.length],
      status: statuses[i % statuses.length],
      triageLevel: i % 4 === 0 ? 'Critical' : i % 3 === 0 ? 'Moderate' : 'Normal',
      currentHospital: i < 5 ? hospitals[i % hospitals.length]._id : undefined,
      medicalHistory: i % 2 === 0 ? ['Hypertension', 'Diabetes'] : ['Asthma']
    });
  }

  const patients = [];
  for (const pd of patientsData) {
    const p = await Patient.create(pd);
    patients.push(p);
  }
  console.log(`Created ${patients.length} patients`);

  // Create appointments
  const appointmentsData = [];
  const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];

  for (let i = 0; i < 15; i++) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + (i % 7));
    appointmentsData.push({
      patient: patients[i % patients.length]._id,
      doctor: doctors[i % doctors.length]._id,
      hospital: hospitals[i % hospitals.length]._id,
      date: futureDate,
      timeSlot: timeSlots[i % timeSlots.length],
      queueNumber: (i % 10) + 1,
      estimatedWaitTime: ((i % 10)) * 15,
      status: i < 3 ? 'completed' : i < 6 ? 'confirmed' : 'scheduled',
      type: i % 3 === 0 ? 'follow-up' : 'consultation',
      symptoms: 'General checkup and routine examination'
    });
  }

  const createdAppointments = [];
  for (const ad of appointmentsData) {
    const a = await Appointment.create(ad);
    createdAppointments.push(a);
  }
  console.log(`Created ${createdAppointments.length} appointments`);

  // Create ambulances
  const ambulancesData = hospitals.map((h, i) => ({
    vehicleNumber: `AMB-${String(i + 1).padStart(3, '0')}`,
    hospital: h._id,
    driver: { name: `Driver ${i + 1}`, phone: `+1-555-${String(400 + i).padStart(4, '0')}` },
    currentLocation: {
      type: 'Point',
      coordinates: [h.location.coordinates[0] + (Math.random() - 0.5) * 0.05,
                    h.location.coordinates[1] + (Math.random() - 0.5) * 0.05]
    },
    status: i === 2 ? 'dispatched' : 'available',
    type: i % 3 === 0 ? 'ICU' : i % 3 === 1 ? 'Advanced' : 'Basic',
    eta: i === 2 ? 12 : 0
  }));

  await Ambulance.insertMany(ambulancesData);
  console.log(`Created ${ambulancesData.length} ambulances`);

  // Create medicines
  const medicinesData = [
    { name: 'Paracetamol', genericName: 'Acetaminophen', category: 'Analgesic', manufacturer: 'PharmaCo', hospital: hospitals[0]._id, quantity: 500, price: 5, isAvailable: true },
    { name: 'Amoxicillin', genericName: 'Amoxicillin', category: 'Antibiotic', manufacturer: 'MediLab', hospital: hospitals[0]._id, quantity: 200, price: 15, isAvailable: true, requiresPrescription: true },
    { name: 'Metformin', genericName: 'Metformin HCl', category: 'Antidiabetic', manufacturer: 'DiabCare', hospital: hospitals[1]._id, quantity: 300, price: 12, isAvailable: true, requiresPrescription: true },
    { name: 'Atorvastatin', genericName: 'Atorvastatin', category: 'Statin', manufacturer: 'HeartMed', hospital: hospitals[1]._id, quantity: 150, price: 25, isAvailable: true, requiresPrescription: true },
    { name: 'Ibuprofen', genericName: 'Ibuprofen', category: 'NSAID', manufacturer: 'PharmaCo', hospital: hospitals[2]._id, quantity: 400, price: 8, isAvailable: true },
    { name: 'Omeprazole', genericName: 'Omeprazole', category: 'PPI', manufacturer: 'GastroMed', hospital: hospitals[2]._id, quantity: 250, price: 18, isAvailable: true, requiresPrescription: true },
    { name: 'Lisinopril', genericName: 'Lisinopril', category: 'ACE Inhibitor', manufacturer: 'CardioLab', hospital: hospitals[3]._id, quantity: 180, price: 20, isAvailable: true, requiresPrescription: true },
    { name: 'Salbutamol Inhaler', genericName: 'Albuterol', category: 'Bronchodilator', manufacturer: 'RespiCare', hospital: hospitals[4]._id, quantity: 80, price: 35, isAvailable: true, requiresPrescription: true },
    { name: 'Cetirizine', genericName: 'Cetirizine HCl', category: 'Antihistamine', manufacturer: 'AllergyFree', hospital: hospitals[0]._id, quantity: 350, price: 7, isAvailable: true },
    { name: 'Insulin Glargine', genericName: 'Insulin', category: 'Antidiabetic', manufacturer: 'DiabCare', hospital: hospitals[1]._id, quantity: 0, price: 85, isAvailable: false, requiresPrescription: true }
  ];

  await Medicine.insertMany(medicinesData);
  console.log(`Created ${medicinesData.length} medicines`);

  console.log('\n✅ Database seeded successfully!');
  console.log('Admin login: admin@mediflow.com / Admin@123');
  await mongoose.disconnect();
}

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
