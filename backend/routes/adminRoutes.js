const express = require('express');
const router = express.Router();
const {
  getStaff,
  createStaff,
  updateStaff,
  updateStaffPermissions,
  deleteStaff,
  getDoctors,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  getDashboardCounts,
  getFinancialReports
} = require('../controllers/adminController');
const { protect, requirePermission } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Staff Routes (Admin or 'Staff Management' permission)
router.route('/staff')
  .get(requirePermission('Staff Management'), getStaff)
  .post(requirePermission('Staff Management'), createStaff);

router.route('/staff/:id')
  .put(requirePermission('Staff Management'), updateStaff)
  .delete(requirePermission('Staff Management'), deleteStaff);

router.route('/staff/:id/permissions')
  .put(requirePermission('Staff Management'), updateStaffPermissions);

// Doctor Routes (Admin or 'Doctor Management' permission)
router.route('/doctors')
  .get(requirePermission('Doctor Management'), getDoctors)
  .post(requirePermission('Doctor Management'), createDoctor);

router.route('/doctors/:id')
  .put(requirePermission('Doctor Management'), updateDoctor)
  .delete(requirePermission('Doctor Management'), deleteDoctor);

// Dashboard Routes (Admin or 'Dashboard' permission)
router.get('/dashboard/counts', requirePermission('Dashboard'), getDashboardCounts);

// Financial Reports Route (Admin or 'Financial Reports' permission)
router.get('/financial-reports', requirePermission('Financial Reports'), getFinancialReports);

module.exports = router;

