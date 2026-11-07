# Rooted General Tree (N-ary Tree) Data Structure & Algorithmic Analysis

## 1. Introduction: What is a Rooted General Tree?

A **Rooted General Tree** (also termed an **Arbitrary-Degree Tree** or **N-ary Tree**) is a non-linear, hierarchical data structure defined formally as a directed acyclic graph $G = (V, E)$ with a distinguished vertex $r \in V$ designated as the **root**, satisfying the following mathematical axioms:

1. **Unique Root:** $\text{in-degree}(r) = 0$. The root is the ultimate ancestor of every node.
2. **Unique Parentage:** For every non-root node $v \in V \setminus \{r\}$, $\text{in-degree}(v) = 1$. There exists exactly one parent node $u \in V$ such that directed edge $(u, v) \in E$.
3. **Arbitrary Degree (Branching Factor):** For every node $u \in V$, its out-degree $k = \text{out-degree}(u)$ is an unconstrained non-negative integer ($k \ge 0$). A node may have $0, 1, 2, \dots$ or hundreds of direct child nodes.
4. **Strict Acyclicity:** There is no sequence of directed edges starting and ending at the same node.
5. **Path Uniqueness:** For every vertex $v \in V$, there exists exactly one simple path from the root $r$ to $v$.

```
               [ E001 (CEO) ]                   <-- Root (Depth 0)
             /       |        \
    [ E002 (VP) ] [ E003 (VP) ] [ E004 (VP) ]   <-- Managers (Depth 1)
       /     \
[ E005 ]   [ E006 ]                             <-- Leaf / Manager (Depth 2)
              |
           [ E007 ]                             <-- Leaf (Depth 3)
```

---

## 2. Why a Rooted General Tree is Ideal for Organizational Hierarchies

In computer science education and practical systems design, choosing the correct data structure is critical:

| Data Structure | Suitability for Org Charts | Reason for Suitability / Rejection |
| :--- | :--- | :--- |
| **Binary Tree** | **Unsuitable** | Restricts managers to at most 2 direct reports. Real-world managers frequently oversee dozens of team members. |
| **Binary Search Tree (BST)** | **Unsuitable** | Enforces a strict left < root < right key ordering across siblings, which is artificial and meaningless for managerial reporting. |
| **Graph (General)** | **Unsuitable** | Permits multiple parents (matrix management cycles) and disconnected components, violating strict reporting accountability. |
| **Rooted General Tree** | **Optimal Fit** | Accurately models corporate hierarchies: one chief executive, single-manager reporting lines, arbitrary team sizes, and natural recursive sub-department encapsulation. |

---

## 3. Node Architecture & Memory Ownership Model

OrgTree implements a modern, memory-safe ownership hierarchy in C++17:

```
           +---------------------------------------+
           |               Employee                |
           +---------------------------------------+
           | - id: std::string                     |
           | - name: std::string                   |
           | - designation: std::string            |
           | - department: std::string             |
           | - email: std::string                  |
           | - joiningDate: std::string            |
           | - parent: Employee* (Non-owning)      |
           | - children: vector<unique_ptr<...>>   |
           +---------------------------------------+
                                |
             +------------------+------------------+
             | owns (unique_ptr)| owns (unique_ptr)|
             v                  v                  v
     +--------------+   +--------------+   +--------------+
     |   Child 1    |   |   Child 2    |   |   Child 3    |
     | parent: raw* |   | parent: raw* |   | parent: raw* |
     +--------------+   +--------------+   +--------------+
```

### 3.1 Strict Ownership Invariants
1. **Top-Down Exclusive Ownership (`std::unique_ptr`):** Each node exclusively owns the heap allocation of all its direct subordinates. If a parent node is deallocated, RAII guarantees that its entire subtree is recursively and safely destructed without memory leaks.
2. **Bottom-Up Non-Owning Parent Pointer (`Employee*`):** Each subordinate holds a raw non-owning pointer to its manager. This enables $O(1)$ immediate access to an employee's superior and $O(H)$ bottom-up path tracing for depth computation and cycle detection without circular reference issues.
3. **Lookup Index Map (`std::unordered_map<std::string, Employee*>`):** An auxiliary hash table maps unique `id` strings to raw node pointers, enabling $O(1)$ average-time lookup for operations like `findById`.

---

## 4. Algorithmic Operations & Pseudocode

