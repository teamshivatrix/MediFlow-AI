require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
const cron = require('node-cron');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Database connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/mediflow')
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/hospitals', require('./routes/hospitals'));
app.use('/api/patients', require('./routes/patients'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/ambulances', require('./routes/ambulances'));
app.use('/api/medicines', require('./routes/medicines'));
app.use('/api/doctors', require('./routes/doctors'));
app.use('/api/ml', require('./routes/ml'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/dashboard', require('./routes/dashboard'));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
});

// Cron: Check hospital capacity every 5 minutes and trigger alerts
cron.schedule('*/5 * * * *', async () => {
  try {
    const { checkCapacityAlerts } = require('./services/alertService');
    await checkCapacityAlerts();
  } catch (e) {
    console.error('Cron alert error:', e.message);
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 MediFlow API running on port ${PORT}`));

module.exports = app;
