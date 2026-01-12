import { z } from 'zod';

/**
 * Severity enum schema
 * Validates against allowed values (FR-014)
 */
export const severitySchema = z.enum(['minor', 'major', 'critical'], {
  message: 'Severity must be minor, major, or critical'
});

/**
 * Status enum schema
 * Validates against allowed values (FR-015)
 */
export const statusSchema = z.enum(['open', 'in_progress', 'resolved'], {
  message: 'Status must be open, in_progress, or resolved'
});

/**
 * Issue form validation schema
 * Matches server-side Joi validation from Milestone 2
 */
export const issueFormSchema = z.object({
  title: z
    .string()
    .min(1, 'Title is required')
    .max(500, 'Title must be 500 characters or less'),
  description: z
    .string()
    .min(1, 'Description is required')
    .max(10000, 'Description must be 10,000 characters or less'),
  site: z
    .string()
    .min(1, 'Site is required')
    .max(200, 'Site must be 200 characters or less'),
  severity: severitySchema,
  status: statusSchema
});

export type IssueFormSchema = z.infer<typeof issueFormSchema>;
