# OrgTree – Organizational Hierarchy Visualization

**Advanced Data Structures (ADS) – Mini Project**

OrgTree is an interactive application developed to represent an organization's reporting structure using a **Rooted General Tree (N-ary Tree)**. It allows users to create and explore organizational hierarchies while demonstrating important tree operations and traversal algorithms.

---

# 1. How to Run the Project

Follow these instructions to build and run OrgTree on a Windows computer.

## Requirements

Make sure the following software is installed:

- **Windows 10/11**
- **MSYS2 UCRT64 GCC 16.2.0** – for compiling the C++ backend.
- **Node.js 18 or later** – for running the frontend.
- **npm** – installed automatically with Node.js.

## Step 1: Open the Project Folder

Extract the project folder, if it is provided as a ZIP file.

Open the `OrgTree` folder in File Explorer or VS Code.

## Step 2: Build the Project

Open a terminal in the main project folder and execute:

```cmd
build.bat
```

Alternatively, in PowerShell:

```powershell
.\build.ps1
```

This builds the C++ backend and the React frontend.

## Step 3: Start the Application

Execute:

```cmd
run.bat
```

Alternatively:

```powershell
.\run.ps1
```

The scripts start the backend and frontend services. The application can then be accessed in a web browser.

**Application URL:** http://localhost:4173

**Backend API:** http://localhost:8085

Keep the terminal windows open while using the application.

---

# 2. Project Overview

## Problem Statement

An organization consists of employees arranged in a hierarchy. Each employee may report to a manager, and a manager can have multiple employees reporting to them.

A suitable data structure is required to represent these relationships and perform operations such as insertion, searching, deletion and traversal.

OrgTree solves this problem by implementing an organizational hierarchy using a Rooted General Tree.

## Objectives

- Implement a Rooted General Tree using C++.
- Represent employees as nodes and reporting relationships as edges.
- Perform insertion, searching, updating, deletion and subtree transfer.
- Implement different tree traversal algorithms.
- Demonstrate recursion, stacks and queues.
- Visualize tree operations and algorithm execution.
- Understand the time and space complexity of different operations.

---

# 3. Main Features

## 3.1 Organizational Hierarchy

The application provides an interactive organizational chart.

- Add employees under existing managers.
- Edit employee information.
- Search employees by ID or name.
- Transfer employees along with their subtrees.
- View the complete organizational hierarchy.
- Explore individual employees and their reporting relationships.

## 3.2 Employee Deletion

OrgTree supports different deletion strategies.

| Strategy | Description |
|---|---|
| Leaf Deletion | Deletes an employee who has no subordinates. |
| Subtree Deletion | Deletes a manager along with all employees below them. |
| Seniority-based Promotion | Promotes the most senior direct subordinate and moves the manager's other direct subordinates underneath them. |

The CEO (root node) cannot be deleted, ensuring that the organizational hierarchy always has a root.

## 3.3 Algorithm Lab

The Algorithm Lab demonstrates how different tree traversal and searching algorithms work.

The following algorithms are implemented:

| Algorithm | Implementation |
|---|---|
| Preorder Traversal | Recursive |
| Preorder Traversal | Iterative using Stack |
| Postorder Traversal | Recursive |
| Postorder Traversal | Iterative using Two Stacks |
| Level-order Traversal | Queue-based BFS |
| Employee Search | DFS |

The Algorithm Lab provides:

- Step-by-step algorithm execution.
- Play, pause, next and previous controls.
- Current node highlighting.
- Stack and queue visualization.
- Pseudocode with highlighted execution lines.
- Visited-node sequence.
- Time and space complexity explanations.

## 3.4 Command Console

The command console allows users to perform operations using commands.

| Command | Purpose |
|---|---|
| `help` | Displays available commands. |
| `show` | Displays the organizational hierarchy. |
| `insert` | Adds an employee. |
| `search` | Searches for an employee. |
| `traverse preorder` | Performs preorder traversal. |
| `traverse postorder` | Performs postorder traversal. |
| `traverse level` | Performs level-order traversal. |
| `stats` | Displays tree statistics. |
| `delete` | Deletes an employee using a selected strategy. |
| `transfer` | Transfers an employee and their subtree. |
| `save` | Saves the organizational data. |
| `clear` | Clears the console output. |

