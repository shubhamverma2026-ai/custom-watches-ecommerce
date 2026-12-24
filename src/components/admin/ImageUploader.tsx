import { useRef, useState, type DragEvent } from 'react';
import { ImagePlus, Loader2, Trash2, UploadCloud } from 'lucide-react';
import { uploadMediaImage, type MediaFolder } from '../../services/storageService';

interface ImageUploaderProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: MediaFolder;
  helperText?: string;
}

export function ImageUploader({
  label,
  value,
  onChange,
  folder = 'products',
  helperText = 'Drag & drop a JPG, PNG, or WebP image (max 5 MB) or paste an image URL.',
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = async (file: File) => {
    setError(null);
    setIsUploading(true);
    const { url, error: uploadError } = await uploadMediaImage(file, folder);
    setIsUploading(false);

    if (uploadError || !url) {
      setError(uploadError || 'Upload failed.');
      return;
    }

    onChange(url);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-semibold text-neutral-700">{label}</label>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`rounded-xl border-2 border-dashed p-4 transition-colors ${
          isDragging
            ? 'border-brand-burgundy bg-brand-cream/60'
            : 'border-neutral-300 bg-neutral-50/70 hover:border-brand-burgundy/50'
        }`}
      >
        <div className="flex flex-col sm:flex-row items-center gap-4">
          <div className="h-24 w-24 shrink-0 rounded-lg border border-neutral-200 bg-white flex items-center justify-center overflow-hidden p-1.5">
            {isUploading ? (
              <Loader2 className="h-6 w-6 animate-spin text-brand-burgundy" />
            ) : value ? (
              <img
                src={value}
                alt={label}
                className="max-h-full max-w-full object-contain"
              />
            ) : (
              <ImagePlus className="h-7 w-7 text-neutral-300" />
            )}
          </div>

          <div className="flex-1 text-center sm:text-left space-y-2">
            <p className="text-xs text-neutral-600">{helperText}</p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                disabled={isUploading}
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-neutral-300 px-3 py-1.5 text-xs font-semibold text-brand-ink hover:border-brand-burgundy hover:text-brand-burgundy disabled:opacity-50 transition-colors"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {isUploading ? 'Uploading...' : 'Choose Image File'}
              </button>

              {value && (
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => {
                    onChange('');
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void processFile(file);
            e.target.value = '';
          }}
        />
      </div>

      <input
        type="text"
        value={value}
        onChange={(e) => {
          setError(null);
          onChange(e.target.value);
        }}
        placeholder="Or paste image URL (e.g. /images/watch-chronograph.jpg)"
        className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs text-neutral-700 focus:border-brand-burgundy focus:outline-none"
      />

      {error && <p className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}
