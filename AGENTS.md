# AGENTS.md — Central Hospital UGD

Instructions for AI coding agents and MCP integrations working with this repository.

## Core Principles

1. **Clinical Safety:** Never automate final triage classifications, diagnoses, medication prescriptions, or patient disposition. Those actions strictly require authorized clinical staff.
2. **RBAC Enforcement:** Every server action, API route, and MCP tool must call `assertPermission(role, permission)` before reading or mutating data. System Administrators (`SYSTEM_ADMIN`) must **not** receive automatic access to confidential clinical notes.
3. **Immutable Clinical Records:** Approved clinical notes (`clinical_notes.status = 'APPROVED'`) must never be deleted. Use controlled amendments (`parentNoteId`, incremented `version`) and write to `audit_logs`.
4. **Reuse Services:** MCP tools under `src/integrations/mcp/` must call business services instead of duplicating SQL queries or validation rules.
5. **WhatsApp Privacy:** Only send hospital-approved administrative templates via `src/integrations/waha/client.ts`. Never transmit diagnoses or confidential medical records over WhatsApp.
