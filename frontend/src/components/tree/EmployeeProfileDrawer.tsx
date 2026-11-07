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
  ShieldCheck,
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
      <aside
        className="profile-drawer-container"
        onClick={(e) => e.stopPropagation()}
        aria-label={`Profile details for ${employee.name}`}
      >
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-header-left">
            <div className={`drawer-avatar ${employee.isRoot ? 'root' : employee.isManager ? 'manager' : 'leaf'}`}>
              {employee.isRoot ? <Crown size={18} /> : employee.isManager ? <Users size={18} /> : <User size={18} />}
            </div>
            <div className="drawer-title-group">
              <h3 className="drawer-name" title={employee.name}>{employee.name}</h3>
              <div className="drawer-tags">
                <span className="drawer-id-badge">{employee.id}</span>
                {employee.isRoot ? (
                  <Badge variant="amber" size="sm">Root Executive</Badge>
                ) : employee.isManager ? (
                  <Badge variant="primary" size="sm">Manager</Badge>
                ) : (
                  <Badge variant="neutral" size="sm">Individual Contributor</Badge>
                )}
              </div>
            </div>
          </div>

          <button
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close profile drawer"
            title="Close sidebar (ESC)"
          >
            <X size={16} />
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="drawer-body">
          {/* Quick Actions Bar */}
          <div className="drawer-quick-actions">
            <button
              className={`drawer-action-pill ${isFocused ? 'active' : ''}`}
              onClick={() => onToggleFocus(employee.id)}
              title={isFocused ? 'Exit focus mode (Show full organization)' : 'Focus only on this employee & subordinates'}
            >
              {isFocused ? <EyeOff size={13} /> : <Eye size={13} />}
              <span>{isFocused ? 'Exit Focus' : 'Focus Subtree'}</span>
            </button>

            <button
              className="drawer-action-pill"
              onClick={() => onOpenAddModal(employee)}
              title={`Add a new direct report under ${employee.name}`}
            >
              <Plus size={13} />
              <span>Add Report</span>
            </button>

            <button
              className="drawer-action-pill"
              onClick={() => onOpenEditModal(employee)}
              title="Edit employee details"
            >
              <Edit2 size={13} />
              <span>Edit Details</span>
            </button>
          </div>

          {/* Professional Information Section */}
          <div className="drawer-section">
            <div className="drawer-section-header">
              <h4 className="drawer-section-title">Professional Information</h4>
            </div>
            <div className="drawer-info-grid">
              <div className="drawer-info-row">
                <span className="info-label">Designation</span>
                <span className="info-value highlight">{employee.designation}</span>
              </div>
              <div className="drawer-info-row">
                <span className="info-label">Department</span>
                <span className="info-value">
                  <Building size={13} className="info-icon" />
                  {employee.department}
                </span>
              </div>
              <div className="drawer-info-row">
                <span className="info-label">Email Address</span>
                <span className="info-value mono" title={employee.email}>
                  <Mail size={13} className="info-icon" />
                  {employee.email || '—'}
                </span>
              </div>
              <div className="drawer-info-row">
                <span className="info-label">Joining Date</span>
                <span className="info-value">
                  <Calendar size={13} className="info-icon" />
                  {employee.joiningDate || '—'}
                </span>
              </div>
              <div className="drawer-info-row">
                <span className="info-label">Hierarchy Level</span>
                <span className="info-value">
                  <Layers size={13} className="info-icon" />
                  Level {employee.depth} {employee.isRoot ? '(Root)' : `(depth from root)`}
                </span>
              </div>
            </div>
          </div>

          {/* Reporting Structure: Reports To */}
          <div className="drawer-section">
            <div className="drawer-section-header">
              <h4 className="drawer-section-title">Reports To</h4>
            </div>
            {employee.isRoot ? (
              <div className="root-reporting-banner">
                <div className="root-banner-icon-box">
                  <Crown size={15} />
                </div>
                <div className="root-banner-text">
                  <span className="root-banner-title">Top of Organization Hierarchy</span>
                  <span className="root-banner-desc">Reports to Board of Directors · Root Executive</span>
                </div>
              </div>
            ) : employee.managerId ? (
              <div
                className="manager-card-link"
                onClick={() => onSelectEmployeeById(employee.managerId!)}
                title={`Click to select manager ${employee.managerName || employee.managerId}`}
                role="button"
                tabIndex={0}
              >
                <div className="manager-card-avatar">
                  <Users size={14} />
                </div>
                <div className="manager-card-info">
                  <div className="manager-name-row">
                    <span className="manager-name">{employee.managerName || employee.managerId}</span>
                    <span className="manager-id-pill">{employee.managerId}</span>
                  </div>
                  <span className="manager-role">Reporting Manager</span>
                </div>
                <ChevronRight size={15} className="manager-arrow" />
              </div>
            ) : (
              <div className="empty-reports-banner">
                <span>No reporting manager recorded</span>
              </div>
            )}
          </div>

          {/* Reporting Structure: Direct Reports */}
          <div className="drawer-section">
            <div className="drawer-section-header">
              <h4 className="drawer-section-title">Direct Reports</h4>
              <span className="reports-counter-badge">
                {employee.directReports ? employee.directReports.length : 0}
              </span>
            </div>

            {employee.directReports && employee.directReports.length > 0 ? (
              <div className="reports-list">
                {employee.directReports.map((report) => (
                  <div
                    key={report.id}
                    className="report-item-card"
                    onClick={() => onSelectEmployeeById(report.id)}
                    title={`Click to select and highlight ${report.name}`}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="report-item-avatar">
                      <User size={13} />
                    </div>
                    <div className="report-item-info">
                      <div className="report-item-top">
                        <span className="report-name">{report.name}</span>
                        <span className="report-id-pill">{report.id}</span>
                      </div>
                      <span className="report-role">{report.designation}</span>
                    </div>
                    <ChevronRight size={14} className="report-arrow" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-reports-banner">
                <User size={13} className="empty-reports-icon" />
                <span>Individual Contributor · No direct reports</span>
              </div>
            )}
          </div>

          {/* Organization Structure Actions */}
          <div className="drawer-section danger-boundary">
            <div className="drawer-section-header">
              <h4 className="drawer-section-title">Organization Structure Actions</h4>
            </div>
            <div className="structural-actions-list">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<ArrowRightLeft size={13} />}
                onClick={() => onOpenTransferModal(employee)}
                disabled={!canTransfer}
                title={!canTransfer ? 'Root employee cannot be transferred' : 'Transfer to a new manager'}
              >
                Transfer Subtree
              </Button>

              <Button
                variant="danger"
                size="sm"
                leftIcon={<Trash2 size={13} />}
                onClick={() => onOpenDeleteModal(employee)}
                disabled={!canDelete}
                title={
                  employee.isRoot
                    ? 'Root employee is permanently protected from deletion'
                    : employee.isManager
                    ? 'Delete manager (choose Subtree Cascade or Senior Report Promotion)'
                    : 'Delete leaf employee'
                }
              >
                Delete Employee
              </Button>
            </div>
            {employee.isRoot ? (
              <div className="restriction-notice protected">
                <ShieldCheck size={13} className="restriction-icon" />
                <span>The Root Executive (CEO) is permanently protected from deletion and transfer.</span>
              </div>
            ) : employee.isManager ? (
              <div className="restriction-notice">
                <span>* Deleting a manager opens succession options: Subtree Cascade or Senior Promotion.</span>
              </div>
            ) : null}
          </div>
        </div>
      </aside>
    </div>
  );
};
