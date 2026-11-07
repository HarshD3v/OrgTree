import { memo } from 'react';
import { Handle, Position, NodeProps } from '@xyflow/react';
import './AlgorithmNode.css';
import { Employee } from '../../types';
import { Crown, Users, User, CheckCircle2, ArrowRightCircle, Target, Layers } from 'lucide-react';

export interface AlgorithmNodeData extends Record<string, unknown> {
  employee: Employee;
  isCurrent: boolean;
  isVisited: boolean;
  isInQueue: boolean;
  isInStack: boolean;
  isTarget: boolean;
  isFound: boolean;
  orderIndex?: number; // Order index in the visited list
}

export const AlgorithmNode = memo(({ data }: NodeProps) => {
  const nodeData = data as unknown as AlgorithmNodeData;
  const {
    employee,
    isCurrent,
    isVisited,
    isInQueue,
    isInStack,
    isTarget,
    isFound,
    orderIndex,
  } = nodeData;

  const isRoot = employee.isRoot;
  const isManager = employee.isManager;

  // Compute status class strictly respecting traversal lifecycle:
  // 1. isFound: search target successfully discovered (highest priority)
  // 2. isCurrent: node actively being operated on in the current step
  // 3. isVisited: node has already been visited in traversal order (must NOT be masked by residual call stack state)
  // 4. isTarget: candidate target in search query
  // 5. isInQueue: node currently pending in BFS queue
  // 6. isInStack: node currently pending in DFS stack
  let statusClass = 'status-unvisited';
  if (isFound) {
    statusClass = 'status-found';
  } else if (isCurrent) {
    statusClass = 'status-current';
  } else if (isVisited) {
    statusClass = 'status-visited';
  } else if (isTarget) {
    statusClass = 'status-target';
  } else if (isInQueue) {
    statusClass = 'status-queued';
  } else if (isInStack) {
    statusClass = 'status-stacked';
  }

  return (
    <div className={`algo-node-card ${statusClass} ${isRoot ? 'node-root' : ''}`}>
      {/* Target handle from manager */}
      {!isRoot && (
        <Handle
          type="target"
          position={Position.Top}
          id="target"
          className="algo-handle"
        />
      )}

      {/* Card Header */}
      <div className="algo-node-header">
        <div className="algo-avatar">
          {isRoot ? (
            <Crown size={13} className="algo-icon root" />
          ) : isManager ? (
            <Users size={13} className="algo-icon manager" />
          ) : (
            <User size={13} className="algo-icon leaf" />
          )}
        </div>

        <div className="algo-header-tags">
          <span className="algo-id">{employee.id}</span>
          {orderIndex !== undefined && (
            <span className="algo-order-badge" title={`Visited #${orderIndex}`}>
              #{orderIndex}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="algo-node-body">
        <div className="algo-name" title={employee.name}>
          {employee.name}
        </div>
        <div className="algo-role" title={employee.designation}>
          {employee.designation}
        </div>
      </div>

      {/* Dynamic Status Pill */}
      <div className="algo-node-status-bar">
        {isFound ? (
          <span className="status-pill found">
            <CheckCircle2 size={11} /> MATCH FOUND
          </span>
        ) : isCurrent ? (
          <span className="status-pill current">
            <ArrowRightCircle size={11} /> CURRENT
          </span>
        ) : isVisited ? (
          <span className="status-pill visited">
            <CheckCircle2 size={11} /> VISITED
          </span>
        ) : isTarget ? (
          <span className="status-pill target">
            <Target size={11} /> TARGET
          </span>
        ) : isInQueue ? (
          <span className="status-pill queued">
            <Layers size={11} /> IN QUEUE
          </span>
        ) : isInStack ? (
          <span className="status-pill stacked">
            <Layers size={11} /> IN STACK
          </span>
        ) : (
          <span className="status-pill unvisited">UNVISITED</span>
        )}
      </div>

      {/* Source handle to direct reports */}
      {isManager && (
        <Handle
          type="source"
          position={Position.Bottom}
          id="source"
          className="algo-handle"
        />
      )}
    </div>
  );
});

AlgorithmNode.displayName = 'AlgorithmNode';
