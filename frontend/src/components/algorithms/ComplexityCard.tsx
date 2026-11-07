import React, { useState } from 'react';
import './ComplexityCard.css';
import { Card } from '../ui/Card';
import { Cpu, BookOpen, Layers, Info, CheckCircle2 } from 'lucide-react';

interface ComplexityCardProps {
  algorithm: 'PREORDER' | 'POSTORDER' | 'LEVEL_ORDER' | 'SEARCH';
  variant?: 'recursive' | 'iterative';
}

export const ComplexityCard: React.FC<ComplexityCardProps> = ({
  algorithm,
  variant = 'recursive',
}) => {
  const [activeTab, setActiveTab] = useState<'active' | 'deep-dive'>('active');

  const getAlgorithmDetails = () => {
    if (algorithm === 'PREORDER') {
      if (variant === 'iterative') {
        return {
          title: 'Preorder Traversal (Iterative Stack)',
          time: 'O(N)',
          timeNote: 'Every node popped and visited exactly once.',
          auxSpace: 'O(H) - O(N)',
          auxSpaceNote: 'Explicit stack stores at most the longest path plus siblings. Skewed: O(1) to O(N).',
          outputSpace: 'O(N)',
          outputSpaceNote: 'std::vector<std::string> holds final N employee IDs.',
          dataStructure: 'Explicit Stack (std::vector<const Employee*>)',
          orderRule: 'Root → Subtree 1 → Subtree 2 → ... → Subtree K',
          explanation:
            'Iterative DFS replaces compiler recursion with an explicit LIFO vector. Crucially, children must be pushed in reverse order (right-to-left) so the leftmost child remains on top and is visited first.',
        };
      } else {
        return {
          title: 'Preorder Traversal (Recursive DFS)',
          time: 'O(N)',
          timeNote: 'Every node visited exactly once in preorder.',
          auxSpace: 'O(H)',
          auxSpaceNote: 'Auxiliary recursion depth is strictly bounded by tree height H.',
          outputSpace: 'O(N)',
          outputSpaceNote: 'std::vector<std::string> holds all N employee IDs.',
          dataStructure: 'Program Call Stack (Runtime Activation Frames)',
          orderRule: 'Root → Subtree 1 → Subtree 2 → ... → Subtree K',
          explanation:
            'Nodes are processed immediately upon discovery before recursing into children. Ideal for hierarchical serialization, prefix expressions, and structural cloning.',
        };
      }
    } else if (algorithm === 'POSTORDER') {
      if (variant === 'iterative') {
        return {
          title: 'Postorder Traversal (Two-Stack Iterative)',
          time: 'O(N)',
          timeNote: 'Each node is pushed and popped from S1 and S2 exactly once (2N operations).',
          auxSpace: 'O(N)',
          auxSpaceNote: 'Stack 2 accumulates all N nodes before being popped in reverse postorder.',
          outputSpace: 'O(N)',
          outputSpaceNote: 'std::vector<std::string> holds final N employee IDs.',
          dataStructure: 'Two Explicit Stacks (std::vector<const Employee*> s1, s2)',
          orderRule: 'Subtree 1 → Subtree 2 → ... → Subtree K → Root',
          explanation:
            'A classic ADS algorithm. Stack 1 processes nodes and pushes to Stack 2 while queuing children left-to-right. Popping Stack 2 completely yields true postorder without complex parent pointer backtracking.',
        };
      } else {
        return {
          title: 'Postorder Traversal (Recursive DFS)',
          time: 'O(N)',
          timeNote: 'Every node visited exactly once in postorder.',
          auxSpace: 'O(H)',
          auxSpaceNote: 'Auxiliary call stack bounded by maximum tree height H.',
          outputSpace: 'O(N)',
          outputSpaceNote: 'std::vector<std::string> holds all N employee IDs.',
          dataStructure: 'Program Call Stack (Runtime Activation Frames)',
          orderRule: 'Subtree 1 → Subtree 2 → ... → Subtree K → Root',
          explanation:
            'A bottom-up traversal. All descendants of a node are evaluated before the parent node itself. Ideal for bottom-up metric aggregation (headcount, salary rollups) and safe subtree deallocation.',
        };
      }
    } else if (algorithm === 'LEVEL_ORDER') {
      return {
        title: 'Level-Order Traversal (BFS)',
        time: 'O(N)',
        timeNote: 'Every node enqueued and dequeued exactly once.',
        auxSpace: 'O(W)',
        auxSpaceNote: 'Queue size bounded by maximum tree width W (max nodes at any single level).',
        outputSpace: 'O(N)',
        outputSpaceNote: 'std::vector<std::string> holds final N employee IDs.',
        dataStructure: 'FIFO Queue (std::queue<const Employee*>)',
        orderRule: 'Level 0 (Root) → Level 1 → Level 2 → ... → Level H',
        explanation:
          'Breadth-first search using a genuine FIFO queue. Explores nodes level-by-level horizontally. Ideal for organizational depth views and computing shortest unweighted reporting paths.',
      };
    } else {
      // SEARCH
      return {
        title: 'General Tree Search (DFS Preorder)',
        time: 'O(N) worst / O(1) best',
        timeNote: 'Visits nodes until target ID or name is found. Worst-case traverses all N nodes.',
        auxSpace: 'O(H)',
        auxSpaceNote: 'Auxiliary recursion depth bounded by tree height H.',
        outputSpace: 'O(1)',
        outputSpaceNote: 'Returns matching node pointer or ID string directly.',
        dataStructure: 'Program Call Stack with Backtracking',
        orderRule: 'Recursive Branch Search until Target Match or Exhausted',
        explanation:
          'Unlike binary search trees, an unindexed general tree has no key-ordering invariant. Pure tree search requires O(N) traversal. (Our C++ backend supplements this with an O(1) hash index for instant primary lookups).',
      };
    }
  };

  const details = getAlgorithmDetails();

  return (
    <Card
      className="algo-complexity-card"
      header={
        <div className="complexity-header-flex">
          <div className="complexity-title-group">
            <Cpu size={16} className="complexity-icon" />
            <h4>{details.title}</h4>
          </div>
          <div className="complexity-tab-toggle">
            <button
              className={`complexity-tab-btn ${activeTab === 'active' ? 'active' : ''}`}
              onClick={() => setActiveTab('active')}
            >
              Active Complexity
            </button>
            <button
              className={`complexity-tab-btn ${activeTab === 'deep-dive' ? 'active' : ''}`}
              onClick={() => setActiveTab('deep-dive')}
            >
              Big-O Guide & Theory
            </button>
          </div>
        </div>
      }
    >
      {activeTab === 'active' ? (
        <div className="complexity-active-content">
          <div className="complexity-grid">
            <div className="complexity-metric-box">
              <span className="metric-label">Time Complexity</span>
              <span className="metric-val mono">{details.time}</span>
              <span className="metric-desc">{details.timeNote}</span>
            </div>

            <div className="complexity-metric-box">
              <span className="metric-label">Auxiliary Working Space</span>
              <span className="metric-val mono space">{details.auxSpace}</span>
              <span className="metric-desc">{details.auxSpaceNote}</span>
            </div>

            <div className="complexity-metric-box">
              <span className="metric-label">Output Vector Storage</span>
              <span className="metric-val mono output">{details.outputSpace}</span>
              <span className="metric-desc">{details.outputSpaceNote}</span>
            </div>

            <div className="complexity-metric-box">
              <span className="metric-label">Underlying Data Structure</span>
              <span className="metric-ds mono">{details.dataStructure}</span>
              <span className="metric-desc">Hardware/runtime structure driving state.</span>
            </div>

            <div className="complexity-metric-box wide">
              <span className="metric-label">Evaluation Rule & Algorithmic Principle</span>
              <span className="metric-rule mono">{details.orderRule}</span>
              <span className="metric-desc">{details.explanation}</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="complexity-deep-dive-content">
          {/* ADS Variable Definitions */}
          <div className="deep-dive-section">
            <h5 className="section-title">
              <BookOpen size={14} /> Tree Metric Definitions
            </h5>
            <div className="definitions-grid">
              <div className="def-item">
                <span className="def-term mono">N</span>
                <span className="def-text">
                  Total node count in tree (\(N \ge 1\)). Both full tree traversals visit all \(N\) nodes.
                </span>
              </div>
              <div className="def-item">
                <span className="def-term mono">H</span>
                <span className="def-text">
                  Height of the tree (maximum depth of any leaf from root, \(0 \le H \le N-1\)). Bounding factor for DFS call stack.
                </span>
              </div>
              <div className="def-item">
                <span className="def-term mono">W</span>
                <span className="def-text">
                  Maximum width of the tree (maximum number of nodes residing at any single depth). Bounding factor for BFS queue.
                </span>
              </div>
            </div>
          </div>

          {/* Key ADS Invariant: Why O(H) != O(log N) */}
          <div className="deep-dive-callout">
            <div className="callout-header">
              <Info size={15} />
              <span>Core ADS Distinction: Why \(O(H) \neq O(\log N)\) in General Trees</span>
            </div>
            <p>
              In balanced binary search trees (e.g., AVL, Red-Black trees), tree height is mathematically constrained to \(H = \lceil \log_2 N \rceil\).
              However, <strong>Rooted General Trees have no balancing invariants</strong>:
            </p>
            <ul>
              <li>
                <strong>Skewed Hierarchy:</strong> If every manager has exactly one direct report, the tree degenerates into a linked list where \(H = N - 1 = O(N)\).
              </li>
              <li>
                <strong>Flat Hierarchy:</strong> If the CEO directly manages \(N-1\) employees, \(H = 1\) and maximum width \(W = N - 1 = O(N)\).
              </li>
              <li>
                Therefore, DFS auxiliary space is \(O(H)\), which ranges between \(\Omega(1)\) and \(O(N)\). It is mathematically inaccurate to claim \(O(\log N)\) space for general trees!
              </li>
            </ul>
          </div>

          {/* Auxiliary Space vs Output Storage */}
          <div className="deep-dive-callout subtle">
            <div className="callout-header">
              <Layers size={15} />
              <span>Auxiliary Space vs. Output Vector Storage</span>
            </div>
            <p>
              <strong>Auxiliary Space</strong> measures only the extra temporary memory required during algorithm execution (call stack activation records, explicit std::vector stack, or std::queue).
              <br />
              <strong>Output Storage</strong> represents the container storing the final sequence (e.g., <code>std::vector&lt;std::string&gt;</code>), which always requires \(O(N)\) space to hold all \(N\) IDs.
            </p>
          </div>

          {/* Big-O Quick Guide */}
          <div className="deep-dive-section">
            <h5 className="section-title">
              <CheckCircle2 size={14} /> Big-O Notation Reference
            </h5>
            <div className="big-o-table-wrapper">
              <table className="big-o-guide-table">
                <thead>
                  <tr>
                    <th>Notation</th>
                    <th>Complexity Class</th>
                    <th>OrgTree Manifestation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="mono accent-green">O(1)</td>
                    <td>Constant Time/Space</td>
                    <td>Hash index lookup (<code>idIndex.find(id)</code>), root pointer retrieval.</td>
                  </tr>
                  <tr>
                    <td className="mono accent-cyan">O(log N)</td>
                    <td>Logarithmic</td>
                    <td>Binary search over sorted collections. Not applicable to unindexed general trees.</td>
                  </tr>
                  <tr>
                    <td className="mono accent-purple">O(H)</td>
                    <td>Height-Bounded</td>
                    <td>Recursive DFS call stack depth; bounded between \(O(1)\) and \(O(N)\).</td>
                  </tr>
                  <tr>
                    <td className="mono accent-amber">O(W)</td>
                    <td>Width-Bounded</td>
                    <td>BFS queue memory footprint; stores nodes of the widest level (\(1 \le W \le N\)).</td>
                  </tr>
                  <tr>
                    <td className="mono accent-blue">O(N)</td>
                    <td>Linear Time/Space</td>
                    <td>Complete traversals visiting all \(N\) nodes; output vector storage.</td>
                  </tr>
                  <tr>
                    <td className="mono accent-rose">O(N^2)</td>
                    <td>Quadratic</td>
                    <td>Naive unindexed ancestor searches or pairwise cycle validation.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Full Comparative Matrix Table */}
          <div className="deep-dive-section">
            <h5 className="section-title">
              <Cpu size={14} /> Comprehensive 6-Variant Complexity Matrix
            </h5>
            <div className="big-o-table-wrapper">
              <table className="big-o-matrix-table">
                <thead>
                  <tr>
                    <th>Algorithm Variant</th>
                    <th>Time</th>
                    <th>Auxiliary Space</th>
                    <th>Output Space</th>
                    <th>Underlying Data Structure</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className={algorithm === 'PREORDER' && variant === 'recursive' ? 'active-row' : ''}>
                    <td><strong>Preorder (Recursive)</strong></td>
                    <td className="mono">O(N)</td>
                    <td className="mono">O(H)</td>
                    <td className="mono">O(N)</td>
                    <td>Call Stack (DFS)</td>
                  </tr>
                  <tr className={algorithm === 'PREORDER' && variant === 'iterative' ? 'active-row' : ''}>
                    <td><strong>Preorder (Iterative)</strong></td>
                    <td className="mono">O(N)</td>
                    <td className="mono">O(H) - O(N)</td>
                    <td className="mono">O(N)</td>
                    <td>Explicit Stack (std::vector) [reverse push]</td>
                  </tr>
                  <tr className={algorithm === 'POSTORDER' && variant === 'recursive' ? 'active-row' : ''}>
                    <td><strong>Postorder (Recursive)</strong></td>
                    <td className="mono">O(N)</td>
                    <td className="mono">O(H)</td>
                    <td className="mono">O(N)</td>
                    <td>Call Stack (DFS)</td>
                  </tr>
                  <tr className={algorithm === 'POSTORDER' && variant === 'iterative' ? 'active-row' : ''}>
                    <td><strong>Postorder (Two-Stack Iterative)</strong></td>
                    <td className="mono">O(N)</td>
                    <td className="mono">O(N)</td>
                    <td className="mono">O(N)</td>
                    <td>Two Stacks (S1 & S2 vectors)</td>
                  </tr>
                  <tr className={algorithm === 'LEVEL_ORDER' ? 'active-row' : ''}>
                    <td><strong>Level-Order (BFS)</strong></td>
                    <td className="mono">O(N)</td>
                    <td className="mono">O(W)</td>
                    <td className="mono">O(N)</td>
                    <td>FIFO Queue (std::queue)</td>
                  </tr>
                  <tr className={algorithm === 'SEARCH' ? 'active-row' : ''}>
                    <td><strong>Employee Search (DFS)</strong></td>
                    <td className="mono">O(N) worst / O(1) best</td>
                    <td className="mono">O(H)</td>
                    <td className="mono">O(1)</td>
                    <td>Call Stack with Backtracking</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
};
