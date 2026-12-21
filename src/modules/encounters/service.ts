import crypto from 'node:crypto';
import { eq, desc, like, or } from 'drizzle-orm';
import { db } from '@/database';
import { encounters, patients, beds, triageAssessments, vitalSigns } from '@/database/schema';
import { assertPermission, type Role } from '@/modules/auth/permissions';
import { recordAuditLog } from '@/modules/audit/service';

export async function getDashboardStats(role: Role) {
  assertPermission(role, 'reports:read');
  const allEncounters = await db.select().from(encounters);
  const allBeds = await db.select().from(beds);

  const active = allEncounters.filter((e) => e.status !== 'CLOSED');
  const waiting = active.filter((e) => e.status === 'REGISTERED' || e.status === 'TRIAGED');
  const inTreatment = active.filter((e) => e.status === 'IN_TREATMENT' || e.status === 'OBSERVATION');
  const byTriage = { RED: 0, YELLOW: 0, GREEN: 0, BLACK: 0 };
  for (const e of active) {
    if (e.currentTriage && e.currentTriage in byTriage) {
      byTriage[e.currentTriage]++;
    }
  }

  return {
    totalPatients: allEncounters.length,
    waitingCount: waiting.length,
    inTreatmentCount: inTreatment.length,
    availableBeds: allBeds.filter((b) => b.status === 'AVAILABLE').length,
    totalBeds: allBeds.length,
    byTriage,
    dischargedCount: allEncounters.filter((e) => e.disposition === 'DISCHARGED').length,
    admittedCount: allEncounters.filter((e) => e.disposition === 'ADMITTED').length,
    referredCount: allEncounters.filter((e) => e.disposition === 'REFERRED').length,
  };
}

export async function searchPatients(role: Role, userId: string, query: string) {
  assertPermission(role, 'patients:read');
  await recordAuditLog({
    actorUserId: userId,
    actorType: 'USER',
    action: 'PATIENT_SEARCH',
    resourceType: 'patient',
    metadata: { query },
  });
  return db
    .select({
      id: patients.id,
      mrn: patients.mrn,
      fullName: patients.fullName,
      dateOfBirth: patients.dateOfBirth,
      gender: patients.gender,
      insuranceProvider: patients.insuranceProvider,
    })
    .from(patients)
    .where(or(like(patients.mrn, `%${query}%`), like(patients.fullName, `%${query}%`)))
    .limit(25);
}

export async function createEncounter(params: {
  actorUserId: string;
  actorRole: Role;
  patientId: string;
  arrivalType: 'WALK_IN' | 'AMBULANCE' | 'REFERRAL';
  chiefComplaint: string;
  arrivalCondition: string;
  paymentCategory: string;
  accompanyingPerson?: string;
}) {
  assertPermission(params.actorRole, 'encounters:write');
  const id = crypto.randomUUID();
  const encounterNumber = `UGD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${id.slice(0, 6).toUpperCase()}`;

  const [created] = await db
    .insert(encounters)
    .values({
      id,
      encounterNumber,
      patientId: params.patientId,
      arrivalType: params.arrivalType,
      arrivedAt: new Date(),
      chiefComplaint: params.chiefComplaint,
      arrivalCondition: params.arrivalCondition,
      paymentCategory: params.paymentCategory,
      accompanyingPerson: params.accompanyingPerson,
      status: 'REGISTERED',
    })
    .returning();

  await recordAuditLog({
    actorUserId: params.actorUserId,
    actorType: 'USER',
    action: 'ENCOUNTER_CREATED',
    resourceType: 'encounter',
    resourceId: id,
    metadata: { encounterNumber },
  });

  return created;
}

export async function recordTriageAssessment(params: {
  actorUserId: string;
  actorRole: Role;
  encounterId: string;
  category: 'RED' | 'YELLOW' | 'GREEN' | 'BLACK';
  chiefComplaint: string;
  consciousness: string;
  painScore: number;
  notes?: string;
}) {
  assertPermission(params.actorRole, 'triage:write');
  const id = crypto.randomUUID();

  const [assessment] = await db.transaction(async (tx) => {
    const inserted = await tx
      .insert(triageAssessments)
      .values({
        id,
        encounterId: params.encounterId,
        triageOfficerId: params.actorUserId,
        category: params.category,
        chiefComplaint: params.chiefComplaint,
        consciousness: params.consciousness,
        painScore: params.painScore,
        confirmedByClinician: true,
        notes: params.notes,
        assessedAt: new Date(),
      })
      .returning();

    await tx
      .update(encounters)
      .set({ currentTriage: params.category, status: 'TRIAGED', updatedAt: new Date() })
      .where(eq(encounters.id, params.encounterId));

    return inserted;
  });

  await recordAuditLog({
    actorUserId: params.actorUserId,
    actorType: 'USER',
    action: 'TRIAGE_CONFIRMED',
    resourceType: 'encounter',
    resourceId: params.encounterId,
    metadata: { category: params.category },
  });

  return assessment;
}

export async function getEncounterQueue(role: Role) {
  assertPermission(role, 'encounters:read');
  return db
    .select({
      id: encounters.id,
      encounterNumber: encounters.encounterNumber,
      patientName: patients.fullName,
      mrn: patients.mrn,
      chiefComplaint: encounters.chiefComplaint,
      currentTriage: encounters.currentTriage,
      status: encounters.status,
      arrivedAt: encounters.arrivedAt,
      bedCode: beds.bedCode,
    })
    .from(encounters)
    .innerJoin(patients, eq(encounters.patientId, patients.id))
    .leftJoin(beds, eq(encounters.bedId, beds.id))
    .orderBy(desc(encounters.arrivedAt));
}

export async function getVitalHistory(role: Role, encounterId: string) {
  assertPermission(role, 'encounters:read');
  return db
    .select()
    .from(vitalSigns)
    .where(eq(vitalSigns.encounterId, encounterId))
    .orderBy(desc(vitalSigns.measuredAt));
}
