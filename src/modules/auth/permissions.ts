export type Role =
  | 'SYSTEM_ADMIN'
  | 'REGISTRATION_OFFICER'
  | 'TRIAGE_NURSE'
  | 'EMERGENCY_DOCTOR'
  | 'EMERGENCY_NURSE'
  | 'PHARMACIST'
  | 'LAB_STAFF'
  | 'RADIOLOGY_STAFF'
  | 'BILLING_OFFICER'
  | 'ED_MANAGER';

export type Permission =
  | 'patients:read'
  | 'patients:write'
  | 'encounters:read'
  | 'encounters:write'
  | 'triage:write'
  | 'vitals:write'
  | 'clinical_notes:read'
  | 'clinical_notes:write'
  | 'medications:order'
  | 'medications:administer'
  | 'diagnostics:verify'
  | 'beds:manage'
  | 'disposition:authorize'
  | 'billing:manage'
  | 'whatsapp:send_approved'
  | 'reports:read'
  | 'users:manage'
  | 'audit:read';

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  // System Administrators manage users/audit/config and do NOT automatically access confidential clinical records.
  SYSTEM_ADMIN: ['users:manage', 'audit:read', 'beds:manage', 'reports:read'],
  REGISTRATION_OFFICER: ['patients:read', 'patients:write', 'encounters:read', 'encounters:write', 'whatsapp:send_approved'],
  TRIAGE_NURSE: ['patients:read', 'encounters:read', 'triage:write', 'vitals:write', 'beds:manage'],
  EMERGENCY_DOCTOR: [
    'patients:read',
    'encounters:read',
    'encounters:write',
    'triage:write',
    'vitals:write',
    'clinical_notes:read',
    'clinical_notes:write',
    'medications:order',
    'disposition:authorize',
    'reports:read',
  ],
  EMERGENCY_NURSE: [
    'patients:read',
    'encounters:read',
    'vitals:write',
    'clinical_notes:read',
    'clinical_notes:write',
    'medications:administer',
    'beds:manage',
  ],
  PHARMACIST: ['patients:read', 'encounters:read', 'medications:administer'],
  LAB_STAFF: ['patients:read', 'encounters:read', 'diagnostics:verify'],
  RADIOLOGY_STAFF: ['patients:read', 'encounters:read', 'diagnostics:verify'],
  BILLING_OFFICER: ['patients:read', 'encounters:read', 'billing:manage', 'reports:read'],
  ED_MANAGER: ['patients:read', 'encounters:read', 'reports:read', 'audit:read', 'beds:manage'],
};

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function assertPermission(role: Role, permission: Permission): void {
  if (!hasPermission(role, permission)) {
    throw new Error(`FORBIDDEN: role ${role} lacks permission ${permission}`);
  }
}
