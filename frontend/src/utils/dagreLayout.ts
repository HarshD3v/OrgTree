import dagre from 'dagre';
import { Node, Edge, Position, MarkerType } from '@xyflow/react';
import { Employee } from '../types';

export interface LayoutOptions {
  direction?: 'TB' | 'LR';
  nodeWidth?: number;
  nodeHeight?: number;
  collapsedIds?: Set<string>;
  focusRootId?: string | null;
}

export interface EmployeeNodeData {
  employee: Employee;
  isManager: boolean;
  isRoot: boolean;
  isLeaf: boolean;
  isCollapsed: boolean;
  isFocused: boolean;
  isSelected: boolean;
  isHighlighted: boolean;
  isDirectReport?: boolean;
  isDimmed?: boolean;
  childCount: number;
  direction?: 'TB' | 'LR';
  onToggleCollapse: (id: string) => void;
  onAddReport: (manager: Employee) => void;
  onSelectEmployee: (emp: Employee) => void;
  onFocusSubtree: (id: string) => void;
}

/**
 * Collects all descendant IDs of a given root node.
 */
export function getSubtreeIds(rootId: string, employeeMap: Map<string, Employee>): Set<string> {
  const result = new Set<string>();
  const queue = [rootId];
  result.add(rootId);

  while (queue.length > 0) {
    const currId = queue.shift()!;
    const emp = employeeMap.get(currId);
    if (emp && emp.directReports) {
      for (const rep of emp.directReports) {
        if (!result.has(rep.id)) {
          result.add(rep.id);
          queue.push(rep.id);
        }
      }
    }
  }

  return result;
}

/**
 * Collects the path of ancestor IDs from root down to a target employee.
 */
export function getPathFromRoot(targetId: string, employeeMap: Map<string, Employee>): Set<string> {
  const path = new Set<string>();
  let curr: Employee | undefined = employeeMap.get(targetId);
  while (curr) {
    path.add(curr.id);
    if (!curr.managerId) break;
    curr = employeeMap.get(curr.managerId);
  }
  return path;
}

/**
 * Calculates hierarchical layout using Dagre with clean orthogonal routing.
 */
