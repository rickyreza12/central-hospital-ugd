import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { db, pool } from '../index';
import {
  users,
  beds,
  patients,
  encounters,
  triageAssessments,
  vitalSigns,
  clinicalNotes,
  procedures,
  medications,
  guidelines,
  auditLogs,
} from '../schema';

async function seed() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo seeding is disabled in production.');
  console.log('Seeding Central Hospital UGD fictional data...');
  const pwHash = await bcrypt.hash(process.env.DEMO_PASSWORD || 'Hospital123!', 12);

  const staff = [
    { id: 'u-admin', email: 'admin@centralhospital.local', fullName: 'Raka Pratama', role: 'SYSTEM_ADMIN' as const },
    { id: 'u-reg', email: 'registration@centralhospital.local', fullName: 'Siti Aminah', role: 'REGISTRATION_OFFICER' as const },
    { id: 'u-triage', email: 'triage@centralhospital.local', fullName: 'Ns. Dewi Lestari', role: 'TRIAGE_NURSE' as const },
    { id: 'u-doc', email: 'doctor@centralhospital.local', fullName: 'dr. Budi Santoso, Sp.EM', role: 'EMERGENCY_DOCTOR' as const },
    { id: 'u-nurse', email: 'nurse@centralhospital.local', fullName: 'Ns. Andi Wijaya', role: 'EMERGENCY_NURSE' as const },
    { id: 'u-pharm', email: 'pharmacist@centralhospital.local', fullName: 'apt. Lina Kusuma', role: 'PHARMACIST' as const },
    { id: 'u-lab', email: 'lab@centralhospital.local', fullName: 'Hendra Gunawan', role: 'LAB_STAFF' as const },
    { id: 'u-rad', email: 'radiology@centralhospital.local', fullName: 'Maya Putri', role: 'RADIOLOGY_STAFF' as const },
    { id: 'u-bill', email: 'billing@centralhospital.local', fullName: 'Fajar Nugroho', role: 'BILLING_OFFICER' as const },
    { id: 'u-mgr', email: 'manager@centralhospital.local', fullName: 'dr. Ratna Sari, MARS', role: 'ED_MANAGER' as const },
  ];

  for (const s of staff) {
    await db.insert(users).values({ ...s, passwordHash: pwHash }).onConflictDoNothing();
  }

  const bedList = [
    { id: 'b-r1', roomCode: 'RESUS-1', bedCode: 'R-01', zone: 'RESUS' as const, status: 'OCCUPIED' as const },
    { id: 'b-r2', roomCode: 'RESUS-1', bedCode: 'R-02', zone: 'RESUS' as const, status: 'AVAILABLE' as const },
    { id: 'b-u1', roomCode: 'URGENT-A', bedCode: 'U-01', zone: 'URGENT' as const, status: 'OCCUPIED' as const },
    { id: 'b-u2', roomCode: 'URGENT-A', bedCode: 'U-02', zone: 'URGENT' as const, status: 'AVAILABLE' as const },
    { id: 'b-n1', roomCode: 'NONURG-1', bedCode: 'N-01', zone: 'NON_URGENT' as const, status: 'AVAILABLE' as const },
    { id: 'b-o1', roomCode: 'OBS-1', bedCode: 'O-01', zone: 'OBSERVATION' as const, status: 'CLEANING' as const },
  ];

  for (const b of bedList) {
    await db.insert(beds).values(b).onConflictDoNothing();
  }

  const procList = [
    { id: 'pr-1', code: 'PROC-IV', name: 'IV Cannulation & Fluid Resuscitation', unitPrice: 150000 },
    { id: 'pr-2', code: 'PROC-ECG', name: '12-Lead Electrocardiogram (ECG)', unitPrice: 120000 },
    { id: 'pr-3', code: 'PROC-SUT', name: 'Simple Wound Suturing', unitPrice: 350000 },
    { id: 'pr-4', code: 'PROC-NEB', name: 'Nebulization Therapy', unitPrice: 95000 },
  ];
  for (const p of procList) {
    await db.insert(procedures).values(p).onConflictDoNothing();
  }

  const medList = [
    { id: 'm-1', code: 'MED-PCM', name: 'Paracetamol 1000mg IV', form: 'Infusion', unitPrice: 45000 },
    { id: 'm-2', code: 'MED-OND', name: 'Ondansetron 4mg IV', form: 'Ampoule', unitPrice: 35000 },
    { id: 'm-3', code: 'MED-SAL', name: 'Salbutamol 2.5mg Nebules', form: 'Nebule', unitPrice: 28000 },
    { id: 'm-4', code: 'MED-NS', name: 'Sodium Chloride 0.9% 500mL', form: 'IV Bag', unitPrice: 22000 },
  ];
  for (const m of medList) {
    await db.insert(medications).values(m).onConflictDoNothing();
  }

  const ptList = [
    {
      id: 'p-1',
      mrn: 'MRN-2026-0001',
      fullName: 'Ahmad Fauzi',
      dateOfBirth: '1978-04-12',
      gender: 'MALE' as const,
      phone: null,
      emergencyContactName: 'Nurlaila (Spouse)',
      emergencyContactPhone: null,
      insuranceProvider: 'BPJS Kesehatan',
      insuranceNumber: '0001234567890',
      allergiesJson: JSON.stringify(['Penicillin']),
      medicalHistory: 'Hypertension',
    },
    {
      id: 'p-2',
      mrn: 'MRN-2026-0002',
      fullName: 'Clara Tanuwijaya',
      dateOfBirth: '1994-09-25',
      gender: 'FEMALE' as const,
      phone: null,
      emergencyContactName: 'Kevin Tanuwijaya (Brother)',
      emergencyContactPhone: null,
      insuranceProvider: 'Private',
      insuranceNumber: 'PRV-884422',
      allergiesJson: JSON.stringify([]),
      medicalHistory: 'Mild intermittent asthma',
    },
  ];
  for (const p of ptList) {
    await db.insert(patients).values(p).onConflictDoNothing();
  }

  const now = new Date();
  await db.insert(encounters).values([
    {
      id: 'enc-1',
      encounterNumber: 'UGD-20261222-001',
      patientId: 'p-1',
      bedId: 'b-r1',
      attendingDoctorId: 'u-doc',
      arrivalType: 'AMBULANCE',
      arrivedAt: new Date(now.getTime() - 45 * 60 * 1000),
      chiefComplaint: 'Acute substernal chest pain radiating to left arm',
      arrivalCondition: 'Diaphoretic, alert',
      paymentCategory: 'BPJS Kesehatan',
      currentTriage: 'RED',
      status: 'IN_TREATMENT',
    },
    {
      id: 'enc-2',
      encounterNumber: 'UGD-20261222-002',
      patientId: 'p-2',
      bedId: 'b-u1',
      attendingDoctorId: 'u-doc',
      arrivalType: 'WALK_IN',
      arrivedAt: new Date(now.getTime() - 20 * 60 * 1000),
      chiefComplaint: 'Shortness of breath and wheezing',
      arrivalCondition: 'Speaking in short sentences',
      paymentCategory: 'Private',
      currentTriage: 'YELLOW',
      status: 'TRIAGED',
    },
  ]).onConflictDoNothing();

  await db.insert(triageAssessments).values([
    {
      id: 'tri-1',
      encounterId: 'enc-1',
      triageOfficerId: 'u-triage',
      category: 'RED',
      chiefComplaint: 'Acute chest pain',
      consciousness: 'Alert (GCS 15)',
      painScore: 8,
      assessedAt: new Date(now.getTime() - 42 * 60 * 1000),
      notes: 'Immediate resuscitation bay transfer; ECG requested.',
    },
  ]).onConflictDoNothing();

  await db.insert(vitalSigns).values([
    {
      id: 'vs-1',
      encounterId: 'enc-1',
      recordedById: 'u-triage',
      systolicBp: 158,
      diastolicBp: 94,
      heartRate: 108,
      respiratoryRate: 24,
      temperatureC: 36.8,
      spo2: 94,
      gcsTotal: 15,
      painScore: 8,
      measuredAt: new Date(now.getTime() - 41 * 60 * 1000),
    },
  ]).onConflictDoNothing();

  await db.insert(clinicalNotes).values([
    {
      id: 'cn-1',
      encounterId: 'enc-1',
      authorId: 'u-doc',
      noteType: 'DOCTOR_SOAP',
      subjective: 'Sudden onset chest pain 1 hour prior to arrival.',
      objective: 'BP 158/94, HR 108, SpO2 94% RA.',
      assessment: 'Suspected Acute Coronary Syndrome (draft note).',
      plan: '12-lead ECG, serial troponin, O2 titration.',
      icdCode: 'I20.0',
      status: 'DRAFT',
    },
  ]).onConflictDoNothing();

  await db.insert(guidelines).values([
    {
      id: 'g-1',
      slug: 'ugd-triage-workflow-draft',
      title: 'UGD Triage Workflow (Draft)',
      category: 'Triage',
      contentMarkdown: '# UGD Triage Workflow (DRAFT)\n\n> Pending review and approval by the Hospital Medical Committee.\n\n- **RED (Immediate):** Life-threatening emergency requiring immediate stabilization.\n- **YELLOW (Urgent):** Potentially serious condition requiring prompt assessment.\n- **GREEN (Non-urgent):** Minor illness or injury suitable for standard queue.\n- **BLACK:** Deceased or expectant according to approved hospital protocol.',
      version: '0.1.0',
      approvalStatus: 'DRAFT',
      ownerId: 'u-mgr',
    },
    {
      id: 'g-2',
      slug: 'whatsapp-communication-policy-draft',
      title: 'Approved WhatsApp Communication Policy (Draft)',
      category: 'Information Security',
      contentMarkdown: '# WhatsApp Communication Policy (DRAFT)\n\nOnly approved administrative templates may be transmitted. Confidential diagnoses, lab results, or medical records must **never** be sent via WhatsApp.',
      version: '0.1.0',
      approvalStatus: 'DRAFT',
      ownerId: 'u-mgr',
    },
  ]).onConflictDoNothing();

  await db.insert(auditLogs).values({
    id: crypto.randomUUID(),
    actorType: 'SYSTEM',
    action: 'DATABASE_SEEDED',
    resourceType: 'system',
    metadataJson: JSON.stringify({ fictionalData: true }),
  });

  console.log('Seed complete.');
}

seed().catch((err) => {
  console.error(err);
  process.exitCode = 1;
}).finally(() => pool.end());
