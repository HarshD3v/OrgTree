# ORGTREE — MASTER SPECIFICATION

**Project Title:** OrgTree: Interactive Rooted General Tree Organizational Hierarchy & ADS Visualization Engine  
**Project Category:** Advanced Data Structures (ADS) Academic Mini-Project  
**Architecture Paradigm:** C++ Backend Core (Single Source of Truth) + React / Vite / TypeScript Presentation Layer  

---

## 1. PRODUCT IDENTITY & OBJECTIVES

### 1.1 Product Description
**OrgTree** is an interactive organizational hierarchy builder that enables users to create, manage, explore, and deeply understand organizational structures through visual interaction, real-time algorithms, and a synchronized interactive console.

The application serves a dual purpose:
1. A robust organizational chart and hierarchy management tool.
2. An interactive visual learning environment designed for studying the **Rooted General Tree (N-ary Tree)** data structure and its associated traversal, search, and modification algorithms.

### 1.2 Core Philosophy
* **Visual Behavior over Text:** Explain complex data structure behaviors through clear visual animations, state transitions, and step-by-step traces rather than static textual explanations.
* **Academic Correctness First:** Under no circumstances is algorithmic or structural correctness compromised for aesthetics. The backend tree is a mathematically rigorous rooted tree.
* **Zero Mocking:** No algorithmic animations or structural changes may ever be simulated or hardcoded on the frontend. Every change originates from and is validated by the C++ engine.

---

## 2. DATA STRUCTURE SPECIFICATION: ROOTED GENERAL TREE

### 2.1 Formal Definition
The central data structure is a **Rooted General Tree** (also known as an arbitrary-degree or N-ary tree), defined as a directed acyclic graph $G = (V, E)$ with a designated root node $r \in V$ such that:
1. **Single Root:** There is exactly one root employee ($r$). The root has in-degree $0$ ($\text{in-degree}(r) = 0$).
2. **Unique Parentage:** Every non-root node $v \in V \setminus \{r\}$ has exactly one parent node $u \in V$ such that $(u, v) \in E$ ($\text{in-degree}(v) = 1$).
3. **Arbitrary Degree:** Any node $v \in V$ may have an arbitrary number of children ($k \ge 0$, out-degree $k$).
4. **Strict Acyclicity:** There are no directed or undirected cycles.
5. **Connected Component:** For every node $v \in V$, there exists a unique simple directed path from root $r$ to $v$.
6. **Unique Keys:** Each employee node is uniquely identified by an `Employee ID`.

### 2.2 Distinctions from Other Tree Structures
* **Not a Binary Tree:** Nodes are not restricted to two children (left/right).
* **Not a Binary Search Tree (BST):** Nodes are not ordered by key comparison across siblings.
* **Not a Balanced Search Tree (AVL / Red-Black / B-Tree):** Balancing is determined by human managerial reporting lines, not auto-rebalancing invariants.

### 2.3 Strict Ownership Boundary
* The **C++ backend** owns, validates, mutates, and traverses the genuine tree in memory.
* The **React frontend** serves strictly as the presentation, interaction, layout, and visual feedback layer.
* **Never implement a shadow or second tree engine in JavaScript.**

---

## 3. EMPLOYEE MODEL SPECIFICATION

Each node in the General Tree encapsulates an employee record with the following fields:

| Field | Type | Rules & Validation |
| :--- | :--- | :--- |
| `id` | `std::string` | Unique identifier (e.g., `E001`, `E002` or custom). Alphanumeric, cannot be empty. Duplicate IDs strictly rejected. |
| `name` | `std::string` | Full name of the employee. Non-empty string. |
| `designation`| `std::string` | Job title / managerial title (e.g., "Chief Executive Officer", "VP Engineering", "Staff Engineer"). |
| `department` | `std::string` | Department affiliation (e.g., "Executive", "Engineering", "Marketing", "Finance"). |
| `email` | `std::string` | Valid corporate email address format (`user@domain.com`). |
| `joiningDate`| `std::string` | ISO 8601 formatted date string (`YYYY-MM-DD`). |

### 3.1 ID Generation & Validation Rules
* **Auto-generation:** Defaults to sequential IDs starting at `E001`, `E002`, `E003`...
* **Custom IDs:** Users may provide custom alphanumeric IDs (e.g., `CEO-01`, `ENG-104`).
* **Validation:** Before any insertion or update, the engine validates uniqueness against all existing nodes. Duplicate ID requests are rejected with a descriptive error code.

---

## 4. PRODUCT FUNCTIONAL REQUIREMENTS

### 4.1 A. Organization Setup & Lifecycle
* **Create Organization:** Initialize an empty workspace by specifying the organization name and defining the primary root employee.
* **Root Designation:** The user explicitly designates or edits the root employee. An organization must have exactly one root.
* **Sample Organizations:** Provide pre-built academic scenarios (e.g., "Tech Startup" [15 nodes], "Global Enterprise" [45 nodes]) for testing and demonstration.
* **Open / Save:** Persistence through structured JSON file exports and imports.

### 4.2 B. Employee & Hierarchy Management
* **Insertion Channels:**
  * Global dialog / form modal.
  * Contextual "+" quick-add action directly on a manager's node card.
  * Command Line Interface (CLI console) via structured command syntax.
