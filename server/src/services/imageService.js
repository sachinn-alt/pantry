import { ImageAsset } from '../models/ImageAsset.js';
import { AppError } from '../utils/AppError.js';
import { MAX_IMAGE_BYTES } from '../validators/imageValidator.js';

const CATEGORY_IMAGE_KEYS = {
  meat: 'cat-meat',
  seafood: 'cat-seafood',
  spices: 'cat-spices',
  herbs: 'cat-herbs',
  produce: 'cat-produce',
  dairy: 'cat-dairy',
  grains: 'cat-grains',
  condiments: 'cat-condiments',
  protein: 'cat-meat',
  beverages: 'cat-dairy',
  snacks: 'cat-grains',
  other: 'cat-condiments',
};

const CUISINE_IMAGE_KEYS = {
  indian: 'cuisine-indian',
  italian: 'cuisine-italian',
  mexican: 'cuisine-mexican',
  'east-asian': 'cuisine-asian',
  thai: 'cuisine-asian',
  mediterranean: 'cuisine-mediterranean',
  'middle-eastern': 'cuisine-mediterranean',
  french: 'cuisine-italian',
  american: 'cuisine-mexican',
  fusion: 'cuisine-asian',
};

export function resolveCategoryImageKey(category) {
  return CATEGORY_IMAGE_KEYS[String(category || 'other').toLowerCase()] ?? 'cat-produce';
}

export function resolveCuisineImageKey(cuisine) {
  const slug = String(cuisine || 'fusion').toLowerCase().trim().replace(/\s+/g, '-');
  return CUISINE_IMAGE_KEYS[slug] ?? 'cuisine-indian';
}

/**
 * Decodes base64 or data-URI image strings into a validated binary Buffer
 * and stores it in MongoDB's ImageAsset collection.
 */
export async function createImageAsset({ filename, contentType, dataBase64 }) {
  const cleanBase64 = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (!buffer.length) {
    throw new AppError('Decoded image buffer is empty', 400, 'INVALID_IMAGE');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw new AppError('Image exceeds the 2 MB maximum file size', 413, 'IMAGE_TOO_LARGE');
  }

  const created = await ImageAsset.create({
    filename,
    contentType,
    data: buffer,
    sizeBytes: buffer.length,
  });

  return {
    _id: created._id,
    filename: created.filename,
    contentType: created.contentType,
    sizeBytes: created.sizeBytes,
    imageUrl: `/api/images/${created._id}`,
  };
}

/**
 * Retrieves an image binary document from MongoDB by ID.
 */
export async function getImageAssetById(id) {
  const asset = await ImageAsset.findById(id).lean();
  if (!asset) {
    throw new AppError('Image asset not found', 404, 'IMAGE_NOT_FOUND');
  }

  const buffer = Buffer.isBuffer(asset.data)
    ? asset.data
    : Buffer.from(asset.data.buffer ?? asset.data);

  return {
    contentType: asset.contentType,
    buffer,
    sizeBytes: asset.sizeBytes,
    filename: asset.filename,
  };
}

/**
 * Resolves a default seeded category or cuisine image ObjectId when no custom image is provided.
 */
export async function findImageIdByKey(key) {
  if (!key) return null;
  const asset = await ImageAsset.findOne({ key }).select('_id').lean();
  return asset?._id ?? null;
}

/**
 * Verifies an uploaded imageId exists in MongoDB before associating it with an item or recipe.
 */
export async function ensureImageExists(imageId) {
  if (!imageId) return;
  const exists = await ImageAsset.exists({ _id: imageId });
  if (!exists) {
    throw new AppError('Referenced image asset does not exist', 404, 'IMAGE_NOT_FOUND');
  }
}
