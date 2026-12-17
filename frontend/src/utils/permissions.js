/**
 * Oasis Dental - Frontend Access Permissions Definition & Helpers
 */
import { 
  Home, 
  Users, 
  Stethoscope, 
  Package, 
  Activity, 
  Calendar, 
  ClipboardList, 
  UploadCloud, 
  User, 
  Layers, 
  LayoutDashboard 
} from 'lucide-react';

export const AVAILABLE_PERMISSIONS = [
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Overview metrics, clinical charts, and daily operations summary',
    category: 'General',
    route: '/clinic/dashboard',
    icon: LayoutDashboard,
  },
  {
    id: 'staff_management',
    name: 'Staff Management',
    description: 'Manage clinic employees, credentials, and access permissions',
    category: 'Administration',
    route: '/admin/staff',
    icon: Users,
  },
  {
    id: 'doctor_management',
    name: 'Doctor Management',
    description: 'Manage doctor profiles, specializations, and availability',
    category: 'Administration',
    route: '/admin/doctors',
    icon: Stethoscope,
  },
  {
    id: 'lab_management',
    name: 'Lab Management',
    description: 'Track external dental lab orders, samples, and restorations',
    category: 'Clinical',
    route: '/admin/labs',
    icon: Package,
  },
  {
    id: 'financial_reports',
    name: 'Financial Reports',
    description: 'View clinic revenues, payments, pending balances, and statements',
    category: 'Financial',
    route: '/admin/financial-reports',
    icon: Activity,
  },
  {
    id: 'patient_records',
    name: 'Patient Records',
    description: 'Search, register, and manage patient files and medical histories',
    category: 'Clinical',
    route: '/clinic/patient-records',
    icon: Users,
  },
  {
    id: 'appointments',
    name: 'Appointments',
    description: 'Schedule, reschedule, and manage patient appointments and queue',
    category: 'Front Desk',
    route: '/clinic/appointments',
    icon: Calendar,
  },
  {
    id: 'clinical_visits',
    name: 'Clinical Visits',
    description: 'Record symptoms, chief complaints, and clinical diagnoses',
    category: 'Clinical',
    route: '/clinic/diagnosis-treatment',
    icon: Stethoscope,
  },
  {
    id: 'treatment_records',
    name: 'Treatment Records',
    description: 'Document procedures, completed dental treatments, and plan charts',
    category: 'Clinical',
    route: '/clinic/treatment-records',
    icon: ClipboardList,
  },
  {
    id: 'document_upload',
    name: 'Document Upload',
    description: 'Upload and manage dental scans, X-rays, and patient consent forms',
    category: 'Clinical',
    route: '/clinic/documents',
    icon: UploadCloud,
  },
  {
    id: 'inventory',
    name: 'Inventory',
    description: 'Access dental supplies, stock management, and purchase orders',
    category: 'Inventory',
    route: '/inventory/dashboard',
    icon: Layers,
  },
  {
    id: 'profile',
    name: 'Profile',
    description: 'View and update personal profile and account credentials',
    category: 'General',
    route: '/clinic/profile',
    icon: User,
  },
];

export const ROLE_DEFAULT_PERMISSIONS = {
  admin: AVAILABLE_PERMISSIONS.map(p => p.name),
  doctor: [
    'Dashboard',
    'Patient Records',
    'Appointments',
    'Clinical Visits',
    'Treatment Records',
    'Document Upload',
    'Profile',
  ],
  receptionist: [
    'Dashboard',
    'Patient Records',
    'Appointments',
    'Clinical Visits',
    'Treatment Records',
    'Document Upload',
    'Profile',
  ],
  nurse: [
    'Dashboard',
    'Patient Records',
    'Appointments',
    'Clinical Visits',
    'Treatment Records',
    'Profile',
  ],
  'lab staff': [
    'Dashboard',
    'Lab Management',
    'Document Upload',
    'Profile',
  ],
  'lab technician': [
    'Dashboard',
    'Lab Management',
    'Document Upload',
    'Profile',
  ],
  accountant: [
    'Dashboard',
    'Financial Reports',
    'Profile',
  ],
  pharmacist: [
    'Dashboard',
    'Inventory',
    'Profile',
  ],
  'admin staff': [
    'Dashboard',
    'Staff Management',
    'Doctor Management',
    'Lab Management',
    'Financial Reports',
    'Profile',
  ],
  cleaner: [
    'Profile',
  ],
  security: [
    'Profile',
  ],
  inventory: [
    'Dashboard',
    'Inventory',
    'Profile',
  ],
};

