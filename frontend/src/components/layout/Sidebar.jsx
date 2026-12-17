import React, { useContext } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { 
  Home, Users, Package, Settings, Stethoscope, Activity, 
  LayoutDashboard, FileText, ClipboardList, Calendar, 
  UploadCloud, User, Bell, Archive, Layers, ShoppingBag, 
  FileCheck, Truck, Beaker, DollarSign, CreditCard, HelpCircle, BarChart2
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { AuthContext } from '../../context/AuthContext';
import { 
  hasManagementAccess, 
  hasClinicAccess, 
  hasInventoryAccess 
} from '../../utils/permissions';

/**
 * Route-aware matching logic:
 * - /clinic/appointments and /clinic/queue map to Appointments
 * - /clinic/diagnosis-treatment and /clinic/clinical-visits map to Clinical Visits
 * - /inventory/add-products and /inventory/items map to Add Products
 * - Supports nested routes without accidental partial prefix collisions
 */
const isRouteActive = (linkPath, currentPath) => {
  if (!currentPath || !linkPath) return false;

  // Exact match
  if (currentPath === linkPath) return true;

  // 1. Appointments workflow mapping:
  if (linkPath === '/clinic/appointments') {
    if (currentPath === '/clinic/queue' || currentPath.startsWith('/clinic/queue')) {
      return true;
    }
  }

  // 2. Clinical Visits mapping:
  if (linkPath === '/clinic/diagnosis-treatment') {
    if (
      currentPath === '/clinic/clinical-visits' || 
      currentPath.startsWith('/clinic/clinical-visits') || 
      currentPath === '/clinic/visits' || 
      currentPath.startsWith('/clinic/visits') || 
      currentPath.startsWith('/clinic/diagnosis-treatment')
    ) {
      return true;
    }
  }

  // 3. Patient Records mapping:
  if (linkPath === '/clinic/patient-records') {
    if (
      currentPath === '/clinic/patients' || 
      currentPath.startsWith('/clinic/patients')
    ) {
      return true;
    }
  }

  // 4. Treatment Records mapping:
  if (linkPath === '/clinic/treatment-records') {
    if (
      currentPath === '/clinic/treatments' || 
      currentPath.startsWith('/clinic/treatments')
    ) {
      return true;
    }
  }

  // 5. Add Products mapping for Inventory
  if (linkPath === '/inventory/add-products') {
    if (currentPath === '/inventory/items' || currentPath.startsWith('/inventory/items')) {
      return true;
    }
  }

  // 4. Nested route matching (e.g., /clinic/patient-records/123 -> /clinic/patient-records)
  if (currentPath.startsWith(`${linkPath}/`)) {
    return true;
  }

  return false;
};

const Sidebar = ({ role, closeSidebar }) => {
  const location = useLocation();
  const { user, hasPermission } = useContext(AuthContext);

  const userRole = (role || user?.role || '').toLowerCase();
  const isAdmin = userRole === 'admin';

  const managementNavItems = [
    { name: 'Staff Management', path: '/admin/staff', icon: Users, perm: 'Staff Management' },
    { name: 'Doctor Management', path: '/admin/doctors', icon: Stethoscope, perm: 'Doctor Management' },
    { name: 'Lab Management', path: '/admin/labs', icon: Package, perm: 'Lab Management' },
    { name: 'Financial Reports', path: '/admin/financial-reports', icon: Activity, perm: 'Financial Reports' },
  ];

  const clinicNavItems = [
    { name: 'Patient Records', path: '/clinic/patient-records', icon: Users, perm: 'Patient Records' },
    { name: 'Appointments', path: '/clinic/appointments', icon: Calendar, perm: 'Appointments' },
    { name: 'Clinical Visits', path: '/clinic/diagnosis-treatment', icon: Stethoscope, perm: 'Clinical Visits' },
    { name: 'Treatment Records', path: '/clinic/treatment-records', icon: ClipboardList, perm: 'Treatment Records' },
    { name: 'Document Upload', path: '/clinic/documents', icon: UploadCloud, perm: 'Document Upload' },
    { name: 'Profile', path: '/clinic/profile', icon: User, perm: 'Profile' },
  ];

  const inventoryNavItems = [
    { name: 'Add Products', path: '/inventory/add-products', icon: Package, perm: 'Inventory' },
  ];

  // Determine authorized sections based on user permissions
  const canAccessManagement = hasManagementAccess(user);
  const canAccessClinic = hasClinicAccess(user);
  const canAccessInventory = hasInventoryAccess(user);

  const sections = [];

  // 1. Management Section
  if (canAccessManagement) {
    const permittedManagementPages = isAdmin
      ? managementNavItems
      : managementNavItems.filter(item => hasPermission(item.perm));

    sections.push({
      id: 'management',
      title: 'Management',
      items: [
        { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
        ...permittedManagementPages
      ]
    });
  }

  // 2. Clinic Section
  if (canAccessClinic) {
    const permittedClinicPages = isAdmin
      ? clinicNavItems
      : clinicNavItems.filter(item => hasPermission(item.perm));

    sections.push({
      id: 'clinic',
      title: 'Clinic',
      items: [
        { name: 'Dashboard', path: '/clinic/dashboard', icon: LayoutDashboard },
        ...permittedClinicPages
      ]
    });
  }

  // 3. Inventory Section
  if (canAccessInventory) {
    const permittedInventoryPages = isAdmin || hasPermission('Inventory')
      ? inventoryNavItems
      : inventoryNavItems.filter(item => hasPermission(item.perm));

    sections.push({
      id: 'inventory',
      title: 'Inventory',
      items: [
        { name: 'Dashboard', path: '/inventory/dashboard', icon: LayoutDashboard },
        ...permittedInventoryPages
      ]
    });
  }

  const renderNavItem = (link) => {
    const isActive = isRouteActive(link.path, location.pathname);

    return (
      <NavLink
        key={`${link.path}-${link.name}`}
        to={link.path}
        onClick={closeSidebar}
        className={cn(
          'group flex items-center px-3.5 py-2.5 text-sm rounded-xl transition-all duration-150 select-none',
          isActive
            ? 'bg-blue-50 text-blue-600 font-semibold shadow-2xs'
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
        )}
      >
        <link.icon
          className={cn(
            "w-5 h-5 mr-3 shrink-0 transition-colors",
            isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"
          )}
        />
        <span className="truncate">{link.name}</span>
      </NavLink>
    );
  };

  return (
    <div className="flex flex-col w-64 bg-surface border-r border-border h-full shrink-0">
      <div className="h-16 flex items-center px-6 border-b border-border shrink-0">
        <Stethoscope className="w-6 h-6 text-primary mr-2" />
        <span className="font-bold text-lg text-textPrimary tracking-tight">Oasis Dental</span>
      </div>
      <nav className="flex-1 px-4 py-6 overflow-y-auto space-y-4">
        {sections.map((section, idx) => (
          <div key={section.id} className={idx > 0 ? "pt-4 border-t border-slate-100" : ""}>
            <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              {section.title}
            </span>
            <div className="space-y-1">
              {section.items.map(renderNavItem)}
            </div>
          </div>
        ))}
      </nav>
    </div>
  );
};

export { Sidebar };
export default Sidebar;
