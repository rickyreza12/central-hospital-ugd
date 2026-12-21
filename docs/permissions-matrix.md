# Permissions Matrix (RBAC)

Authorization is enforced server-side via `assertPermission(role, permission)` in `src/modules/auth/permissions.ts`. `SYSTEM_ADMIN` does not automatically receive access to confidential clinical records.