/**
 * Returns default permissions for a given role name
 */
export const getRoleDefaultPermissions = (roleName) => {
  if (!roleName || typeof roleName !== 'string') {
    return ['Dashboard', 'Profile'];
  }
  const normalized = roleName.trim().toLowerCase();
  return ROLE_DEFAULT_PERMISSIONS[normalized] || ['Dashboard', 'Profile'];
};

/**
 * Normalizes permission string
 */
export const normalizePermission = (perm) => {
  if (!perm || typeof perm !== 'string') return null;
  const trimmed = perm.trim().toLowerCase();
  const match = AVAILABLE_PERMISSIONS.find(
    p => p.name.toLowerCase() === trimmed || p.id === trimmed
  );
  return match ? match.name : null;
};

export const MANAGEMENT_PERMISSIONS = [
  'Staff Management',
  'Doctor Management',
  'Lab Management',
  'Financial Reports',
];

export const CLINIC_SPECIFIC_PERMISSIONS = [
  'Patient Records',
  'Appointments',
  'Clinical Visits',
  'Treatment Records',
  'Document Upload',
];

export const INVENTORY_PERMISSIONS = [
  'Inventory',
];

/**
 * Checks if a user has access to the Management section
 */
export const hasManagementAccess = (user) => {
  if (!user) return false;
  const role = (user.role || '').toLowerCase();
  if (role === 'admin') return true;

  const userPerms = (user.permissions && user.permissions.length > 0)
    ? user.permissions
    : getRoleDefaultPermissions(user.role);

  const normalized = (userPerms || []).map(p => p.toLowerCase().trim());
  return MANAGEMENT_PERMISSIONS.some(p => normalized.includes(p.toLowerCase()));
};

/**
 * Checks if a user has access to the Clinic section
 */
export const hasClinicAccess = (user) => {
  if (!user) return false;
  const role = (user.role || '').toLowerCase();
  if (role === 'admin') return true;

  const userPerms = (user.permissions && user.permissions.length > 0)
    ? user.permissions
    : getRoleDefaultPermissions(user.role);

  const normalized = (userPerms || []).map(p => p.toLowerCase().trim());

  const clinicRoles = ['doctor', 'receptionist', 'nurse'];
  if (clinicRoles.includes(role)) return true;

  return CLINIC_SPECIFIC_PERMISSIONS.some(p => normalized.includes(p.toLowerCase()));
};

/**
 * Checks if a user has access to the Inventory section
 */
export const hasInventoryAccess = (user) => {
  if (!user) return false;
  const role = (user.role || '').toLowerCase();
  if (role === 'admin' || role === 'inventory') return true;

  const userPerms = (user.permissions && user.permissions.length > 0)
    ? user.permissions
    : getRoleDefaultPermissions(user.role);

  const normalized = (userPerms || []).map(p => p.toLowerCase().trim());
  return normalized.includes('inventory');
};

/**
 * Computes the landing dashboard based on the user's authorized sections
 */
export const getDefaultDashboard = (user) => {
  if (!user) return '/login';
  const role = (user.role || '').toLowerCase();

  if (role === 'admin') return '/admin/dashboard';

  const canClinic = hasClinicAccess(user);
  const canManagement = hasManagementAccess(user);
  const canInventory = hasInventoryAccess(user);

  // If management only (e.g. accountant, admin staff without clinic permissions)
  if (canManagement && !canClinic && !canInventory) {
    return '/admin/dashboard';
  }

  // Clinic workers or workers with clinic access
  if (canClinic) {
    return '/clinic/dashboard';
  }

  // Inventory-only workers
  if (canInventory) {
    return '/inventory/dashboard';
  }

  if (canManagement) {
    return '/admin/dashboard';
  }

  return '/clinic/dashboard';
};

