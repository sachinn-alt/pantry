import { z } from 'zod';
import { CUISINE_STYLES } from '../models/Recipe.js';
import { objectIdSchema } from './common.js';

const nullableObjectId = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (!val) return null;
    return val;
  });

const ingredientInputSchema = z.object({
  name: z
    .string({ required_error: 'Ingredient name is required' })
    .trim()
    .min(2, 'Ingredient name must be at least 2 characters')
    .max(80, 'Ingredient name must not exceed 80 characters'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Ingredient quantity must be a number' })
    .gt(0, 'Ingredient quantity must be greater than zero')
    .max(10000, 'Ingredient quantity is unreasonably large'),
  unit: z
    .string()
    .trim()
    .min(1, 'Unit is required')
    .max(20, 'Unit must not exceed 20 characters')
    .default('pcs'),
});

export const createRecipeSchema = z.object({
  title: z
    .string({ required_error: 'Recipe title is required' })
    .trim()
    .min(3, 'Recipe title must be at least 3 characters')
    .max(120, 'Recipe title must not exceed 120 characters'),
  cuisine: z.enum(CUISINE_STYLES).default('Fusion'),
  prepMinutes: z.coerce.number().int().min(1).max(480).default(20),
  servings: z.coerce.number().int().min(1).max(20).default(2),
  ingredients: z
    .array(ingredientInputSchema, { required_error: 'At least one ingredient is required' })
    .min(1, 'Include at least 1 ingredient')
    .max(20, 'Maximum 20 ingredients allowed'),
  instructions: z
    .array(
      z
        .string()
        .trim()
        .min(3, 'Each step must be at least 3 characters')
        .max(300, 'Each step must not exceed 300 characters')
    )
    .min(1, 'Include at least 1 instruction step')
    .max(15, 'Maximum 15 instruction steps allowed'),
  imageId: nullableObjectId,
});

export const listRecipesQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  cuisine: z.enum(CUISINE_STYLES).optional(),
  readyOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const cookRecipeSchema = z
  .object({
    servings: z.coerce.number().int().min(1).max(20).optional(),
  })
  .default({});

export const updateRecipeSchema = createRecipeSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });
