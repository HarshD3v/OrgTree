import React, { useState, useMemo } from 'react';
import './AlgorithmResultPanel.css';
import { TraceEvent, AlgorithmTrace, Employee } from '../../types';
import { Copy, Check, Hash, Activity } from 'lucide-react';

export type SelectedAlgorithmKey =
  | 'PREORDER_REC'
  | 'PREORDER_ITER'
  | 'POSTORDER_REC'
  | 'POSTORDER_ITER'
  | 'LEVEL_ORDER'
  | 'SEARCH';

interface AlgorithmResultPanelProps {
  algorithmKey: SelectedAlgorithmKey;
  currentStep: number;
  totalSteps: number;
  currentEvent: TraceEvent | null;
  trace?: AlgorithmTrace | null;
  searchTargetId?: string;
  totalNodes: number;
  employeeMap: Map<string, Employee>;
}

export const AlgorithmResultPanel: React.FC<AlgorithmResultPanelProps> = ({
  algorithmKey,
  currentStep,
  currentEvent,
  searchTargetId,
  totalNodes,
  employeeMap,
}) => {
  const [copied, setCopied] = useState(false);

  // Derive the visited IDs sequence up to current step
  const visitedSequence = useMemo(() => {
    if (!currentEvent || !currentEvent.visitedIds) {
      return [];
    }
    return currentEvent.visitedIds;
  }, [currentEvent]);

  // Handle copying output to clipboard
  const handleCopySequence = () => {
    if (visitedSequence.length === 0) return;
    const textToCopy = visitedSequence.join(' → ');
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(textToCopy).then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      });
    } else {
      // Fallback
      const ta = document.createElement('textarea');
      ta.value = textToCopy;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  // Complexity specs
  const complexityInfo = useMemo(() => {
    switch (algorithmKey) {
      case 'PREORDER_REC':
        return {
          time: 'O(N)',
          space: 'O(H)',
          note: 'DFS via runtime call stack (H = tree height)',
        };
      case 'PREORDER_ITER':
        return {
          time: 'O(N)',
          space: 'O(H)',
          note: 'Explicit LIFO stack with reverse-child push',
        };
      case 'POSTORDER_REC':
        return {
          time: 'O(N)',
          space: 'O(H)',
          note: 'DFS via call stack processing subtrees first',
        };
      case 'POSTORDER_ITER':
        return {
          time: 'O(N)',
          space: 'O(N)',
          note: 'Two-stack iteration (Stack 1 traversal, Stack 2 reversal)',
        };
      case 'LEVEL_ORDER':
        return {
          time: 'O(N)',
          space: 'O(W)',
          note: 'Breadth-first search via FIFO queue (W = maximum level width)',
        };
      case 'SEARCH':
        return {
          time: 'O(N)',
          space: 'O(H)',
          note: 'Preorder DFS search until match is found (worst case O(N))',
        };
      default:
        return { time: 'O(N)', space: 'O(H)', note: 'Linear tree traversal' };
    }
  }, [algorithmKey]);

  // Search state derivation
  const isSearch = algorithmKey === 'SEARCH';
  const isSearchFound = currentEvent?.action === 'FOUND';
  const isSearchNotFound = currentEvent?.action === 'NOT_FOUND';
  const matchedEmp = isSearchFound && currentEvent?.currentNodeId
    ? employeeMap.get(currentEvent.currentNodeId)
    : null;

  return (
    <div className="algo-result-panel">
      {/* 1. Traversal / Search Result Card */}
      <div className="result-glass-card">
        <div className="result-card-header">
          <div className="result-card-title">
            <Activity size={13} style={{ color: 'var(--accent-primary)' }} />
            <span>{isSearch ? 'Search Result' : 'Traversal Result'}</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span className="result-card-counter">
              {visitedSequence.length} / {totalNodes} visited
            </span>

            {visitedSequence.length > 0 && (
              <button
                className={`copy-result-btn ${copied ? 'copied' : ''}`}
                onClick={handleCopySequence}
                title="Copy sequence to clipboard"
              >
                {copied ? <Check size={11} /> : <Copy size={11} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Search Status (if search active) */}
        {isSearch && (
          <div
            className={`search-status-banner ${
              isSearchFound
                ? 'found'
                : isSearchNotFound
                ? 'not-found'
                : 'searching'
            }`}
          >
            <div>
              <strong>Target ID: </strong>
              <span style={{ fontFamily: 'var(--font-mono)' }}>{searchTargetId || 'None'}</span>
            </div>
            <div>
              {isSearchFound ? (
                <span>Found: {matchedEmp ? `${matchedEmp.name} [${matchedEmp.id}]` : currentEvent?.currentNodeId}</span>
              ) : isSearchNotFound ? (
                <span>Target Not Found in Tree</span>
              ) : currentStep === 0 ? (
                <span>Ready to search</span>
              ) : (
                <span>Examining nodes...</span>
              )}
            </div>
          </div>
        )}

        {/* Visited Sequence Stream */}
        <div className="sequence-flow-container">
          {visitedSequence.length === 0 ? (
            <div className="sequence-empty-hint">
              Ready to execute. Press Play or Next Step to start.
            </div>
          ) : (
            visitedSequence.map((id, index) => {
              const isCurrent = currentEvent?.currentNodeId === id;
              const isMatch = isSearch && isSearchFound && id === currentEvent?.currentNodeId;

              return (
                <span key={`${id}-${index}`} className="sequence-node-item">
                  <span
                    className={`node-chip ${isCurrent ? 'is-current' : ''} ${
                      isMatch ? 'is-found' : ''
                    }`}
                    title={employeeMap.get(id)?.name || id}
                  >
                    {id}
                  </span>
                  {index < visitedSequence.length - 1 && (
                    <span className="sequence-arrow">→</span>
                  )}
                </span>
              );
            })
          )}
        </div>
      </div>

      {/* 2. Complexity Card */}
      <div className="result-glass-card">
        <div className="result-card-header">
          <div className="result-card-title">
            <Hash size={13} style={{ color: 'var(--accent-primary)' }} />
            <span>Complexity</span>
          </div>
        </div>

        <table className="complexity-table">
          <thead>
            <tr>
              <th style={{ width: '45%' }}>Metric</th>
              <th>Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Time Complexity</td>
              <td>
                <span className="complexity-value">{complexityInfo.time}</span>
              </td>
            </tr>
            <tr>
              <td>Auxiliary Space</td>
              <td>
                <span className="complexity-value">{complexityInfo.space}</span>
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="complexity-note">
                * {complexityInfo.note}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
