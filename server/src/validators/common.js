import { z } from 'zod';

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

export const objectIdSchema = z
  .string({ required_error: 'Resource id is required' })
  .trim()
  .regex(OBJECT_ID_REGEX, 'Invalid MongoDB ObjectId format');

export const idParamsSchema = z.object({
  id: objectIdSchema,
});

/**
 * Escapes special regular-expression characters in user-supplied search strings.
 */
export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
