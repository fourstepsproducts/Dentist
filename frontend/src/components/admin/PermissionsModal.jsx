import React, { useState, useEffect } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import StaffPermissionsControl from './StaffPermissionsControl';
import { ShieldCheck, User, Mail, Briefcase } from 'lucide-react';
import api from '../../api';
import { showToast } from '../../utils/toast';
import { getRoleDefaultPermissions } from '../../utils/permissions';

const PermissionsModal = ({
  isOpen,
  onClose,
  staff,
  onPermissionsUpdated,
}) => {
  const [permissions, setPermissions] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (staff && isOpen) {
      // Load current staff permissions or fallback to role defaults
      if (Array.isArray(staff.permissions) && staff.permissions.length > 0) {
        setPermissions(staff.permissions);
      } else {
        setPermissions(getRoleDefaultPermissions(staff.role));
      }
    }
  }, [staff, isOpen]);

  const handleSave = async (e) => {
    e.preventDefault();
    if (!staff) return;

    try {
      setIsSaving(true);
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: `Bearer ${token}` } };

      const res = await api.put(
        `/admin/staff/${staff._id || staff.id}/permissions`,
        { permissions },
        config
      );

      showToast.success(`Permissions updated for ${staff.name}`);
      if (onPermissionsUpdated) {
        onPermissionsUpdated(res.data);
      }
      onClose();
    } catch (err) {
      console.error(err);
      showToast.error(err.response?.data?.message || 'Failed to update permissions');
    } finally {
      setIsSaving(false);
    }
  };

  if (!staff) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Staff Access Permissions"
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSave} className="space-y-5">
        {/* Staff Profile Overview Card */}
        <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-base">
              {staff.name?.charAt(0) || 'U'}
            </div>
            <div>
              <h4 className="font-semibold text-slate-900 text-sm">{staff.name}</h4>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <Briefcase size={12} className="text-slate-400" />
                  {staff.role}
                </span>
                <span>•</span>
                <span className="font-mono text-slate-600">{staff.employeeId || 'ID: -'}</span>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-500 flex items-center gap-1">
            <Mail size={12} className="text-slate-400" />
            <span className="truncate max-w-[200px]">{staff.email}</span>
          </div>
        </div>

        {/* Permissions Controller */}
        <div>
          <label className="text-xs font-bold text-slate-600 uppercase tracking-wider block mb-2">
            Section Access Rights
          </label>
          <StaffPermissionsControl
            selectedPermissions={permissions}
            onChange={setPermissions}
            role={staff.role}
            disabled={isSaving}
          />
        </div>

        {/* Modal Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
          <Button
            variant="ghost"
            type="button"
            onClick={onClose}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
          >
            <ShieldCheck size={16} />
            {isSaving ? 'Saving Changes...' : 'Update Permissions'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default PermissionsModal;
