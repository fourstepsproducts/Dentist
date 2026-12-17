import React, { useState, useEffect } from 'react';
import api from '../../api';
import { Plus, Search, Filter, Edit2, Trash2, Eye, EyeOff, DollarSign, ShieldCheck, ChevronDown, ChevronUp } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Select';
import { SearchableSelect } from '../../components/ui/SearchableSelect';
import { Modal } from '../../components/ui/Modal';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { Card } from '../../components/ui/Card';
import { showToast } from '../../utils/toast';
import StaffPermissionsControl from '../../components/admin/StaffPermissionsControl';
import PermissionsModal from '../../components/admin/PermissionsModal';
import { getRoleDefaultPermissions } from '../../utils/permissions';

const StaffManagement = () => {
  const [staffList, setStaffList] = useState([]);
  const [roles, setRoles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isNewRoleModalOpen, setIsNewRoleModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSavingStaff, setIsSavingStaff] = useState(false);

  // Access Permissions State
  const [permissions, setPermissions] = useState([]);
  const [isPermissionsExpanded, setIsPermissionsExpanded] = useState(false);
  const [permissionsModal, setPermissionsModal] = useState({ isOpen: false, staff: null });

  const [newRoleData, setNewRoleData] = useState({ name: '', description: '' });
  const [isSavingRole, setIsSavingRole] = useState(false);

  const [deleteConfirm, setDeleteConfirm] = useState({ isOpen: false, staffId: null, staffName: '' });
  const [isDeleting, setIsDeleting] = useState(false);

  const defaultFormData = {
    name: '',
    email: '',
    role: '',
    monthlySalary: '',
    password: '',
    confirmPassword: ''
  };

  const [formData, setFormData] = useState(defaultFormData);

  const fetchStaff = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const token = localStorage.getItem('token');
      const res = await api.get('/admin/staff', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setStaffList(res.data);
    } catch (err) {
      console.error(err);
      setError('Unable to load staff');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await api.get('/roles', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setRoles(res.data);
    } catch (err) {
      console.error('Failed to fetch roles', err);
    }
  };

  useEffect(() => {
    fetchStaff();
    fetchRoles();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleRoleChange = (selectedRole) => {
    setFormData(prev => ({ ...prev, role: selectedRole }));
    // Automatically load newly selected role's default permissions
    const defaults = getRoleDefaultPermissions(selectedRole);
    setPermissions(defaults);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setFormData(defaultFormData);
    setPermissions([]);
    setIsPermissionsExpanded(false);
    setShowPassword(false);
    setShowConfirmPassword(false);
    setIsSavingStaff(false);
  };

  const handleEditStaff = (staff) => {
    setEditingId(staff._id);
    setFormData({
      name: staff.name,
      email: staff.email,
      role: staff.role,
      monthlySalary: staff.monthlySalary || '',
      password: '',
      confirmPassword: ''
    });
    // Load employee's current permissions or fall back to role defaults
    if (Array.isArray(staff.permissions) && staff.permissions.length > 0) {
      setPermissions(staff.permissions);
    } else {
      setPermissions(getRoleDefaultPermissions(staff.role));
    }
    setIsPermissionsExpanded(false);
    setIsModalOpen(true);
  };

  const handleOpenPermissionsModal = (staff) => {
    setPermissionsModal({
      isOpen: true,
      staff
    });
  };

  const handleSaveStaff = async (e) => {
    e.preventDefault();
    if (formData.password || formData.confirmPassword || !editingId) {
      if (formData.password !== formData.confirmPassword) {
        showToast.warning('Passwords do not match!');
        return;
      }
    }

    try {
      setIsSavingStaff(true);
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };
      
      const payload = {
        name: formData.name || 'New Employee',
        email: formData.email,
        role: formData.role,
        department: 'Administration',
        status: 'Active',
        monthlySalary: Number(formData.monthlySalary),
        permissions: permissions
      };
      
      if (formData.password) {
        payload.password = formData.password;
      }

      if (editingId) {
        await api.put(`/admin/staff/${editingId}`, payload, config);
        showToast.success('Staff member updated successfully.');
      } else {
        await api.post('/admin/staff', payload, config);
        showToast.success('Staff member created successfully.');
      }
      
      closeModal();
      fetchStaff();
    } catch (err) {
      console.error(err);
      showToast.error(err.response?.data?.message || 'Error saving staff member.');
    } finally {
      setIsSavingStaff(false);
    }
  };


  const handleDeleteStaff = (staff) => {
    setDeleteConfirm({ isOpen: true, staffId: staff._id || staff.id, staffName: staff.name });
  };

  const executeDeleteStaff = async () => {
    setIsDeleting(true);
    try {
      const token = localStorage.getItem('token');
      await api.delete(`/admin/staff/${deleteConfirm.staffId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      showToast.success('Staff member deleted successfully.');
      setDeleteConfirm({ isOpen: false, staffId: null, staffName: '' });
      fetchStaff();
    } catch (err) {
      console.error(err);
      showToast.error(err.response?.data?.message || 'Error deleting staff member.');
    } finally {
      setIsDeleting(false);
    }
  };
  
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Staff Management</h1>
          <p className="text-slate-500 text-sm mt-1">Manage all clinic employees, roles, and access.</p>
        </div>
        <Button onClick={() => setIsModalOpen(true)} className="w-full sm:w-auto shrink-0 justify-center">
          <Plus size={18} className="mr-2" />
          Add New Staff
        </Button>
      </div>

      <Card>
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row gap-4 items-stretch md:items-center justify-between bg-slate-50/50 rounded-t-xl">
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input placeholder="Search staff..." className="pl-10 bg-white w-full" />
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
            <Select 
              className="w-full md:w-[140px]" 
              options={[{label: 'All Roles', value: 'all'}, ...roles.map(r => ({label: r.name, value: r.name}))]} 
            />
            <Select 
              className="w-full md:w-[140px]" 
              options={[{label: 'All Status', value: 'all'}, {label: 'Active', value: 'active'}, {label: 'Inactive', value: 'inactive'}]} 
            />
            <Button variant="outline" size="icon" className="shrink-0 hidden sm:flex"><Filter size={18} /></Button>
            <Button variant="outline" className="w-full sm:hidden py-2.5 justify-center"><Filter size={18} className="mr-2" /> Filter</Button>
          </div>
        </div>
        
        <div className="p-6 bg-slate-50/30">
          {isLoading ? (
            <div className="p-8 text-center text-slate-500">Loading staff...</div>
          ) : error ? (
            <div className="p-8 text-center text-red-500">{error}</div>
          ) : staffList.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              No staff members found.
              <br />
              Click "Add New Staff" to create your first employee.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {staffList.map((staff) => (
                <div key={staff._id || staff.id} className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between min-w-0">
                  <div>
                    <div className="absolute top-4 right-4 flex gap-1 z-10">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleOpenPermissionsModal(staff)} 
                        title="Manage Permissions"
                        className="text-slate-400 hover:text-blue-600 hover:bg-blue-50 h-8 w-8 bg-white/80 backdrop-blur-sm shadow-sm border border-slate-100"
                      >
                        <ShieldCheck size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleEditStaff(staff)} className="text-slate-400 hover:text-blue-600 h-8 w-8 bg-white/80 backdrop-blur-sm shadow-sm border border-slate-100">
                        <Edit2 size={14} />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDeleteStaff(staff)} className="text-slate-400 hover:text-red-600 hover:bg-red-50 h-8 w-8 bg-white/80 backdrop-blur-sm shadow-sm border border-slate-100">
                        <Trash2 size={14} />
                      </Button>
                    </div>
                    <div className="flex justify-between items-start mb-4 pr-24 min-w-0">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-lg shrink-0">
                          {staff.name?.charAt(0) || 'U'}
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-bold text-slate-900 break-words leading-tight" title={staff.name}>{staff.name}</h3>
                          <p className="text-xs text-blue-600 font-medium truncate">{staff.role}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-3 mb-1 min-w-0">
                      <div className="flex justify-between items-center gap-2 text-sm">
                        <span className="text-slate-500 shrink-0">Employee ID</span>
                        <span className="font-semibold text-slate-900 truncate" title={staff.employeeId}>{staff.employeeId || '-'}</span>
                      </div>
                      <div className="flex justify-between items-start gap-2 text-sm min-w-0">
                        <span className="text-slate-500 shrink-0">Email</span>
                        <span className="font-semibold text-slate-900 break-all text-right" title={staff.email}>{staff.email}</span>
                      </div>
                      <div className="flex justify-between items-center gap-2 text-sm">
                        <span className="text-slate-500 shrink-0">Department</span>
                        <span className="font-semibold text-slate-900 truncate">{staff.department || 'Administration'}</span>
                      </div>
                      {staff.monthlySalary !== undefined && (
                        <div className="flex justify-between items-center gap-2 text-sm">
                          <span className="text-slate-500 shrink-0">Monthly Salary</span>
                          <span className="font-semibold text-emerald-600 shrink-0">
                            {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(staff.monthlySalary)}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center gap-2 text-sm">
                        <span className="text-slate-500 shrink-0">Role</span>
                        <span className="font-semibold text-slate-900 truncate" title={staff.role}>{staff.role || '-'}</span>
                      </div>
                    </div>

                    {/* Permissions Action Row */}
                    <div className="pt-3 mt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <ShieldCheck size={14} className="text-blue-600 shrink-0" />
                        <span>
                          <strong className="text-slate-800 font-semibold">
                            {Array.isArray(staff.permissions) ? staff.permissions.length : 0}
                          </strong>{' '}
                          Permissions
                        </span>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleOpenPermissionsModal(staff)}
                        className="h-7 text-xs font-semibold text-blue-600 border-blue-200 hover:bg-blue-50 px-2.5"
                      >
                        Permissions
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Card>

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={deleteConfirm.isOpen}
        onClose={() => setDeleteConfirm({ isOpen: false, staffId: null, staffName: '' })}
        onConfirm={executeDeleteStaff}
        title="Delete Staff Member"
        description={`Are you sure you want to delete "${deleteConfirm.staffName}"? This action cannot be undone.`}
        confirmText="Delete"
        isLoading={isDeleting}
      />

      {/* Main Staff Form Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingId ? "Edit Staff" : "Add New Staff"} maxWidth="max-w-xl">
        <form className="space-y-6" onSubmit={handleSaveStaff}>
          <div className="flex flex-col space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Full Name</label>
              <Input 
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter full name" 
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Email Address</label>
              <Input 
                type="email" 
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="email@clinic.com" 
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Role</label>
              <SearchableSelect
                value={formData.role}
                onChange={handleRoleChange}
                placeholder="Select Role"
                searchPlaceholder="Search roles..."
                options={roles.map(r => ({ label: r.name, value: r.name }))}
                onCreateNew={() => setIsNewRoleModalOpen(true)}
              />
              {!formData.role && <input type="text" required className="hidden" />}
            </div>

            {/* Expandable Section: Configure Access Permissions */}
            <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
              <button
                type="button"
                onClick={() => setIsPermissionsExpanded(!isPermissionsExpanded)}
                className="w-full px-4 py-3 flex items-center justify-between text-left bg-slate-50 hover:bg-slate-100/80 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck size={18} className="text-blue-600 shrink-0" />
                  <span className="text-sm font-semibold text-slate-800">
                    Configure Access Permissions
                  </span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    {permissions.length} Selected
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <span className="text-xs text-slate-400 font-normal hidden sm:inline">
                    {isPermissionsExpanded ? 'Collapse' : 'Customize'}
                  </span>
                  {isPermissionsExpanded ? (
                    <ChevronUp size={18} />
                  ) : (
                    <ChevronDown size={18} />
                  )}
                </div>
              </button>

              {isPermissionsExpanded && (
                <div className="p-4 border-t border-slate-200 bg-white space-y-2">
                  <p className="text-xs text-slate-500 mb-2">
                    Permissions determine which sections of the application this staff member can access. Changing the role resets these to role defaults.
                  </p>
                  <StaffPermissionsControl
                    selectedPermissions={permissions}
                    onChange={setPermissions}
                    role={formData.role}
                    disabled={isSavingStaff}
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Monthly Salary</label>
              <Input 
                type="number"
                name="monthlySalary"
                value={formData.monthlySalary}
                onChange={handleChange}
                placeholder="5000"
                icon={DollarSign}
                min="0"
                required
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                {editingId ? "New Temporary Password (Optional)" : "Temporary Password"}
              </label>
              <div className="relative">
                <Input 
                  type={showPassword ? "text" : "password"} 
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••" 
                  className="pr-10" 
                  required={!editingId}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">Confirm Password</label>
              <div className="relative">
                <Input 
                  type={showConfirmPassword ? "text" : "password"} 
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••" 
                  className="pr-10" 
                  required={!editingId}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors focus:outline-none"
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button variant="ghost" onClick={(e) => { e.preventDefault(); closeModal(); }} disabled={isSavingStaff}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSavingStaff}>
              {isSavingStaff ? "Saving..." : (editingId ? "Save Changes" : "Save Staff Member")}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Dedicated Permissions Modal for Existing Staff */}
      <PermissionsModal
        isOpen={permissionsModal.isOpen}
        onClose={() => setPermissionsModal({ isOpen: false, staff: null })}
        staff={permissionsModal.staff}
        onPermissionsUpdated={() => {
          fetchStaff();
        }}
      />


      {/* Dynamic "+ Create New Role" Sub-Modal */}
      <Modal 
        isOpen={isNewRoleModalOpen} 
        onClose={() => {
          setIsNewRoleModalOpen(false);
          setNewRoleData({ name: '', description: '' });
        }} 
        title="Create New Role" 
        maxWidth="max-w-sm"
      >
        <form 
          className="space-y-4" 
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newRoleData.name) return;
            try {
              setIsSavingRole(true);
              const token = localStorage.getItem('token');
              const res = await api.post('/roles', newRoleData, {
                headers: { Authorization: `Bearer ${token}` }
              });
              // Refresh roles
              await fetchRoles();
              // Select the newly created role
              setFormData(prev => ({ ...prev, role: res.data.name }));
              // Close sub-modal
              setIsNewRoleModalOpen(false);
              setNewRoleData({ name: '', description: '' });
            } catch (err) {
              console.error(err);
              showToast.error(err.response?.data?.message || 'Error creating role.');
            } finally {
              setIsSavingRole(false);
            }
          }}
        >
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Role Name</label>
              <Input
                name="name"
                value={newRoleData.name}
                onChange={(e) => setNewRoleData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="e.g. Accountant"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Description (Optional)</label>
              <Input
                name="description"
                value={newRoleData.description}
                onChange={(e) => setNewRoleData(prev => ({ ...prev, description: e.target.value }))}
                placeholder="Brief role description..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button 
              variant="ghost" 
              onClick={(e) => {
                e.preventDefault();
                setIsNewRoleModalOpen(false);
                setNewRoleData({ name: '', description: '' });
              }}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSavingRole}>
              {isSavingRole ? 'Saving...' : 'Save Role'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default StaffManagement;
