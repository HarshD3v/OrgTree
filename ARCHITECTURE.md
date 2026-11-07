# ORGTREE — SYSTEM ARCHITECTURE

## 1. ARCHITECTURAL OVERVIEW & DESIGN PRINCIPLES

OrgTree is engineered as a decoupled, two-tier client-server architecture strictly adhering to the **Single Source of Truth** principle:

```
+-------------------------------------------------------------------------+
|                         PRESENTATION TIER (FRONTEND)                    |
|                                                                         |
|  +--------------------+   +---------------------+   +----------------+  |
|  |  React Flow Canvas |   | Algorithm Inspector |   | Console Panel  |  |
|  |  (Dagre AutoLayout)|   | (Queue/Stack Trace) |   | (Terminal CLI) |  |
|  +--------------------+   +---------------------+   +----------------+  |
|            ^                         ^                       ^          |
|            |                         |                       |          |
|            +-------------------------+-----------------------+          |
|                                      |                                  |
|                          Zustand / React Context Store                  |
|                                      |                                  |
|                          HTTP Client (REST API Layer)                   |
+--------------------------------------|----------------------------------+
                                       |
                           JSON over HTTP (REST)
                                       |
+--------------------------------------v----------------------------------+
|                            CORE ENGINE (BACKEND)                        |
|                                                                         |
|                    REST API Controller / Router (C++17)                 |
|                                      |                                  |
|                   Request Validator & JSON Serializer                   |
|                                      |                                  |
|                   +----------------------------------+                  |
|                   |   GeneralTree<Employee> Engine   |                  |
|                   |  - Root Node Pointer             |                  |
|                   |  - Unordered Index Map (O(1))    |                  |
|                   |  - N-ary Child Vector Adjacency  |                  |
|                   |  - Traversal Generators (Traces) |                  |
|                   +----------------------------------+                  |
|                                      |                                  |
|                            File Persistence Engine                      |
|                           (Local JSON Filesystem)                       |
+-------------------------------------------------------------------------+
```

---

## 2. STRICT TREE OWNERSHIP BOUNDARY

### 2.1 The Single Source of Truth
The central tenet of OrgTree is that **the C++ backend is the sole owner and mutator of the Rooted General Tree data structure**.

* **What the C++ Backend Owns:**
  * Node allocation, memory layout, parent pointers, and child vectors (`std::vector<TreeNode*>`).
  * Invariant enforcement: exactly one root, single parent per non-root node, cycle detection, unique employee IDs.
  * Structural algorithms: Preorder DFS, Postorder DFS, Level-order BFS, node re-parenting (transfer), subordinate reassignment on deletion.
  * Statistical calculations: Height, depth, manager count, leaf count.
  * Step-by-step trace generation: producing discrete animation frames and data-structure state snapshots (queue/stack states).

* **What the Frontend Owns:**
  * User interaction handling: dragging, panning, zooming, opening modals, entering console commands.
  * Hierarchical layout computation using Dagre to assign $(x, y)$ coordinates to the nodes provided by C++.
  * Smooth CSS transitions and playback timer for algorithm step-throughs.
  * Terminal CLI input parsing and submission to the backend.

### 2.2 Prohibited Anti-Patterns
1. **No Frontend Tree Duplication:** The React layer must never maintain a second tree class or re-implement recursive traversal logic.
2. **No Client-Side Invariant Validation:** While the client performs basic UX form validation (e.g., non-empty strings), structural validity (e.g. cycle prevention) is strictly determined and guaranteed by C++.
3. **No Fabricated Algorithm Traces:** The playback sequence for any traversal or search must be the exact sequence of steps computed by the C++ engine.

---

## 3. C++ BACKEND ARCHITECTURE

### 3.1 Memory Model of the Rooted General Tree
The rooted general tree is represented in C++ using an explicit node-and-pointer model complemented by a fast lookup index:

