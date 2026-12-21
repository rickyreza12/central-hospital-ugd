import { z } from 'zod';

export const createPatientSchema = z.object({
  mrn: z.string().min(4).max(32),
  fullName: z.string().min(2).max(120),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  phone: z.string().max(25).optional(),
  address: z.string().max(300).optional(),
  emergencyContactName: z.string().max(120).optional(),
  emergencyContactPhone: z.string().max(25).optional(),
  insuranceProvider: z.string().max(120).optional(),
  insuranceNumber: z.string().max(60).optional(),
  allergies: z.array(z.string()).default([]),
  medicalHistory: z.string().max(1000).optional(),
});
