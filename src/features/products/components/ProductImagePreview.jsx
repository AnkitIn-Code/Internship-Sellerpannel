import { useEffect, useId, useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { validateProductImageFile } from '@/features/products/schemas/productSchema';

export function ProductImagePreview({ value, onChange, disabled = false }) {
  const inputId = useId();
  const fileInputRef = useRef(null);
  const objectUrlRef = useRef(null);
  const [localPreviewUrl, setLocalPreviewUrl] = useState(null);
  const [fileError, setFileError] = useState(null);

  const revokeCurrentObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      revokeCurrentObjectUrl();
    };
  }, []);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    const validation = validateProductImageFile(file);
    if (!validation.valid) {
      setFileError(validation.error);
      return;
    }

    setFileError(null);
    revokeCurrentObjectUrl();

    const nextObjectUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextObjectUrl;
    setLocalPreviewUrl(nextObjectUrl);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
      }
    };
    reader.onerror = () => {
      setFileError('Failed to read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleRemove = () => {
    revokeCurrentObjectUrl();
    setLocalPreviewUrl(null);
    setFileError(null);
    onChange(null);
  };

  const displayedSrc = localPreviewUrl ?? value;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-1.5 block text-[13px] font-medium text-[var(--sp-text-primary)]"
      >
        Product image
      </label>

      <div className="flex flex-col gap-4 rounded-[10px] border border-[var(--sp-border)] bg-[var(--sp-bg-secondary)]/70 p-4 sm:flex-row sm:items-center">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-[8px] border border-[var(--sp-border)] bg-white">
          {displayedSrc ? (
            <img
              src={displayedSrc}
              alt="Product preview"
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon
              className="h-6 w-6 text-[var(--sp-text-muted)]"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex-1 space-y-2">
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={disabled}
            onChange={handleFileChange}
            className="sr-only"
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {displayedSrc ? 'Replace image' : 'Upload image'}
            </Button>

            {displayedSrc ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={handleRemove}
              >
                <Trash2
                  className="h-3.5 w-3.5 text-[#DC2626]"
                  aria-hidden="true"
                />
                Remove
              </Button>
            ) : null}
          </div>

          <p className="text-[12px] text-[var(--sp-text-secondary)]">
            JPEG, PNG, or WebP up to 2 MB. Previewed locally and stored in the
            mock catalog session.
          </p>

          {fileError ? (
            <p role="alert" className="text-[12px] text-[#B91C1C]">
              {fileError}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