### 4.1 Node Insertion
To insert a new employee $C$ under an existing manager $P$:
1. Search for manager $P$ via the index map. If not found, abort.
2. Validate that employee $C$'s ID is unique. If duplicate, abort.
3. Validate required non-empty string fields and corporate email syntax.
4. Set $C.\text{parent} \leftarrow P$.
5. Allocate $C$ via `std::make_unique<Employee>`.
6. Append $C$ to $P.\text{children}$ and register $C$ in the index map.

```text
Algorithm: INSERT_EMPLOYEE(parentId, employeeData)
Input: Manager ID parentId, Employee Record employeeData
Output: Boolean success

1. P = idIndex.find(parentId)
2. if P is NULL then
3.     return Error("Manager ID does not exist")
4. if employeeData.id is empty then
5.     employeeData.id = GENERATE_NEXT_ID()
6. else if idIndex.find(employeeData.id) is not NULL then
7.     return Error("Duplicate Employee ID")
8. if not VALIDATE(employeeData) then
9.     return Error("Invalid employee attributes")
10. employeeData.parent = P
11. newChildNode = ALLOCATE_UNIQUE(employeeData)
12. idIndex[employeeData.id] = ADDRESS_OF(newChildNode)
13. P.children.push_back(MOVE(newChildNode))
14. return Success
```

---

### 4.2 Employee Transfer & Cycle Prevention
Re-parenting an employee $E$ to a new manager $M_{new}$ requires moving the whole sub-hierarchy while verifying acyclicity.

```text
Algorithm: TRANSFER_EMPLOYEE(employeeId, newParentId)
Input: Employee ID employeeId, Target Manager ID newParentId
Output: Boolean success

1. if employeeId == root.id then
2.     return Error("Root employee cannot be transferred")
3. E = idIndex.find(employeeId)
4. M = idIndex.find(newParentId)
5. if E is NULL or M is NULL then
6.     return Error("Node not found")
7. if E == M then
8.     return Error("Cannot transfer employee under itself")
9. // Cycle Check: Ensure M is not a descendant of E
10. curr = M
11. while curr is not NULL do
12.     if curr == E then
13.         return Error("Cycle detected: Target manager is a descendant of the employee")
14.     curr = curr.parent
15. if E.parent == M then
16.     return Success ("Already assigned")
17. oldParent = E.parent
18. movedNode = DETACH_UNIQUE_PTR(oldParent.children, E)
19. movedNode.parent = M
20. M.children.push_back(MOVE(movedNode))
21. return Success
```

---

### 4.3 Employee Deletion & Manager Succession Strategies
OrgTree supports three academically rigorous deletion strategies to prevent dangling pointer orphans and maintain rooted tree invariants:

1. **Leaf Only Deletion (`LEAF_ONLY`):** Default safe strategy. Fails if the target employee has any direct subordinates.
2. **Subtree Cascade Deletion (`DELETE_SUBTREE`):** Recursively deallocates the target manager and all their transitive descendants, cleaning all entries from the hash index map.
3. **Seniority-Based Succession Deletion (`PROMOTE_SENIOR`):**
   - Automatically identifies the most senior direct subordinate (earliest ISO `joiningDate`, tie-breaker: lexicographical employee ID).
   - Promotes the senior candidate to take the deleted manager's position under the deleted manager's former parent.
   - Re-parents all remaining direct subordinates of the deleted manager under the promoted employee.
   - Preserves all preexisting subordinates of the promoted employee intact.
   - Deallocates the deleted manager cleanly and updates `idIndex`.

> **Fundamental Invariant:** The root employee (CEO) cannot be deleted under ANY strategy, ensuring the tree never becomes unrooted.