```cpp
struct Employee {
    std::string id;
    std::string name;
    std::string designation;
    std::string department;
    std::string email;
    std::string joiningDate;

    Employee* parent{nullptr};                          // Non-owning upward pointer
    std::vector<std::unique_ptr<Employee>> children;    // Exclusive downward ownership

    bool isRoot() const noexcept;
    bool isLeaf() const noexcept;
    bool isManager() const noexcept;
    size_t childCount() const noexcept;
};

class OrganizationTree {
private:
    std::unique_ptr<Employee> root{nullptr};
    std::unordered_map<std::string, Employee*> idIndex; // O(1) ID-to-node lookup
    size_t nextIdNumber{1};

public:
    // Core ADS Operations
    OperationResult createRoot(Employee emp);
    OperationResult insertEmployee(const std::string& parentId, Employee emp, std::string* assignedId = nullptr);
    OperationResult updateEmployee(const std::string& id, const std::string& name, ...);
    OperationResult transferEmployee(const std::string& employeeId, const std::string& newParentId);
    OperationResult deleteEmployee(const std::string& employeeId);

    // Lookups
    Employee* findById(const std::string& id) const;
    std::vector<Employee*> findByName(const std::string& name) const;

    // Traversals
    std::vector<const Employee*> getPreorderTraversal() const;
    std::vector<const Employee*> getPostorderTraversal() const;
    std::vector<const Employee*> getLevelOrderTraversal() const;

    // Single-Pass Metrics
    TreeStatistics getStatistics() const;
    int getHeight() const;
    int getDepth(const std::string& id) const;
    bool verifyInvariants() const;
};
```

### 3.2 Cycle Detection Invariant (Subtree Validation)
When re-parenting (transferring) node $E$ under a new parent $P$:
* Before mutating any pointer, the engine verifies that $P$ is not a descendant of $E$.
* Verification algorithm: Start at node $P$, ascend upward via `parent` pointers. If node $E$ is encountered during the ascent, a cycle would be formed. The operation is rejected in $O(H)$ time where $H$ is the tree height.

### 3.3 Algorithm Step Trace Structure
Traversals produce an ordered array of `AlgorithmStep` objects:
```json
{
  "stepIndex": 3,
  "currentNodeId": "E004",
  "action": "VISIT",
  "message": "Visiting E004 (VP Engineering), pushing children to queue",
  "dataStructureState": {
    "type": "QUEUE",
    "elements": ["E005", "E006", "E007"]
  },
  "visitedNodeIds": ["E001", "E002", "E003", "E004"]
}
```

---

## 4. FRONTEND ARCHITECTURE

### 4.1 Tech Stack
* **Build Tool:** Vite + React (TypeScript)
* **Canvas Engine:** `@xyflow/react` (React Flow)
* **Layout Computation:** `dagre`
* **Styling:** Custom CSS with CSS Variables adhering to the Modern Dark + Cyberpunk specification.

### 4.2 State Management & Synchronization
* A central store maintains:
  * `organization`: Metadata and flat node/edge arrays received from the C++ backend.
  * `algorithmPlayback`: Current trace, active step index, playback speed, and play/pause status.
  * `consoleHistory`: Command and response log.
  * `selectedEmployee`: Details for the inspector drawer.
* On any state-mutating operation (add, delete, transfer, load), the client calls the REST API, receives the updated tree graph and statistics from C++, and triggers Dagre to re-layout the canvas smoothly.

---

## 5. REST API CONTRACT OVERVIEW

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Server vitality, version, compiler, and organization status. |
| `/api/organization` | `GET` | Returns full tree structure (BFS order), root ID, and metadata. |
| `/api/organization` | `POST` | Initializes organization with a defined root employee (`forceReset` optional). |
| `/api/organization/save` | `POST` | Atomically persists organization to disk (`data/org_default.json`). |
| `/api/organization/load` | `POST` | Atomically reconstructs organization from disk or sample file. |
| `/api/employees` | `GET` | Returns list of all employees with reporting relationships and depths. |
| `/api/employees/:id` | `GET` | Returns individual employee profile, direct manager, and direct reports. |
| `/api/employees` | `POST` | Inserts a new employee under `managerId` (auto or custom ID). |
| `/api/employees/:id` | `PUT` | Updates employee profile fields in-place. |
| `/api/employees/:id/transfer`| `POST` | Transfers an employee to a new manager (cycle-checked). |
| `/api/employees/:id` | `DELETE`| Deletes leaf employee (rejects managers with subordinates or root). |
| `/api/employees/search?q=` | `GET` | Performs search by ID or name with complete execution trace. |
| `/api/traversal/preorder` | `GET` | Emits Preorder DFS sequence and execution call stack snapshots. |
| `/api/traversal/postorder` | `GET` | Emits Postorder DFS sequence and execution call stack snapshots. |
| `/api/traversal/levelorder`| `GET` | Emits Level-Order BFS sequence and live FIFO queue state snapshots. |
| `/api/statistics` | `GET` | Returns single-pass metrics: total employees, managers, leaves, height. |

---

## 6. DATA PERSISTENCE SPECIFICATION
* Organizations are serialized into structured JSON on local disk (`data/org_default.json`).
* Format maintains human readability and preserves exact node order and relationship integrity.

