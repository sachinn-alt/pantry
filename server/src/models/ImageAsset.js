import mongoose from 'mongoose';

export const ALLOWED_IMAGE_MIME_TYPES = ['image/webp', 'image/png', 'image/jpeg'];

const imageAssetSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    filename: {
      type: String,
      required: [true, 'Filename is required'],
      trim: true,
      maxlength: [140, 'Filename must not exceed 140 characters'],
    },
    contentType: {
      type: String,
      required: true,
      enum: {
        values: ALLOWED_IMAGE_MIME_TYPES,
        message: 'Unsupported image content type "{VALUE}"',
      },
    },
    data: {
      type: Buffer,
      required: [true, 'Image binary data is required'],
    },
    sizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

export const ImageAsset = mongoose.model('ImageAsset', imageAssetSchema);
