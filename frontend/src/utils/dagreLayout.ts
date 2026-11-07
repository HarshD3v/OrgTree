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
  isDescendant?: boolean;
  isDirectReport?: boolean;
  isAncestor?: boolean;
  isDimmed?: boolean;
  childCount: number;
  direction?: 'TB' | 'LR';
  onToggleCollapse: (id: string) => void;
  onAddReport: (manager: Employee) => void;
  onSelectEmployee: (emp: Employee) => void;
  onDoubleClickEmployee?: (emp: Employee) => void;
  onFocusSubtree: (id: string) => void;
}

export interface DagreLayoutResult {
  nodes: Node[];
  edges: Edge[];
  positions: Map<string, { x: number; y: number }>;
}

/**
 * Collects all descendant IDs of a given root node recursively (including rootId).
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
 * Collects the path of ancestor IDs from root down to a target employee (including targetId).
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
 * Caches node positions so pure selection/highlight updates execute without re-running Dagre layout.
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
    onDoubleClickEmployee?: (emp: Employee) => void;
    onFocusSubtree: (id: string) => void;
  },
  cachedPositions?: Map<string, { x: number; y: number }> | null,
): DagreLayoutResult {
  const {
    direction = 'TB',
    nodeWidth = 240,
    nodeHeight = 102,
    collapsedIds = new Set<string>(),
    focusRootId = null,
  } = options;

  if (!employees || employees.length === 0) {
    return { nodes: [], edges: [], positions: new Map() };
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

  // Compute Subtree Hierarchy Highlights & Reporting Path
  let subtreeIds = new Set<string>();
  let descendantIds = new Set<string>();
  let directReportIds = new Set<string>();
  let ancestorPathIds = new Set<string>();
  const isSelectionActive = Boolean(selectedId && employeeMap.has(selectedId));

  if (isSelectionActive && selectedId) {
    const selEmp = employeeMap.get(selectedId)!;

    // 1. Recursive Subtree: all descendants of selected node
    subtreeIds = getSubtreeIds(selectedId, employeeMap);
    descendantIds = new Set(subtreeIds);
    descendantIds.delete(selectedId);

    // 2. Immediate direct reports
    if (selEmp.directReports) {
      for (const rep of selEmp.directReports) {
        directReportIds.add(rep.id);
      }
    }

    // 3. Reporting path up to root
    const fullAncestors = getPathFromRoot(selectedId, employeeMap);
    ancestorPathIds = new Set(fullAncestors);
    ancestorPathIds.delete(selectedId);
  } else if (highlightedId && employeeMap.has(highlightedId)) {
    // Search match: highlight employee and its path from root
    const fullAncestors = getPathFromRoot(highlightedId, employeeMap);
    ancestorPathIds = new Set(fullAncestors);
    ancestorPathIds.delete(highlightedId);
  }

  // Check if we can reuse cached positions
  const positions = new Map<string, { x: number; y: number }>();
  let needsLayoutComputation = false;

  if (cachedPositions && cachedPositions.size > 0) {
    for (const emp of visibleEmployees) {
      const pos = cachedPositions.get(emp.id);
      if (!pos) {
        needsLayoutComputation = true;
        break;
      }
      positions.set(emp.id, pos);
    }
  } else {
    needsLayoutComputation = true;
  }

  if (needsLayoutComputation) {
    // Initialize Dagre graph with generous spacing to eliminate overlaps
    const dagreGraph = new dagre.graphlib.Graph();
    dagreGraph.setDefaultEdgeLabel(() => ({}));
    dagreGraph.setGraph({
      rankdir: direction,
      nodesep: isHorizontal ? 56 : 72,
      ranksep: isHorizontal ? 104 : 96,
      marginx: 40,
      marginy: 40,
    });

    for (const emp of visibleEmployees) {
      dagreGraph.setNode(emp.id, { width: nodeWidth, height: nodeHeight });
    }

    for (const emp of visibleEmployees) {
      if (emp.managerId && visibleIds.has(emp.managerId)) {
        dagreGraph.setEdge(emp.managerId, emp.id);
      }
    }

    dagre.layout(dagreGraph);

    positions.clear();
    for (const emp of visibleEmployees) {
      const nodeWithPos = dagreGraph.node(emp.id);
      positions.set(emp.id, {
        x: nodeWithPos.x - nodeWidth / 2,
        y: nodeWithPos.y - nodeHeight / 2,
      });
    }
  }

  // Construct edges with fine visual hierarchy and smooth routing
  const edges: Edge[] = [];
  for (const emp of visibleEmployees) {
    if (emp.managerId && visibleIds.has(emp.managerId)) {
      const managerId = emp.managerId;
      const childId = emp.id;

      // Classify edge relationship relative to selection
      let isSubtreeEdge = false;
      let isDirectChildEdge = false;
      let isAncestorEdge = false;

      if (isSelectionActive && selectedId) {
        // Direct child of selected node
        if (managerId === selectedId && directReportIds.has(childId)) {
          isDirectChildEdge = true;
          isSubtreeEdge = true;
        } else if (
          (managerId === selectedId || descendantIds.has(managerId)) &&
          descendantIds.has(childId)
        ) {
          // Deeper descendant edge
          isSubtreeEdge = true;
        } else if (
          (ancestorPathIds.has(managerId) || managerId === selectedId) &&
          (ancestorPathIds.has(childId) || childId === selectedId)
        ) {
          // Reporting path to root edge
          isAncestorEdge = true;
        }
      } else if (highlightedId) {
        if (
          (ancestorPathIds.has(managerId) || managerId === highlightedId) &&
          (ancestorPathIds.has(childId) || childId === highlightedId)
        ) {
          isAncestorEdge = true;
        }
      }

      // Edge styling based on active selection
      let strokeColor = '#3E4451';
      let strokeWidth = 1.5;
      let opacity = 0.75;
      let isAnimated = false;
      let arrowColor = '#4E5564';
      let zIndex = 1;

      if (isSelectionActive) {
        if (isDirectChildEdge) {
          strokeColor = '#78A6FF';
          strokeWidth = 2.4;
          opacity = 1;
          isAnimated = true;
          arrowColor = '#78A6FF';
          zIndex = 10;
        } else if (isSubtreeEdge) {
          strokeColor = '#78A6FF';
          strokeWidth = 2.0;
          opacity = 0.95;
          isAnimated = true;
          arrowColor = '#78A6FF';
          zIndex = 8;
        } else if (isAncestorEdge) {
          strokeColor = '#C8CDD6';
          strokeWidth = 1.8;
          opacity = 0.9;
          isAnimated = false;
          arrowColor = '#C8CDD6';
          zIndex = 6;
        } else {
          // Dimmed unrelated connector
          strokeColor = '#20232A';
          strokeWidth = 1.2;
          opacity = 0.22;
          isAnimated = false;
          arrowColor = '#20232A';
          zIndex = 0;
        }
      } else if (isAncestorEdge) {
        strokeColor = '#78A6FF';
        strokeWidth = 2.0;
        opacity = 1;
        isAnimated = true;
        arrowColor = '#78A6FF';
        zIndex = 5;
      }

      edges.push({
        id: `e-${managerId}-${childId}`,
        source: managerId,
        target: childId,
        type: 'smoothstep',
        animated: isAnimated,
        zIndex,
        style: {
          stroke: strokeColor,
          strokeWidth,
          opacity,
          transition: 'stroke 0.2s ease, stroke-width 0.2s ease, opacity 0.2s ease',
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          width: 9,
          height: 9,
          color: arrowColor,
        },
      });
    }
  }

  // Construct React Flow Node objects
  const nodes: Node[] = visibleEmployees.map((emp) => {
    const pos = positions.get(emp.id) || { x: 0, y: 0 };
    const childCount = emp.directReports ? emp.directReports.length : 0;

    const isSelected = isSelectionActive && selectedId === emp.id;
    const isDescendant = isSelectionActive && descendantIds.has(emp.id);
    const isDirectReport = isSelectionActive && directReportIds.has(emp.id);
    const isAncestor = (isSelectionActive || Boolean(highlightedId)) && ancestorPathIds.has(emp.id);
    const isDimmed = isSelectionActive && !isSelected && !isDescendant && !isAncestor;
    const isHighlighted = isSelected || isDescendant || isAncestor || emp.id === highlightedId;

    return {
      id: emp.id,
      type: 'employeeNode',
      position: pos,
      data: {
        employee: emp,
        isManager: emp.isManager,
        isRoot: emp.isRoot,
        isLeaf: emp.isLeaf,
        isCollapsed: collapsedIds.has(emp.id),
        isFocused: focusRootId === emp.id,
        isSelected,
        isHighlighted,
        isDescendant,
        isDirectReport,
        isAncestor,
        isDimmed,
        childCount,
        direction,
        ...callbacks,
      },
      targetPosition: isHorizontal ? Position.Left : Position.Top,
      sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
    };
  });

  return { nodes, edges, positions };
}
