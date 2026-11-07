import React from 'react';
import './EmployeeProfileDrawer.css';
import { Employee } from '../../types';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import {
  X,
  User,
  Users,
  Crown,
  Mail,
  Calendar,
  Layers,
  Building,
  Plus,
  Edit2,
  ArrowRightLeft,
  Trash2,
  Eye,
  EyeOff,
  ChevronRight,
} from 'lucide-react';

interface EmployeeProfileDrawerProps {
  employee: Employee | null;
  onClose: () => void;
  onSelectEmployeeById: (id: string) => void;
  onOpenAddModal: (manager: Employee) => void;
  onOpenEditModal: (emp: Employee) => void;
  onOpenTransferModal: (emp: Employee) => void;
  onOpenDeleteModal: (emp: Employee) => void;
  isFocused: boolean;
  onToggleFocus: (id: string) => void;
}

export const EmployeeProfileDrawer: React.FC<EmployeeProfileDrawerProps> = ({
  employee,
  onClose,
  onSelectEmployeeById,
  onOpenAddModal,
  onOpenEditModal,
  onOpenTransferModal,
  onOpenDeleteModal,
  isFocused,
  onToggleFocus,
}) => {
  if (!employee) return null;

  const canDelete = !employee.isRoot;
  const canTransfer = !employee.isRoot;

  return (
    <div className="profile-drawer-overlay" onClick={onClose}>
      <aside className="profile-drawer-container" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-header-left">
            <div className={`drawer-avatar ${employee.isRoot ? 'root' : employee.isManager ? 'manager' : 'leaf'}`}>
              {employee.isRoot ? <Crown size={18} /> : employee.isManager ? <Users size={18} /> : <User size={18} />}
            </div>
            <div className="drawer-title-group">
              <h3 className="drawer-name">{employee.name}</h3>
              <div className="drawer-tags">
                <span className="drawer-id-badge">{employee.id}</span>
                {employee.isRoot ? (
                  <Badge variant="amber" size="sm">Root Executive</Badge>
                ) : employee.isManager ? (
                  <Badge variant="purple" size="sm">Manager</Badge>
                ) : (
                  <Badge variant="neutral" size="sm">Individual Contributor</Badge>
                )}
              </div>
            </div>
          </div>

          <button className="drawer-close-btn" onClick={onClose} aria-label="Close drawer">
            <X size={18} />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="drawer-body">
          {/* Action Row */}
          <div className="drawer-quick-actions">
            <button
              className={`drawer-action-pill ${isFocused ? 'active' : ''}`}
              onClick={() => onToggleFocus(employee.id)}
              title={isFocused ? 'Exit focus mode' : 'Focus only on this employee & subordinates'}
            >
              {isFocused ? <EyeOff size={14} /> : <Eye size={14} />}
              <span>{isFocused ? 'Exit Focus' : 'Focus Subtree'}</span>
            </button>

            <button
              className="drawer-action-pill"
              onClick={() => onOpenAddModal(employee)}
              title="Add a new direct report under this employee"
            >
              <Plus size={14} />
              <span>Add Report</span>
            </button>

            <button
              className="drawer-action-pill"
              onClick={() => onOpenEditModal(employee)}
              title="Edit employee details"
            >
              <Edit2 size={14} />
              <span>Edit</span>
            </button>
          </div>

          {/* Details Section */}
          <div className="drawer-section">
            <h4 className="section-title">Professional Information</h4>
            <div className="drawer-info-grid">
              <div className="info-item">
                <span className="info-label">Designation</span>
                <span className="info-value primary">{employee.designation}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Department</span>
                <span className="info-value">
                  <Building size={13} className="info-icon" />
                  {employee.department}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Email Address</span>
                <span className="info-value">
                  <Mail size={13} className="info-icon" />
                  {employee.email || '—'}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Joining Date</span>
                <span className="info-value">
                  <Calendar size={13} className="info-icon" />
                  {employee.joiningDate || '—'}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Hierarchy Level</span>
                <span className="info-value">
                  <Layers size={13} className="info-icon" />
                  Level {employee.depth} (depth from root)
                </span>
              </div>
            </div>
          </div>

          {/* Reporting Chain: Manager */}
          <div className="drawer-section">
            <h4 className="section-title">Reports To</h4>
            {employee.managerId ? (
              <div
                className="manager-card-link"
                onClick={() => onSelectEmployeeById(employee.managerId!)}
                title="Click to view manager profile"
              >
                <div className="manager-info">
                  <span className="manager-name">{employee.managerName || employee.managerId}</span>
                  <span className="manager-id">{employee.managerId}</span>
                </div>
                <ChevronRight size={16} className="manager-arrow" />
              </div>
            ) : (
              <div className="no-manager-banner">
                <span>Top of the Organization (No reporting manager)</span>
              </div>
            )}
          </div>

          {/* Subordinates: Direct Reports */}
          <div className="drawer-section">
            <div className="section-header-flex">
              <h4 className="section-title">Direct Reports</h4>
              <span className="reports-counter">
                {employee.directReports ? employee.directReports.length : 0}
              </span>
            </div>

            {employee.directReports && employee.directReports.length > 0 ? (
              <ul className="reports-list">
                {employee.directReports.map((report) => (
                  <li
                    key={report.id}
                    className="report-item"
                    onClick={() => onSelectEmployeeById(report.id)}
                    title={`Click to view ${report.name}`}
                  >
                    <div className="report-info">
                      <span className="report-name">{report.name}</span>
                      <span className="report-role">{report.designation}</span>
                    </div>
                    <span className="report-id">{report.id}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="empty-reports-banner">
                <span>No direct reports (Leaf Node)</span>
              </div>
            )}
          </div>

          {/* Destructive / Structural Operations */}
          <div className="drawer-section danger-boundary">
            <h4 className="section-title">Organization Structure Actions</h4>
            <div className="structural-actions-list">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ArrowRightLeft size={14} />}
                onClick={() => onOpenTransferModal(employee)}
                disabled={!canTransfer}
                title={!canTransfer ? 'Root employee cannot be transferred' : 'Transfer to a new manager'}
              >
                Transfer Subtree
              </Button>

              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 size={14} />}
                onClick={() => onOpenDeleteModal(employee)}
                disabled={!canDelete}
                title={
                  employee.isRoot
                    ? 'Root employee cannot be deleted'
                    : employee.isManager
                    ? 'Delete manager (choose Subtree Cascade or Senior Report Promotion)'
                    : 'Delete leaf employee'
                }
              >
                Delete Employee
              </Button>
            </div>
            {employee.isRoot && (
              <p className="restriction-notice">
                * The root executive (CEO) is permanently protected from deletion.
              </p>
            )}
            {employee.isManager && (
              <p className="restriction-notice">
                * Deleting a manager opens succession options: Subtree Cascade or Senior Promotion.
              </p>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};

