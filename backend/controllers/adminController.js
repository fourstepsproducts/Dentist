const bcrypt = require('bcryptjs');
const User = require('../models/User');
// generateEmployeeId now uses an atomic MongoDB counter (Counters collection)
// — no race conditions, IDs never reuse, deletions never affect future IDs
const { generateEmployeeId } = require('../utils/generateId');

const { sanitizePermissions, getRoleDefaultPermissions } = require('../utils/permissions');

// --- STAFF OPERATIONS ---

// @desc    Get all staff
// @route   GET /api/admin/staff
// @access  Private/Admin
const getStaff = async (req, res) => {
  try {
    const staff = await User.find({ role: { $ne: 'admin' }, isExternalDoctor: { $ne: true } }).sort({ createdAt: -1 }).select('-password');
    res.json(staff);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Create a new staff
// @route   POST /api/admin/staff
// @access  Private/Admin
const createStaff = async (req, res) => {
  try {
    const { name, email, password, role, phone, department, status, monthlySalary, permissions } = req.body;

    if (!name || !email || !password || !role || monthlySalary === undefined) {
      return res.status(400).json({ message: 'Please add all required fields including Monthly Salary' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // Determine permissions: admin-provided or role defaults
    let resolvedPermissions = Array.isArray(permissions) 
      ? sanitizePermissions(permissions)
      : getRoleDefaultPermissions(role);

    // Security check: non-admins cannot grant permissions they do not possess
    if (req.user && req.user.role && req.user.role.toLowerCase() !== 'admin') {
      const callerPerms = (req.user.permissions || []).map(p => p.toLowerCase());
      for (const p of resolvedPermissions) {
        if (!callerPerms.includes(p.toLowerCase())) {
          return res.status(403).json({ message: `Cannot grant permission '${p}' which you do not possess` });
        }
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let finalEmployeeId;
    let user;
    let retries = 3;

    while (retries > 0) {
      try {
        finalEmployeeId = await generateEmployeeId(role);
        user = await User.create({
          name,
          email,
          password: hashedPassword,
          role,
          phone: phone || '-',
          department: department || 'General',
          status: status || 'Active',
          employeeId: finalEmployeeId,
          isActive: status === 'Active' ? true : false,
          isExternalDoctor: false,
          monthlySalary: Number(monthlySalary),
          permissions: resolvedPermissions
        });
        break; // Break on success
      } catch (err) {
        if (err.code === 11000 && err.keyPattern && err.keyPattern.employeeId) {
          retries--;
          if (retries === 0) throw new Error('Could not generate unique Employee ID');
        } else {
          throw err;
        }
      }
    }

    if (user) {
      res.status(201).json({
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        monthlySalary: user.monthlySalary,
        permissions: user.permissions
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Error creating staff:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update staff
// @route   PUT /api/admin/staff/:id
// @access  Private/Admin
const updateStaff = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    const { name, email, password, role, phone, department, status, monthlySalary, permissions } = req.body;
    
    // Check email uniqueness if email changed
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) return res.status(400).json({ message: 'Email already in use' });
    }

    let updatedData = { 
      name, 
      email, 
      role, 
      isActive: status === 'Active' ? true : false,
      phone,
      department,
      status,
      monthlySalary: monthlySalary !== undefined ? Number(monthlySalary) : undefined
    };

    // If permissions are explicitly provided
    if (permissions !== undefined) {
      if (!Array.isArray(permissions)) {
        return res.status(400).json({ message: 'Permissions must be an array' });
      }

      // Security check: users cannot grant themselves additional permissions
      if (req.user && req.user._id && req.user._id.toString() === req.params.id && req.user.role.toLowerCase() !== 'admin') {
        return res.status(403).json({ message: 'Users cannot modify their own permissions' });
      }

      // Security check: non-admins cannot grant permissions they do not possess
      if (req.user && req.user.role && req.user.role.toLowerCase() !== 'admin') {
        const callerPerms = (req.user.permissions || []).map(p => p.toLowerCase());
        for (const p of permissions) {
          if (!callerPerms.includes(p.toLowerCase())) {
            return res.status(403).json({ message: `Cannot grant permission '${p}' which you do not possess` });
          }
        }
      }

      updatedData.permissions = sanitizePermissions(permissions);
    }

    Object.keys(updatedData).forEach(key => updatedData[key] === undefined && delete updatedData[key]);

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updatedData.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updatedData,
      { new: true }
    ).select('-password');

    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating staff:', error);
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update staff permissions only
// @route   PUT /api/admin/staff/:id/permissions
// @access  Private/Admin or Staff Management
const updateStaffPermissions = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    const { permissions } = req.body;
    if (!Array.isArray(permissions)) {
      return res.status(400).json({ message: 'Permissions must be an array' });
    }

    // Security check: users cannot grant themselves additional permissions
    if (req.user && req.user._id && req.user._id.toString() === req.params.id && req.user.role.toLowerCase() !== 'admin') {
      return res.status(403).json({ message: 'Users cannot modify their own permissions' });
    }

    // Security check: non-admins cannot grant permissions they do not possess
    if (req.user && req.user.role && req.user.role.toLowerCase() !== 'admin') {
      const callerPerms = (req.user.permissions || []).map(p => p.toLowerCase());
      for (const p of permissions) {
        if (!callerPerms.includes(p.toLowerCase())) {
          return res.status(403).json({ message: `Cannot grant permission '${p}' which you do not possess` });
        }
      }
    }

    const sanitized = sanitizePermissions(permissions);
    user.permissions = sanitized;
    await user.save();

    res.json({
      _id: user._id,
      name: user.name,
      role: user.role,
      employeeId: user.employeeId,
      permissions: user.permissions
    });
  } catch (error) {
    console.error('Error updating permissions:', error);
    res.status(500).json({ message: 'Server Error updating permissions' });
  }
};


// @desc    Delete staff
// @route   DELETE /api/admin/staff/:id
// @access  Private/Admin
const deleteStaff = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'Staff not found' });
    }

    await user.deleteOne();
    res.json({ id: req.params.id, message: 'Staff removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};


// --- DOCTOR OPERATIONS ---

// @desc    Get all doctors
// @route   GET /api/admin/doctors
// @access  Private/Admin
const getDoctors = async (req, res) => {
  try {
    const doctors = await User.find({ isExternalDoctor: true }).sort({ createdAt: -1 }).select('-password');
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Create a new doctor
// @route   POST /api/admin/doctors
// @access  Private/Admin
const createDoctor = async (req, res) => {
  try {
    const { name, email, password, role, phone, specialization, qualification, experience, consultationFee, status } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Please add all required fields including Specialist Role' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let finalEmployeeId;
    let user;
    let retries = 3;

    while (retries > 0) {
      try {
        finalEmployeeId = await generateEmployeeId(role);
        user = await User.create({
          name,
          email,
          password: hashedPassword,
          role,
          department: 'Clinical', // Auto assigned
          phone: phone || '-',
          status: status || 'Active',
          employeeId: finalEmployeeId,
          isActive: status === 'Active' ? true : false,
          isExternalDoctor: true,
          specialization: specialization || role,
          qualification,
          experience,
          consultationFee
        });
        break; // Break on success
      } catch (err) {
        if (err.code === 11000 && err.keyPattern && err.keyPattern.employeeId) {
          retries--;
          if (retries === 0) throw new Error('Could not generate unique Employee ID');
        } else {
          throw err;
        }
      }
    }

    if (user) {
      res.status(201).json({
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Update doctor
// @route   PUT /api/admin/doctors/:id
// @access  Private/Admin
const updateDoctor = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    const { name, email, password, role, phone, specialization, qualification, experience, consultationFee, status } = req.body;
    
    // Check email uniqueness if email changed
    if (email && email !== user.email) {
      const emailExists = await User.findOne({ email });
      if (emailExists) return res.status(400).json({ message: 'Email already in use' });
    }

    let updatedData = { 
      name, 
      email, 
      role,
      isActive: status === 'Active' ? true : false,
      phone,
      status,
      specialization,
      qualification,
      experience,
      consultationFee
    };

    Object.keys(updatedData).forEach(key => updatedData[key] === undefined && delete updatedData[key]);

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updatedData.password = await bcrypt.hash(password, salt);
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.params.id,
      updatedData,
      { new: true }
    ).select('-password');

    res.json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};

// @desc    Delete doctor
// @route   DELETE /api/admin/doctors/:id
// @access  Private/Admin
const deleteDoctor = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'Doctor not found' });
    }

    await user.deleteOne();
    res.json({ id: req.params.id, message: 'Doctor removed' });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};


// --- DASHBOARD COUNTS ---

// @desc    Get counts for dashboard
// @route   GET /api/admin/dashboard/counts
// @access  Private/Admin
const getDashboardCounts = async (req, res) => {
  try {
    const totalDoctors = await User.countDocuments({ isExternalDoctor: true });
    const totalStaff = await User.countDocuments({ role: { $ne: 'admin' }, isExternalDoctor: { $ne: true } });
    
    res.json({
      totalDoctors,
      totalStaff
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
};


// --- FINANCIAL REPORTS ---

// @desc    Get financial reports overview
// @route   GET /api/admin/financial-reports
// @access  Private (Financial Reports permission or Admin)
const getFinancialReports = async (req, res) => {
  try {
    res.json({
      summaryCards: [
        { title: 'Total Revenue', value: '$124,500', trend: '+14%', up: true },
        { title: "Today's Revenue", value: '$2,850', trend: '+5%', up: true },
        { title: 'Pending Payments', value: '$12,400', trend: '-2%', up: false },
        { title: 'Total Discounts', value: '$4,200', trend: '+1%', up: true },
      ],
      invoices: [
        { id: 'INV-001', patient: 'Alice Smith', treatment: 'Root Canal', doctor: 'Dr. Michael Chen', cost: '$800', discount: '$50', paid: '$750', due: '$0', status: 'Paid', date: 'Oct 12, 2026' },
        { id: 'INV-002', patient: 'Bob Johnson', treatment: 'Dental Implants', doctor: 'Dr. Sarah Wilson', cost: '$3,200', discount: '$200', paid: '$1,500', due: '$1,500', status: 'Partial', date: 'Oct 11, 2026' },
        { id: 'INV-003', patient: 'Charlie Brown', treatment: 'Teeth Whitening', doctor: 'Dr. James Anderson', cost: '$250', discount: '$0', paid: '$0', due: '$250', status: 'Unpaid', date: 'Oct 10, 2026' },
      ]
    });
  } catch (error) {
    res.status(500).json({ message: 'Server Error fetching financial reports' });
  }
};

module.exports = {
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
};

