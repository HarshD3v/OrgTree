# OrgTree — Frontend Organization Chart & Employee Management Specification

This document details the architectural design, layout mechanics, data transformation, and interaction workflows of the **OrgTree** Organization Chart and Employee Management System (Milestone 5).

---

## 1. Architectural Philosophy: C++ Single Source of Truth

OrgTree is an Advanced Data Structures (ADS) visualization project. In accordance with **AGENTS.md Invariant 1**, the central data structure is a genuine **Rooted General Tree (N-ary Tree)** maintained exclusively in C++17.

### Core Architectural Invariants
1. **Zero Frontend Tree Duplication**: The React frontend does **not** maintain a secondary tree data structure, nor does it perform local node mutations. It receives flat employee records (with parent IDs and direct report summaries) and transforms them into visual canvas nodes.
2. **Authoritative Backend Validation**:
   - Subtree transfer validity (cycle checks via `isDescendant`) is computed in C++.
   - Leaf deletion constraints (root rejection, active manager rejection) are enforced in C++.
   - Unique employee ID generation (e.g. `E009`) is computed in C++.
3. **Reactive Presentation**: After any mutation (`POST`, `PUT`, `DELETE`, `TRANSFER`), the frontend invalidates and re-fetches `/api/organization`, recalculating the visual layout from the authoritative C++ state.

---

## 2. Data Flow & Layout Engine

### 2.1. Transformation: Backend Data $\to$ Visual Canvas
The backend endpoint `GET /api/organization` returns:
```json
{
  "empty": false,
  "rootId": "E001",
  "totalEmployees": 8,
  "employees": [
    {
      "id": "E001",
      "name": "Dr. Elena Rostova",
      "designation": "Chief Executive Officer",
      "department": "Executive",
      "email": "elena@orgtree.io",
      "joiningDate": "2019-03-01",
      "isRoot": true,
      "isManager": true,
      "isLeaf": false,
      "depth": 0,
      "managerId": null,
      "directReports": [{"id": "E002", "name": "Marcus Vance", "designation": "VP of Engineering"}]
    }
  ]
}
```

### 2.2. Dagre Hierarchical Layout Calculation (`calculateDagreLayout`)
Located in `frontend/src/utils/dagreLayout.ts`:
1. **Graph Initialization**: A directed acyclic graph is instantiated using `dagre.graphlib.Graph`.
2. **Filtering Invisible Nodes**:
   - **Focus Subtree Mode**: If `focusRootId` is specified, a BFS traversal from that root collects all descendant IDs (`getSubtreeIds`). All nodes outside this set are discarded.
   - **Collapsed Branches**: If a manager ID is in `collapsedIds`, all its descendants are flagged as hidden and excluded from Dagre layout calculations.
3. **Graph Construction**:
   - Nodes are registered with fixed dimensions: Width = `260px`, Height = `110px`.
   - Edges are registered from `emp.managerId` $\to$ `emp.id` for all visible nodes.
   - Separation parameters: `nodesep: 40`, `ranksep: 60`, `rankdir: 'TB'` (Top-to-Bottom) or `'LR'` (Left-to-Right).
4. **Execution**: `dagre.layout(dagreGraph)` computes 2D coordinates $(x, y)$ for each visible node.
5. **Edge Generation**:
   - Connector lines use React Flow's `smoothstep` curve.
   - Closed directional arrow markers (`MarkerType.ArrowClosed`) visually indicate reporting flow (Manager $\to$ Direct Report).
   - Highlighting: When a node is selected, hovered, or searched, its incident edges animate with a high-contrast cyan glow (`#22d3ee`).

---

## 3. Two Chart Views

### View A: Full Organization View
- Displays the complete hierarchical graph from the root executive down to every leaf contributor.
- Default view on initial load.

### View B: Subtree Focus View
- Allows users to drill down into a specific manager's department or project hierarchy without distraction.
- **Activation**: Click **"Focus Subtree"** on any employee card or within the Profile Drawer.
- **Behavior**:
  - The frontend computes the complete transitive closure of subordinates ($SelectedNode \cup Descendants$).
  - Dagre recalculates the layout solely for this subtree, recentering and fitting the viewport.
  - A prominent status pill appears in the toolbar: `Subtree: <Employee Name> [Full Org]`.
  - Clicking **"Full Org"** clears `focusRootId`, immediately restoring the full organization.

