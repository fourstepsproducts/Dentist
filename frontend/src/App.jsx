import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import Unauthorized from './pages/Unauthorized';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout';

// Admin Pages
import ClinicalUsers from './pages/admin/ClinicalUsers';
import InventoryUsers from './pages/admin/InventoryUsers';
import StaffManagement from './pages/admin/StaffManagement';
import DoctorManagement from './pages/admin/DoctorManagement';
import LabManagement from './pages/admin/LabManagement';
import FinancialReports from './pages/admin/FinancialReports';

// Clinic Portal Pages
import DynamicDashboard from './pages/clinic/pages/DynamicDashboard';
import PatientRecords from './pages/clinic/pages/PatientRecords';
import DiagnosisTreatment from './pages/clinic/pages/DiagnosisTreatment';
import TreatmentRecords from './pages/clinic/pages/TreatmentRecords';
import Appointments from './pages/clinic/pages/Appointments';
import PatientQueue from './pages/clinic/pages/PatientQueue';
import Documents from './pages/clinic/pages/Documents';
import Profile from './pages/clinic/pages/Profile';
import Settings from './pages/clinic/pages/Settings';

// Inventory Panel Pages & Context
import { InventoryProvider } from './context/InventoryContext';
import InventoryDashboard from './pages/inventory/pages/Dashboard';
import AddProduct from './pages/inventory/pages/AddProduct';
import ItemManagement from './pages/inventory/pages/ItemManagement';
import MaterialSupply from './pages/inventory/pages/MaterialSupply';
import StockManagement from './pages/inventory/pages/StockManagement';
import StockInHand from './pages/inventory/pages/StockInHand';
import MaterialRequirements from './pages/inventory/pages/MaterialRequirements';
import InventoryLabManagement from './pages/inventory/pages/LabManagement';
import MaterialInventory from './pages/inventory/pages/MaterialInventory';
import Suppliers from './pages/inventory/pages/Suppliers';
import PurchaseOrders from './pages/inventory/pages/PurchaseOrders';
import GoodsReceived from './pages/inventory/pages/GoodsReceived';
import Reports from './pages/inventory/pages/Reports';
import SummaryDashboard from './pages/inventory/pages/SummaryDashboard';
import SupplierPayments from './pages/inventory/pages/SupplierPayments';
import DuePayments from './pages/inventory/pages/DuePayments';
import Notifications from './pages/inventory/pages/Notifications';
import InventorySettings from './pages/inventory/pages/Settings';

import { Toaster } from 'react-hot-toast';

function App() {
  return (
    <>
      <Toaster position="top-right" />
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/unauthorized" element={<Unauthorized />} />

      {/* Authenticated Routes with Global Layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          
          {/* Management / Admin Routes with granular permissions */}
          <Route path="/admin/dashboard" element={<ProtectedRoute requiredSection="management" />}>
            <Route index element={<AdminDashboard />} />
          </Route>
          <Route path="/admin/clinical-users" element={<ProtectedRoute requiredSection="management" requiredPermission="Staff Management" />}>
            <Route index element={<ClinicalUsers />} />
          </Route>
          <Route path="/admin/inventory-users" element={<ProtectedRoute requiredSection="management" requiredPermission="Staff Management" />}>
            <Route index element={<InventoryUsers />} />
          </Route>
          <Route path="/admin/staff" element={<ProtectedRoute requiredSection="management" requiredPermission="Staff Management" />}>
            <Route index element={<StaffManagement />} />
          </Route>
          <Route path="/admin/doctors" element={<ProtectedRoute requiredSection="management" requiredPermission="Doctor Management" />}>
            <Route index element={<DoctorManagement />} />
          </Route>
          <Route path="/admin/labs" element={<ProtectedRoute requiredSection="management" requiredPermission="Lab Management" />}>
            <Route index element={<LabManagement />} />
          </Route>
          <Route path="/admin/financial-reports" element={<ProtectedRoute requiredSection="management" requiredPermission="Financial Reports" />}>
            <Route index element={<FinancialReports />} />
          </Route>

          {/* Clinic Portal Routes with granular permissions */}
          <Route path="/clinic" element={<Navigate to="/clinic/dashboard" replace />} />
          <Route path="/clinic/dashboard" element={<ProtectedRoute requiredSection="clinic" />}>
            <Route index element={<DynamicDashboard />} />
          </Route>
          <Route path="/clinic/patient-records" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Patient Records" />}>
            <Route index element={<PatientRecords />} />
          </Route>
          <Route path="/clinic/patients" element={<Navigate to="/clinic/patient-records" replace />} />
          <Route path="/clinic/chief-complaint" element={<Navigate to="/clinic/appointments" replace />} />
          <Route path="/clinic/diagnosis-treatment" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Clinical Visits" />}>
            <Route index element={<DiagnosisTreatment />} />
          </Route>
          <Route path="/clinic/visits" element={<Navigate to="/clinic/diagnosis-treatment" replace />} />
          <Route path="/clinic/clinical-visits" element={<Navigate to="/clinic/diagnosis-treatment" replace />} />
          <Route path="/clinic/treatment-records" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Treatment Records" />}>
            <Route index element={<TreatmentRecords />} />
          </Route>
          <Route path="/clinic/treatments" element={<Navigate to="/clinic/treatment-records" replace />} />
          <Route path="/clinic/appointments" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Appointments" />}>
            <Route index element={<Appointments />} />
          </Route>
          <Route path="/clinic/queue" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Appointments" />}>
            <Route index element={<PatientQueue />} />
          </Route>
          <Route path="/clinic/documents" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Document Upload" />}>
            <Route index element={<Documents />} />
          </Route>
          <Route path="/clinic/profile" element={<ProtectedRoute requiredSection="clinic" requiredPermission="Profile" />}>
            <Route index element={<Profile />} />
          </Route>
          <Route path="/clinic/settings" element={<ProtectedRoute requiredSection="clinic" />}>
            <Route index element={<Settings />} />
          </Route>

          {/* Inventory Routes */}
          <Route element={<ProtectedRoute requiredSection="inventory" />}>
            <Route element={
              <InventoryProvider>
                <Outlet />
              </InventoryProvider>
            }>
              <Route path="/inventory" element={<Navigate to="/inventory/dashboard" replace />} />
              <Route path="/inventory/dashboard" element={<InventoryDashboard />} />
              <Route path="/inventory/add-products" element={<AddProduct />} />
              <Route path="/inventory/items" element={<Navigate to="/inventory/add-products" replace />} />
              <Route path="/inventory/material-supply" element={<MaterialSupply />} />
              <Route path="/inventory/stock" element={<StockManagement />} />
              <Route path="/inventory/stock-in-hand" element={<StockInHand />} />
              <Route path="/inventory/requirements" element={<MaterialRequirements />} />
              <Route path="/inventory/labs" element={<InventoryLabManagement />} />
              <Route path="/inventory/material-inventory" element={<MaterialInventory />} />
              <Route path="/inventory/suppliers" element={<Suppliers />} />
              <Route path="/inventory/purchase-orders" element={<PurchaseOrders />} />
              <Route path="/inventory/goods-received" element={<GoodsReceived />} />
              <Route path="/inventory/reports" element={<Reports />} />
              <Route path="/inventory/summary" element={<SummaryDashboard />} />
              <Route path="/inventory/payments" element={<SupplierPayments />} />
              <Route path="/inventory/due-payments" element={<DuePayments />} />
              <Route path="/inventory/notifications" element={<Notifications />} />
              <Route path="/inventory/settings" element={<InventorySettings />} />
            </Route>
          </Route>


        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
    </>
  );
}

export default App;
