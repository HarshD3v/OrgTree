import React from 'react';
import './AlgorithmStepCard.css';
import { TraceEvent, Employee } from '../../types';
import { CheckCircle2, Info, Hash } from 'lucide-react';

interface AlgorithmStepCardProps {
  currentEvent: TraceEvent | null;
  totalSteps: number;
  currentStep: number;
  employeeMap: Map<string, Employee>;
}

export const AlgorithmStepCard: React.FC<AlgorithmStepCardProps> = ({
  currentEvent,
  totalSteps,
  currentStep,
  employeeMap,
}) => {
  const getActionBadgeClass = (action?: string) => {
    switch (action) {
      case 'VISIT':
        return 'badge-visit';
      case 'PUSH_STACK':
      case 'ENQUEUE':
        return 'badge-push';
      case 'POP_STACK':
      case 'DEQUEUE':
        return 'badge-pop';
      case 'EXAMINE':
        return 'badge-examine';
      case 'FOUND':
        return 'badge-found';
      case 'NOT_FOUND':
        return 'badge-not-found';
      case 'COMPLETE':
        return 'badge-complete';
      default:
        return 'badge-default';
    }
  };

  const isComplete = currentStep === totalSteps && totalSteps > 0;

  return (
    <div className="algo-step-card">
      {/* Top Banner: Step & Action */}
      <div className="step-card-header">
        <div className="step-badge-group">
          <span className="step-index-badge">
            <Hash size={12} /> Step {currentStep} of {totalSteps}
          </span>
          {currentEvent && (
            <span className={`action-badge ${getActionBadgeClass(currentEvent.action)}`}>
              {currentEvent.action}
            </span>
          )}
          {isComplete && (
            <span className="action-badge badge-complete">
              <CheckCircle2 size={12} /> EXECUTION FINISHED
            </span>
          )}
        </div>

        {currentEvent?.currentNodeId && (
          <div className="current-node-summary">
            Active Node:{' '}
            <strong>
              {currentEvent.currentNodeName} ({currentEvent.currentNodeId})
            </strong>
          </div>
        )}
      </div>

      {/* Explanation Message from C++ Engine */}
      <div className="step-message-box">
        <Info size={16} className="message-icon" />
        <p className="step-message-text">
          {currentEvent
            ? currentEvent.message
            : 'Press Play or Next Step to begin step-by-step algorithm execution.'}
        </p>
      </div>

      {/* Visited Sequence Trail */}
      <div className="visited-sequence-container">
        <div className="visited-header">
          <span className="visited-title">Visited Nodes Sequence ({currentEvent ? currentEvent.visitedIds.length : 0}):</span>
          {isComplete && <span className="final-label">Final Output Order</span>}
        </div>

        <div className="visited-chips-track">
          {(!currentEvent || currentEvent.visitedIds.length === 0) ? (
            <span className="empty-chips-hint">No nodes visited yet</span>
          ) : (
            currentEvent.visitedIds.map((id, idx) => {
              const emp = employeeMap.get(id);
              return (
                <div key={id} className="visited-chip" title={emp?.name || id}>
                  <span className="chip-idx">#{idx + 1}</span>
                  <span className="chip-id">{id}</span>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
