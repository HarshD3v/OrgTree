import React, { useState, useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Employee } from '../../../types';
import { api } from '../../../services/api';
import { useApp } from '../../../context/AppContext';
import { UserPlus } from 'lucide-react';

interface AddEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedManager: Employee | null;
  employees: Employee[];
  onEmployeeAdded: (newEmp: Employee) => void;
}

export const AddEmployeeModal: React.FC<AddEmployeeModalProps> = ({
  isOpen,
  onClose,
  preselectedManager,
  employees,
  onEmployeeAdded,
}) => {
  const { notify } = useApp();
  const [name, setName] = useState('');
  const [customId, setCustomId] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().split('T')[0]);
  const [managerId, setManagerId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (preselectedManager) {
      setManagerId(preselectedManager.id);
      setDepartment(preselectedManager.department || '');
    } else if (employees.length > 0 && !managerId) {
      setManagerId(employees[0].id);
    }
  }, [preselectedManager, employees]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      notify('Employee name is required.', 'warning', 'Validation');
      return;
    }
    if (!designation.trim()) {
      notify('Designation is required.', 'warning', 'Validation');
      return;
    }
    if (!department.trim()) {
      notify('Department is required.', 'warning', 'Validation');
      return;
    }
    if (!managerId) {
      notify('A reporting manager must be selected.', 'warning', 'Validation');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.createEmployee({
        id: customId.trim() || undefined,
        name: name.trim(),
        designation: designation.trim(),
        department: department.trim(),
        email: email.trim(),
        joiningDate: joiningDate.trim(),
        managerId: managerId.trim(),
      });

      notify(
        res.message || `Employee ${name} created successfully!`,
        'success',
        'Employee Added',
      );
      onEmployeeAdded(res.employee);
      onClose();

      // Reset form
      setName('');
      setCustomId('');
      setDesignation('');
      setDepartment('');
      setEmail('');
    } catch (err: any) {
      notify(err.message || 'Failed to add employee.', 'error', 'Creation Error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add New Employee"
      subtitle="Insert an employee under an existing manager node in the C++ General Tree."
      maxWidth="560px"
    >
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Maya Patel"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Employee ID (Optional)</label>
            <input
              type="text"
              className="form-input"
              placeholder="Leave blank for auto (e.g. E009)"
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Designation *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Senior Frontend Engineer"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Department *</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Engineering"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              type="email"
              className="form-input"
              placeholder="e.g. maya@orgtree.io"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Joining Date</label>
            <input
              type="date"
              className="form-input"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
            />
          </div>

          <div className="form-group full-width">
            <label className="form-label">Reporting Manager *</label>
            <select
              className="form-input"
              value={managerId}
              onChange={(e) => setManagerId(e.target.value)}
              required
            >
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.name} ({emp.id}) — {emp.designation}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="welcome-actions" style={{ marginTop: '16px' }}>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            leftIcon={<UserPlus size={16} />}
          >
            Create Employee Node
          </Button>
        </div>
      </form>
    </Modal>
  );
};
