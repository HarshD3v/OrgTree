import React, { useState, useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Employee } from '../../../types';
import { api } from '../../../services/api';
import { useApp } from '../../../context/AppContext';
import { Save } from 'lucide-react';

interface EditEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  onEmployeeUpdated: (updatedEmp: Employee) => void;
}

export const EditEmployeeModal: React.FC<EditEmployeeModalProps> = ({
  isOpen,
  onClose,
  employee,
  onEmployeeUpdated,
}) => {
  const { notify } = useApp();
  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (employee) {
      setName(employee.name || '');
      setDesignation(employee.designation || '');
      setDepartment(employee.department || '');
      setEmail(employee.email || '');
      setJoiningDate(employee.joiningDate || '');
    }
  }, [employee]);

  if (!employee) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      notify('Employee name cannot be blank.', 'warning', 'Validation');
      return;
    }
    if (!designation.trim()) {
      notify('Designation cannot be blank.', 'warning', 'Validation');
      return;
    }
    if (!department.trim()) {
      notify('Department cannot be blank.', 'warning', 'Validation');
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.updateEmployee(employee.id, {
        name: name.trim(),
        designation: designation.trim(),
        department: department.trim(),
        email: email.trim(),
        joiningDate: joiningDate.trim(),
      });

      notify(
        res.message || `Updated details for ${name} (${employee.id}).`,
        'success',
        'Profile Updated',
      );
      onEmployeeUpdated(res.employee);
      onClose();
    } catch (err: any) {
      notify(err.message || 'Failed to update employee details.', 'error', 'Update Error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Edit Employee — ${employee.id}`}
      subtitle="Update personal and job details. Employee ID and tree parentage remain unchanged."
      maxWidth="540px"
    >
      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <div className="form-group">
            <label className="form-label">Employee ID (Immutable)</label>
            <input
              type="text"
              className="form-input"
              value={employee.id}
              disabled
              style={{ opacity: 0.6, cursor: 'not-allowed' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Full Name *</label>
            <input
              type="text"
              className="form-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Designation *</label>
            <input
              type="text"
              className="form-input"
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
        </div>

        <div className="welcome-actions" style={{ marginTop: '16px' }}>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            leftIcon={<Save size={16} />}
          >
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
};
