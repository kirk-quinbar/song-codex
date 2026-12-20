import { useRef, type ChangeEvent } from 'react';
import { Upload, X } from 'lucide-react';
import { MAX_IMAGE_DATA_CHARS, resizeJpgOrPngToDataUrl } from '../utils/imageUpload';
import { M3Button, M3OutlinedField } from './m3/M3Controls';

interface ImageFieldProps {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
  onError: (message: string) => void;
}

export function ImageField({
  id,
  label,
  value,
  placeholder = '(Optional) Paste a JPG/PNG URL or upload a file',
  onChange,
  onError,
}: ImageFieldProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const resized = await resizeJpgOrPngToDataUrl(file);
      if (resized.length > MAX_IMAGE_DATA_CHARS) {
        onError('Image is too large even after compression. Try a smaller JPG or PNG.');
        return;
      }
      onChange(resized);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Failed to load image.');
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <M3OutlinedField label={label} htmlFor={id} className="flex-1">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent px-3.5 py-2.5 text-sm text-[var(--md-sys-color-on-surface)] placeholder-[var(--md-sys-color-on-surface-variant)]/60 outline-none"
        />
      </M3OutlinedField>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
        onChange={(e) => void handleFileChange(e)}
        className="hidden"
      />

      <div className="flex shrink-0 items-center gap-2">
        <M3Button
          variant="tonal"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          className="py-2.5"
        >
          <Upload className="h-3.5 w-3.5" />
          Upload JPG / PNG
        </M3Button>
        {value && (
          <M3Button
            variant="outlined"
            size="sm"
            onClick={() => onChange('')}
            className="py-2.5"
          >
            <X className="h-3.5 w-3.5" />
            Clear
          </M3Button>
        )}
      </div>
    </div>
  );
}