* **Search:** Instant lookup by `id` or substring match on `name`.
* **Update:** In-place modification of employee attributes (name, designation, department, email).
* **Transfer (Re-parenting):**
  * Move an employee $E_x$ and their entire sub-hierarchy under a new manager $M_y$.
  * Supported via modal form and visual drag-and-drop.
  * **Cycle Prevention:** An employee cannot be transferred under themselves or under any of their own descendants.
* **Deletion:**
  * Root node cannot be deleted while child nodes exist.
  * Deleting a manager requires explicit handling: subordinates must either be transferred to a designated new manager or promoted before deletion is allowed (no orphaned nodes permitted).

### 4.3 C. Hierarchy Visualization & Interaction
* **Canvas Engine:** React Flow integrated with Dagre automated hierarchical layout.
* **Hierarchy Modes:**
  * **Full Hierarchy View:** Complete rendering of the tree.
  * **Focus View:** Centering and isolating a selected manager and their direct subordinates / sub-tree.
* **Branch Management:** Collapsing and expanding child branches with badge indicators showing hidden descendant counts.
* **Navigation:** Smooth infinite pan, multi-level zoom, fit-to-view, and mini-map.
* **Node Distinction:** Clear visual separation between Root (Executive), Branch Nodes (Managers with direct reports), and Leaf Nodes (Individual Contributors).
* **Profile Drawer:** Detailed side-panel displaying selected employee attributes, direct manager link, list of direct reports, subtree count, and node depth.

### 4.4 D. Algorithm Demonstrations & Step-by-Step Tracing
Demonstration mode allows step-through execution of core tree algorithms with visual state tracking:
1. **Traversals:**
   * **Preorder Traversal (N-ary DFS):** Visit root, then recursively traverse each child sub-tree from left to right.
   * **Postorder Traversal (N-ary DFS):** Recursively traverse each child sub-tree from left to right, then visit root.
   * **Level-Order Traversal (BFS):** Traverse level by level from root down, left to right.
2. **Algorithm Execution Tracking:**
   * **BFS Visual Data Structure:** Active FIFO Queue component displaying enqueued and dequeued node IDs in real time.
   * **DFS Visual Data Structure:** Call Stack component displaying active stack frames during recursive descent and backtracking.
3. **Trace Playback Controls:**
   * Play / Pause.
   * Step Forward (`Next`) / Step Backward (`Previous`).
   * Speed Slider ($0.25\times$ to $3.0\times$).
   * Reset to initial state.
4. **Operation Traces:**
   * Search execution trace highlighting visited paths vs. target.
   * Insertion animation showing node instantiation and link attachment.
   * Transfer visualization showing edge detachment and re-attachment.

### 4.5 E. Synchronized Interactive Console
* Genuine backend-connected terminal interface.
* Supported commands:
  * `add --id <ID> --name <Name> --parent <ParentID> ...`
  * `find --id <ID>` or `find --name <Keyword>`
  * `traverse --type <preorder|postorder|levelorder>`
  * `transfer --id <ID> --to <NewParentID>`
  * `delete --id <ID>`
  * `stats`
  * `help` / `clear`
* **Real-time Bidirectional Synchronization:** Executing a command in the console immediately applies to the C++ backend and updates the visual React Flow canvas.

### 4.6 F. Structural Statistics
Computed dynamically from the live C++ tree structure:
* **Total Employees ($N$):** Count of all nodes in $V$.
* **Manager Count:** Count of all internal nodes ($\text{out-degree} > 0$).
* **Leaf Employee Count:** Count of all terminal nodes ($\text{out-degree} = 0$).
* **Tree Height / Maximum Depth:** Length of the longest simple path from root to any leaf.
* **Employee Depth:** Depth of any selected employee relative to the root ($\text{depth}(\text{root}) = 0$).

---

## 5. DESIGN DIRECTION & AESTHETICS

### 5.1 Visual Language: Modern Dark + Restrained Cyberpunk
* **Tone:** Professional, precise, high-tech, academic software suite.
* **Palette:**
  * Background: Deep obsidian/slate (`#0a0b10`, `#10121a`).
  * Surface / Cards: Elevated dark slate (`#161922`, `#1e2230`) with subtle translucent glassmorphic borders (`rgba(255,255,255,0.08)`).
  * Accents: Restrained cyberpunk neon cyan (`#00e5ff`), electric violet (`#7c4dff`), emerald green for success/leaves (`#00e676`), and amber for warnings (`#ffab00`).
* **Typography:** Clean, monospaced accents for technical IDs, metrics, and console; crisp geometric sans-serif for UI labels and employee names.
* **Hierarchy Lines:** High-contrast SVG orthogonal or bezier edges with directional flow indicators.

---

## 6. PROJECT CONSTRAINTS & GUARANTEES

1. **Academic Honesty:** No mocked traversal arrays. Traversals are produced by executing recursive or queue-based traversals in C++.
2. **Deterministic Builds:** No reliance on complex build systems (CMake, Ninja). Simple, clean compilation commands targeting modern C++17 with MSYS2 GCC 16.2.0.
3. **Self-Contained Data:** JSON persistence directly to local disk. No external database or network credentials required.

