import React, { useState, useMemo } from 'react';
import './EmployeesPage.css';
import { useApp } from '../context/AppContext';
import { Employee } from '../types';
import { EmptyState } from '../components/ui/EmptyState';
import { EmployeeProfileDrawer } from '../components/tree/EmployeeProfileDrawer';
import { AddEmployeeModal } from '../components/tree/OrgModals/AddEmployeeModal';
import { EditEmployeeModal } from '../components/tree/OrgModals/EditEmployeeModal';
import { TransferEmployeeModal } from '../components/tree/OrgModals/TransferEmployeeModal';
import { DeleteEmployeeModal } from '../components/tree/OrgModals/DeleteEmployeeModal';
import {
  Users,
  Search,
  Plus,
  Crown,
  Filter,
  ArrowRightLeft,
  Edit2,
  Trash2,
  Sparkles,
  ChevronRight,
  X,
  ArrowUpDown,
  Calendar,
} from 'lucide-react';

type SortField = 'id' | 'name' | 'designation' | 'department' | 'joiningDate';

export const EmployeesPage: React.FC = () => {
  const { organization, refreshOrganization, setIsWelcomeOpen } = useApp();

  const [searchFilter, setSearchFilter] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | 'MANAGERS' | 'LEAVES'>('ALL');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  // Selected & Modal states
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalManager, setAddModalManager] = useState<Employee | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editModalEmployee, setEditModalEmployee] = useState<Employee | null>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferModalEmployee, setTransferModalEmployee] = useState<Employee | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteModalEmployee, setDeleteModalEmployee] = useState<Employee | null>(null);

  const employees: Employee[] = useMemo(() => organization?.employees || [], [organization]);

  // Unique departments for filter
  const departments = useMemo(() => {
    const set = new Set<string>();
    for (const emp of employees) {
      if (emp.department) set.add(emp.department);
    }
    return Array.from(set).sort();
  }, [employees]);

  // Initials generator
  const getInitials = (name: string): string => {
    const parts = name.replace(/^(Dr\.|Mr\.|Ms\.|Mrs\.|Prof\.)\s+/i, '').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '??';
    if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Filtered & Sorted employees
  const processedEmployees = useMemo(() => {
    const filtered = employees.filter((emp) => {
      // Search
      if (searchFilter.trim()) {
        const q = searchFilter.toLowerCase();
        const matchName = emp.name.toLowerCase().includes(q);
        const matchId = emp.id.toLowerCase().includes(q);
        const matchRole = emp.designation.toLowerCase().includes(q);
        const matchDept = emp.department.toLowerCase().includes(q);
        if (!matchName && !matchId && !matchRole && !matchDept) return false;
      }

      // Department
      if (departmentFilter !== 'ALL' && emp.department !== departmentFilter) {
        return false;
      }

      // Role
      if (roleFilter === 'MANAGERS' && !emp.isManager) return false;
      if (roleFilter === 'LEAVES' && !emp.isLeaf) return false;

      return true;
    });

    return filtered.sort((a, b) => {
      let valA = a[sortField] || '';
      let valB = b[sortField] || '';
      const cmp = valA.localeCompare(valB, undefined, { numeric: true });
      return sortAsc ? cmp : -cmp;
    });
  }, [employees, searchFilter, departmentFilter, roleFilter, sortField, sortAsc]);

  if (!organization || organization.empty || employees.length === 0) {
    return (
      <div className="empty-state-wrapper">
        <EmptyState
          icon={<Users size={32} />}
          badge="No Employees Available"
          badgeVariant="neutral"
          title="Employee Directory"
          description="Initialize a new rooted tree or load the sample tech startup hierarchy to manage and inspect employees."
          action={
            <button
              className="action-btn primary"
              onClick={() => setIsWelcomeOpen(true)}
            >
              <Sparkles size={14} />
              <span>Load Sample Org</span>
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="directory-page-wrapper">
      <div className="directory-container">
        {/* Page Header */}
        <div className="directory-header">
          <div className="directory-header-left">
            <h1 className="directory-title">Employee Directory</h1>
            <span className="directory-stats-badge tabular-nums">
              {processedEmployees.length} of {employees.length} employees
            </span>
          </div>

          <button
            className="action-btn primary"
            onClick={() => {
              setAddModalManager(null);
              setIsAddModalOpen(true);
            }}
          >
            <Plus size={14} />
            <span>Add Employee</span>
          </button>
        </div>

        {/* Directory Card (Toolbar + Table) */}
        <div className="directory-panel">
          {/* Filter Toolbar */}
          <div className="directory-toolbar">
            <div className="filter-search-field">
              <Search size={14} className="field-search-icon" />
              <input
                type="text"
                className="field-input"
                placeholder="Search by name, ID, designation, or department..."
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
              />
              {searchFilter && (
                <button
                  className="clear-search-btn"
                  onClick={() => setSearchFilter('')}
                  title="Clear filter"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="filter-controls-right">
              <div className="filter-select-wrapper">
                <Filter size={13} className="select-icon" />
                <select
                  className="select-input"
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                >
                  <option value="ALL">All Departments ({departments.length})</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>

              <div className="filter-select-wrapper">
                <select
                  className="select-input"
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as any)}
                >
                  <option value="ALL">All Roles</option>
                  <option value="MANAGERS">Managers Only</option>
                  <option value="LEAVES">Individual Contributors</option>
                </select>
              </div>
            </div>
          </div>

          {/* Directory Data Table */}
          <div className="directory-table-scroll">
            <table className="directory-table">
              <thead>
                <tr>
                  <th style={{ width: '95px' }} onClick={() => handleSort('id')} className="sortable-th">
                    <div className="th-content">
                      <span>ID</span>
                      <ArrowUpDown size={11} className="th-sort-icon" />
                    </div>
                  </th>
                  <th style={{ width: '230px' }} onClick={() => handleSort('name')} className="sortable-th">
                    <div className="th-content">
                      <span>Employee Name</span>
                      <ArrowUpDown size={11} className="th-sort-icon" />
                    </div>
                  </th>
                  <th onClick={() => handleSort('designation')} className="sortable-th">
                    <div className="th-content">
                      <span>Designation</span>
                      <ArrowUpDown size={11} className="th-sort-icon" />
                    </div>
                  </th>
                  <th style={{ width: '160px' }} onClick={() => handleSort('department')} className="sortable-th">
                    <div className="th-content">
                      <span>Department</span>
                      <ArrowUpDown size={11} className="th-sort-icon" />
                    </div>
                  </th>
                  <th style={{ width: '190px' }}>
                    <span>Reporting Manager</span>
                  </th>
                  <th style={{ width: '120px' }} onClick={() => handleSort('joiningDate')} className="sortable-th">
                    <div className="th-content">
                      <span>Joined</span>
                      <ArrowUpDown size={11} className="th-sort-icon" />
                    </div>
                  </th>
                  <th style={{ width: '110px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {processedEmployees.length > 0 ? (
                  processedEmployees.map((emp) => (
                    <tr
                      key={emp.id}
                      className="directory-row"
                      onClick={() => setSelectedEmployee(emp)}
                    >
                      {/* Employee ID */}
                      <td>
                        <span className="emp-id-badge font-mono">{emp.id}</span>
                      </td>

                      {/* Name with Initials Avatar */}
                      <td>
                        <div className="emp-cell">
                          <div className={`emp-avatar ${emp.isRoot ? 'root' : emp.isManager ? 'manager' : 'leaf'}`}>
                            {emp.isRoot ? (
                              <Crown size={12} className="avatar-crown" />
                            ) : (
                              <span className="avatar-initials">{getInitials(emp.name)}</span>
                            )}
                          </div>
                          <div className="emp-name-group">
                            <span className="emp-name">{emp.name}</span>
                            {emp.isRoot && <span className="emp-root-tag">ROOT</span>}
                          </div>
                        </div>
                      </td>

                      {/* Designation */}
                      <td>
                        <span className="emp-designation">{emp.designation}</span>
                      </td>

                      {/* Department */}
                      <td>
                        <span className="dept-pill">{emp.department}</span>
                      </td>

                      {/* Reporting Manager */}
                      <td>
                        {emp.managerName ? (
                          <div className="manager-cell">
                            <span className="manager-name">{emp.managerName}</span>
                            <span className="manager-id font-mono">[{emp.managerId}]</span>
                          </div>
                        ) : (
                          <span className="root-pill font-mono">ROOT EXECUTIVE</span>
                        )}
                      </td>

                      {/* Joining Date */}
                      <td>
                        <div className="date-cell">
                          <Calendar size={11} className="date-icon" />
                          <span className="emp-date tabular-nums">{emp.joiningDate || '—'}</span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                        <div className="row-actions">
                          <button
                            className="action-icon-btn edit"
                            onClick={() => {
                              setEditModalEmployee(emp);
                              setIsEditModalOpen(true);
                            }}
                            title="Edit employee"
                            aria-label="Edit employee"
                          >
                            <Edit2 size={12} />
                          </button>

                          <button
                            className="action-icon-btn transfer"
                            onClick={() => {
                              setTransferModalEmployee(emp);
                              setIsTransferModalOpen(true);
                            }}
                            disabled={emp.isRoot}
                            title={emp.isRoot ? 'Root cannot be transferred' : 'Transfer under another manager'}
                            aria-label="Transfer employee"
                          >
                            <ArrowRightLeft size={12} />
                          </button>

                          <button
                            className="action-icon-btn delete"
                            onClick={() => {
                              setDeleteModalEmployee(emp);
                              setIsDeleteModalOpen(true);
                            }}
                            disabled={emp.isRoot}
                            title={emp.isRoot ? 'Root cannot be deleted' : 'Delete employee'}
                            aria-label="Delete employee"
                          >
                            <Trash2 size={12} />
                          </button>

                          <button
                            className="action-icon-btn view"
                            onClick={() => setSelectedEmployee(emp)}
                            title="Inspect details"
                            aria-label="View details"
                          >
                            <ChevronRight size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="no-matches-cell">
                      No employees match your search criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Employee Inspector Drawer */}
        <EmployeeProfileDrawer
          employee={selectedEmployee}
          isFocused={false}
          onToggleFocus={() => {}}
          onClose={() => setSelectedEmployee(null)}
          onSelectEmployeeById={(id) => {
            const emp = employees.find((e) => e.id === id);
            if (emp) setSelectedEmployee(emp);
          }}
          onOpenAddModal={(mgr) => {
            setAddModalManager(mgr);
            setIsAddModalOpen(true);
          }}
          onOpenEditModal={(emp) => {
            setEditModalEmployee(emp);
            setIsEditModalOpen(true);
          }}
          onOpenTransferModal={(emp) => {
            setTransferModalEmployee(emp);
            setIsTransferModalOpen(true);
          }}
          onOpenDeleteModal={(emp) => {
            setDeleteModalEmployee(emp);
            setIsDeleteModalOpen(true);
          }}
        />

        {/* Modals */}
        <AddEmployeeModal
          isOpen={isAddModalOpen}
          onClose={() => {
            setIsAddModalOpen(false);
            setAddModalManager(null);
          }}
          preselectedManager={addModalManager}
          employees={employees}
          onEmployeeAdded={async () => {
            await refreshOrganization();
          }}
        />

        <EditEmployeeModal
          isOpen={isEditModalOpen}
          onClose={() => {
            setIsEditModalOpen(false);
            setEditModalEmployee(null);
          }}
          employee={editModalEmployee}
          onEmployeeUpdated={async () => {
            await refreshOrganization();
          }}
        />

        <TransferEmployeeModal
          isOpen={isTransferModalOpen}
          onClose={() => {
            setIsTransferModalOpen(false);
            setTransferModalEmployee(null);
          }}
          employee={transferModalEmployee}
          employees={employees}
          onEmployeeTransferred={async () => {
            await refreshOrganization();
          }}
        />

        <DeleteEmployeeModal
          isOpen={isDeleteModalOpen}
          onClose={() => {
            setIsDeleteModalOpen(false);
            setDeleteModalEmployee(null);
          }}
          employee={deleteModalEmployee}
          onEmployeeDeleted={async () => {
            setSelectedEmployee(null);
            await refreshOrganization();
          }}
        />
      </div>
    </div>
  );
};
