const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Hospital = require('../models/Hospital');

exports.getAll = async (req, res) => {
  try {
    const { hospital, doctor, date, status, page = 1, limit = 20 } = req.query;
    const filter = {};
    if (hospital) filter.hospital = hospital;
    if (doctor) filter.doctor = doctor;
    if (status) filter.status = status;
    if (date) {
      const d = new Date(date);
      filter.date = { $gte: d, $lt: new Date(d.getTime() + 86400000) };
    }

    const appointments = await Appointment.find(filter)
      .populate('patient', 'name phone patientId')
      .populate('doctor', 'name specialization')
      .populate('hospital', 'name')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ date: 1 });

    const total = await Appointment.countDocuments(filter);
    res.json({ appointments, total });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.getById = async (req, res) => {
  try {
    const appt = await Appointment.findById(req.params.id)
      .populate('patient').populate('doctor').populate('hospital');
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    res.json(appt);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.book = async (req, res) => {
  try {
    const { patient, doctor, hospital, date, timeSlot, type, symptoms } = req.body;

    // Count existing appointments for this doctor on this date to assign queue number
    const apptDate = new Date(date);
    const dayStart = new Date(apptDate.setHours(0, 0, 0, 0));
    const dayEnd = new Date(apptDate.setHours(23, 59, 59, 999));

    const existingCount = await Appointment.countDocuments({
      doctor,
      date: { $gte: dayStart, $lte: dayEnd },
      status: { $nin: ['cancelled', 'no-show'] }
    });

    const queueNumber = existingCount + 1;
    const estimatedWaitTime = (queueNumber - 1) * 15; // 15 min per patient

    const appointment = await Appointment.create({
      patient, doctor, hospital, date, timeSlot, type, symptoms,
      queueNumber, estimatedWaitTime
    });

    const populated = await appointment.populate(['patient', 'doctor', 'hospital']);
    res.status(201).json(populated);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.updateStatus = async (req, res) => {
  try {
    const { status, notes, prescription } = req.body;
    const appt = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status, notes, prescription },
      { new: true }
    ).populate('patient').populate('doctor').populate('hospital');
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    res.json(appt);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.getQueue = async (req, res) => {
  try {
    const { doctor, date } = req.query;
    const apptDate = new Date(date || Date.now());
    const dayStart = new Date(apptDate.setHours(0, 0, 0, 0));
    const dayEnd = new Date(apptDate.setHours(23, 59, 59, 999));

    const queue = await Appointment.find({
      doctor,
      date: { $gte: dayStart, $lte: dayEnd },
      status: { $in: ['scheduled', 'confirmed', 'in-progress'] }
    }).populate('patient', 'name patientId').sort({ queueNumber: 1 });

    res.json(queue);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.cancel = async (req, res) => {
  try {
    const appt = await Appointment.findByIdAndUpdate(
      req.params.id, { status: 'cancelled' }, { new: true }
    );
    if (!appt) return res.status(404).json({ error: 'Appointment not found' });
    res.json({ message: 'Appointment cancelled', appointment: appt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
