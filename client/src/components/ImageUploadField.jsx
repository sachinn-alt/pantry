import { useState } from 'react';
import { Camera, ImageIcon, X } from 'lucide-react';
import { api } from '../api/http.js';
import { formatApiError, readImageFilePayload } from '../utils/formatters.js';

/**
 * Shared image uploader for item and recipe forms; persists binary assets via /api/images
 * (or browser storage in static demo mode) and passes back { imageId, previewUrl }.
 */
export function ImageUploadField({
  id,
  label,
  previewUrl,
  onUploaded,
  onError,
  variant = 'inline',
  uploadButtonText = 'Upload Photo',
}) {
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    onError?.('');
    try {
      const payload = await readImageFilePayload(file);
      const saved = await api.uploadImage(payload);
      onUploaded({ imageId: saved._id, previewUrl: saved.imageUrl });
    } catch (error) {
      onError?.(formatApiError(error));
    } finally {
      setUploading(false);
    }
  }

  if (variant === 'dropzone') {
    return (
      <div className="image-dropzone-card">
        <div className="image-dropzone-preview">
          {previewUrl ? (
            <img src={previewUrl} alt="Selected preview" />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.4rem' }}>
              <ImageIcon size={28} aria-hidden="true" />
              <span>Optional PNG/JPG/WebP (max 2 MB) — defaults to studio photo</span>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <label
            htmlFor={id}
            className="btn btn-secondary btn-sm"
            style={{ flex: 1, cursor: 'pointer' }}
          >
            <Camera size={14} aria-hidden="true" />
            {uploading ? 'Uploading...' : previewUrl ? 'Change Photo' : uploadButtonText}
          </label>
          {previewUrl ? (
            <button
              type="button"
              className="btn btn-secondary btn-icon"
              aria-label="Clear uploaded image"
              onClick={() => onUploaded({ imageId: null, previewUrl: '' })}
            >
              <X size={13} />
            </button>
          ) : null}
        </div>

        <input
          id={id}
          type="file"
          aria-label={label}
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          disabled={uploading}
          onChange={handleFileChange}
        />

        <div className="image-upload-status">
          <span
            className="status-dot"
            style={{ color: previewUrl ? 'var(--success)' : 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <span>{previewUrl ? 'Saved in MongoDB' : 'Stored in MongoDB'}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="field field-full">
      <label htmlFor={id}>{label}</label>
      <div className="image-dropzone-card">
        {previewUrl ? (
          <img src={previewUrl} alt="Selected preview" className="thumb-sm" />
        ) : null}
        <label htmlFor={id} className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
          <Camera size={13} />
          {uploading ? 'Uploading to MongoDB...' : previewUrl ? 'Change Image' : 'Upload Image'}
        </label>
        <input
          id={id}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          style={{ display: 'none' }}
          disabled={uploading}
          onChange={handleFileChange}
        />
        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', flex: 1 }}>
          {previewUrl
            ? 'Image ready (stored in MongoDB).'
            : 'Optional PNG/JPG/WebP (max 2 MB) — defaults to category studio photo.'}
        </span>
        {previewUrl ? (
          <button
            type="button"
            className="btn btn-secondary btn-icon"
            aria-label="Clear uploaded image"
            onClick={() => onUploaded({ imageId: null, previewUrl: '' })}
          >
            <X size={13} />
          </button>
        ) : null}
      </div>
    </div>
  );
}
