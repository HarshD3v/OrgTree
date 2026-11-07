# OrgTree REST API Specification

**Base URL:** `http://localhost:8080` (or configured via `--port <PORT>`)  
**Data Format:** JSON (`application/json`)  
**Cross-Origin Resource Sharing (CORS):** Enabled for all origins (`*`) with preflight `OPTIONS` support.

---

## 1. System & Health Endpoints

### `GET /api/health`
Checks server vitality and environment metadata.
* **Response (200 OK):**
```json
{
  "status": "UP",
  "version": "1.0.0",
  "compiler": "MSYS2 UCRT64 GCC 16.2.0 (C++17)",
  "organizationActive": true,
  "totalEmployees": 8
}
```

---

## 2. Organization Endpoints

### `GET /api/organization`
Retrieves the complete organization hierarchy, metadata, statistics, and all employee records in Level-Order (BFS).
* **Response (200 OK):**
```json
{
  "empty": false,
  "rootId": "E001",
  "totalEmployees": 8,
  "statistics": {
    "totalEmployees": 8,
    "managerCount": 3,
    "leafCount": 5,
    "height": 4
  },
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
      "managerName": null,
      "directReports": [
        {"id": "E002", "name": "Marcus Vance", "designation": "VP of Engineering"}
      ]
    }
  ]
}
```

### `POST /api/organization`
Initializes a new organization with a root employee.
* **Request Body:**
```json
{
  "id": "E001",
  "name": "Dr. Elena Rostova",
  "designation": "Chief Executive Officer",
  "department": "Executive",
  "email": "elena@orgtree.io",
  "joiningDate": "2019-03-01",
  "forceReset": false
}
```
* **Response (201 Created):**
```json
{
  "success": true,
  "message": "Root employee 'Dr. Elena Rostova' (E001) created successfully.",
  "root": { ... }
}
```
* **Error (400 Bad Request):** If organization already has a root and `forceReset` is false.

### `POST /api/organization/save`
Atomically serializes the active in-memory tree to disk.
* **Request Body (Optional):**
```json
{
  "filePath": "data/org_default.json",
  "name": "Acme Corp Hierarchy"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Organization saved successfully to data/org_default.json",
  "filePath": "data/org_default.json",
  "totalEmployees": 8
}
```

### `POST /api/organization/load`
Reconstructs the C++ tree from a local JSON file.
* **Request Body (Optional):**
```json
{
  "filePath": "data/org_default.json",
  "loadSample": false
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Organization imported successfully (8 employees).",
  "filePath": "data/org_default.json",
  "totalEmployees": 8
}
```

---

## 3. Employee Management Endpoints

### `GET /api/employees`
Lists all employees in the organization.
* **Response (200 OK):**
```json
{
  "count": 8,
  "employees": [ ... ]
}
```

### `GET /api/employees/:id`
Retrieves an individual employee record by ID.
* **Response (200 OK):** Single employee object with `directReports` and `depth`.
* **Error (404 Not Found):** If employee does not exist.

### `POST /api/employees`
Inserts a new employee under an existing manager.
* **Request Body:**
```json
{
  "id": "", 
  "name": "Maya Patel",
  "designation": "Frontend Lead",
  "department": "Engineering",
  "email": "maya@orgtree.io",
  "joiningDate": "2021-02-15",
  "managerId": "E002"
}
```
*Note: Empty `id` triggers automatic ID generation (`E001`, `E002`...).*
* **Response (201 Created):**
```json
{
  "success": true,
  "message": "Employee 'Maya Patel' (E006) inserted successfully under manager E002.",
  "employee": { ... }
}
```
* **Error (400 Bad Request):** If manager doesn't exist, ID is duplicated, or validation fails.

### `PUT /api/employees/:id`
Updates an employee's profile information in-place.
* **Request Body:**
```json
{
  "name": "Maya Patel-Sharma",
  "designation": "Staff Engineering Lead"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Employee (E006) updated successfully.",
  "employee": { ... }
}
```

### `DELETE /api/employees/:id`
Deletes an employee using one of three strategies specified via query parameter (`?strategy=...`) or JSON request body (`{"strategy": "..."}`):
- `LEAF_ONLY` (default): Deletes employee only if they have no subordinates.
- `DELETE_SUBTREE`: Cascades deletion through the employee and their entire downstream reporting branch.
- `PROMOTE_SENIOR`: Promotes the most senior direct subordinate (earliest joining date, tie-breaker ID) to the deleted manager's post and re-parents remaining direct reports.

* **Query Parameters:**
  - `strategy` (optional, default `LEAF_ONLY`): `LEAF_ONLY` | `DELETE_SUBTREE` | `PROMOTE_SENIOR`