```text
Algorithm: DELETE_EMPLOYEE(employeeId, strategy)
Input: Employee ID employeeId, DeletionStrategy strategy
Output: Boolean success

1. if employeeId == root.id then
2.     return Error("Cannot delete root employee (CEO). Root succession is protected.")
3. E = idIndex.find(employeeId)
4. if E is NULL then return Error("Employee not found")
5. parentNode = E.parent

6. if strategy == LEAF_ONLY then
7.     if length(E.children) > 0 then
8.         return Error("Cannot delete manager with active subordinates without a strategy")
9.     idIndex.erase(E.id)
10.    REMOVE_AND_DESTROY(parentNode.children, E)
11.    return Success

12. else if strategy == DELETE_SUBTREE then
13.    REMOVE_SUBTREE_FROM_INDEX(E)  // Recursive hash index cleanup
14.    REMOVE_AND_DESTROY(parentNode.children, E) // RAII cleans entire subtree
15.    return Success

16. else if strategy == PROMOTE_SENIOR then
17.    if length(E.children) == 0 then
18.        idIndex.erase(E.id)
19.        REMOVE_AND_DESTROY(parentNode.children, E)
20.        return Success
21.    seniorCandidate = FIND_SENIOR_CHILD(E.children) // Earliest joiningDate, tie-breaker ID
22.    promotedNode = DETACH(E.children, seniorCandidate)
23.    promotedNode.parent = parentNode
24.    // Re-parent other siblings under promotedNode
25.    for each remainingChild in E.children do
26.        remainingChild.parent = ADDRESS_OF(promotedNode)
27.        promotedNode.children.push_back(MOVE(remainingChild))
28.    idIndex.erase(E.id)
29.    parentNode.children.push_back(MOVE(promotedNode))
30.    REMOVE_AND_DESTROY(parentNode.children, E)
31.    return Success
```

---

## 5. Tree Traversals

General trees do not have an in-order traversal because nodes can have arbitrary degrees rather than a fixed binary bifurcation. The three primary canonical traversals are:

### 5.1 Preorder Traversal (Depth-First Search)
Visits the current node first, then recursively traverses each child subtree from left to right.
* **Order for Sample Hierarchy:** $\text{CEO} \rightarrow \text{VP Eng} \rightarrow \text{Dev 1} \rightarrow \text{Dev 2} \rightarrow \text{VP Sales}$.
* **Use Case:** Re-creating a hierarchical serialization or top-down budgetary budget allocation.

```text
Algorithm: PREORDER(node, resultList)
1. if node is NULL then return
2. resultList.append(node)
3. for each child in node.children do
4.     PREORDER(child, resultList)
```

### 5.2 Postorder Traversal (Depth-First Search)
Recursively traverses all child subtrees from left to right before visiting the parent node.
* **Order for Sample Hierarchy:** $\text{Dev 1} \rightarrow \text{Dev 2} \rightarrow \text{VP Eng} \rightarrow \text{VP Sales} \rightarrow \text{CEO}$.
* **Use Case:** Bottom-up salary aggregations, rolling up headcount, or bottom-up memory deallocation.

```text
Algorithm: POSTORDER(node, resultList)
1. if node is NULL then return
2. for each child in node.children do
3.     POSTORDER(child, resultList)
4. resultList.append(node)
```

### 5.3 Level-Order Traversal (Breadth-First Search)
Visits all employees level-by-level starting from the root down, utilizing an explicit FIFO queue (`std::queue`).
* **Order for Sample Hierarchy:** $\text{CEO} \rightarrow \text{VP Eng} \rightarrow \text{VP Sales} \rightarrow \text{Dev 1} \rightarrow \text{Dev 2}$.
* **Use Case:** Visualizing corporate organizational bands (Executive, VP, Director, Contributor).

```text
Algorithm: LEVEL_ORDER(root)
1. if root is NULL then return emptyList
2. queue.enqueue(root)
3. while queue is not empty do
4.     curr = queue.dequeue()
5.     resultList.append(curr)
6.     for each child in curr.children do
7.         queue.enqueue(child)
8. return resultList
```

### 5.4 Iterative Preorder Traversal (Explicit Stack)
Replaces runtime recursion with an explicit LIFO stack (`std::vector<const Employee*>`).
* **Reverse Push Rule:** Because a stack is Last-In, First-Out, child nodes must be pushed in **reverse order** (right-to-left). This guarantees the leftmost child is at the top of the stack and popped next.
* **Equivalence:** Produces an output sequence identical to recursive preorder traversal.

```text
Algorithm: PREORDER_ITERATIVE(root)
1. if root is NULL then return emptyList
2. stack.push(root)
3. while stack is not empty do
4.     curr = stack.pop()
5.     resultList.append(curr)
6.     for it = curr.children.rbegin() to curr.children.rend() do
7.         stack.push(it)
8. return resultList
```

