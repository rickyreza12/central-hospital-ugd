import { NextRequest, NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { db } from '@/database';
import { patients } from '@/database/schema';
import { getSessionUser } from '@/modules/auth/session';
import { assertPermission } from '@/modules/auth/permissions';
import { createPatientSchema } from '@/modules/patients/schemas';
import { searchPatients } from '@/modules/encounters/service';
import { recordAuditLog } from '@/modules/audit/service';

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const q = req.nextUrl.searchParams.get('q') ?? '';
  const data = await searchPatients(user.role, user.userId, q);
  return NextResponse.json({ data });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  try {
    assertPermission(user.role, 'patients:write');
    const parsed = createPatientSchema.parse(await req.json());
    const id = crypto.randomUUID();
    const [created] = await db
      .insert(patients)
      .values({
        id,
        mrn: parsed.mrn,
        fullName: parsed.fullName,
        dateOfBirth: parsed.dateOfBirth,
        gender: parsed.gender,
        phone: parsed.phone,
        address: parsed.address,
        emergencyContactName: parsed.emergencyContactName,
        emergencyContactPhone: parsed.emergencyContactPhone,
        insuranceProvider: parsed.insuranceProvider,
        insuranceNumber: parsed.insuranceNumber,
        allergiesJson: JSON.stringify(parsed.allergies),
        medicalHistory: parsed.medicalHistory,
      })
      .returning();

    await recordAuditLog({
      actorUserId: user.userId,
      actorType: 'USER',
      action: 'PATIENT_CREATED',
      resourceType: 'patient',
      resourceId: id,
    });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
