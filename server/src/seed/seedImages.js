import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ImageAsset } from '../models/ImageAsset.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const IMAGES_DIR = path.join(__dirname, 'images');

/**
 * Loads all bundled studio WebP images from server/src/seed/images/ into MongoDB's
 * ImageAsset collection as binary Buffers and returns a key -> ObjectId lookup map.
 */
export async function seedDefaultImages() {
  const entries = await fs.readdir(IMAGES_DIR);
  const webpFiles = entries.filter((name) => name.endsWith('.webp')).sort();
  const keyToId = new Map();

  for (const filename of webpFiles) {
    const key = path.basename(filename, '.webp');
    const data = await fs.readFile(path.join(IMAGES_DIR, filename));
    const doc = await ImageAsset.findOneAndUpdate(
      { key },
      {
        $set: {
          key,
          filename,
          contentType: 'image/webp',
          data,
          sizeBytes: data.length,
        },
      },
      { upsert: true, new: true }
    );
    keyToId.set(key, doc._id);
  }

  return keyToId;
}
