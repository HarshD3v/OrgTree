import React, { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import './EmployeeNode.css';
import { EmployeeNodeData } from '../../utils/dagreLayout';
import { User, Users, Plus, ChevronDown, ChevronRight, Crown } from 'lucide-react';

export const EmployeeNode = memo(({ data, selected }: NodeProps) => {
  const nodeData = data as unknown as EmployeeNodeData;
  const {
    employee,
    isManager,
    isRoot,
    isCollapsed,
    isFocused,
    isSelected,
    isDescendant,
    isDirectReport,
    isAncestor,
    isDimmed,
    childCount,
    direction = 'TB',
    onToggleCollapse,
    onAddReport,
    onSelectEmployee,
    onDoubleClickEmployee,
  } = nodeData;

  const isHorizontal = direction === 'LR';

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectEmployee(employee);
  };

  const handleCardDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDoubleClickEmployee) {
      onDoubleClickEmployee(employee);
    }
  };

  const handleAddClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onAddReport(employee);
  };

  const handleToggleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleCollapse(employee.id);
  };

  return (
    <div
      className={`org-node-card ${isRoot ? 'node-root' : isManager ? 'node-manager' : 'node-leaf'} ${
        isSelected || selected ? 'node-selected' : ''
      } ${isDescendant ? 'node-descendant' : ''} ${
        isDirectReport ? 'node-direct-report' : ''
      } ${isAncestor ? 'node-ancestor' : ''} ${
        isDimmed ? 'node-dimmed' : ''
      } ${isFocused ? 'node-focused' : ''}`}
      onClick={handleCardClick}
      onDoubleClick={handleCardDoubleClick}
      title={`${employee.name} · ${employee.designation} (Single-click to highlight subtree, double-click for details)`}
    >
      {/* Target handle: Incoming edge from manager */}
      {!isRoot && (
        <Handle
          type="target"
          position={isHorizontal ? Position.Left : Position.Top}
          id="target"
          className="org-handle org-handle-target"
        />
      )}

      {/* Card Header: Avatar / Role Icon & ID Badge */}
      <div className="node-card-header">
        <div className={`node-avatar ${isRoot ? 'avatar-root' : isManager ? 'avatar-manager' : 'avatar-leaf'}`}>
          {isRoot ? (
            <Crown size={13} className="node-avatar-icon" />
          ) : isManager ? (
            <Users size={13} className="node-avatar-icon" />
          ) : (
            <User size={13} className="node-avatar-icon" />
          )}
        </div>
        <div className="node-header-badges">
          <span className="node-id-pill">{employee.id}</span>
          {isRoot && <span className="node-tag root">ROOT</span>}
          {isDirectReport && <span className="node-tag direct">DIRECT</span>}
        </div>
      </div>

      {/* Employee Identity */}
      <div className="node-body">
        <h4 className="node-name" title={employee.name}>
          {employee.name}
        </h4>
        <p className="node-designation" title={employee.designation}>
          {employee.designation}
        </p>
        <span className="node-dept-tag">{employee.department}</span>
      </div>

      {/* Card Footer: Subordinate count / Contextual Actions */}
      <div className="node-card-footer">
        {isManager ? (
          <div className="node-manager-controls">
            <button
              className={`node-collapse-btn ${isCollapsed ? 'collapsed' : ''}`}
              onClick={handleToggleClick}
              onDoubleClick={(e) => e.stopPropagation()}
              title={isCollapsed ? 'Expand branch' : 'Collapse branch'}
            >
              {isCollapsed ? <ChevronRight size={11} /> : <ChevronDown size={11} />}
              <span>{childCount} {childCount === 1 ? 'Report' : 'Reports'}</span>
            </button>

            <button
              className="node-add-btn"
              onClick={handleAddClick}
              onDoubleClick={(e) => e.stopPropagation()}
              title={`Add direct report under ${employee.name}`}
              aria-label={`Add direct report under ${employee.name}`}
            >
              <Plus size={12} />
            </button>
          </div>
        ) : (
          <div className="node-leaf-label">Individual Contributor</div>
        )}
      </div>

      {/* Source handle: Outgoing edge to direct reports */}
      {isManager && (
        <Handle
          type="source"
          position={isHorizontal ? Position.Right : Position.Bottom}
          id="source"
          className="org-handle org-handle-source"
        />
      )}
    </div>
  );
});

EmployeeNode.displayName = 'EmployeeNode';
