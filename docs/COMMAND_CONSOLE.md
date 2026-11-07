# OrgTree — Interactive Connected Console & Tree Statistics Documentation

This document defines the architecture, protocol, command grammar, and academic foundations of the **Connected Command Console** and **Tree Statistics Inspector** implemented in Milestone 7.

---

## 1. Architectural Overview & Single Source of Truth

OrgTree is an Advanced Data Structures (ADS) project demonstrating the design and real-world behavior of an **$N$-ary Rooted General Tree** implemented in modern C++17.

```mermaid
flowchart LR
    subgraph UI ["React Frontend (Browser)"]
        Console["Command Console<br/>(REPL Parser & History)"]
        Inspector["Node Inspector &<br/>Live Statistics Panel"]
        AppContext["AppContext (Single Store)"]
    end

    subgraph API ["HTTP REST Bridge (Port 8085)"]
        Endpoints["/api/employees<br/>/api/organization<br/>/api/statistics<br/>/api/traversal/*"]
    end

    subgraph CPP ["C++ General Tree Engine"]
        Tree["OrganizationTree<br/>(std::unique_ptr Ownership)"]
        HashIndex["std::unordered_map<string, Employee*><br/>(O(1) Hash Index)"]
        StatsEngine["Single-Pass O(N) DFS<br/>(Height, Managers, Leaves)"]
    end

    Console -->|HTTP POST/GET/DELETE| Endpoints
    Inspector -->|HTTP GET| Endpoints
    Endpoints --> Tree
    Endpoints --> HashIndex
    Endpoints --> StatsEngine
    Console -.->|Mutating Action Triggers Refresh| AppContext
    AppContext -.->|Synchronizes State| UI
```

### Invariant Preservation
* **No Mocking / Zero Client-Side Tree Duplication:** The React application does not maintain an internal tree data structure. Every node insertion, deletion, transfer, traversal sequence, and structural metric is evaluated by the live C++ backend (`OrganizationTree.cpp`).
* **Session Synchronization:** Executing mutating commands (`insert`, `delete`, `transfer`) in the console immediately invalidates the client-side cache and triggers `refreshOrganization()`. As a result, the visual Org Chart canvas (`/tree`), Employee Directory (`/employees`), and Algorithm Lab (`/algorithms`) reflect tree modifications in real time without manual reloads.

---

## 2. Command Grammar & REPL Specification

The console provides an interactive Read-Eval-Print Loop (REPL) that accepts arguments either unquoted (for single tokens) or wrapped in quotes (for arguments containing whitespace).

### Tokenization Rule
Input is parsed into an argument array using regex tokenization:
```ts
/[^\s"']+|"([^"]*)"|'([^']*)'/g
```
This enables arguments such as `"Ada Lovelace"` and `"Staff Backend Architect"` to be preserved as atomic parameters.

### Command Reference Table

| Command | Arguments | C++ Backend Endpoint | Description & Academic Behavior |
| :--- | :--- | :--- | :--- |
| `help` | `[command]` | Client-side parser | Displays supported commands or detailed syntax for a specific command. |
| `show` | *None* | `GET /api/organization` | Fetches active tree and renders formatted indented ASCII/Unicode hierarchy (`├──`, `└──`, `│   `). |
| `insert` / `add` | `"<name>" "<role>" "<dept>" <managerId> [email]` | `POST /api/employees` | Allocates new `Employee` node in C++ tree under `managerId` and indexes ID in hash map. |
| `search` / `find` | `<employeeId>` | `GET /api/employees/:id` | Performs $O(1)$ lookup in C++ hash index and displays details, parent, and direct subordinates. |
| `traverse` | `<preorder \| postorder \| level> [iterative \| recursive]` | `GET /api/traversal/:algo?variant=...` | Executes genuine C++ traversal algorithm (recursive or iterative explicit stack / two-stack) and prints order. |
| `stats` | *None* | `GET /api/statistics` | Runs single-pass $O(N)$ postorder DFS in C++ to compute total nodes, managers, leaves, and height. |
| `delete` / `remove` | `<employeeId> [subtree \| promote]` | `DELETE /api/employees/:id?strategy=...` | Safely removes leaf, or manager using `subtree` (cascade) or `promote` (senior direct report succession). |
| `transfer` / `move` | `<employeeId> <newManagerId>` | `POST /api/employees/:id/transfer` | Reparents subtree in $O(1)$ pointer transfer after verifying no cycle is created. |
| `save` | `[filePath]` | `POST /api/organization/save` | Serializes tree to JSON file on disk using atomic temporary write and rename. |
| `clear` / `cls` | *None* | Client-side buffer | Clears console output buffer. Does **not** modify or reset tree in memory. |

