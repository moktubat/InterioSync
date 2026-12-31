/*
 * Shared Zod schemas — single source of validation messages for both the
 * frontend forms (react-hook-form + zodResolver) and the API routes.
 *
 * Entity schemas are lenient by design: known fields are type-checked and
 * required fields enforced, unknown keys pass through (`.passthrough()`) so
 * existing payloads (e.g. Cloudinary public ids, seed fields) never break.
 */
import { z } from 'zod';

/* ---------------- Auth ---------------- */

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
});

// Backend: token + password (token is delivered out-of-band in the frontend)
export const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Reset token is missing'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

// Frontend adds the confirm field on top of this
export const resetPasswordFormSchema = z
  .object({
    token: z.string().min(1, 'Reset token is missing'),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'Password must be at least 8 characters'),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(1, 'Confirm your new password'),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ['newPassword'],
    message: 'The new password must be different from the current one',
  });

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80, 'Name is too long'),
  avatar: z.string().trim().max(300, 'Avatar path is too long').optional().or(z.literal('')),
});

/* ---------------- Entity helpers ---------------- */

const reqStr = (label) => z.string({ required_error: `${label} is required` }).trim().min(1, `${label} is required`);
const optStr = () => z.string().nullable().optional();
const optEmail = () => z.union([z.literal(''), z.string().trim().email('Enter a valid email')]).nullable().optional();
const optNum = () =>
  z.preprocess((v) => (v === '' || v == null ? null : Number(v)), z.number({ invalid_type_error: 'Must be a number' }).nullable().optional());
const reqNum = (label) =>
  z.preprocess(
    (v) => (v === '' || v == null ? NaN : Number(v)),
    z
      .number({ invalid_type_error: `${label} must be a number` })
      .nullable()
      .refine((v) => v != null && Number.isFinite(v), `${label} is required`)
  );

/* One schema per entity — mirrors the form definitions in src/component/pages. */
export const ENTITY_SCHEMAS = {
  clients: z
    .object({
      name: reqStr('Client name'),
      type: optStr(),
      phone: optStr(),
      email: optEmail(),
      location: optStr(),
      status: optStr(),
      notes: optStr(),
      image: optStr(),
      imagePublicId: optStr(),
    })
    .passthrough(),

  vendors: z
    .object({
      name: reqStr('Vendor name'),
      category: optStr(),
      contactPerson: optStr(),
      phone: optStr(),
      email: optEmail(),
      rating: optNum(),
      status: optStr(),
    })
    .passthrough(),

  projects: z
    .object({
      name: reqStr('Project name'),
      client: optStr(),
      type: optStr(),
      location: optStr(),
      budget: optNum(),
      spent: optNum(),
      startDate: optStr(),
      dueDate: optStr(),
      stage: optStr(),
      progress: optNum(),
      manager: optStr(),
      coverImage: optStr(),
      coverImagePublicId: optStr(),
      description: optStr(),
    })
    .passthrough(),

  proposals: z
    .object({
      title: reqStr('Title'),
      project: optStr(),
      version: optStr(),
      amount: optNum(),
      status: optStr(),
      date: optStr(),
      notes: optStr(),
    })
    .passthrough(),

  designs: z
    .object({
      title: reqStr('Title'),
      project: optStr(),
      type: optStr(),
      image: optStr(),
      imagePublicId: optStr(),
      status: optStr(),
      designer: optStr(),
      date: optStr(),
      notes: optStr(),
    })
    .passthrough(),

  boqitems: z
    .object({
      project: optStr(),
      category: optStr(),
      item: reqStr('Item description'),
      unit: optStr(),
      qty: reqNum('Quantity'),
      rate: reqNum('Rate'),
      status: optStr(),
    })
    .passthrough(),

  purchaseorders: z
    .object({
      number: reqStr('PO number'),
      project: optStr(),
      vendor: optStr(),
      items: optStr(),
      amount: optNum(),
      status: optStr(),
      date: optStr(),
      expectedDelivery: optStr(),
    })
    .passthrough(),

  sitelogs: z
    .object({
      project: optStr(),
      date: reqStr('Date'),
      author: optStr(),
      summary: reqStr('Work summary'),
      trade: optStr(),
      workers: optNum(),
      issues: optStr(),
      image: optStr(),
      imagePublicId: optStr(),
    })
    .passthrough(),

  handovers: z
    .object({
      project: optStr(),
      date: optStr(),
      status: optStr(),
      signedBy: optStr(),
      checklist: optStr(),
      notes: optStr(),
    })
    .passthrough(),

  tickets: z
    .object({
      title: reqStr('Issue title'),
      project: optStr(),
      client: optStr(),
      category: optStr(),
      priority: optStr(),
      status: optStr(),
      openedDate: optStr(),
      closedDate: optStr(),
      assignee: optStr(),
      notes: optStr(),
    })
    .passthrough(),

  invoices: z
    .object({
      number: reqStr('Invoice number'),
      project: optStr(),
      client: optStr(),
      type: optStr(),
      amount: reqNum('Amount'),
      paid: optNum(),
      status: optStr(),
      date: optStr(),
      dueDate: optStr(),
    })
    .passthrough(),

  employees: z
    .object({
      name: reqStr('Name'),
      designation: optStr(),
      dept: optStr(),
      email: optEmail(),
      phone: optStr(),
      joinedDate: optStr(),
      avatar: optStr(),
      avatarPublicId: optStr(),
      status: optStr(),
    })
    .passthrough(),

  resources: z
    .object({
      title: reqStr('Title'),
      type: optStr(),
      url: optStr(),
      project: optStr(),
      sharedBy: optStr(),
      tags: optStr(),
      date: optStr(),
    })
    .passthrough(),
  tasks: z
    .object({
      title: reqStr('Task title'),
      projectId: optStr(),
      assignee: optStr(),
      dueDate: optStr(),
      status: z.enum(['pending', 'in_progress', 'done']).nullable().optional(),
      priority: z.enum(['low', 'medium', 'high']).nullable().optional(),
      notes: optStr(),
    })
    .passthrough(),
};

// Validates an entity payload. `partial` for PATCH (all fields optional).
// Entities without a schema pass through untouched (forward compatible).
export function validateEntityInput(entity, body, { partial = false } = {}) {
  const base = ENTITY_SCHEMAS[entity];
  if (!base) return { data: body };
  const schema = partial ? base.partial() : base;
  const result = schema.safeParse(body ?? {});
  if (result.success) return { data: result.data };
  const issue = result.error.issues[0];
  const field = issue.path.join('.');
  return { error: field ? `${field}: ${issue.message}` : issue.message };
}

/* Builds a zod schema for the generic record dialog from its field defs. */
export function buildRecordSchema(fields) {
  const shape = {};
  fields.forEach((f) => {
    if (f.type === 'number') {
      shape[f.key] = reqOrOptNum(f);
    } else if (f.type === 'image') {
      shape[f.key] = z.string().optional().or(z.literal(''));
    } else {
      shape[f.key] = f.required ? reqStr(f.label) : optStr();
    }
  });
  return z.object(shape).passthrough(); // passthrough keeps <field>PublicId keys
}

function reqOrOptNum(f) {
  return f.required
    ? z.preprocess(
        (v) => (v === '' || v == null ? NaN : Number(v)),
        z
          .number({ invalid_type_error: `${f.label} must be a number` })
          .nullable()
          .refine((v) => v != null && Number.isFinite(v), `${f.label} is required`)
      )
    : optNum();
}
