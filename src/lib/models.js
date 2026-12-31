import mongoose from 'mongoose';

/*
 * Per-entity Mongoose models. The app keeps flexible documents (strict:false)
 * so demo ids and client-side payloads keep working unchanged, but every
 * entity now has:
 *  - required-field validation on its identity fields
 *  - automatic createdAt/updatedAt timestamps
 *  - lookup indexes (users.email, project on child entities)
 * Auth-sensitive user fields are declared explicitly and always stripped from
 * API responses (see lib/session.js and the entity routes).
 */
const DEFS = {
  users: {
    name: { type: String, required: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    role: { type: String, required: true },
    password: String,
    avatar: String,
    clientId: String, // set only for role 'client' · links to clients._id
    passwordResetTokenHash: String,
    passwordResetExpires: String,
    refreshTokenHash: String,
    refreshTokenExpires: String,
  },
  clients: {
    name: { type: String, required: true },
    type: String, phone: String, email: String, location: String,
    status: String, notes: String, image: String, imagePublicId: String,
  },
  vendors: {
    name: { type: String, required: true },
    category: String, contactPerson: String, phone: String, email: String,
    rating: Number, status: String,
  },
  projects: {
    name: { type: String, required: true },
    client: String, code: String, stage: String, type: String, location: String,
    budget: Number, spent: Number, progress: Number, startDate: String, dueDate: String,
    coverImage: String, coverImagePublicId: String, manager: String, description: String,
  },
  proposals: {
    title: { type: String, required: true },
    project: String, version: String, amount: Number, status: String, date: String, notes: String,
  },
  designs: {
    title: { type: String, required: true },
    project: String, type: String, image: String, imagePublicId: String,
    status: String, designer: String, date: String, notes: String,
  },
  boqitems: {
    item: { type: String, required: true },
    project: String, category: String, unit: String, qty: Number, rate: Number, status: String,
  },
  purchaseorders: {
    number: { type: String, required: true },
    project: String, vendor: String, items: String, amount: Number,
    status: String, date: String, expectedDelivery: String,
  },
  sitelogs: {
    date: { type: String, required: true },
    summary: { type: String, required: true },
    project: String, author: String, trade: String, workers: Number, issues: String,
    image: String, imagePublicId: String,
  },
  handovers: {
    project: String, date: String, status: String, signedBy: String, checklist: String, notes: String,
  },
  tickets: {
    title: { type: String, required: true },
    project: String, client: String, category: String, priority: String, status: String,
    openedDate: String, closedDate: String, assignee: String, notes: String,
  },
  invoices: {
    number: { type: String, required: true },
    project: String, client: String, type: String, amount: { type: Number, required: true },
    paid: Number, status: String, date: String, dueDate: String,
  },
  employees: {
    name: { type: String, required: true },
    designation: String, dept: String, email: String, phone: String, joinedDate: String,
    avatar: String, avatarPublicId: String, status: String,
  },
  resources: {
    title: { type: String, required: true },
    type: String, url: String, project: String, sharedBy: String, tags: String, date: String,
  },
  tasks: {
    title: { type: String, required: true },
    projectId: String, assignee: String, dueDate: String,
    status: String, priority: String, createdBy: String, notes: String,
  },
  /*
   * Per-user notifications (dedicated routes, never generic CRUD · a
   * notification belongs to exactly one recipient). Overdue invoice/PO
   * reminders are computed on read and are not stored here.
   */
  notifications: {
    userId: { type: String, required: true },
    type: { type: String, required: true },
    title: String, body: String, link: String,
    readAt: String, at: { type: String, required: true },
  },
  /*
   * Studio messages (direct + team channels). Text and one image only.
   *  from     · sender user id
   *  kind/to  · 'dm' + peer user id, 'room' + TEAM_ROOMS key,
   *             or 'record' + '<entity>:<recordId>' (staff-only discussion)
   *  seenBy   · user ids who have read it (sender included)
   *  edits    · full history of previous texts, newest last (audit trail)
   *  at       · creation ISO time (kept explicit so memory and mongo modes match)
   * Deleting a message removes the document entirely (delete for everyone).
   * Access is NOT the generic entity API · dedicated routes enforce
   * role-based rules from constants/messaging.js.
   */
  messages: {
    from: { type: String, required: true },
    kind: { type: String, required: true },
    to: { type: String, required: true },
    text: String,
    image: String,
    seenBy: { type: Array, default: [] },
    edits: { type: Array, default: [] },
    editedAt: String,
    at: { type: String, required: true },
  },
};

// Lookup indexes (created on model init; idempotent in MongoDB).
const INDEXES = {
  users: [{ email: 1 }],
  proposals: [{ project: 1 }],
  designs: [{ project: 1 }],
  boqitems: [{ project: 1 }],
  purchaseorders: [{ project: 1 }, { status: 1, expectedDelivery: 1 }],
  sitelogs: [{ project: 1 }],
  handovers: [{ project: 1 }],
  tickets: [{ project: 1 }],
  invoices: [{ project: 1 }, { status: 1, dueDate: 1 }],
  resources: [{ project: 1 }],
  messages: [
    { kind: 1, to: 1, at: -1 },
    { from: 1, at: -1 },
    { to: 1, kind: 1, at: -1 },
  ],
  tasks: [
    { projectId: 1, status: 1 },
    { assignee: 1, status: 1, dueDate: 1 },
  ],
  notifications: [{ userId: 1, readAt: 1, at: -1 }],
};

function getModel(name) {
  if (mongoose.models[name]) return mongoose.models[name];
  const schema = new mongoose.Schema(
    { _id: { type: String }, ...(DEFS[name] || {}) },
    { strict: false, timestamps: true, minimize: false }
  );
  for (const index of INDEXES[name] || []) schema.index(index);
  return mongoose.model(name, schema);
}

export function mongoModel(entity) {
  return getModel(entity);
}
