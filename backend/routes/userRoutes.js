const express = require('express');
const router = express.Router();
const {
  createUser,
  getAllStaff,
  getUsersByRole,
  updateUser,
  deleteUser,
} = require('../controllers/userController');
const { protect, requirePermission } = require('../middleware/authMiddleware');

// All routes here are protected and require 'admin' or 'Staff Management' permission
router.use(protect);
router.use(requirePermission('Staff Management'));


router.post('/', createUser);
router.get('/staff', getAllStaff);
router.get('/:role', getUsersByRole);
router.put('/:id', updateUser);
router.delete('/:id', deleteUser);

module.exports = router;