---

## 3. Detailed Command Behaviors & Examples

### 3.1 `show` — Visual ASCII Hierarchy
Fetches the current tree from the C++ backend and formats an indented tree:
```text
orgtree> show
Fetching active tree hierarchy from C++ backend...
🏢 Dr. Elena Rostova (E001) [Chief Executive Officer] — Executive
  ├── 📁 Marcus Vance (E002) [VP of Engineering] — Engineering
  │   ├── 👤 Alex Mercer (E005) [Staff Backend Architect] — Engineering
  │   └── 📁 Maya Patel (E006) [Frontend Engineering Lead] — Engineering
  │       ├── 👤 Leo Chen (E007) [Senior UI/UX Engineer] — Engineering
  │       └── 👤 Zoe Adams (E008) [Junior Frontend Developer] — Engineering
  ├── 👤 Sarah Lin (E003) [VP of Product] — Product
  └── 👤 Devon Cole (E004) [VP of People Operations] — People Operations
Total: 8 employees | Height: 4 | Managers: 3 | Leaves: 5
```

### 3.2 `insert` — Dynamic Vertex Allocation
Inserts an employee under an existing manager node:
```text
orgtree> insert "Grace Hopper" "Chief Systems Architect" "Engineering" E002
Executing C++ node insertion under manager E002...
[SUCCESS] Employee created and inserted into C++ General Tree!
  • ID:          E009
  • Name:        Grace Hopper
  • Designation: Chief Systems Architect
  • Department:  Engineering
  • Manager ID:  E002
```

### 3.3 `search` — Constant-Time Hash Index Lookup
Fetches the employee card directly from the in-memory hash index:
```text
orgtree> search E002
Searching C++ hash index & tree for ID 'E002'...
[FOUND] Employee Record located in C++ Hash Index:
  • ID:          E002
  • Name:        Marcus Vance
  • Role:        VP of Engineering
  • Department:  Engineering
  • Email:       marcus.vance@orgtree.internal
  • Joined:      2022-03-15
  • Tree Depth:  1 (Distance from root)
  • Category:    📁 MANAGER (2 direct reports)
  • Manager:     Dr. Elena Rostova (E001)
  • Direct Subordinates:
    - Alex Mercer (E005) [Staff Backend Architect]
    - Maya Patel (E006) [Frontend Engineering Lead]
```

### 3.4 `traverse` — Traversal Execution
Runs the genuine C++ recursive DFS or iterative BFS algorithms:
* **Preorder (`traverse preorder`):**
  Visits root before child subtrees (Depth-First).
  ```text
  orgtree> traverse preorder
  Executing C++ Preorder Traversal (DFS: Root first, then subtrees)...
  [PREORDER TRAVERSAL RESULT] Total visited: 8 nodes
    1. E001
    2. E002
    3. E005
    4. E006
    5. E007
    6. E008
    7. E003
    8. E004
  Time: O(N) | Auxiliary Space: O(H) call stack frames
  ```
* **Postorder (`traverse postorder`):**
  Visits subtrees before the root vertex (Depth-First).
* **Level-Order (`traverse level`):**
  Visits vertices layer by layer using `std::queue<Employee*>`.

### 3.5 `transfer` — Subtree Reparenting with Cycle Prevention
Reparents a subtree under a new manager.
If a user attempts to transfer an ancestor under its own descendant (e.g., transferring `E002` under `E006`):
```text
orgtree> transfer E002 E006
Executing C++ subtree transfer: moving E002 under E006...
[ERROR] Transfer rejected: Cycle detected: Cannot transfer employee E002 under descendant E006.
```
When valid:
```text
orgtree> transfer E006 E003
Executing C++ subtree transfer: moving E006 under E003...
[SUCCESS] Transferred employee E006 to new manager E003. Subtree pointer and internal descendant links preserved without dangling references.
```

