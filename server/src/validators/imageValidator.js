import { z } from 'zod';
import { ALLOWED_IMAGE_MIME_TYPES } from '../models/ImageAsset.js';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB decoded binary limit

export const uploadImageSchema = z.object({
  filename: z
    .string({ required_error: 'Filename is required' })
    .trim()
    .min(1, 'Filename is required')
    .max(140, 'Filename must not exceed 140 characters'),
  contentType: z.enum(ALLOWED_IMAGE_MIME_TYPES, {
    errorMap: () => ({ message: 'Only PNG, JPEG, and WebP images are supported' }),
  }),
  dataBase64: z
    .string({ required_error: 'Image payload is required' })
    .trim()
    .min(8, 'Image payload cannot be empty'),
});