### 5.5 Iterative Postorder Traversal (Two-Stack Algorithm)
Traversing a general tree iteratively in postorder without storing visited child counters or modifying node structures is achieved via the classic **Two-Stack algorithm**:
* **Phase 1 (Traversal):** Stack 1 drives traversal. At each step, a node is popped from Stack 1 and pushed onto Stack 2, and its children are pushed from left to right onto Stack 1.
* **Phase 2 (Visit):** Stack 2 is popped element by element directly into the output result list, yielding true postorder sequence without recursion.
* **Equivalence:** Produces an output sequence identical to recursive postorder traversal.

```text
Algorithm: POSTORDER_TWO_STACKS(root)
1. if root is NULL then return emptyList
2. s1.push(root)
3. while s1 is not empty do
4.     curr = s1.pop()
5.     s2.push(curr)
6.     for each child in curr.children do
7.         s1.push(child)
8. while s2 is not empty do
9.     resultList.append(s2.pop())
10. return resultList
```

---

## 6. Mathematical Time & Space Complexity Analysis

Let:
* $N$ = Total number of employees in the tree ($|V|$).
* $H$ = Height of the tree ($\log N \le H \le N$).
* $k$ = Number of direct children of a specific manager ($0 \le k \le N$).
* $W$ = Maximum level width / branching breadth of the tree ($1 \le W \le N$).
* $M$ = Number of matching employees for search queries ($0 \le M \le N$).

| Operation | Lookup / Search Cost | Pointer Manipulation / Logic Cost | Total Time Complexity | Auxiliary Execution Space | Output Vector Space | Academic Notes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Create Root** | $O(1)$ | $O(1)$ | $O(1)$ | $O(1)$ | N/A | Validates single-root invariant. |
| **Search by ID** | $O(1)$ avg ($O(N)$ worst) | $O(1)$ | $O(1)$ avg | $O(1)$ | N/A | Hash table index lookup. If tree unindexed, requires $O(N)$ traversal. |
| **Search by Name** | $O(N)$ | $O(1)$ | $O(N)$ | $O(1)$ | $O(M)$ | Full table scan ($M$ = matching count) to support case-insensitive duplicate names. |
| **Insert Employee** | $O(1)$ avg | $O(1)$ amortized | $O(1)$ avg | $O(1)$ | N/A | $O(1)$ index lookup of parent + vector push. |
| **Update Employee** | $O(1)$ avg | $O(1)$ | $O(1)$ avg | $O(1)$ | N/A | In-place field modification; reporting hierarchy unchanged. |
| **Transfer Employee** | $O(1)$ avg | $O(H) + O(k)$ | $O(H + k)$ | $O(1)$ | N/A | $O(H)$ cycle check upward to root + $O(k)$ vector detachment. |
| **Delete (Leaf Only)** | $O(1)$ avg | $O(k)$ | $O(k)$ | $O(1)$ | N/A | $O(k)$ scan to erase from parent's children vector + canonical ID map erase + RAII deallocation. |
| **Delete (Subtree Cascade)** | $O(1)$ avg | $O(N_{\text{sub}})$ | $O(N_{\text{sub}})$ | $O(H_{\text{sub}})$ | N/A | Recursively erases $N_{\text{sub}}$ IDs from hash index; RAII cascades subtree deallocation. |
| **Delete (Promote Senior)** | $O(1)$ avg | $O(k)$ | $O(k)$ | $O(1)$ | N/A | Finds senior direct report in $O(k)$, re-parents $k-1$ siblings under senior in $O(k)$, updates pointers in $O(1)$. |
| **Preorder (Recursive)** | N/A | $O(N)$ | $O(N)$ | $O(H)$ *(DFS stack)* | $O(N)$ *(result array)* | Recursive call stack bounded by tree height $H$; returned vector stores $N$ node pointers. |
| **Preorder (Iterative)** | N/A | $O(N)$ | $O(N)$ | $O(H) - O(N)$ *(explicit stack)* | $O(N)$ *(result array)* | Explicit stack with reverse child push; exact output equivalence to recursive preorder. |
| **Postorder (Recursive)**| N/A | $O(N)$ | $O(N)$ | $O(H)$ *(DFS stack)* | $O(N)$ *(result array)* | Recursive call stack bounded by tree height $H$; returned vector stores $N$ node pointers. |
| **Postorder (Two-Stack Iterative)**| N/A | $O(N)$ | $O(N)$ | $O(N)$ *(S1 + S2 stacks)* | $O(N)$ *(result array)* | Two-Stack algorithm; Stack 2 accumulates all $N$ nodes before unwinding. Exact postorder sequence. |
| **Level-Order Traversal**| N/A | $O(N)$ | $O(N)$ | $O(W)$ *(BFS queue)* | $O(N)$ *(result array)* | Breadth-first queue bounded by max level width $W$; returned vector stores $N$ node pointers. |
| **Calculate Height** | N/A | $O(N)$ | $O(N)$ | $O(H)$ *(DFS stack)* | N/A | Recursive descent through all nodes; empty = 0, root-only = 1. |
| **Calculate Depth** | $O(1)$ avg | $O(H)$ | $O(H)$ | $O(1)$ | N/A | Iterative bottom-up pointer ascent via `parent` pointers. |
| **Get Statistics** | N/A | $O(N)$ | $O(N)$ | $O(H)$ *(DFS stack)* | $O(1)$ | **Single-pass postorder traversal**: Computes total count, managers, leaves, and height simultaneously in one $O(N)$ pass. |