Changes made through the console are reflected in the organizational chart.

## 3.5 Tree Statistics

The application displays useful information about the organizational structure, including:

- Total number of employees.
- Number of managers.
- Number of leaf nodes.
- Height of the tree.
- Other structural statistics.

---

# 4. Data Structure Used

## Rooted General Tree (N-ary Tree)

A General Tree is a non-linear data structure in which a node can have any number of children.

Unlike a Binary Tree, where each node can have at most two children, a General Tree has no fixed limit on the number of children.

In OrgTree, each employee is represented as a node, and reporting relationships are represented as parent-child connections.

### Tree Terminology

| Term | Meaning in OrgTree |
|---|---|
| Root | The CEO, who is at the top of the hierarchy. |
| Parent | An employee's reporting manager. |
| Child | An employee directly reporting to a manager. |
| Internal Node | A manager who has one or more subordinates. |
| Leaf Node | An employee who has no subordinates. |
| Subtree | A manager and all employees below them. |
| Depth | The number of edges from the root to a node. |
| Height | The maximum number of levels in the tree. |

### Properties Maintained

The application maintains the following tree properties:

1. There is exactly one root node.
2. Every non-root node has exactly one parent.
3. Every node can have multiple children.
4. Cycles are not allowed.
5. Employee IDs must be unique.
6. Parent-child relationships must remain consistent.

---

# 5. Algorithms and Complexity

OrgTree implements several operations on the General Tree.

| Operation | Approach | Time Complexity |
|---|---|---|
| Search by ID | Hash table lookup | O(1) average |
| Search by name | Depth-First Search | O(N) |
| Preorder Traversal | DFS | O(N) |
| Postorder Traversal | DFS | O(N) |
| Level-order Traversal | BFS using Queue | O(N) |
| Tree Statistics | Tree traversal | O(N) |

Where:

- **N** = Total number of nodes.
- **H** = Height of the tree.
- **W** = Maximum number of nodes at any level.

The Algorithm Lab also explains the auxiliary space required by different implementations, including recursion stacks, explicit stacks and queues.

---

# 6. Technology Used

| Technology | Purpose |
|---|---|
| C++17 | General Tree implementation and algorithms |
| React 18 | User interface |
| TypeScript | Frontend development |
| Vite | Frontend development and build tool |
| React Flow | Interactive hierarchy visualization |
| Dagre | Automatic tree layout |
| WinSock2 | Local HTTP server |
| JSON | Data storage and communication |
| MSYS2 UCRT64 GCC | C++ compilation |

---

# 7. Project Architecture

OrgTree follows a frontend-backend architecture.

**C++ Backend**
- Maintains the General Tree.
- Performs insertion, deletion, searching and transfer operations.
- Executes traversal and searching algorithms.
- Generates algorithm execution traces.

**REST API**
- Connects the frontend with the C++ backend.
- Handles requests and responses.

**React Frontend**
- Displays the organizational hierarchy.
- Provides employee management controls.
- Visualizes algorithm execution and results.

The C++ backend acts as the single source of truth for the tree. The frontend displays the data and results received from the backend rather than maintaining a separate tree implementation.

---

# 8. Testing and Results

The project includes automated tests to verify the correctness of its implementation.

| Test Suite | Total Tests | Passed |
|---|---:|---:|
| General Tree Unit Tests | 33 | 33 |
| Backend API Tests | 5 | 5 |
| **Total** | **38** | **38** |

The tests cover:

- Tree creation and employee insertion.
- Employee searching and updating.
- Preorder, postorder and level-order traversal.
- Subtree transfer and cycle prevention.
- Leaf and manager deletion strategies.
- Seniority-based promotion.
- Protection against root deletion.
- Tree structure and ID index consistency.
- Algorithm execution traces.
- Data persistence.
- Backend API operations.

The frontend was also reported to build successfully without TypeScript errors.

---

# 9. Conclusion

OrgTree demonstrates how a Rooted General Tree can be used to represent an organizational hierarchy.

The project combines a C++ implementation with an interactive frontend to make tree operations and traversal algorithms easier to understand and visualize.

It connects the theoretical concepts of Advanced Data Structures with a practical application while demonstrating the use of recursion, stacks, queues, searching and tree manipulation.