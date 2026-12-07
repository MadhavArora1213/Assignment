import { z } from 'zod';
import { AGE_GROUPS } from '../models/Award.js';

const ageGroupsEnum = z.enum(AGE_GROUPS);

/**
 * Guardian block — required for the 8–17 age group, rejected for adults.
 * Enforced conditionally below, and again in the service layer.
 */
const guardianSchema = z.object({
  name: z.string().trim().min(2, 'Guardian name must be at least 2 characters').max(100),
  relation: z.string().trim().min(2, 'Relation must be at least 2 characters').max(50),
  mobile: z
    .string()
    .trim()
    .regex(/^\+?[\d\s-]{8,15}$/, 'Enter a valid mobile number'),
  email: z.email('Enter a valid email address').toLowerCase().optional(),
});

export const nominationCreateSchema = z
  .object({
    awardId: z.string().min(1, 'Choose an award category'),
    nominationType: z.enum(['self', 'someone']),
    nomineeName: z.string().trim().min(2, 'Nominee name must be at least 2 characters').max(100),
    ageGroup: ageGroupsEnum,
    mobile: z
      .string()
      .trim()
      .regex(/^\+?[\d\s-]{8,15}$/, 'Enter a valid mobile number'),
    email: z.email('Enter a valid email address').toLowerCase(),
    socialUrl: z.preprocess(
      // An optional URL field must tolerate an empty string (treated as absent).
      (v) => (v === '' || v == null ? undefined : v),
      z.string().trim().url('Enter a full URL starting with http:// or https://').max(500).optional(),
    ),
    bio: z
      .string()
      .trim()
      .min(20, 'Introduce the nominee in at least 20 characters')
      .max(1500, 'Keep the introduction under 1500 characters'),
    guardian: guardianSchema.optional(),
  })
  .superRefine((data, ctx) => {
    if (data.ageGroup === '8-17' && !data.guardian) {
      ctx.addIssue({
        code: 'custom',
        path: ['guardian'],
        message: 'Parent or legal guardian information is required for ages 8–17',
      });
    }
    if (data.ageGroup !== '8-17' && data.guardian) {
      ctx.addIssue({
        code: 'custom',
        path: ['guardian'],
        message: 'Guardian details are only required for the 8–17 age group',
      });
    }
  })
  .strip();

/** Admin listing: server-side search + filters + pagination. */
export const adminNominationQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  status: z.enum(['pending', 'accepted', 'rejected']).optional(),
  awardId: z.string().trim().max(64).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

/** Admin decision: accept/reject with mandatory remarks. */
export const nominationStatusSchema = z
  .object({
    status: z.enum(['accepted', 'rejected'], {
      error: 'Status must be accepted or rejected',
    }),
    remarks: z
      .string()
      .trim()
      .min(2, 'Add a remark explaining this decision')
      .max(500, 'Keep remarks under 500 characters'),
  })
  .strip();

/** Admin users table query. */
export const adminUserQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});
