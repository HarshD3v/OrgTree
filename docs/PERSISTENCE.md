# OrgTree JSON Persistence Architecture

This document defines the storage model, file safety mechanisms, and atomic reconstruction procedures implemented in the C++ backend.

---

## 1. Storage Design Philosophy

* **Flat File, Zero Database:** In compliance with course constraints, all persistence uses human-readable JSON files on local disk (`data/*.json`). No database services (SQLite, MongoDB, PostgreSQL) are used.
* **Top-Down Level-Order Ordering:** Nodes are serialized in Level-Order (BFS) sequence. This guarantees that when reading sequentially, every manager node is processed and registered in memory *before* any of its subordinates appear.
* **Atomic File Writing:** Write operations target a temporary file (`.tmp`) first, followed by an atomic filesystem replacement (`MoveFileEx` / `std::rename`). This guarantees that a system crash, out-of-disk error, or mid-write failure never corrupts or truncates the valid file.

---

## 2. File Schema Specification

```json
{
  "version": "1.0",
  "name": "OrgTree Default Organization",
  "savedAt": "2026-11-04T02:40:00Z",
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
      "managerId": null
    },
    {
      "id": "E002",
      "name": "Marcus Vance",
      "designation": "VP of Engineering",
      "department": "Engineering",
      "email": "marcus@orgtree.io",
      "joiningDate": "2019-06-15",
      "managerId": "E001"
    }
  ]
}
```

---

## 3. Atomic Loading & Validation Routine

To guarantee data safety, loading follows a **Two-Phase Commit** in memory:

```
[ Disk JSON File ]
        |
        v
  Phase 1: Parse & Validate JSON
        |
        +--> On Syntax Error: Abort, target tree untouched.
        |
  Phase 2: Build Isolated Temporary Tree (`tempTree`)
        |
        +--> Check duplicate IDs in memory.
        +--> Validate required fields & email syntax.
        +--> Enforce exactly one root (`managerId == null`).
        +--> Check parent existence for all subordinates.
        +--> Run `tempTree.verifyInvariants()`.
        |
        +--> On Any Invariant Failure: Abort, target tree untouched.
        |
  Phase 3: Atomic Move Assignment (`targetTree = std::move(tempTree)`)
        |
        v
[ Live Active Tree Replaced ]
```

---

## 4. Sample Academic Scenarios

The engine provides pre-built organizational templates in the `data/` directory:
* `data/sample_tech_startup.json`: 8 employees, 4 depth levels, covering executive leadership, backend and frontend engineering leads, and contributors.
* `data/org_default.json`: Default live working organization automatically created or updated on save.

