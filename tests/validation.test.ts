import { describe, it, expect } from 'vitest';
import { createPatientSchema } from '@/modules/patients/schemas';

describe('Patient schema validation', () => {
  it('accepts a valid fictional patient record', () => {
    const result = createPatientSchema.safeParse({
      mrn: 'MRN-2026-9999',
      fullName: 'Budi Fictional',
      dateOfBirth: '1990-01-15',
      gender: 'MALE',
      allergies: ['Penicillin'],
    });
    expect(result.success).toBe(true);
  });

  it('rejects invalid date of birth format', () => {
    const result = createPatientSchema.safeParse({
      mrn: 'MRN-2026-9999',
      fullName: 'Budi Fictional',
      dateOfBirth: '15-01-1990',
      gender: 'MALE',
    });
    expect(result.success).toBe(false);
  });
});
