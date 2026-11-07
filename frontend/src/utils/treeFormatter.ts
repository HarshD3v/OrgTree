import { Employee } from '../types';

/**
 * Utility for formatting an organization tree as an indented ASCII/Unicode hierarchy.
 * Uses genuine tree relationships (directReports / managerId) returned from the C++ backend.
 */

export interface FormattedTreeOptions {
  includeDept?: boolean;
  includeRole?: boolean;
  includeId?: boolean;
}

/**
 * Formats a list of employees into an indented Unicode tree hierarchy (├──, └──, │   ).
 */
export function formatAsciiTree(
  employees: Employee[] | undefined | null,
  rootId?: string | null,
  options: FormattedTreeOptions = { includeDept: true, includeRole: true, includeId: true }
): string {
  if (!employees || employees.length === 0 || !rootId) {
    return '  (Empty Organization Tree — No root employee defined)';
  }

  // Create an employee lookup map by ID
  const empMap = new Map<string, Employee>();
  for (const emp of employees) {
    empMap.set(emp.id, emp);
  }

  const root = empMap.get(rootId);
  if (!root) {
    return `  (Error: Root employee '${rootId}' not found in active dataset)`;
  }

  const lines: string[] = [];

  // Format node label
  const formatLabel = (emp: Employee): string => {
    let label = `${emp.name}`;
    if (options.includeId) {
      label += ` (${emp.id})`;
    }
    if (options.includeRole) {
      label += ` [${emp.designation}]`;
    }
    if (options.includeDept) {
      label += ` — ${emp.department}`;
    }
    return label;
  };

  // Add the root line
  lines.push(`🏢 ${formatLabel(root)}`);

  // Recursive printer for child nodes
  const printChildren = (parentId: string, prefix: string) => {
    const parent = empMap.get(parentId);
    if (!parent || !parent.directReports || parent.directReports.length === 0) {
      return;
    }

    const reportCount = parent.directReports.length;
    parent.directReports.forEach((summary, index) => {
      const isLast = index === reportCount - 1;
      const branchSymbol = isLast ? '└── ' : '├── ';
      const nextPrefix = prefix + (isLast ? '    ' : '│   ');

      const childEmp = empMap.get(summary.id);
      if (childEmp) {
        const icon = childEmp.isManager ? '📁 ' : '👤 ';
        lines.push(`${prefix}${branchSymbol}${icon}${formatLabel(childEmp)}`);
        // Recurse into this child's reports
        printChildren(childEmp.id, nextPrefix);
      } else {
        // Fallback to summary if full child object is missing
        lines.push(`${prefix}${branchSymbol}👤 ${summary.name} (${summary.id}) [${summary.designation}]`);
      }
    });
  };

  printChildren(root.id, '  ');

  return lines.join('\n');
}

/**
 * Computes the total number of nodes in the subtree rooted at employeeId (including self).
 */
export function computeSubtreeSize(employeeId: string, employees: Employee[]): number {
  const empMap = new Map<string, Employee>();
  for (const emp of employees) {
    empMap.set(emp.id, emp);
  }

  let count = 0;
  const traverse = (id: string) => {
    count++;
    const emp = empMap.get(id);
    if (emp && emp.directReports) {
      for (const r of emp.directReports) {
        traverse(r.id);
      }
    }
  };

  if (empMap.has(employeeId)) {
    traverse(employeeId);
  }
  return count;
}

/**
 * Returns all direct and indirect descendants of an employee.
 */
export function getSubtreeDescendants(employeeId: string, employees: Employee[]): Employee[] {
  const empMap = new Map<string, Employee>();
  for (const emp of employees) {
    empMap.set(emp.id, emp);
  }

  const result: Employee[] = [];
  const traverse = (id: string) => {
    const emp = empMap.get(id);
    if (emp && emp.directReports) {
      for (const r of emp.directReports) {
        const child = empMap.get(r.id);
        if (child) {
          result.push(child);
          traverse(child.id);
        }
      }
    }
  };

  traverse(employeeId);
  return result;
}

