const express = require('express');
const router = express.Router();
const { getAppointments, createAppointment, updateAppointmentStatus } = require('../controllers/appointmentController');
const { protect, requirePermission } = require('../middleware/authMiddleware');

// Protect all appointment routes with Appointments permission or admin
router.use(protect);
router.use(requirePermission('Appointments'));


router.route('/')
  .get(getAppointments)
  .post(createAppointment);

router.put('/:id/status', updateAppointmentStatus);

module.exports = router;
