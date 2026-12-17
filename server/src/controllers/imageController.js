import * as imageService from '../services/imageService.js';
import { asyncHandler } from '../utils/AppError.js';

export const uploadImage = asyncHandler(async (req, res) => {
  const image = await imageService.createImageAsset(req.validated.body);
  res.status(201).json({ success: true, data: image });
});

export const getImage = asyncHandler(async (req, res) => {
  const { contentType, buffer } = await imageService.getImageAssetById(req.validated.params.id);
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.send(buffer);
});
