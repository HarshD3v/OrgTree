import React from 'react';
import './AlgorithmPseudocodeCard.css';
import { Card } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Code2, Info } from 'lucide-react';

interface PseudocodeLine {
  lineNum: number;
  code: string;
  comment?: string;
}

interface AlgorithmPseudocodeCardProps {
  algorithm: 'PREORDER' | 'POSTORDER' | 'LEVEL_ORDER' | 'SEARCH';
  variant: 'recursive' | 'iterative';
  currentLine?: number;
  action?: string;
}

export const AlgorithmPseudocodeCard: React.FC<AlgorithmPseudocodeCardProps> = ({
  algorithm,
  variant,
  currentLine = 0,
  action,
}) => {
  const getPseudocodeData = (): {
    title: string;
    variantLabel: string;
    note: string;
    lines: PseudocodeLine[];
  } => {
    if (algorithm === 'PREORDER') {
      if (variant === 'iterative') {
        return {
          title: 'Iterative Preorder Traversal',
          variantLabel: 'Explicit Stack (LIFO)',
          note: 'Key Invariant: Children are pushed onto the explicit stack in REVERSE order (right-to-left) so that the leftmost child pops first.',
          lines: [
            { lineNum: 1, code: 'stack.push(root);', comment: '// Push root to initialize traversal' },
            { lineNum: 2, code: 'while (!stack.empty()) {', comment: '// Loop until stack is exhausted' },
            { lineNum: 2, code: '    curr = stack.pop();', comment: '// Retrieve next node from stack top' },
            { lineNum: 3, code: '    visit(curr);', comment: '// Process current node before children' },
            { lineNum: 4, code: '    for (child in curr->children.reversed())', comment: '// Reverse order child push' },
            { lineNum: 4, code: '        stack.push(child);', comment: '// Leftmost child lands at stack top' },
            { lineNum: 5, code: '}', comment: '// Traversal complete' },
          ],
        };
      } else {
        return {
          title: 'Recursive Preorder Traversal',
          variantLabel: 'Call Stack (DFS)',
          note: 'Nodes are visited immediately upon discovery. The runtime execution call stack maintains activation records up to depth H.',
          lines: [
            { lineNum: 1, code: 'void preorder(Node* u) {', comment: '// Push activation frame to call stack' },
            { lineNum: 2, code: '    visit(u);', comment: '// Root is visited BEFORE all child subtrees' },
            { lineNum: 3, code: '    for (Node* v : u->children)', comment: '// Traverse children from left to right' },
            { lineNum: 4, code: '        preorder(v);', comment: '// Recurse into child subtree' },
            { lineNum: 4, code: '    return;', comment: '// Pop activation frame from call stack' },
            { lineNum: 5, code: '}', comment: '// Subtree traversal complete' },
          ],
        };
      }
    } else if (algorithm === 'POSTORDER') {
      if (variant === 'iterative') {
        return {
          title: 'Iterative Postorder Traversal',
          variantLabel: 'Two Stacks (S1 & S2)',
          note: 'Stack 1 drives breadth-first style traversal; popped items enter Stack 2. Popping Stack 2 produces the exact postorder sequence.',
          lines: [
            { lineNum: 1, code: 'stack1.push(root);', comment: '// Phase 1: Initialize Stack 1' },
            { lineNum: 2, code: 'while (!stack1.empty()) {', comment: '// Phase 1 processing loop' },
            { lineNum: 3, code: '    curr = stack1.pop(); stack2.push(curr);', comment: '// Move current to Stack 2' },
            { lineNum: 4, code: '    for (child in curr->children)', comment: '// Push children to Stack 1' },
            { lineNum: 4, code: '        stack1.push(child);', comment: '// Left-to-right order' },
            { lineNum: 5, code: '// Phase 2: Pop Stack 2 to visit nodes', comment: '// Transition to output phase' },
            { lineNum: 6, code: 'while (!stack2.empty()) {', comment: '// Unwind Stack 2' },
            { lineNum: 6, code: '    visit(stack2.pop());', comment: '// Yields exact postorder sequence' },
            { lineNum: 7, code: '}', comment: '// Iterative postorder complete' },
          ],
        };
      } else {
        return {
          title: 'Recursive Postorder Traversal',
          variantLabel: 'Call Stack (DFS)',
          note: 'All child subtrees are evaluated completely before the current node is visited. Ideal for bottom-up metric aggregation and deallocation.',
          lines: [
            { lineNum: 1, code: 'void postorder(Node* u) {', comment: '// Push activation frame to call stack' },
            { lineNum: 2, code: '    for (Node* v : u->children)', comment: '// Recurse on all child subtrees first' },
            { lineNum: 2, code: '        postorder(v);', comment: '// Descend into children' },
            { lineNum: 3, code: '    visit(u);', comment: '// Visit node AFTER all descendants' },
            { lineNum: 4, code: '    return;', comment: '// Pop activation frame from call stack' },
            { lineNum: 5, code: '}', comment: '// Subtree traversal complete' },
          ],
        };
      }
    } else if (algorithm === 'LEVEL_ORDER') {
      return {
        title: 'Level-Order Traversal (BFS)',
        variantLabel: 'FIFO Queue',
        note: 'Breadth-First Search using std::queue. Dequeues from FRONT and enqueues children at REAR, exploring tree level-by-level.',
        lines: [
          { lineNum: 1, code: 'queue.push(root);', comment: '// Enqueue root at REAR' },
          { lineNum: 2, code: 'while (!queue.empty()) {', comment: '// Process until queue is empty' },
          { lineNum: 2, code: '    curr = queue.pop();', comment: '// Dequeue node from FRONT' },
          { lineNum: 3, code: '    visit(curr);', comment: '// Process node at current depth' },
          { lineNum: 4, code: '    for (child in curr->children)', comment: '// Enqueue children left-to-right' },
          { lineNum: 4, code: '        queue.push(child);', comment: '// Add to REAR of queue' },
          { lineNum: 5, code: '}', comment: '// Level-order complete' },
        ],
      };
    } else {
      // SEARCH
      return {
        title: 'DFS Employee Search',
        variantLabel: 'Call Stack with Backtracking',
        note: 'Recursively inspects nodes via DFS preorder until target employee ID/name matches, or backtracks when child subtrees are exhausted.',
        lines: [
          { lineNum: 1, code: 'bool search(Node* u, query) {', comment: '// Push frame to call stack' },
          { lineNum: 2, code: '    examine(u);', comment: '// Check current employee ID & name' },
          { lineNum: 3, code: '    if (u->id == query || match(u))', comment: '// Check match condition' },
          { lineNum: 3, code: '        return true;', comment: '// Target found! Unwind stack' },
          { lineNum: 4, code: '    for (Node* v : u->children)', comment: '// Search child subtrees' },
          { lineNum: 4, code: '        if (search(v, query)) return true;', comment: '// Target found in subtree' },
          { lineNum: 5, code: '    backtrack(); return false;', comment: '// Target not in subtree; pop stack' },
          { lineNum: 6, code: '}', comment: '// Search terminated' },
        ],
      };
    }
  };

  const data = getPseudocodeData();

  return (
    <Card
      className="algo-pseudocode-card"
      header={
        <div className="pseudocode-header-flex">
          <div className="pseudocode-title-group">
            <Code2 size={16} className="pseudocode-icon" />
            <h4 className="pseudocode-title">{data.title}</h4>
          </div>
          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
            {action && (
              <Badge variant="info" size="sm">
                {action}
              </Badge>
            )}
            <Badge variant="neutral" size="sm">
              {data.variantLabel}
            </Badge>
          </div>
        </div>
      }
    >
      <div className="pseudocode-note">
        <Info size={13} className="note-icon" />
        <span>{data.note}</span>
      </div>

      <div className="pseudocode-container font-mono">
        {data.lines.map((line, idx) => {
          const isActive = line.lineNum === currentLine;
          return (
            <div
              key={idx}
              className={`pseudocode-line ${isActive ? 'is-active-line' : ''}`}
            >
              <span className="line-num-gutter">{line.lineNum}</span>
              <span className="line-code-text">{line.code}</span>
              {line.comment && <span className="line-comment-text">{line.comment}</span>}
              {isActive && (
                <span className="active-line-indicator" title="Current Executing Line">
                  ▶
                </span>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
};
