import { z } from 'zod';
import { ITEM_CATEGORIES, STORAGE_LOCATIONS } from '../models/PantryItem.js';
import { CUISINE_STYLES } from '../models/Recipe.js';
import { objectIdSchema } from './common.js';

const nullableDateSchema = z
  .union([z.string().trim(), z.date(), z.null()])
  .optional()
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null || val === '') return null;
    const parsed = val instanceof Date ? val : new Date(val);
    if (Number.isNaN(parsed.getTime())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Expiry date must be a valid date',
      });
      return z.NEVER;
    }
    return parsed;
  });

const nullableObjectId = z
  .union([objectIdSchema, z.literal(''), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined) return undefined;
    if (!val) return null;
    return val;
  });

export const createItemSchema = z.object({
  name: z
    .string({ required_error: 'Item name is required' })
    .trim()
    .min(2, 'Item name must be at least 2 characters')
    .max(80, 'Item name must not exceed 80 characters'),
  category: z.enum(ITEM_CATEGORIES).default('other'),
  storage: z.enum(STORAGE_LOCATIONS).default('pantry'),
  quantity: z.coerce
    .number({ invalid_type_error: 'Quantity must be a number' })
    .min(0, 'Quantity cannot be negative')
    .max(100000, 'Quantity is unreasonably large'),
  unit: z
    .string()
    .trim()
    .min(1, 'Unit is required')
    .max(20, 'Unit must not exceed 20 characters')
    .default('pcs'),
  minQuantity: z.coerce
    .number({ invalid_type_error: 'Minimum threshold must be a number' })
    .min(0, 'Minimum threshold cannot be negative')
    .max(10000, 'Minimum threshold is unreasonably large')
    .default(1),
  expiryDate: nullableDateSchema,
  onShoppingList: z.boolean().default(false),
  plannedBuyQty: z.coerce.number().min(0).max(100000).default(1),
  estimatedUnitPrice: z.coerce.number().min(0).max(1000000).default(0),
  imageId: nullableObjectId,
  notes: z.string().trim().max(240, 'Notes must not exceed 240 characters').default(''),
});

export const updateItemSchema = z
  .object({
    name: z.string().trim().min(2).max(80).optional(),
    category: z.enum(ITEM_CATEGORIES).optional(),
    storage: z.enum(STORAGE_LOCATIONS).optional(),
    quantity: z.coerce.number().min(0).max(100000).optional(),
    unit: z.string().trim().min(1).max(20).optional(),
    minQuantity: z.coerce.number().min(0).max(10000).optional(),
    expiryDate: nullableDateSchema,
    onShoppingList: z.boolean().optional(),
    plannedBuyQty: z.coerce.number().min(0).max(100000).optional(),
    estimatedUnitPrice: z.coerce.number().min(0).max(1000000).optional(),
    imageId: nullableObjectId,
    notes: z.string().trim().max(240).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const listItemsQuerySchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  storage: z.enum(STORAGE_LOCATIONS).optional(),
  freshness: z.enum(['expired', 'expiring_soon', 'fresh', 'low_stock', 'out']).optional(),
  shoppingOnly: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),
});

export const bulkRestockSchema = z.object({
  items: z
    .array(
      z.object({
        id: objectIdSchema,
        addQuantity: z.coerce
          .number({ invalid_type_error: 'Added quantity must be a number' })
          .gt(0, 'Added quantity must be greater than zero')
          .max(100000, 'Added quantity is unreasonably large'),
      })
    )
    .min(1, 'Select at least one item to restock')
    .max(50, 'Cannot restock more than 50 items at once'),
});

export const generateShoppingListSchema = z.object({
  mode: z.enum(['low_and_expired', 'cuisine']).default('low_and_expired'),
  cuisine: z.enum(CUISINE_STYLES).optional(),
});
