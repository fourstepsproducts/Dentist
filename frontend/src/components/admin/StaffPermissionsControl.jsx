import React from 'react';
import { 
  AVAILABLE_PERMISSIONS, 
  getRoleDefaultPermissions 
} from '../../utils/permissions';
import { RotateCcw, CheckSquare, Square, Shield } from 'lucide-react';
import { Badge } from '../ui/Badge';

const CATEGORY_COLORS = {
  General: 'bg-slate-100 text-slate-700 border-slate-200',
  Administration: 'bg-purple-50 text-purple-700 border-purple-200',
  Clinical: 'bg-blue-50 text-blue-700 border-blue-200',
  'Front Desk': 'bg-amber-50 text-amber-700 border-amber-200',
  Financial: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Inventory: 'bg-indigo-50 text-indigo-700 border-indigo-200',
};

const StaffPermissionsControl = ({
  selectedPermissions = [],
  onChange,
  role = '',
  disabled = false,
}) => {
  const togglePermission = (name) => {
    if (disabled) return;
    if (selectedPermissions.includes(name)) {
      onChange(selectedPermissions.filter((p) => p !== name));
    } else {
      onChange([...selectedPermissions, name]);
    }
  };

  const handleSelectAll = () => {
    if (disabled) return;
    onChange(AVAILABLE_PERMISSIONS.map((p) => p.name));
  };

  const handleDeselectAll = () => {
    if (disabled) return;
    onChange([]);
  };

  const handleResetToDefaults = () => {
    if (disabled || !role) return;
    const defaults = getRoleDefaultPermissions(role);
    onChange(defaults);
  };

  return (
    <div className="space-y-3">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
        <div className="flex items-center gap-1.5 text-xs text-slate-600">
          <Shield size={14} className="text-blue-600 shrink-0" />
          <span>
            <strong className="text-slate-900 font-semibold">{selectedPermissions.length}</strong> of{' '}
            {AVAILABLE_PERMISSIONS.length} sections granted
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {role && (
            <button
              type="button"
              onClick={handleResetToDefaults}
              disabled={disabled}
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-900 transition-colors disabled:opacity-50"
              title={`Reset to default permissions for ${role}`}
            >
              <RotateCcw size={12} />
              Reset Defaults
            </button>
          )}

          <button
            type="button"
            onClick={handleSelectAll}
            disabled={disabled}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50/70 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors disabled:opacity-50"
          >
            <CheckSquare size={12} />
            Select All
          </button>

          <button
            type="button"
            onClick={handleDeselectAll}
            disabled={disabled}
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-500 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-slate-700 transition-colors disabled:opacity-50"
          >
            <Square size={12} />
            Clear
          </button>
        </div>
      </div>

      {/* Permissions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
        {AVAILABLE_PERMISSIONS.map((perm) => {
          const isSelected = selectedPermissions.includes(perm.name);
          const Icon = perm.icon;
          const badgeClass = CATEGORY_COLORS[perm.category] || 'bg-slate-100 text-slate-700 border-slate-200';

          return (
            <div
              key={perm.id}
              onClick={() => togglePermission(perm.name)}
              className={`
                group relative flex items-start gap-3 p-3 rounded-xl border text-left transition-all select-none cursor-pointer
                ${isSelected 
                  ? 'bg-blue-50/40 border-blue-300 ring-1 ring-blue-500/20 shadow-xs' 
                  : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                }
                ${disabled ? 'opacity-60 cursor-not-allowed' : ''}
              `}
            >
              <div className="pt-0.5 shrink-0">
                <input
                  type="checkbox"
                  id={`perm-${perm.id}`}
                  checked={isSelected}
                  onChange={() => {}} // Handled by parent div
                  disabled={disabled}
                  className="w-4 h-4 rounded text-blue-600 border-slate-300 focus:ring-blue-500 cursor-pointer pointer-events-none"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Icon size={14} className={`shrink-0 ${isSelected ? 'text-blue-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                    <span className={`text-xs font-semibold truncate ${isSelected ? 'text-blue-950 font-bold' : 'text-slate-800'}`}>
                      {perm.name}
                    </span>
                  </div>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full border font-medium shrink-0 ${badgeClass}`}>
                    {perm.category}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug line-clamp-2">
                  {perm.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StaffPermissionsControl;