export function calculateDagreLayout(
  employees: Employee[],
  options: LayoutOptions = {},
  selectedId: string | null = null,
  highlightedId: string | null = null,
  callbacks: {
    onToggleCollapse: (id: string) => void;
    onAddReport: (manager: Employee) => void;
    onSelectEmployee: (emp: Employee) => void;
    onFocusSubtree: (id: string) => void;
  },
): { nodes: Node[]; edges: Edge[] } {
  const {
    direction = 'TB',
    nodeWidth = 240,
    nodeHeight = 98,
    collapsedIds = new Set<string>(),
    focusRootId = null,
  } = options;

  if (!employees || employees.length === 0) {
    return { nodes: [], edges: [] };
  }

  const employeeMap = new Map<string, Employee>();
  for (const emp of employees) {
    employeeMap.set(emp.id, emp);
  }

  // Determine active subtree if focusRootId is set
  let allowedSubtreeIds: Set<string> | null = null;
  if (focusRootId && employeeMap.has(focusRootId)) {
    allowedSubtreeIds = getSubtreeIds(focusRootId, employeeMap);
  }

  // Determine hidden nodes based on collapsed parents
  const hiddenNodeIds = new Set<string>();
  for (const collapsedId of collapsedIds) {
    const descendants = getSubtreeIds(collapsedId, employeeMap);
    descendants.delete(collapsedId); // Keep the parent visible
    for (const dId of descendants) {
      hiddenNodeIds.add(dId);
    }
  }

  // Filter visible employees
  const visibleEmployees = employees.filter((emp) => {
    if (allowedSubtreeIds && !allowedSubtreeIds.has(emp.id)) {
      return false;
    }
    if (hiddenNodeIds.has(emp.id)) {
      return false;
    }
    return true;
  });

  const visibleIds = new Set(visibleEmployees.map((e) => e.id));
  const isHorizontal = direction === 'LR';

  // Compute branch highlights & paths
  let activeBranchIds: Set<string> | null = null;
  let directReportIds = new Set<string>();

  if (selectedId && employeeMap.has(selectedId)) {
    const selEmp = employeeMap.get(selectedId)!;
    if (selEmp.isManager) {
      // Highlight complete reporting branch under this manager
      activeBranchIds = getSubtreeIds(selectedId, employeeMap);
      if (selEmp.directReports) {
        for (const rep of selEmp.directReports) {
          directReportIds.add(rep.id);
        }
      }
    } else {
      // Leaf employee selected: highlight employee and path to root
      activeBranchIds = getPathFromRoot(selectedId, employeeMap);
    }
  } else if (highlightedId && employeeMap.has(highlightedId)) {
    // Search match: highlight employee and its path from root
    activeBranchIds = getPathFromRoot(highlightedId, employeeMap);
  }

  // Initialize Dagre graph with generous spacing to eliminate overlaps
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));
  dagreGraph.setGraph({
    rankdir: direction,
    nodesep: isHorizontal ? 52 : 68,
    ranksep: isHorizontal ? 100 : 90,
    marginx: 36,
    marginy: 36,
  });

  // Add nodes to Dagre
  for (const emp of visibleEmployees) {
    dagreGraph.setNode(emp.id, { width: nodeWidth, height: nodeHeight });
  }

  // Add edges to Dagre with clean orthogonal routing and background z-index
  const edges: Edge[] = [];
  for (const emp of visibleEmployees) {
    if (emp.managerId && visibleIds.has(emp.managerId)) {
      dagreGraph.setEdge(emp.managerId, emp.id);

      // Check whether this edge is part of the highlighted branch/path
      const isBranchEdge =
        activeBranchIds !== null &&
        activeBranchIds.has(emp.id) &&
        activeBranchIds.has(emp.managerId);

      const isDirectHighlight =
        Boolean(emp.id === selectedId ||
        emp.id === highlightedId ||
        (selectedId && emp.managerId === selectedId));

      const isHighlighted = isBranchEdge || isDirectHighlight;
      const isDimmed = activeBranchIds !== null && !isHighlighted;

      edges.push({
        id: `e-${emp.managerId}-${emp.id}`,
        source: emp.managerId,
        target: emp.id,
        type: 'smoothstep',
        animated: isHighlighted,
        zIndex: 0,
        style: {
          stroke: isHighlighted ? '#78A6FF' : isDimmed ? '#1C2028' : '#333842',
          strokeWidth: isHighlighted ? 2.2 : 1.5,
          opacity: isHighlighted ? 1 : isDimmed ? 0.28 : 0.75,
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 10,
          height: 10,
          color: isHighlighted ? '#78A6FF' : isDimmed ? '#1C2028' : '#444A56',
        },
      });
    }
  }

  // Compute layout positions
  dagre.layout(dagreGraph);

  // Map to React Flow Node objects
  const nodes: Node[] = visibleEmployees.map((emp) => {
    const nodeWithPos = dagreGraph.node(emp.id);
    const childCount = emp.directReports ? emp.directReports.length : 0;

    const isInActiveBranch = activeBranchIds ? activeBranchIds.has(emp.id) : false;
    const isDimmed = activeBranchIds !== null && !isInActiveBranch && emp.id !== selectedId;
    const isDirectReport = directReportIds.has(emp.id);

    return {
      id: emp.id,
      type: 'employeeNode',
      position: {
        x: nodeWithPos.x - nodeWidth / 2,
        y: nodeWithPos.y - nodeHeight / 2,
      },
      data: {
        employee: emp,
        isManager: emp.isManager,
        isRoot: emp.isRoot,
        isLeaf: emp.isLeaf,
        isCollapsed: collapsedIds.has(emp.id),
        isFocused: focusRootId === emp.id,
        isSelected: selectedId === emp.id,
        isHighlighted: highlightedId === emp.id || isInActiveBranch,
        isDirectReport,
        isDimmed: Boolean(isDimmed),
        childCount,
        direction,
        ...callbacks,
      },
      targetPosition: isHorizontal ? Position.Left : Position.Top,
      sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
    };
  });

  return { nodes, edges };
}
