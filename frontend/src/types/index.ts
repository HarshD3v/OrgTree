/**
 * OrgTree TypeScript Type Definitions
 * Matched strictly with C++ REST API schemas (docs/API.md)
 */

export interface EmployeeSummary {
  id: string;
  name: string;
  designation: string;
}

export interface Employee {
  id: string;
  name: string;
  designation: string;
  department: string;
  email: string;
  joiningDate: string;
  isRoot: boolean;
  isManager: boolean;
  isLeaf: boolean;
  depth: number;
  managerId: string | null;
  managerName: string | null;
  directReports: EmployeeSummary[];
}

export interface TreeStatistics {
  totalEmployees: number;
  managerCount: number;
  leafCount: number;
  height: number;
}

export interface OrganizationData {
  empty: boolean;
  message?: string;
  rootId?: string;
  totalEmployees: number;
  statistics?: TreeStatistics;
  employees?: Employee[];
}

export interface HealthStatus {
  status: string;
  version: string;
  compiler: string;
  organizationActive: boolean;
  totalEmployees: number;
}

export type DeletionStrategy = 'LEAF_ONLY' | 'DELETE_SUBTREE' | 'PROMOTE_SENIOR';

export interface TraceEvent {
  stepIndex: number;
  action: string;
  currentNodeId: string;
  currentNodeName: string;
  currentNodeDesignation: string;
  message: string;
  depth: number;
  visitedIds: string[];
  queueState: string[];
  stackState: string[];
  stack2State?: string[];
  pseudocodeLine?: number;
}

export interface AlgorithmTrace {
  algorithm: string;
  status: string;
  query?: string;
  totalSteps: number;
  finalOrder: string[];
  events: TraceEvent[];
}

export interface SearchResponse {
  query: string;
  status: string;
  matches: Employee[];
  trace: AlgorithmTrace;
}

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title?: string;
  message: string;
  duration?: number;
}

export type PageId =
  | 'overview'
  | 'tree'
  | 'employees'
  | 'algorithms'
  | 'console'
  | 'settings';

