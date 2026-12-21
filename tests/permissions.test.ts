import { describe, it, expect } from 'vitest';
import { hasPermission, assertPermission } from '@/modules/auth/permissions';

describe('RBAC permissions', () => {
  it('prevents SYSTEM_ADMIN from automatically reading confidential clinical notes', () => {
    expect(hasPermission('SYSTEM_ADMIN', 'clinical_notes:read')).toBe(false);
    expect(() => assertPermission('SYSTEM_ADMIN', 'clinical_notes:read')).toThrow(/FORBIDDEN/);
  });

  it('allows EMERGENCY_DOCTOR to order medications and authorize disposition', () => {
    expect(hasPermission('EMERGENCY_DOCTOR', 'medications:order')).toBe(true);
    expect(hasPermission('EMERGENCY_DOCTOR', 'disposition:authorize')).toBe(true);
  });

  it('prevents REGISTRATION_OFFICER from modifying triage or prescribing medication', () => {
    expect(hasPermission('REGISTRATION_OFFICER', 'triage:write')).toBe(false);
    expect(hasPermission('REGISTRATION_OFFICER', 'medications:order')).toBe(false);
  });
});