### 3.6 `delete` — Smart Manager Deletion & Leaf Removal
Safely manages employee departure while preserving tree integrity:
* **Leaf Node Deletion:**
  ```text
  orgtree> delete E008
  Requesting C++ deletion of employee 'E008'...
  [SUCCESS] Deleted leaf employee 'Zoe Adams' (E008). Memory freed and hash index updated.
  ```
* **Attempting to Delete a Manager without Strategy:**
  ```text
  orgtree> delete E002
  Requesting C++ deletion of employee 'E002'...
  [ERROR] Backend rejected deletion: Cannot delete manager employee E002 with active subordinates. Please specify a strategy: 'delete E002 subtree' or 'delete E002 promote'.
  ```
* **Option A: Subtree Cascade Deletion (`subtree`):**
  ```text
  orgtree> delete E002 subtree
  Requesting C++ subtree cascade deletion for 'E002'...
  [SUCCESS] Deleted manager 'Marcus Vance' (E002) and entire subordinate subtree (4 employees removed).
  ```
* **Option B: Senior Direct Report Succession (`promote`):**
  ```text
  orgtree> delete E002 promote
  Requesting C++ manager succession deletion for 'E002'...
  [SUCCESS] Promoted senior direct report 'Liam Chen' (E005) to replace manager 'Marcus Vance' (E002). All other subordinates successfully re-parented under E005.
  ```
* **Root Deletion Protection:**
  ```text
  orgtree> delete E001 promote
  Requesting C++ manager succession deletion for 'E001'...
  [ERROR] Backend rejected deletion: Cannot delete the root employee (CEO). Root succession is protected.
  ```

---

## 4. Tree Statistics & Node Inspector

The right-hand panel provides live academic telemetry regarding the General Tree structure.

### 4.1 Structural Metrics
1. **Total Nodes ($N$):** Count of all vertices $|V|$ in the graph.
2. **Manager Nodes ($M$):** Count of internal vertices whose out-degree $k \ge 1$.
3. **Leaf Nodes ($L$):** Count of terminal vertices whose out-degree $k = 0$.
4. **Tree Height ($H$):** Longest directed simple path from root to leaf, measured using the **academic $1$-based convention**:
   - Empty tree: $H = 0$
   - Single root vertex alone: $H = 1$
   - Root with children: $H = 2$
   - Root with child and grandchild: $H = 3$

### 4.2 Invariants Checked in Real Time
$$\sum_{v \in V} \text{out-degree}(v) = |V| - 1 = N - 1$$
$$M + L = N$$
$$\text{in-degree}(\text{root}) = 0 \quad \text{and} \quad \forall v \neq \text{root}, \text{in-degree}(v) = 1$$

### 4.3 Node Inspector Features
* **Live Vertex Selection:** Dropdown list to inspect any employee in the organization.
* **Vertex Classification:** Distinguishes Root (Gold), Manager (Cyan), and Leaf (Emerald) vertices.
* **Metric Calculation:**
  - Tree Depth ($D$): Exact edge distance from root.
  - Subtree Size ($S$): Total vertices in the subgraph rooted at this node.
  - Direct Reports ($k$): Out-degree of this vertex.
* **Interactive Navigation:** Clicking any subordinate chip or superior link in the inspector switches the inspector to that vertex immediately.

---

## 5. Keyboard Navigation & Accessibility

* **Up / Down Arrow Navigation:**
  - $\uparrow$ (Up Arrow): Recalls previous command from session history.
  - $\downarrow$ (Down Arrow): Moves forward toward recent commands, restoring the draft buffer when returning to the bottom.
* **Ctrl+L:** Clears terminal scrollback instantly.
* **Enter:** Submits the command for execution.
* **Export:** Downloads session log as a formatted text file (`orgtree_console_<timestamp>.txt`).
* **Auto-Focus:** Clicking anywhere inside the terminal background auto-focuses the input field.

