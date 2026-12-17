import { useState } from 'react';
import { Upload, X } from 'lucide-react';
import { api } from '../api/http.js';
import { formatApiError, readImageFilePayload } from '../utils/formatters.js';

/**
 * Shared image uploader for item and recipe forms; persists binary assets via /api/images
 * (or browser storage in static demo mode) and passes back { imageId, previewUrl }.
 */
export function ImageUploadField({ id, label, previewUrl, onUploaded, onError }) {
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

  return (
    <div className="field field-full">
      <label htmlFor={id}>{label}</label>
      <div className="image-upload-box">
        {previewUrl ? (
          <img src={previewUrl} alt="Selected preview" className="image-preview-thumb" />
        ) : null}
        <label htmlFor={id} className="btn btn-secondary btn-sm" style={{ cursor: 'pointer' }}>
          <Upload size={13} />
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
            className="btn btn-secondary btn-sm"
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