* **Request Body (Optional alternative to query param):**
```json
{
  "strategy": "PROMOTE_SENIOR"
}
```

* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Promoted senior direct report 'Liam Chen' (E005) to replace manager 'Marcus Vance' (E002)."
}
```
* **Error (400 Bad Request):**
  - If attempting to delete the root employee (CEO) under any strategy: `"Cannot delete the root employee (CEO). Root succession is protected."`
  - If attempting to delete a manager with `LEAF_ONLY` strategy.
  - If invalid strategy is provided.

### `POST /api/employees/:id/transfer`
Moves an employee and their subordinate branch to a new manager.
* **Request Body:**
```json
{
  "newManagerId": "E003"
}
```
* **Response (200 OK):**
```json
{
  "success": true,
  "message": "Transferred employee 'Maya Patel' (E006) under manager 'Sarah Lin' (E003).",
  "employee": { ... }
}
```
* **Error (400 Bad Request):** If transfer creates a cycle, targets self/descendant, or employee is root.

### `GET /api/employees/search?q=:query`
Performs an execution search matching ID or substring on name.
* **Response (200 OK):**
```json
{
  "query": "marcus",
  "status": "SUCCESS",
  "matches": [ { ... } ],
  "trace": { ... }
}
```

---

## 4. Algorithmic Traversal Endpoints

### `GET /api/traversal/preorder`
Generates Preorder DFS traversal sequence and genuine C++ step-by-step execution trace frames.
* **Query Parameters:**
  - `variant` (optional, default `recursive`): `recursive` | `iterative`
    - `recursive`: Simulates the program call stack activation records (Depth $H$).
    - `iterative`: Simulates the explicit LIFO stack with reverse child push ($O(H) - O(N)$).
* **Response (200 OK):**
```json
{
  "algorithm": "PREORDER_RECURSIVE",
  "status": "SUCCESS",
  "totalSteps": 18,
  "finalOrder": ["E001", "E002", "E005", "E006", "E007", "E003", "E008", "E004"],
  "events": [
    {
      "stepIndex": 1,
      "action": "CALL",
      "currentNodeId": "E001",
      "currentNodeName": "Dr. Elena Rostova",
      "currentNodeDesignation": "Chief Executive Officer",
      "message": "call preorder(Dr. Elena Rostova [E001]): Program pushes activation frame onto the call stack.",
      "depth": 0,
      "pseudocodeLine": 1,
      "stackState": ["E001"],
      "stack2State": [],
      "queueState": [],
      "visitedIds": []
    }
  ]
}
```

### `GET /api/traversal/postorder`
Generates Postorder DFS traversal sequence and step-by-step execution frames.
* **Query Parameters:**
  - `variant` (optional, default `recursive`): `recursive` | `iterative`
    - `recursive`: Simulates call stack activation records evaluated bottom-up.
    - `iterative`: Two-Stack algorithm streaming live state for both `stackState` (Stack 1) and `stack2State` (Stack 2).

### `GET /api/traversal/levelorder`
Generates Level-order BFS traversal sequence and step-by-step FIFO queue states (`queueState`).
* **Response (200 OK):**
```json
{
  "algorithm": "LEVEL_ORDER",
  "status": "SUCCESS",
  "totalSteps": 25,
  "finalOrder": ["E001", "E002", "E003", "E004", "E005", "E006", "E008", "E007"],
  "events": [
    {
      "stepIndex": 1,
      "action": "ENQUEUE",
      "currentNodeId": "E001",
      "currentNodeName": "Dr. Elena Rostova",
      "message": "queue.push(Dr. Elena Rostova [E001]): Enqueued root node into FIFO queue at REAR.",
      "depth": 0,
      "pseudocodeLine": 1,
      "queueState": ["E001"],
      "stackState": [],
      "stack2State": [],
      "visitedIds": []
    }
  ]
}
```
  "events": [
    {
      "stepIndex": 1,
      "action": "ENQUEUE",
      "currentNodeId": "E001",
      "currentNodeName": "Dr. Elena Rostova",
      "queueState": ["E001"],
      "visitedIds": [],
      "message": "Enqueued root Dr. Elena Rostova (E001) into the FIFO queue."
    }
  ]
}
```

---

## 5. Tree Statistics Endpoint

### `GET /api/statistics`
Computes structural metrics dynamically in a single pass from live in-memory pointers.
* **Response (200 OK):**
```json
{
  "totalEmployees": 8,
  "managerCount": 3,
  "leafCount": 5,
  "height": 4
}
```

---

## 6. Standard Error Format

When an error occurs, the API returns a structured JSON payload:
```json
{
  "error": true,
  "statusCode": 400,
  "message": "Cannot delete manager 'Marcus Vance' (E002) because subordinates exist. Subordinates must be reassigned first."
}
```

