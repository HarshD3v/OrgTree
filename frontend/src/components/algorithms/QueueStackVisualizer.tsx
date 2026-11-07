import React from 'react';
import './QueueStackVisualizer.css';
import { Employee } from '../../types';
import { Layers, ArrowRight } from 'lucide-react';

export type VisualizerMode = 'QUEUE' | 'CALL_STACK' | 'EXPLICIT_STACK' | 'TWO_STACKS';

interface QueueStackVisualizerProps {
  mode: VisualizerMode;
  items: string[];
  items2?: string[];
  employeeMap: Map<string, Employee>;
  activeNodeId?: string;
  algorithmName?: string;
}

export const QueueStackVisualizer: React.FC<QueueStackVisualizerProps> = ({
  mode,
  items,
  items2 = [],
  employeeMap,
  activeNodeId,
  algorithmName,
}) => {
  const isQueue = mode === 'QUEUE';
  const isTwoStacks = mode === 'TWO_STACKS';
  const isCallStack = mode === 'CALL_STACK';

  const getTitle = () => {
    switch (mode) {
      case 'QUEUE':
        return 'BFS FIFO Queue (std::queue<const Employee*>)';
      case 'EXPLICIT_STACK':
        return 'Iterative Preorder Explicit Stack (std::vector<const Employee*>)';
      case 'TWO_STACKS':
        return 'Two-Stack Iterative Postorder (Stack 1 & Stack 2)';
      case 'CALL_STACK':
      default:
        return 'Program Call Stack (Recursive Activation Records)';
    }
  };

  const getExplainer = () => {
    switch (mode) {
      case 'QUEUE':
        return 'FIFO (First-In, First-Out): Nodes dequeued from FRONT; direct children enqueued at REAR.';
      case 'EXPLICIT_STACK':
        return 'LIFO (Last-In, First-Out): Children pushed in reverse order so leftmost child is at TOP.';
      case 'TWO_STACKS':
        return 'Stack 1 drives traversal. Nodes popped from Stack 1 are pushed to Stack 2. Popping Stack 2 yields postorder.';
      case 'CALL_STACK':
      default:
        return 'Recursion uses the C++ program execution call stack. Each function call pushes an activation frame; returns pop frames.';
    }
  };

  const renderSingleStackTrack = (stackItems: string[], label: string, badgeColor: string) => {
    return (
      <div className="dual-stack-track">
        <div className="dual-stack-header">
          <span className="dual-stack-label" style={{ color: badgeColor }}>{label}</span>
          <span className="dual-stack-count font-mono">{stackItems.length} items</span>
        </div>
        {stackItems.length === 0 ? (
          <div className="qs-empty-substate">
            <span>Stack is empty</span>
          </div>
        ) : (
          <div className="stack-items-column">
            {stackItems
              .slice()
              .reverse()
              .map((id, revIndex) => {
                const actualIndex = stackItems.length - 1 - revIndex;
                const emp = employeeMap.get(id);
                const isTop = revIndex === 0;
                const isActive = id === activeNodeId;

                return (
                  <div
                    key={`${id}-${actualIndex}`}
                    className={`stack-node-box ${isTop ? 'is-top' : ''} ${
                      isActive ? 'is-active' : ''
                    }`}
                    title={emp ? `${emp.name} (${emp.designation})` : id}
                  >
                    <div className="stack-box-meta">
                      <span className="node-box-id">{id}</span>
                      {isTop && <span className="top-indicator">TOP</span>}
                    </div>
                    <span className="node-box-name">{emp?.name || id}</span>
                  </div>
                );
              })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="queue-stack-card">
      <div className="qs-header">
        <div className="qs-title-group">
          <Layers size={16} className={`qs-icon ${isQueue ? 'queue' : 'stack'}`} />
          <h4 className="qs-title">{getTitle()}</h4>
        </div>
        <span className="qs-count-badge font-mono">
          {isTwoStacks ? `S1: ${items.length} | S2: ${items2.length}` : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
        </span>
      </div>

      <p className="qs-explainer">{getExplainer()}</p>

      {/* Visual Body */}
      <div className="qs-body">
        {isTwoStacks ? (
          /* Two-Stack Postorder View */
          <div className="two-stacks-container">
            {renderSingleStackTrack(items, 'Stack 1 (Traversal Stack)', 'var(--accent-primary)')}
            <div className="stack-transfer-indicator">
              <ArrowRight size={16} color="var(--text-muted)" />
            </div>
            {renderSingleStackTrack(items2, 'Stack 2 (Output Postorder Stack)', 'var(--success)')}
          </div>
        ) : items.length === 0 ? (
          <div className="qs-empty-state">
            <span>
              {isQueue
                ? 'Queue is currently empty'
                : isCallStack
                ? 'Call stack is empty (no active recursive frames)'
                : 'Explicit stack is currently empty'}
            </span>
          </div>
        ) : isQueue ? (
          /* Horizontal Queue display: FRONT -> items -> REAR */
          <div className="queue-track">
            <span className="queue-marker front">FRONT</span>
            <div className="queue-items-flow">
              {items.map((id, index) => {
                const emp = employeeMap.get(id);
                const isHead = index === 0;
                const isTail = index === items.length - 1;
                const isActive = id === activeNodeId;

                return (
                  <div
                    key={`${id}-${index}`}
                    className={`queue-node-box ${isHead ? 'is-head' : ''} ${
                      isTail ? 'is-tail' : ''
                    } ${isActive ? 'is-active' : ''}`}
                    title={emp ? `${emp.name} (${emp.designation})` : id}
                  >
                    <span className="node-box-id">{id}</span>
                    <span className="node-box-name">{emp?.name || id}</span>
                  </div>
                );
              })}
            </div>
            <span className="queue-marker rear">REAR</span>
          </div>
        ) : (
          /* Call Stack or Single Explicit Stack */
          <div className="stack-track">
            <div className="stack-items-column">
              {items
                .slice()
                .reverse()
                .map((id, revIndex) => {
                  const actualIndex = items.length - 1 - revIndex;
                  const emp = employeeMap.get(id);
                  const isTop = revIndex === 0;
                  const isActive = id === activeNodeId;

                  return (
                    <div
                      key={`${id}-${actualIndex}`}
                      className={`stack-node-box ${isTop ? 'is-top' : ''} ${
                        isActive ? 'is-active' : ''
                      }`}
                      title={emp ? `${emp.name} (${emp.designation})` : id}
                    >
                      <div className="stack-box-meta">
                        <span className="node-box-id">
                          {isCallStack ? `${algorithmName || 'call'}(${id})` : id}
                        </span>
                        {isTop && <span className="top-indicator">TOP</span>}
                      </div>
                      <span className="node-box-name">{emp?.name || id}</span>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
