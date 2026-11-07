import {
  HealthStatus,
  OrganizationData,
  Employee,
  TreeStatistics,
  AlgorithmTrace,
  SearchResponse,
  DeletionStrategy,
} from '../types';

export class ApiError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 500) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}

const BASE_URL = '';

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, { ...options, headers });
    let data: any = null;

    const text = await res.text();
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = { message: text };
      }
    }

    if (!res.ok) {
      const errorMsg = data?.message || data?.error || `HTTP ${res.status}: ${res.statusText}`;
      throw new ApiError(errorMsg, res.status);
    }

    return data as T;
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(
      err.message === 'Failed to fetch'
        ? 'Cannot connect to C++ backend. Ensure server is running on port 8085 (or 8080).'
        : err.message || 'Network request failed',
      0,
    );
  }
}

export const api = {
  // System / Health
  checkHealth: () => request<HealthStatus>('/api/health'),

  // Organization
  getOrganization: () => request<OrganizationData>('/api/organization'),

  initOrganization: (rootData: {
    id?: string;
    name: string;
    designation: string;
    department: string;
    email: string;
    joiningDate: string;
    forceReset?: boolean;
  }) =>
    request<{ success: boolean; message: string; root: Employee }>('/api/organization', {
      method: 'POST',
      body: JSON.stringify(rootData),
    }),

  saveOrganization: (params?: { filePath?: string; name?: string }) =>
    request<{ success: boolean; message: string; filePath: string; totalEmployees: number }>(
      '/api/organization/save',
      {
        method: 'POST',
        body: JSON.stringify(params || {}),
      },
    ),

  loadOrganization: (params?: { filePath?: string; loadSample?: boolean }) =>
    request<{ success: boolean; message: string; filePath: string; totalEmployees: number }>(
      '/api/organization/load',
      {
        method: 'POST',
        body: JSON.stringify(params || {}),
      },
    ),

  // Employees
  getEmployees: () => request<{ count: number; employees: Employee[] }>('/api/employees'),

  getEmployee: (id: string) => request<Employee>(`/api/employees/${encodeURIComponent(id)}`),

  createEmployee: (data: {
    id?: string;
    name: string;
    designation: string;
    department: string;
    email: string;
    joiningDate: string;
    managerId: string;
  }) =>
    request<{ success: boolean; message: string; employee: Employee }>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateEmployee: (id: string, data: Partial<Employee>) =>
    request<{ success: boolean; message: string; employee: Employee }>(
      `/api/employees/${encodeURIComponent(id)}`,
      {
        method: 'PUT',
        body: JSON.stringify(data),
      },
    ),

  deleteEmployee: (id: string, strategy: DeletionStrategy = 'LEAF_ONLY') => {
    const url = `/api/employees/${encodeURIComponent(id)}?strategy=${encodeURIComponent(strategy)}`;
    return request<{ success: boolean; message: string }>(url, {
      method: 'DELETE',
    });
  },

  transferEmployee: (id: string, newManagerId: string) =>
    request<{ success: boolean; message: string; employee: Employee }>(
      `/api/employees/${encodeURIComponent(id)}/transfer`,
      {
        method: 'POST',
        body: JSON.stringify({ newManagerId }),
      },
    ),

  searchEmployees: (query: string) =>
    request<SearchResponse>(`/api/employees/search?q=${encodeURIComponent(query)}`),

  // Traversals & Traces
  getPreorderTraversal: (variant: 'recursive' | 'iterative' = 'recursive') =>
    request<AlgorithmTrace>(`/api/traversal/preorder?variant=${variant}`),

  getPostorderTraversal: (variant: 'recursive' | 'iterative' = 'recursive') =>
    request<AlgorithmTrace>(`/api/traversal/postorder?variant=${variant}`),

  getLevelOrderTraversal: () => request<AlgorithmTrace>('/api/traversal/levelorder'),

  // Statistics
  getStatistics: () => request<TreeStatistics>('/api/statistics'),
};

