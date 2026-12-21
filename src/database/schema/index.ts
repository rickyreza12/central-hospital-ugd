import { pgTable, text, integer, real, index, timestamp, boolean } from 'drizzle-orm/pg-core';

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().$defaultFn(() => new Date()),
  updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' }).notNull().$defaultFn(() => new Date()),
};

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', {
    enum: [
      'SYSTEM_ADMIN',
      'REGISTRATION_OFFICER',
      'TRIAGE_NURSE',
      'EMERGENCY_DOCTOR',
      'EMERGENCY_NURSE',
      'PHARMACIST',
      'LAB_STAFF',
      'RADIOLOGY_STAFF',
      'BILLING_OFFICER',
      'ED_MANAGER',
    ],
  }).notNull(),
  department: text('department').notNull().default('UGD'),
  isActive: boolean('is_active').notNull().default(true),
  ...timestamps,
});

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().$defaultFn(() => new Date()),
});

export const patients = pgTable('patients', {
  id: text('id').primaryKey(),
  mrn: text('mrn').notNull().unique(),
  fullName: text('full_name').notNull(),
  dateOfBirth: text('date_of_birth').notNull(),
  gender: text('gender', { enum: ['MALE', 'FEMALE', 'OTHER'] }).notNull(),
  phone: text('phone'),
  address: text('address'),
  emergencyContactName: text('emergency_contact_name'),
  emergencyContactPhone: text('emergency_contact_phone'),
  insuranceProvider: text('insurance_provider'),
  insuranceNumber: text('insurance_number'),
  allergiesJson: text('allergies_json').notNull().default('[]'),
  medicalHistory: text('medical_history'),
  ...timestamps,
}, (t) => ({
  mrnIdx: index('patients_mrn_idx').on(t.mrn),
  nameIdx: index('patients_name_idx').on(t.fullName),
}));

export const beds = pgTable('beds', {
  id: text('id').primaryKey(),
  roomCode: text('room_code').notNull(),
  bedCode: text('bed_code').notNull().unique(),
  zone: text('zone', { enum: ['RESUS', 'URGENT', 'NON_URGENT', 'OBSERVATION'] }).notNull(),
  status: text('status', { enum: ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE'] }).notNull().default('AVAILABLE'),
  ...timestamps,
});

export const encounters = pgTable('encounters', {
  id: text('id').primaryKey(),
  encounterNumber: text('encounter_number').notNull().unique(),
  patientId: text('patient_id').notNull().references(() => patients.id),
  bedId: text('bed_id').references(() => beds.id),
  attendingDoctorId: text('attending_doctor_id').references(() => users.id),
  arrivalType: text('arrival_type', { enum: ['WALK_IN', 'AMBULANCE', 'REFERRAL'] }).notNull(),
  arrivedAt: timestamp('arrived_at', { withTimezone: true, mode: 'date' }).notNull(),
  chiefComplaint: text('chief_complaint').notNull(),
  accompanyingPerson: text('accompanying_person'),
  arrivalCondition: text('arrival_condition').notNull(),
  paymentCategory: text('payment_category').notNull(),
  currentTriage: text('current_triage', { enum: ['RED', 'YELLOW', 'GREEN', 'BLACK'] }),
  status: text('status', {
    enum: ['REGISTERED', 'TRIAGED', 'IN_TREATMENT', 'OBSERVATION', 'AWAITING_DISPOSITION', 'CLOSED'],
  }).notNull().default('REGISTERED'),
  disposition: text('disposition', {
    enum: ['DISCHARGED', 'ADMITTED', 'REFERRED', 'ICU_TRANSFER', 'AMA', 'DECEASED'],
  }),
  finalDiagnosis: text('final_diagnosis'),
  dispositionSummary: text('disposition_summary'),
  followUpInstructions: text('follow_up_instructions'),
  closedAt: timestamp('closed_at', { withTimezone: true, mode: 'date' }),
  ...timestamps,
}, (t) => ({
  statusIdx: index('encounters_status_idx').on(t.status),
  patientIdx: index('encounters_patient_idx').on(t.patientId),
  triageIdx: index('encounters_triage_idx').on(t.currentTriage),
}));

export const triageAssessments = pgTable('triage_assessments', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  triageOfficerId: text('triage_officer_id').notNull().references(() => users.id),
  category: text('category', { enum: ['RED', 'YELLOW', 'GREEN', 'BLACK'] }).notNull(),
  chiefComplaint: text('chief_complaint').notNull(),
  consciousness: text('consciousness').notNull(),
  painScore: integer('pain_score').notNull(),
  isReassessment: boolean('is_reassessment').notNull().default(false),
  confirmedByClinician: boolean('confirmed_by_clinician').notNull().default(true),
  notes: text('notes'),
  assessedAt: timestamp('assessed_at', { withTimezone: true, mode: 'date' }).notNull(),
  ...timestamps,
});

export const vitalSigns = pgTable('vital_signs', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  recordedById: text('recorded_by_id').notNull().references(() => users.id),
  systolicBp: integer('systolic_bp'),
  diastolicBp: integer('diastolic_bp'),
  heartRate: integer('heart_rate'),
  respiratoryRate: integer('respiratory_rate'),
  temperatureC: real('temperature_c'),
  spo2: integer('spo2'),
  gcsTotal: integer('gcs_total'),
  painScore: integer('pain_score'),
  measuredAt: timestamp('measured_at', { withTimezone: true, mode: 'date' }).notNull(),
});

