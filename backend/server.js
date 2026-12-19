const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');


const { startOverdueAppointmentJob } = require('./services/appointmentStatusService');

dotenv.config();

connectDB().then(() => {
  startOverdueAppointmentJob(60000);
});

const app = express();

app.use(cors());
app.use('/api/inventory', express.json({ limit: '10mb' }), require('./routes/inventoryRoutes'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/staff', require('./routes/staffRoutes'));
app.use('/api/roles', require('./routes/roleRoutes'));
app.use('/api/specializations', require('./routes/specializationRoutes'));
app.use('/api/clinic-dashboard', require('./routes/clinicDashboardRoutes'));
app.use('/api/attachments', require('./routes/attachmentRoutes'));
app.use('/api/patients', require('./routes/patientRoutes'));
app.use('/api/appointments', require('./routes/appointmentRoutes'));
app.use('/api/diagnoses', require('./routes/diagnosisRoutes'));
app.use('/api/doctors', require('./routes/doctorRoutes'));
app.use('/api/queue', require('./routes/queueRoutes'));

// Basic health check route
app.get('/', (req, res) => {
  res.send('API is running...');
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
