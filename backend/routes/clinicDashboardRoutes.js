const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/clinicDashboardController');
const { protect, requirePermission } = require('../middleware/authMiddleware');

// All clinic dashboard routes require authentication and Dashboard permission or admin
router.use(protect);
router.use(requirePermission('Dashboard'));

router.route('/stats').get(getDashboardStats);


module.exports = router;