> **Key ADS Theoretical Distinctions:**
> - **Why $O(H) \neq O(\log N)$ in General Trees:** In balanced binary trees, height is constrained to $O(\log N)$. In Rooted General Trees with arbitrary degrees, a skewed tree has height $H = N - 1 = O(N)$, while a flat tree has $H = 1$ and width $W = N - 1 = O(N)$. Therefore, auxiliary space $O(H)$ spans from $O(1)$ to $O(N)$.
> - **Auxiliary Space vs. Output Vector Space:** Auxiliary space measures temporary algorithmic overhead during execution (activation frames, explicit stacks, queues). Output space measures the memory consumed by the output container (`std::vector<const Employee*>`), which is always $\Theta(N)$.

---

## 7. Critical Edge Cases & Invariant Protections

1. **Root Protection Under All Deletion Strategies:**
   * *Scenario:* User attempts to delete the CEO via `LEAF_ONLY`, `DELETE_SUBTREE`, or `PROMOTE_SENIOR`.
   * *Protection:* Explicit root check halts the operation with error `"Cannot delete the root employee (CEO). Root succession is protected."` This invariant guarantees that the organization tree remains permanently rooted at all times.
2. **Cycle Prevention:**
   * *Scenario:* User attempts to transfer Manager B under Engineer D, who is a subordinate of B.
   * *Protection:* The bottom-up ascent from D encounters B before reaching the root. The operation is blocked with an explicit error, preventing circular graphs and orphan islands.
3. **Orphan Prevention on Manager Deletion:**
   * *Scenario:* User attempts to delete a manager with active subordinates without specifying a strategy.
   * *Protection:* Default `LEAF_ONLY` rejects the deletion. The user must explicitly choose `DELETE_SUBTREE` or `PROMOTE_SENIOR`.
4. **Seniority Tie-Breakers:**
   * *Scenario:* Two direct reports share the exact same joining date, or joining dates are not provided.
   * *Protection:* `isSeniorTo(a, b)` breaks ties deterministically using employee ID (`a->id < b->id`). Employees with recorded joining dates are always prioritized over employees with missing joining dates.
5. **Empty Tree Safety:**
   * *Scenario:* Calling traversals, height, or employee searches when no root has been instantiated.
   * *Protection:* Guard clauses return empty vectors, height `0`, and `nullptr` without segmentation faults.
6. **Duplicate ID Rejection:**
   * *Scenario:* Inserting an employee with an ID that already exists.
   * *Protection:* Looked up in `idIndex` before memory allocation; immediately rejected.
7. **Memory Leak Immunity:**
   * *Scenario:* Erasing a node, cascading a subtree, or clearing the entire tree.
   * *Protection:* `std::unique_ptr` guarantees that when a pointer is dropped or erased, the node and any owned descendants invoke their destructors deterministically via RAII.
3. **Empty Tree Safety:**
   * *Scenario:* Calling traversals, height, or employee searches when no root has been instantiated.
   * *Protection:* Guard clauses return empty vectors, height `0`, and `nullptr` without segmentation faults.
4. **Duplicate ID Rejection:**
   * *Scenario:* Inserting an employee with an ID that already exists.
   * *Protection:* Looked up in `idIndex` before memory allocation; immediately rejected.
5. **Memory Leak Immunity:**
   * *Scenario:* Erasing a node or clearing the entire tree.
   * *Protection:* `std::unique_ptr` guarantees that when a pointer is dropped or erased, the node and any owned descendants invoke their destructors deterministically.

