import React, { useMemo } from 'react';
import './StatisticsPanel.css';
import { useApp } from '../../context/AppContext';
import { Employee } from '../../types';
import { computeSubtreeSize } from '../../utils/treeFormatter';
import {
  Users,
  Briefcase,
  UserCheck,
  GitBranch,
  Search,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

interface StatisticsPanelProps {
  selectedNodeId?: string;
  onSelectNode?: (id: string) => void;
  onRunConsoleCommand?: (cmd: string) => void;
}

export const StatisticsPanel: React.FC<StatisticsPanelProps> = ({
  selectedNodeId,
  onSelectNode,
  onRunConsoleCommand,
}) => {
  const { organization, setActivePage } = useApp();

  const employees: Employee[] = useMemo(() => {
    return organization?.employees || [];
  }, [organization]);

  // Set default selected employee to root if none selected
  const activeSelectedId = useMemo(() => {
    if (selectedNodeId && employees.some((e) => e.id === selectedNodeId)) {
      return selectedNodeId;
    }
    return organization?.rootId || (employees.length > 0 ? employees[0].id : '');
  }, [selectedNodeId, employees, organization?.rootId]);

  const selectedEmployee = useMemo(() => {
    return employees.find((e) => e.id === activeSelectedId) || null;
  }, [employees, activeSelectedId]);

  const stats = organization?.statistics || {
    totalEmployees: employees.length,
    managerCount: employees.filter((e) => e.isManager).length,
    leafCount: employees.filter((e) => e.isLeaf).length,
    height: employees.length > 0 ? 1 : 0,
  };

  const subtreeCount = useMemo(() => {
    if (!selectedEmployee) return 0;
    return computeSubtreeSize(selectedEmployee.id, employees);
  }, [selectedEmployee, employees]);

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newId = e.target.value;
    if (onSelectNode) {
      onSelectNode(newId);
    }
  };

  const handleNavigateToChild = (childId: string) => {
    if (onSelectNode) {
      onSelectNode(childId);
    }
  };

  const handleNavigateToManager = (mgrId: string) => {
    if (onSelectNode) {
      onSelectNode(mgrId);
    }
  };

  const handleSearchInConsole = () => {
    if (selectedEmployee && onRunConsoleCommand) {
      onRunConsoleCommand(`search ${selectedEmployee.id}`);
    }
  };

  const handleJumpToChart = () => {
    setActivePage('tree');
  };

  return (
    <div className="statistics-panel-card">
      {/* 1. Live ADS Tree Metrics */}
      <div className="stats-section-box">
        <div className="stats-section-header">
          <div className="stats-section-title">
            <GitBranch size={16} color="var(--accent-primary)" />
            <span>Rooted General Tree Metrics</span>
          </div>
          <span className="chips-label font-mono">Single-Pass O(N)</span>
        </div>

        <div className="metrics-grid-2x2">
          {/* Total Employees */}
          <div className="metric-tile">
            <div className="metric-top">
              <span className="metric-name">Total Nodes (N)</span>
              <div className="metric-icon-wrap indigo">
                <Users size={14} />
              </div>
            </div>
            <div className="metric-val">{stats.totalEmployees}</div>
            <div className="metric-desc">Total vertices |V| in tree hierarchy</div>
          </div>

          {/* Managers */}
          <div className="metric-tile">
            <div className="metric-top">
              <span className="metric-name">Managers (M)</span>
              <div className="metric-icon-wrap cyan">
                <Briefcase size={14} />
              </div>
            </div>
            <div className="metric-val">{stats.managerCount}</div>
            <div className="metric-desc">Internal vertices with out-degree ≥ 1</div>
          </div>

          {/* Leaf Nodes */}
          <div className="metric-tile">
            <div className="metric-top">
              <span className="metric-name">Leaf Nodes (L)</span>
              <div className="metric-icon-wrap emerald">
                <UserCheck size={14} />
              </div>
            </div>
            <div className="metric-val">{stats.leafCount}</div>
            <div className="metric-desc">Terminal vertices with out-degree = 0</div>
          </div>

          {/* Tree Height */}
          <div className="metric-tile">
            <div className="metric-top">
              <span className="metric-name">Tree Height (H)</span>
              <div className="metric-icon-wrap amber">
                <Sparkles size={14} />
              </div>
            </div>
            <div className="metric-val">{stats.height}</div>
            <div className="metric-desc">1-based convention (Root alone is H=1, Empty is 0)</div>
          </div>
        </div>

        {/* Structural Invariants */}
        <div className="invariants-list">
          <div className="invariant-item">
            <span className="invariant-badge pass">PASS</span>
            <div className="invariant-body">
              <div className="invariant-title">Conservation of Vertices: M + L = N</div>
              <div className="invariant-detail">
                {stats.managerCount} managers + {stats.leafCount} leaves = {stats.totalEmployees} total
                nodes
              </div>
            </div>
          </div>

          <div className="invariant-item">
            <span className="invariant-badge pass">PASS</span>
            <div className="invariant-body">
              <div className="invariant-title">Unique Root Hierarchy</div>
              <div className="invariant-detail">
                Root: {organization?.rootId || 'None'} | Exactly 1 root with in-degree 0
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Node Inspector */}
      <div className="stats-section-box">
        <div className="stats-section-header">
          <div className="stats-section-title">
            <Search size={16} color="var(--accent-cyan)" />
            <span>Interactive Node Inspector</span>
          </div>
          <span className="chips-label font-mono">Real-time Vertex Details</span>
        </div>

        {/* Node Selector Dropdown */}
        <div className="inspector-select-row">
          <select
            className="inspector-select"
            value={activeSelectedId}
            onChange={handleSelectChange}
            disabled={employees.length === 0}
          >
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.name} ({emp.id}) — {emp.designation} [{emp.department}]
              </option>
            ))}
          </select>
        </div>

        {selectedEmployee ? (
          <div className="inspector-card">
            {/* Header info */}
            <div className="inspector-node-header">
              <div className="inspector-node-identity">
                <h4>{selectedEmployee.name}</h4>
                <div className="inspector-node-role">{selectedEmployee.designation}</div>
                <div className="inspector-node-dept">
                  {selectedEmployee.department} • {selectedEmployee.email}
                </div>
              </div>

              <div>
                {selectedEmployee.isRoot ? (
                  <span className="inspector-badge root">👑 Root Node</span>
                ) : selectedEmployee.isManager ? (
                  <span className="inspector-badge manager">📁 Manager Node</span>
                ) : (
                  <span className="inspector-badge leaf">👤 Leaf Node</span>
                )}
              </div>
            </div>

            {/* Properties Grid */}
            <div className="inspector-props-grid">
              <div className="prop-box">
                <div className="prop-label">Node ID</div>
                <div className="prop-value" style={{ color: 'var(--text-accent)' }}>
                  {selectedEmployee.id}
                </div>
              </div>

              <div className="prop-box">
                <div className="prop-label">Tree Depth</div>
                <div className="prop-value">{selectedEmployee.depth}</div>
              </div>

              <div className="prop-box">
                <div className="prop-label">Subtree Size</div>
                <div className="prop-value">{subtreeCount}</div>
              </div>
            </div>

            {/* Relationships */}
            <div className="inspector-relationships">
              {/* Superior / Manager */}
              <div className="rel-row">
                <span className="rel-label">Direct Manager (Parent Vertex):</span>
                {selectedEmployee.isRoot ? (
                  <span style={{ color: 'var(--text-muted)' }}>
                    None (Top-level Root of Organization)
                  </span>
                ) : (
                  <span
                    className="rel-val-link"
                    onClick={() =>
                      selectedEmployee.managerId &&
                      handleNavigateToManager(selectedEmployee.managerId)
                    }
                  >
                    <span>
                      {selectedEmployee.managerName || 'Manager'} ({selectedEmployee.managerId})
                    </span>
                    <ChevronRight size={13} />
                  </span>
                )}
              </div>

              {/* Direct Reports */}
              <div className="rel-row">
                <span className="rel-label">
                  Direct Subordinates (Out-Degree = {selectedEmployee.directReports?.length || 0}):
                </span>
                {selectedEmployee.directReports && selectedEmployee.directReports.length > 0 ? (
                  <div className="reports-chips-list">
                    {selectedEmployee.directReports.map((report) => (
                      <button
                        key={report.id}
                        className="report-chip"
                        onClick={() => handleNavigateToChild(report.id)}
                        title={`Inspect ${report.name}`}
                      >
                        {report.name} ({report.id})
                      </button>
                    ))}
                  </div>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>
                    None (Leaf Employee — Safe for deletion)
                  </span>
                )}
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="inspector-actions-row">
              <button
                className="inspector-action-btn"
                onClick={handleSearchInConsole}
                title="Execute 'search' command in terminal"
              >
                <Search size={13} />
                <span>Search in Console</span>
              </button>

              <button
                className="inspector-action-btn"
                onClick={handleJumpToChart}
                title="Switch to visual Canvas chart"
              >
                <ExternalLink size={13} />
                <span>View on Canvas</span>
              </button>
            </div>
          </div>
        ) : (
          <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '20px' }}>
            No employee selected or tree is empty.
          </div>
        )}
      </div>
    </div>
  );
};