---

## 4. Employee Management Workflows

### 4.1. Add Employee Workflow
* **Entry Points**:
  1. Global **"Add Employee"** button in chart toolbar.
  2. Contextual **"+"** button on any manager's card.
  3. **"Add Report"** action in the Employee Profile Drawer.
* **Fields**:
  - `id`: Optional. If blank, backend automatically generates next sequential ID (`E001` $\to$ `E009`).
  - `name`: Required string.
  - `designation`: Required string.
  - `department`: Required string.
  - `email`: Optional email string.
  - `joiningDate`: Date string (`YYYY-MM-DD`).
  - `managerId`: Required ID of reporting manager (pre-selected if launched from card/drawer).
* **Communication**: `POST /api/employees`.
* **Reaction**: Refreshes organization, highlights new node, and opens its profile drawer.

### 4.2. Edit Employee Workflow
* **Entry Points**: Edit button in Profile Drawer or Directory table.
* **Fields**: Name, Designation, Department, Email, Joining Date.
* **Immutability Invariant**: The Employee ID is displayed as disabled/immutable to ensure hash index consistency and pointer stability.
* **Communication**: `PUT /api/employees/:id`.
* **Reaction**: Refreshes organization, updates node on canvas and drawer.

### 4.3. Employee Transfer Workflow (Subtree Reparenting)
* **Invariant**: Re-parents the employee node to a new manager while **preserving the employee's entire subtree**.
* **Validation & Cycle Prevention**:
  1. **Root Immobility**: The root employee cannot be transferred (`canTransfer = false`).
  2. **Self-Target Rejection**: An employee cannot be selected to report to themselves.
  3. **Descendant Rejection (Cycle Prevention)**: An employee cannot be transferred under any of their own descendants. The UI computes `invalidManagerIds = getSubtreeIds(emp.id)` and disables all descendant options.
  4. **Backend Enforcement**: The C++ backend independently executes `isDescendant(newManagerId, empId)` and rejects invalid transfers with HTTP 400.
* **Communication**: `POST /api/employees/:id/transfer` with `{ "newManagerId": "..." }`.
* **Reaction**: Refreshes organization, triggers Dagre recalculation, preserves selection, displays success toast.

### 4.4. Safe Leaf Deletion Workflow
* **Deletion Invariants**:
  1. **Root Preservation**: The root executive cannot be deleted while the organization exists.
  2. **Orphan Prevention**: Employees with active subordinates **cannot** be deleted. All subordinates must be transferred or deleted first.
  3. **Leaf Eligibility**: Only leaf employees ($degree = 0$) can be deleted.
* **Confirmation Dialog**:
  - Warns that deletion permanently clears the node from C++ memory and removes the hash index entry.
  - Displays role, department, and current manager.
* **Communication**: `DELETE /api/employees/:id`.
* **Reaction**: Refreshes organization, updates statistics cards, closes profile drawer if deleted employee was active.

---

## 5. Employee Search & Navigation

* **Real Backend Querying**: Search queries are debounced ($250\text{ ms}$) and sent directly to `GET /api/employees/search?q=:query`.
* **Live Dropdown**: Displays matching employee cards showing Name, ID, Designation, and Department.
* **Auto-Unfold on Select**: If the target employee is nested inside collapsed branches, the system traces the ancestor chain ($Manager \to Manager's\ Manager \dots$) and removes all ancestors from `collapsedIds`.
* **Smooth Viewport Navigation**: Executes `reactFlow.setCenter(x, y, { zoom: 1.25, duration: 800 })`, smoothly panning the canvas directly onto the target node with a pulsing gold glow (`node-highlighted`).

---

## 6. Directory Roster Page (`/employees`)

In addition to the visual hierarchy canvas, a full-featured tabular roster is accessible via the **Employees** navigation tab:
- **Search & Multi-Filters**: Instant client-side or backend search filter, department dropdown filter, and role filter (All, Managers Only, Leaf Contributors Only).
- **Comprehensive Columns**: Employee Name, ID, Avatar glyph, Designation, Department badge, Reports To link, Direct Reports count pill, Hierarchy Level (Depth), and inline action buttons (Edit, Transfer, Delete, Inspect).
- Reuses the identical modal components and authoritative C++ state management.

