import { z } from 'zod';
import { AGE_GROUPS } from '../models/Award.js';

const ageGroupsEnum = z.enum(AGE_GROUPS);

/** Shared pagination fragment. */
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

/** Public listing: active awards with search + age-group filter. */
export const publicAwardQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(120).optional(),
  ageGroup: ageGroupsEnum.optional(),
});

/** Admin award creation. */
export const awardCreateSchema = z
  .object({
    title: z.string().trim().min(3, 'Title must be at least 3 characters').max(120),
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(2000),
    eligibilityCriteria: z
      .string()
      .trim()
      .min(10, 'Eligibility criteria must be at least 10 characters')
      .max(2000),
    ageGroups: z.array(ageGroupsEnum).min(1, 'Select at least one age group'),
    isActive: z.boolean().optional().default(true),
  })
  .strip();

/** Admin award edit — every field optional, but nothing else accepted. */
export const awardUpdateSchema = z
  .object({
    title: z.string().trim().min(3).max(120).optional(),
    description: z.string().trim().min(20).max(2000).optional(),
    eligibilityCriteria: z.string().trim().min(10).max(2000).optional(),
    ageGroups: z.array(ageGroupsEnum).min(1, 'Select at least one age group').optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  })
  .strip();

/** Admin awards table query. */
export const adminAwardQuerySchema = paginationSchema.extend({
  search: z.string().trim().max(120).optional(),
});
