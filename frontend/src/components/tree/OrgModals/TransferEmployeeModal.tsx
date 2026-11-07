import React, { useState, useEffect, useMemo } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Employee } from '../../../types';
import { api } from '../../../services/api';
import { useApp } from '../../../context/AppContext';
import { getSubtreeIds } from '../../../utils/dagreLayout';
import { ArrowRightLeft, AlertTriangle } from 'lucide-react';

interface TransferEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  employees: Employee[];
  onEmployeeTransferred: () => void;
}

export const TransferEmployeeModal: React.FC<TransferEmployeeModalProps> = ({
  isOpen,
  onClose,
  employee,
  employees,
  onEmployeeTransferred,
}) => {
  const { notify } = useApp();
  const [newManagerId, setNewManagerId] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Map of all employees for subtree detection
  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const emp of employees) {
      map.set(emp.id, emp);
    }
    return map;
  }, [employees]);

  // Compute invalid destination IDs: the employee itself and all their descendants!
  const invalidManagerIds = useMemo(() => {
    if (!employee) return new Set<string>();
    return getSubtreeIds(employee.id, employeeMap);
  }, [employee, employeeMap]);

  // Valid manager candidates (not root transfer, not self, not descendants, not current manager)
  const eligibleManagers = useMemo(() => {
    if (!employee) return [];
    return employees.filter(
      (m) => !invalidManagerIds.has(m.id) && m.id !== employee.managerId,
    );
  }, [employees, employee, invalidManagerIds]);

  useEffect(() => {
    if (eligibleManagers.length > 0) {
      setNewManagerId(eligibleManagers[0].id);
    } else {
      setNewManagerId('');
    }
  }, [eligibleManagers]);

  if (!employee) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newManagerId) {
      notify('Please select an eligible destination manager.', 'warning', 'Validation');
      return;
    }

    if (invalidManagerIds.has(newManagerId)) {
      notify(
        'Invalid transfer: Cannot transfer an employee beneath themselves or any of their descendants.',
        'error',
        'Cycle Prevention',
      );
      return;
    }

    setIsLoading(true);
    try {
      const res = await api.transferEmployee(employee.id, newManagerId);
      notify(
        res.message || `Transferred ${employee.name} to manager ${newManagerId}.`,
        'success',
        'Transfer Complete',
      );
      onEmployeeTransferred();
      onClose();
    } catch (err: any) {
      notify(err.message || 'Failed to transfer employee.', 'error', 'Transfer Failed');
    } finally {
      setIsLoading(false);
    }
  };

  const currentManager = employees.find((e) => e.id === employee.managerId);
  const subordinateCount = employee.directReports ? employee.directReports.length : 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Transfer Employee & Subtree"
      subtitle={`Move ${employee.name} (${employee.id}) to report to a new manager.`}
      maxWidth="540px"
    >
      <form onSubmit={handleSubmit}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label className="form-label">Current Reporting Manager</label>
            <input
              type="text"
              className="form-input"
              value={
                currentManager
                  ? `${currentManager.name} (${currentManager.id}) — ${currentManager.designation}`
                  : 'None (Root Node)'
              }
              disabled
              style={{ opacity: 0.7, cursor: 'not-allowed' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label">New Reporting Manager *</label>
            {eligibleManagers.length > 0 ? (
              <select
                className="form-input"
                value={newManagerId}
                onChange={(e) => setNewManagerId(e.target.value)}
                required
              >
                {eligibleManagers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.id}) — {m.designation} ({m.department})
                  </option>
                ))}
              </select>
            ) : (
              <div
                style={{
                  padding: '8px 12px',
                  backgroundColor: 'rgba(229, 62, 62, 0.08)',
                  border: '1px solid rgba(229, 62, 62, 0.25)',
                  borderRadius: 'var(--radius-sm)',
                  color: 'var(--danger)',
                  fontSize: '12px',
                }}
              >
                No other eligible managers exist in the tree.
              </div>
            )}
          </div>

          {/* Subtree warning notice */}
          <div
            style={{
              display: 'flex',
              gap: '10px',
              padding: '10px 12px',
              backgroundColor: 'rgba(217, 119, 6, 0.08)',
              border: '1px solid rgba(217, 119, 6, 0.25)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '12px',
              color: 'var(--warning)',
              lineHeight: 1.5,
            }}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--warning)' }}>Subtree Movement Invariant:</strong>
              <br />
              {subordinateCount > 0 ? (
                <span style={{ color: 'var(--text-secondary)' }}>
                  {employee.name} currently has <strong style={{ color: 'var(--text-primary)' }}>{subordinateCount} direct reports</strong> (and all indirect descendants). Their entire branch will move atomically to the new manager.
                </span>
              ) : (
                <span style={{ color: 'var(--text-secondary)' }}>
                  {employee.name} is a leaf node. Only this individual record will change parent pointers.
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="welcome-actions" style={{ marginTop: '16px' }}>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isLoading}
            disabled={eligibleManagers.length === 0}
            leftIcon={<ArrowRightLeft size={15} />}
          >
            Execute Transfer
          </Button>
        </div>
      </form>
    </Modal>
  );
};
