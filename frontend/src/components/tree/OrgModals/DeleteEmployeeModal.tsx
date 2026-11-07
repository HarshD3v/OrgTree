import React, { useState, useMemo } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { Employee, DeletionStrategy } from '../../../types';
import { api } from '../../../services/api';
import { useApp } from '../../../context/AppContext';
import { computeSubtreeSize } from '../../../utils/treeFormatter';
import { Trash2, AlertCircle, ShieldAlert, Award, Layers } from 'lucide-react';

interface DeleteEmployeeModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: Employee | null;
  onEmployeeDeleted: (deletedId: string) => void;
}

export const DeleteEmployeeModal: React.FC<DeleteEmployeeModalProps> = ({
  isOpen,
  onClose,
  employee,
  onEmployeeDeleted,
}) => {
  const { notify, organization } = useApp();
  const [isLoading, setIsLoading] = useState(false);
  const [strategy, setStrategy] = useState<DeletionStrategy>('PROMOTE_SENIOR');

  const employees = useMemo(() => organization?.employees || [], [organization]);

  // Subtree size calculation
  const totalSubtreeSize = useMemo(() => {
    if (!employee) return 1;
    return computeSubtreeSize(employee.id, employees);
  }, [employee, employees]);

  const descendantCount = totalSubtreeSize - 1;

  // Senior candidate calculation
  const seniorCandidate = useMemo(() => {
    if (!employee || !employee.directReports || employee.directReports.length === 0) {
      return null;
    }
    const childrenObjects = employee.directReports
      .map((r) => employees.find((e) => e.id === r.id))
      .filter((e): e is Employee => Boolean(e));

    if (childrenObjects.length === 0) return null;

    return childrenObjects.reduce((senior, curr) => {
      if (!senior.joiningDate && curr.joiningDate) return curr;
      if (senior.joiningDate && !curr.joiningDate) return senior;
      if (senior.joiningDate && curr.joiningDate && curr.joiningDate !== senior.joiningDate) {
        return curr.joiningDate < senior.joiningDate ? curr : senior;
      }
      return curr.id < senior.id ? curr : senior;
    });
  }, [employee, employees]);

  // Direct subordinates who will be reassigned under the promoted successor
  const reassignedReports = useMemo(() => {
    if (!employee || !employee.directReports || !seniorCandidate) return [];
    return employee.directReports
      .map((r) => employees.find((e) => e.id === r.id))
      .filter((e): e is Employee => Boolean(e))
      .filter((e) => e.id !== seniorCandidate.id);
  }, [employee, employees, seniorCandidate]);

  if (!employee) return null;

  const isRoot = employee.isRoot;
  const isLeaf = employee.isLeaf;

  const handleDelete = async () => {
    if (isRoot) {
      notify(
        'The Root CEO is protected under all circumstances and cannot be deleted.',
        'error',
        'Root Deletion Restricted'
      );
      return;
    }

    const effectiveStrategy: DeletionStrategy = isLeaf ? 'LEAF_ONLY' : strategy;

    setIsLoading(true);
    try {
      const res = await api.deleteEmployee(employee.id, effectiveStrategy);
      notify(
        res.message || `Employee ${employee.name} (${employee.id}) deleted.`,
        'success',
        'Employee Deleted'
      );
      onEmployeeDeleted(employee.id);
      onClose();
    } catch (err: any) {
      notify(err.message || 'Failed to delete employee.', 'error', 'Delete Error');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isRoot ? 'Root Node Protected' : isLeaf ? 'Delete Employee' : 'Manager Succession & Deletion'}
      subtitle={
        isRoot
          ? `Root executive ${employee.name} cannot be deleted.`
          : isLeaf
          ? `Confirm deletion of leaf employee ${employee.name} (${employee.id}).`
          : `Manager ${employee.name} (${employee.id}) has active direct reports.`
      }
      maxWidth="560px"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Case 1: Root Employee */}
        {isRoot && (
          <div
            style={{
              display: 'flex',
              gap: '12px',
              padding: '12px 14px',
              backgroundColor: 'rgba(229, 62, 62, 0.08)',
              border: '1px solid rgba(229, 62, 62, 0.25)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--danger)',
              fontSize: '12.5px',
              lineHeight: 1.5,
            }}
          >
            <ShieldAlert size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--danger)' }}>Root CEO Deletion Prohibited:</strong>
              <p style={{ marginTop: '2px', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)' }}>{employee.name}</strong> ({employee.id}) is the root vertex of the General Tree hierarchy.
                Root succession and deletion are strictly prohibited to preserve tree invariants.
              </p>
            </div>
          </div>
        )}

        {/* Case 2: Leaf Employee */}
        {!isRoot && isLeaf && (
          <div
            style={{
              display: 'flex',
              gap: '12px',
              padding: '12px 14px',
              backgroundColor: 'rgba(229, 62, 62, 0.08)',
              border: '1px solid rgba(229, 62, 62, 0.25)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--danger)',
              fontSize: '12.5px',
              lineHeight: 1.5,
            }}
          >
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong style={{ color: 'var(--danger)' }}>Confirm Leaf Employee Deletion:</strong>
              <p style={{ marginTop: '2px', color: 'var(--text-secondary)' }}>
                This will permanently remove <strong style={{ color: 'var(--text-primary)' }}>{employee.name}</strong> ({employee.id}) from the C++ tree and clear their hash index entry.
              </p>
            </div>
          </div>
        )}

        {/* Case 3: Manager with Subordinates */}
        {!isRoot && !isLeaf && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div
              style={{
                display: 'flex',
                gap: '12px',
                padding: '10px 12px',
                backgroundColor: 'rgba(217, 119, 6, 0.08)',
                border: '1px solid rgba(217, 119, 6, 0.25)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--warning)',
                fontSize: '12px',
                lineHeight: 1.5,
              }}
            >
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <strong style={{ color: 'var(--warning)' }}>Manager has active subordinates:</strong>
                <p style={{ marginTop: '2px', color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{employee.name}</strong> manages {employee.directReports?.length || 0} direct report(s) and {descendantCount} total descendant(s). Choose a deletion strategy below:
                </p>
              </div>
            </div>

            {/* Strategy Options */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {/* Option 1 (Recommended): Auto Successor Assignment */}
              <div
                onClick={() => setStrategy('PROMOTE_SENIOR')}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  padding: '14px',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  border: strategy === 'PROMOTE_SENIOR'
                    ? '1px solid var(--accent-primary)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: strategy === 'PROMOTE_SENIOR'
                    ? 'rgba(108, 158, 255, 0.08)'
                    : 'var(--bg-inset)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <input
                  type="radio"
                  name="deletionStrategy"
                  checked={strategy === 'PROMOTE_SENIOR'}
                  onChange={() => setStrategy('PROMOTE_SENIOR')}
                  style={{ marginTop: '3px' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Award size={15} color="var(--accent-primary)" />
                    <strong style={{ color: 'var(--text-primary)', fontSize: '13px' }}>
                      Auto Successor Assignment (Recommended)
                    </strong>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '11.5px', marginTop: '4px', lineHeight: 1.45 }}>
                    Promotes the most senior direct subordinate to replace <strong>{employee.name}</strong> under {employee.managerName || 'Superior'}. The promoted successor will inherit the other {reassignedReports.length} direct report(s), while their own existing subtree is preserved.
                  </p>

                  {seniorCandidate && (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '10px 12px',
                        backgroundColor: 'rgba(108, 158, 255, 0.1)',
                        border: '1px solid rgba(108, 158, 255, 0.25)',
                        borderRadius: 'var(--radius-xs)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '10.5px', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent-primary)', fontWeight: 600 }}>
                          ★ Identified Successor
                        </span>
                        <span style={{ fontSize: '10px', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>
                          Joining Date Rule
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div>
                          <strong style={{ color: 'var(--text-primary)', fontSize: '12.5px' }}>
                            {seniorCandidate.name}
                          </strong>{' '}
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent-primary)' }}>
                            [{seniorCandidate.id}]
                          </span>
                        </div>
                        <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
                          Joined: <strong style={{ color: 'var(--text-primary)' }}>{seniorCandidate.joiningDate || 'Earliest available'}</strong>
                        </span>
                      </div>

                      <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                        {seniorCandidate.designation} · {seniorCandidate.department}
                      </div>

                      {/* Reassigned Subordinates Preview */}
                      {reassignedReports.length > 0 && (
                        <div style={{ marginTop: '4px', borderTop: '1px solid rgba(108, 158, 255, 0.15)', paddingTop: '6px' }}>
                          <span style={{ fontSize: '10.5px', color: 'var(--text-secondary)' }}>
                            Reassigned Subordinates ({reassignedReports.length}):
                          </span>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '3px' }}>
                            {reassignedReports.map((r) => (
                              <span
                                key={r.id}
                                style={{
                                  fontSize: '10px',
                                  padding: '1px 6px',
                                  backgroundColor: 'rgba(0,0,0,0.25)',
                                  border: '1px solid var(--border-subtle)',
                                  borderRadius: 'var(--radius-xs)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                {r.name} ({r.id})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <div style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '2px' }}>
                        Total Affected: 1 promoted successor + {reassignedReports.length} reassigned reports. Existing reports under {seniorCandidate.name} remain undisturbed.
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Option 2: Delete Entire Subtree */}
              <div
                onClick={() => setStrategy('DELETE_SUBTREE')}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  border: strategy === 'DELETE_SUBTREE'
                    ? '1px solid var(--danger)'
                    : '1px solid var(--border-subtle)',
                  backgroundColor: strategy === 'DELETE_SUBTREE'
                    ? 'rgba(229, 62, 62, 0.08)'
                    : 'var(--bg-inset)',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <input
                  type="radio"
                  name="deletionStrategy"
                  checked={strategy === 'DELETE_SUBTREE'}
                  onChange={() => setStrategy('DELETE_SUBTREE')}
                  style={{ marginTop: '2px' }}
                />
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Layers size={14} color="var(--danger)" />
                    <strong style={{ color: 'var(--danger)', fontSize: '12.5px' }}>
                      Option A: Delete Entire Subtree (Cascade Delete)
                    </strong>
                  </div>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '11.5px', marginTop: '3px', lineHeight: 1.4 }}>
                    Permanently deletes <strong>{employee.name}</strong> AND all <strong>{descendantCount}</strong> subordinate employee(s) across all lower levels of this branch.
                  </p>
                  <div
                    style={{
                      marginTop: '6px',
                      padding: '4px 8px',
                      backgroundColor: 'rgba(229, 62, 62, 0.1)',
                      border: '1px solid rgba(229, 62, 62, 0.2)',
                      borderRadius: 'var(--radius-xs)',
                      fontSize: '10.5px',
                      color: 'var(--danger)',
                    }}
                  >
                    ⚠ Total Employees Deleted: <strong>{totalSubtreeSize}</strong> nodes will be erased from tree and hash index.
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Node Information Card */}
        <div
          style={{
            backgroundColor: 'var(--bg-inset)',
            border: '1px solid var(--border-subtle)',
            borderRadius: 'var(--radius-sm)',
            padding: '8px 12px',
            fontSize: '11.5px',
            display: 'flex',
            flexDirection: 'column',
            gap: '3px',
          }}
        >
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Designation: </span>
            <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>
              {employee.designation} [{employee.department}]
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Superior Manager: </span>
            <span style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>
              {employee.managerName ? `${employee.managerName} (${employee.managerId})` : 'None (Root Node)'}
            </span>
          </div>
          <div>
            <span style={{ color: 'var(--text-muted)' }}>Joining Date: </span>
            <span style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
              {employee.joiningDate || 'Not Specified'}
            </span>
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '6px' }}>
          <Button variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          {!isRoot && (
            <Button
              variant={strategy === 'DELETE_SUBTREE' ? 'danger' : 'primary'}
              size="md"
              isLoading={isLoading}
              leftIcon={<Trash2 size={15} />}
              onClick={handleDelete}
            >
              {isLeaf
                ? 'Delete Leaf Employee'
                : strategy === 'PROMOTE_SENIOR'
                ? 'Promote Successor & Delete'
                : `Delete Subtree (${totalSubtreeSize} nodes)`}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
};