export const clinicalNotes = pgTable('clinical_notes', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  authorId: text('author_id').notNull().references(() => users.id),
  noteType: text('note_type', { enum: ['DOCTOR_SOAP', 'NURSING_ASSESSMENT', 'PROGRESS_NOTE', 'HANDOVER'] }).notNull(),
  subjective: text('subjective'),
  objective: text('objective'),
  assessment: text('assessment'),
  plan: text('plan'),
  icdCode: text('icd_code'),
  status: text('status', { enum: ['DRAFT', 'APPROVED', 'AMENDED'] }).notNull().default('DRAFT'),
  version: integer('version').notNull().default(1),
  parentNoteId: text('parent_note_id'),
  approvedAt: timestamp('approved_at', { withTimezone: true, mode: 'date' }),
  ...timestamps,
});

export const procedures = pgTable('procedures', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  unitPrice: integer('unit_price').notNull().default(0),
});

export const treatmentOrders = pgTable('treatment_orders', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  procedureId: text('procedure_id').notNull().references(() => procedures.id),
  orderedById: text('ordered_by_id').notNull().references(() => users.id),
  assignedNurseId: text('assigned_nurse_id').references(() => users.id),
  status: text('status', { enum: ['ORDERED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] }).notNull().default('ORDERED'),
  observationNotes: text('observation_notes'),
  equipmentUsed: text('equipment_used'),
  completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
  ...timestamps,
});

export const medications = pgTable('medications', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  form: text('form').notNull(),
  unitPrice: integer('unit_price').notNull().default(0),
});

export const medicationOrders = pgTable('medication_orders', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  medicationId: text('medication_id').references(() => medications.id),
  orderedById: text('ordered_by_id').notNull().references(() => users.id),
  medicationName: text('medication_name').notNull(),
  dosage: text('dosage').notNull(),
  route: text('route').notNull(),
  instructions: text('instructions').notNull(),
  allergyWarningAck: boolean('allergy_warning_ack').notNull().default(false),
  status: text('status', { enum: ['ORDERED', 'VERIFIED', 'ADMINISTERED', 'CANCELLED'] }).notNull().default('ORDERED'),
  administeredById: text('administered_by_id').references(() => users.id),
  administeredAt: timestamp('administered_at', { withTimezone: true, mode: 'date' }),
  ...timestamps,
});

export const diagnosticOrders = pgTable('diagnostic_orders', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  modality: text('modality', { enum: ['LABORATORY', 'RADIOLOGY'] }).notNull(),
  examName: text('exam_name').notNull(),
  orderedById: text('ordered_by_id').notNull().references(() => users.id),
  verifiedById: text('verified_by_id').references(() => users.id),
  status: text('status', { enum: ['REQUESTED', 'IN_PROGRESS', 'RESULT_READY', 'VERIFIED', 'CANCELLED'] }).notNull().default('REQUESTED'),
  resultSummary: text('result_summary'),
  unitPrice: integer('unit_price').notNull().default(0),
  verifiedAt: timestamp('verified_at', { withTimezone: true, mode: 'date' }),
  ...timestamps,
});

export const billingItems = pgTable('billing_items', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  category: text('category', { enum: ['SERVICE', 'PROCEDURE', 'MEDICATION', 'LABORATORY', 'RADIOLOGY'] }).notNull(),
  description: text('description').notNull(),
  quantity: integer('quantity').notNull().default(1),
  unitPrice: integer('unit_price').notNull(),
  totalPrice: integer('total_price').notNull(),
  paymentStatus: text('payment_status', { enum: ['PENDING', 'INSURANCE_SUBMITTED', 'PAID', 'WAIVED'] }).notNull().default('PENDING'),
  ...timestamps,
});

export const whatsappMessages = pgTable('whatsapp_messages', {
  id: text('id').primaryKey(),
  idempotencyKey: text('idempotency_key').notNull().unique(),
  recipientPhone: text('recipient_phone').notNull(),
  templateName: text('template_name').notNull(),
  payloadJson: text('payload_json').notNull(),
  status: text('status', { enum: ['QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'MOCK_SENT'] }).notNull(),
  externalMessageId: text('external_message_id'),
  errorMessage: text('error_message'),
  sentByUserId: text('sent_by_user_id').references(() => users.id),
  ...timestamps,
});

export const followUpTasks = pgTable('follow_up_tasks', {
  id: text('id').primaryKey(),
  encounterId: text('encounter_id').notNull().references(() => encounters.id),
  assignedRole: text('assigned_role').notNull(),
  title: text('title').notNull(),
  dueAt: timestamp('due_at', { withTimezone: true, mode: 'date' }),
  status: text('status', { enum: ['OPEN', 'COMPLETED', 'CANCELLED'] }).notNull().default('OPEN'),
  createdById: text('created_by_id').references(() => users.id),
  ...timestamps,
});

export const guidelines = pgTable('guidelines', {
  id: text('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  category: text('category').notNull(),
  contentMarkdown: text('content_markdown').notNull(),
  version: text('version').notNull().default('0.1.0'),
  approvalStatus: text('approval_status', { enum: ['DRAFT', 'UNDER_REVIEW', 'APPROVED'] }).notNull().default('DRAFT'),
  ownerId: text('owner_id').notNull().references(() => users.id),
  ...timestamps,
});

export const auditLogs = pgTable('audit_logs', {
  id: text('id').primaryKey(),
  actorUserId: text('actor_user_id').references(() => users.id),
  actorType: text('actor_type', { enum: ['USER', 'AGENT_TOOL', 'SYSTEM'] }).notNull(),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: text('resource_id'),
  metadataJson: text('metadata_json'),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().$defaultFn(() => new Date()),
}, (t) => ({
  createdIdx: index('audit_created_idx').on(t.createdAt),
  resourceIdx: index('audit_resource_idx').on(t.resourceType, t.resourceId),
}));
