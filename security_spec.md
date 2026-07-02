# Security Specification: Personal Time Audit

## 1. Data Invariants
*   A user can only read and write their own data. Any data path under `/users/{userId}/...` must strictly enforce `request.auth.uid == userId`.
*   Unauthenticated read or write operations are strictly disallowed across all paths.
*   Document identifiers (`tagId`, `taskId`, `habitId`, `ideaId`, `blockId`) must be valid alphanumeric formats (`^[a-zA-Z0-9_\-]+$`) and strictly bounded (maximum 128 characters) to prevent injection and resource-poisoning attacks.
*   Required properties must always be present on document creation, and the shapes of fields must match standard type, pattern, and size checks in their respective entities.
*   Self-assigned administrative roles are blocked; there are no global/client-assigned role modification gates.

## 2. The "Dirty Dozen" Payloads (Exploit Vector Assertions)

### Payload 1: Unauthorized Path Read (Identity Spoofing)
*   **Vector**: Attempting to read another user's collection.
*   **Path**: `/users/attacker_uid/tasks/task1` requested by user `victim_uid`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 2: Hostile Writing (Cross-User Write)
*   **Vector**: Attempting to create a task under another user's path.
*   **Path**: `/users/victim_uid/tasks/hacked_task` requested by user `attacker_uid`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 3: Untrusted Client Timestamp (Resource Poisoning)
*   **Vector**: Submitting client-generated timestamps in task or idea updates rather than the server-authoritative timestamp.
*   **Payload**: `{"id": "idea-123", "title": "Sneaky", "createdAt": "1999-01-01T00:00:00.000Z"}` (instead of `request.time`)
*   **Expectation**: `PERMISSION_DENIED`

### Payload 4: Invalid Identifier Injection (ID Poisoning Attack)
*   **Vector**: Injecting a 1MB string or a string with illegal symbols as a document key.
*   **Path**: `/users/user123/tasks/a_very_long_string_with_junk_symbols_$$$$$$$$$$$$...`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 5: Missing Required Property (Type Failure)
*   **Vector**: Creating a task without a priority or standard title.
*   **Payload**: `{"id": "task-abc", "completed": false, "totalSeconds": 0}` (missing `title` & `priority` & `tagId`)
*   **Expectation**: `PERMISSION_DENIED`

### Payload 6: Invalid Types on Boundaries (Type Failure)
*   **Vector**: Submitting state values of incorrect type (e.g. `totalSeconds` as a string/boolean).
*   **Payload**: `{"id": "task-abc", "title": "T", "priority": "High", "completed": false, "totalSeconds": "A LOT OF SECONDS"}`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 7: Out-of-bounds Minutes Allocation (Value Poisoning)
*   **Vector**: Attempting to allocate timeline block `startTime` or `endTime` outside the 0-1440 minute daily bounds.
*   **Payload**: `{"id": "block-xyz", "title": "B", "type": "manual", "tagId": "tag-1", "startTime": -100, "endTime": 2000, "date": "2026-06-05"}`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 8: Invalid Enum Injection (State Bypass)
*   **Vector**: Setting task priority to a value outside ["High", "Med", "Low"].
*   **Payload**: `{"id": "task-abc", "title": "T", "priority": "CRITICAL_EXEC_HAZARD", "completed": false, "totalSeconds": 0, "status": "pending", "tagId": "tag-1"}`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 9: Subtask Collection Attack (Array Float Injection)
*   **Vector**: Injecting non-conforming items or over-sized subtasks payload.
*   **Payload**: `{"id": "task-abc", "subtasks": [{"id": "id", "title": "a", "completed": 12345}]}`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 10: Unauthorized Admin Privilege Escalation (Privilege Spoofing)
*   **Vector**: Attempting to register or set an unauthorized local state attribute `isAdmin` or administrative profile access.
*   **Payload**: `{"id": "user123", "isAdmin": true}`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 11: Ghost Fields Injection (Shadow Update)
*   **Vector**: Registering additional secret key/value pairs that other parts of the client app are vulnerable to.
*   **Payload**: `{"id": "tag-abc", "name": "Work", "color": "#000", "secretSystemOverrides": "enabled"}`
*   **Expectation**: `PERMISSION_DENIED`

### Payload 12: Invalid Timeline Date Shape (Date Poisoning)
*   **Vector**: Inserting a malformed string or illegal format for a date marker (e.g., must be YYYY-MM-DD shape check).
*   **Payload**: `{"id": "block-xyz", "title": "B", "type": "manual", "tagId": "tag-1", "startTime": 100, "endTime": 200, "date": "NotADateMonthYear"}`
*   **Expectation**: `PERMISSION_DENIED`
