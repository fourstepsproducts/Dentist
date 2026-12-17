/**
 * Oasis Dental - Access Permissions Configuration & Validation
 */

const AVAILABLE_PERMISSIONS = [
  'Dashboard',
  'Staff Management',
  'Doctor Management',
  'Lab Management',
  'Financial Reports',
  'Patient Records',
  'Appointments',
  'Clinical Visits',
  'Treatment Records',
  'Document Upload',
  'Inventory',
  'Profile'
];

const PERMISSION_METADATA = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Clinic overview, metrics, and KPI analytics',
    category: 'General'
  },
  {
    id: 'staff_management',
    name: 'Staff Management',
    description: 'Manage clinic staff, accounts, and permission allocations',
    category: 'Administration'
  },
  {
    id: 'doctor_management',
    name: 'Doctor Management',
    description: 'Manage doctor profiles, specializations, and schedules',
    category: 'Administration'
  },
  {
    id: 'lab_management',
    name: 'Lab Management',
    description: 'Manage dental laboratory cases, tests, and tracking',
    category: 'Clinical'
  },
  {
    id: 'financial_reports',
    name: 'Financial Reports',
    description: 'Access billing, revenue reports, invoices, and summaries',
    category: 'Financial'
  },
  {
    id: 'patient_records',
    name: 'Patient Records',
    description: 'Search, create, and manage full patient profiles and histories',
    category: 'Clinical'
  },
  {
    id: 'appointments',
    name: 'Appointments',
    description: 'Book, manage, and track patient appointments and live queue',
    category: 'Front Desk'
  },
  {
    id: 'clinical_visits',
    name: 'Clinical Visits',
    description: 'Record symptoms, chief complaints, and clinical diagnoses',
    category: 'Clinical'
  },
  {
    id: 'treatment_records',
    name: 'Treatment Records',
    description: 'Manage dental procedures, completed treatments, and chart logs',
    category: 'Clinical'
  },
  {
    id: 'document_upload',
    name: 'Document Upload',
    description: 'Upload and organize dental scans, X-rays, and patient documents',
    category: 'Clinical'
  },
  {
    id: 'inventory',
    name: 'Inventory',
    description: 'Manage dental supplies, consumables, and stock orders',
    category: 'Inventory'
  },
  {
    id: 'profile',
    name: 'Profile',
    description: 'Manage user account details and credentials',
    category: 'General'
  }
];

const ROLE_DEFAULT_PERMISSIONS = {
  admin: [...AVAILABLE_PERMISSIONS],
  doctor: [
    'Dashboard',
    'Patient Records',
    'Appointments',
    'Clinical Visits',
    'Treatment Records',
    'Document Upload',
    'Profile'
  ],
  receptionist: [
    'Dashboard',
    'Patient Records',
    'Appointments',
    'Clinical Visits',
    'Treatment Records',
    'Document Upload',
    'Profile'
  ],
  nurse: [
    'Dashboard',
    'Patient Records',
    'Appointments',
    'Clinical Visits',
    'Treatment Records',
    'Profile'
  ],
  'lab staff': [
    'Dashboard',
    'Lab Management',
    'Document Upload',
    'Profile'
  ],
  'lab technician': [
    'Dashboard',
    'Lab Management',
    'Document Upload',
    'Profile'
  ],
  accountant: [
    'Dashboard',
    'Financial Reports',
    'Profile'
  ],
  pharmacist: [
    'Dashboard',
    'Inventory',
    'Profile'
  ],
  'admin staff': [
    'Dashboard',
    'Staff Management',
    'Doctor Management',
    'Lab Management',
    'Financial Reports',
    'Profile'
  ],
  cleaner: [
    'Profile'
  ],
  security: [
    'Profile'
  ],
  inventory: [
    'Dashboard',
    'Inventory',
    'Profile'
  ]
};

/**
 * Normalizes permission string to match canonical casing
 */
const normalizePermission = (perm) => {
  if (!perm || typeof perm !== 'string') return null;
  const trimmed = perm.trim().toLowerCase();
  
  // Try exact or case-insensitive match against AVAILABLE_PERMISSIONS
  const match = AVAILABLE_PERMISSIONS.find(
    p => p.toLowerCase() === trimmed || p.toLowerCase().replace(/\s+/g, '_') === trimmed
  );
  return match || null;
};

/**
 * Retrieve default permissions for a given role
 */
const getRoleDefaultPermissions = (roleName) => {
  if (!roleName || typeof roleName !== 'string') {
    return ['Dashboard', 'Profile'];
  }
  const normalized = roleName.trim().toLowerCase();
  return ROLE_DEFAULT_PERMISSIONS[normalized] || ['Dashboard', 'Profile'];
};

/**
 * Validates an array of permissions, returning only valid unique canonical names
 */
const sanitizePermissions = (permissions) => {
  if (!Array.isArray(permissions)) return [];
  const validSet = new Set();
  for (const p of permissions) {
    const normalized = normalizePermission(p);
    if (normalized) {
      validSet.add(normalized);
    }
  }
  return Array.from(validSet);
};

module.exports = {
  AVAILABLE_PERMISSIONS,
  PERMISSION_METADATA,
  ROLE_DEFAULT_PERMISSIONS,
  normalizePermission,
  getRoleDefaultPermissions,
  sanitizePermissions
};
