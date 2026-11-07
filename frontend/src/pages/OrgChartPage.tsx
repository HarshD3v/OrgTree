import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
  Node,
  Edge,
  NodeTypes,
  BackgroundVariant,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import './OrgChartPage.css';

import { useApp } from '../context/AppContext';
import { Employee } from '../types';
import { calculateDagreLayout } from '../utils/dagreLayout';
import { EmployeeNode } from '../components/tree/EmployeeNode';
import { OrgChartToolbar } from '../components/tree/OrgChartToolbar';
import { EmployeeProfileDrawer } from '../components/tree/EmployeeProfileDrawer';
import { AddEmployeeModal } from '../components/tree/OrgModals/AddEmployeeModal';
import { EditEmployeeModal } from '../components/tree/OrgModals/EditEmployeeModal';
import { TransferEmployeeModal } from '../components/tree/OrgModals/TransferEmployeeModal';
import { DeleteEmployeeModal } from '../components/tree/OrgModals/DeleteEmployeeModal';
import { EmptyState } from '../components/ui/EmptyState';
import { Button } from '../components/ui/Button';
import { Network, Sparkles } from 'lucide-react';

const nodeTypes: NodeTypes = {
  employeeNode: EmployeeNode,
};

const OrgChartCanvas: React.FC = () => {
  const { organization, refreshOrganization, setIsWelcomeOpen } = useApp();
  const reactFlow = useReactFlow();

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Layout & View State
  const [direction, setDirection] = useState<'TB' | 'LR'>('TB');
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());
  const [focusRootId, setFocusRootId] = useState<string | null>(null);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalManager, setAddModalManager] = useState<Employee | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editModalEmployee, setEditModalEmployee] = useState<Employee | null>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferModalEmployee, setTransferModalEmployee] = useState<Employee | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteModalEmployee, setDeleteModalEmployee] = useState<Employee | null>(null);

  const employees = useMemo(() => organization?.employees || [], [organization]);

  const employeeMap = useMemo(() => {
    const map = new Map<string, Employee>();
    for (const emp of employees) {
      map.set(emp.id, emp);
    }
    return map;
  }, [employees]);

  // Keep selectedEmployee updated when organization changes
  useEffect(() => {
    if (selectedEmployee) {
      const fresh = employeeMap.get(selectedEmployee.id);
      setSelectedEmployee(fresh || null);
    }
  }, [employeeMap]);

  // Branch collapse toggle
  const handleToggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Collapse / Expand All
  const handleExpandAll = useCallback(() => {
    setCollapsedIds(new Set());
  }, []);

  const handleCollapseAll = useCallback(() => {
    const managerIds = employees.filter((e) => e.isManager && !e.isRoot).map((e) => e.id);
    setCollapsedIds(new Set(managerIds));
  }, [employees]);

  // Add report entrypoint from node card
  const handleAddReport = useCallback((manager: Employee) => {
    setAddModalManager(manager);
    setIsAddModalOpen(true);
  }, []);

  // Select employee (opens profile drawer)
  const handleSelectEmployee = useCallback((emp: Employee) => {
    setSelectedEmployee(emp);
    setHighlightedId(emp.id);
  }, []);

  // Select by ID (from drawer links)
  const handleSelectEmployeeById = useCallback(
    (id: string) => {
      const emp = employeeMap.get(id);
      if (emp) {
        setSelectedEmployee(emp);
        setHighlightedId(emp.id);

        // Center on node if visible
        const node = reactFlow.getNode(id);
        if (node) {
          reactFlow.setCenter(node.position.x + 130, node.position.y + 55, {
            zoom: 1.1,
            duration: 600,
          });
        }
      }
    },
    [employeeMap, reactFlow],
  );

  // Toggle Focus Subtree
  const handleToggleFocus = useCallback((id: string) => {
    setFocusRootId((prev) => (prev === id ? null : id));
  }, []);

  // Search match selection
  const handleSelectSearchEmployee = useCallback(
    (emp: Employee) => {
      // 1. Expand all ancestors of this node if collapsed
      let curr = emp;
      const uncollapseSet = new Set<string>();
      while (curr && curr.managerId) {
        uncollapseSet.add(curr.managerId);
        const parent = employeeMap.get(curr.managerId);
        if (!parent) break;
        curr = parent;
      }

      setCollapsedIds((prev) => {
        const next = new Set(prev);
        for (const ancestorId of uncollapseSet) {
          next.delete(ancestorId);
        }
        return next;
      });

      // 2. Select and highlight
      setSelectedEmployee(emp);
      setHighlightedId(emp.id);

      // 3. Smooth pan and zoom to target employee
      setTimeout(() => {
        const targetNode = reactFlow.getNode(emp.id);
        if (targetNode) {
          reactFlow.setCenter(targetNode.position.x + 130, targetNode.position.y + 55, {
            zoom: 1.25,
            duration: 800,
          });
        }
      }, 100);
    },
    [employeeMap, reactFlow],
  );

  // Recalculate Dagre Layout
  const updateLayout = useCallback(() => {
    if (employees.length === 0) {
      setNodes([]);
      setEdges([]);
      return;
    }

    const { nodes: layoutNodes, edges: layoutEdges } = calculateDagreLayout(
      employees,
      {
        direction,
        collapsedIds,
        focusRootId,
      },
      selectedEmployee?.id || null,
      highlightedId,
      {
        onToggleCollapse: handleToggleCollapse,
        onAddReport: handleAddReport,
        onSelectEmployee: handleSelectEmployee,
        onFocusSubtree: handleToggleFocus,
      },
    );

    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [
    employees,
    direction,
    collapsedIds,
    focusRootId,
    selectedEmployee?.id,
    highlightedId,
    handleToggleCollapse,
    handleAddReport,
    handleSelectEmployee,
    handleToggleFocus,
    setNodes,
    setEdges,
  ]);

  useEffect(() => {
    updateLayout();
  }, [updateLayout]);

  // Fit view on initial load
  useEffect(() => {
    if (nodes.length > 0) {
      const timer = setTimeout(() => {
        reactFlow.fitView({ padding: 0.25, duration: 600 });
      }, 150);
      return () => clearTimeout(timer);
    }
  }, [direction, focusRootId]);

  // If organization is empty
  if (!organization || organization.empty || employees.length === 0) {
    return (
      <div className="org-chart-empty-container">
        <EmptyState
          icon={<Network size={36} />}
          badge="No Organization Loaded"
          badgeVariant="cyan"
          title="Organization Chart Visualizer"
          description="Load the sample tech startup or create a new rooted tree to visualize reporting structures, explore subtrees, and manage employees."
          action={
            <Button
              variant="primary"
              size="md"
              leftIcon={<Sparkles size={16} />}
              onClick={() => setIsWelcomeOpen(true)}
            >
              Load Sample Org
            </Button>
          }
        />
      </div>
    );
  }

  const focusEmp = focusRootId ? employeeMap.get(focusRootId) || null : null;
  const allCollapsed = collapsedIds.size > 0;

  return (
    <div className="org-chart-page-container">
      {/* Chart Control Toolbar */}
      <OrgChartToolbar
        onAddEmployee={() => {
          setAddModalManager(null);
          setIsAddModalOpen(true);
        }}
        onFitView={() => reactFlow.fitView({ padding: 0.25, duration: 600 })}
        onZoomIn={() => reactFlow.zoomIn({ duration: 300 })}
        onZoomOut={() => reactFlow.zoomOut({ duration: 300 })}
        onResetView={() => {
          reactFlow.setViewport({ x: 50, y: 50, zoom: 1 }, { duration: 600 });
          setFocusRootId(null);
          setHighlightedId(null);
        }}
        direction={direction}
        onToggleDirection={() => setDirection((d) => (d === 'TB' ? 'LR' : 'TB'))}
        focusEmployee={focusEmp}
        onClearFocus={() => setFocusRootId(null)}
        onSelectSearchEmployee={handleSelectSearchEmployee}
        onExpandAll={handleExpandAll}
        onCollapseAll={handleCollapseAll}
        allCollapsed={allCollapsed}
      />

      {/* Main React Flow Canvas */}
      <div className="org-flow-wrapper">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          nodesDraggable={true}
          nodesConnectable={false}
          elementsSelectable={true}
          fitView
          minZoom={0.2}
          maxZoom={2.5}
          proOptions={{ hideAttribution: true }}
          onPaneClick={() => {
            setHighlightedId(null);
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={18}
            size={1.1}
            color="rgba(255, 255, 255, 0.05)"
          />
          <Controls showInteractive={false} className="org-flow-controls" />
          <MiniMap
            className="org-flow-minimap"
            nodeColor={(n) => {
              const data = n.data as any;
              if (data?.isRoot) return '#D97706';
              if (data?.isManager) return '#6C9EFF';
              return '#4A5059';
            }}
            maskColor="rgba(17, 19, 21, 0.85)"
          />
        </ReactFlow>
      </div>

      {/* Employee Profile Drawer */}
      <EmployeeProfileDrawer
        employee={selectedEmployee}
        onClose={() => setSelectedEmployee(null)}
        onSelectEmployeeById={handleSelectEmployeeById}
        onOpenAddModal={(mgr) => {
          setAddModalManager(mgr);
          setIsAddModalOpen(true);
        }}
        onOpenEditModal={(emp) => {
          setEditModalEmployee(emp);
          setIsEditModalOpen(true);
        }}
        onOpenTransferModal={(emp) => {
          setTransferModalEmployee(emp);
          setIsTransferModalOpen(true);
        }}
        onOpenDeleteModal={(emp) => {
          setDeleteModalEmployee(emp);
          setIsDeleteModalOpen(true);
        }}
        isFocused={focusRootId === selectedEmployee?.id}
        onToggleFocus={handleToggleFocus}
      />

      {/* Employee Management Modals */}
      <AddEmployeeModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        preselectedManager={addModalManager}
        employees={employees}
        onEmployeeAdded={async (newEmp) => {
          await refreshOrganization();
          setSelectedEmployee(newEmp);
          setHighlightedId(newEmp.id);
        }}
      />

      <EditEmployeeModal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        employee={editModalEmployee}
        onEmployeeUpdated={async (updatedEmp) => {
          await refreshOrganization();
          setSelectedEmployee(updatedEmp);
        }}
      />

      <TransferEmployeeModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        employee={transferModalEmployee}
        employees={employees}
        onEmployeeTransferred={async () => {
          await refreshOrganization();
        }}
      />

      <DeleteEmployeeModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        employee={deleteModalEmployee}
        onEmployeeDeleted={async (deletedId) => {
          if (selectedEmployee?.id === deletedId) {
            setSelectedEmployee(null);
          }
          await refreshOrganization();
        }}
      />
    </div>
  );
};

export const OrgChartPage: React.FC = () => {
  return (
    <ReactFlowProvider>
      <OrgChartCanvas />
    </ReactFlowProvider>
  );
};
