import { ChangeEvent, ReactNode, useRef, useState } from 'react';
import { Link2, Trash2, Upload } from 'lucide-react';
import { processImageFile, type ImagePreset } from '../lib/imageUpload';

interface ImagePickerFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextValue: string) => void;
  preset: ImagePreset;
  placeholder?: string;
  maxLength?: number;
  helperText?: string;
  extraAction?: ReactNode;
  allowAssetPaths?: boolean;
}

export function ImagePickerField({
  id,
  label,
  value,
  onChange,
  preset,
  placeholder = 'https://...',
  maxLength = 300,
  helperText,
  extraAction,
  allowAssetPaths = false,
}: ImagePickerFieldProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [showUrlInput, setShowUrlInput] = useState(false);

  const isDataUrl = value.startsWith('data:image/');
  const hasPreview = Boolean(value.trim());

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError('');
    setStatusNote('');
    setBusy(true);
    try {
      const processed = await processImageFile(file, preset);
      onChange(processed.dataUrl);
      setStatusNote(`ছবি প্রস্তুত (${processed.sizeKB} KB)`);
      setShowUrlInput(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবি যুক্ত করা যায়নি।');
    } finally {
      setBusy(false);
    }
  };

  const handleClear = () => {
    onChange('');
    setError('');
    setStatusNote('');
  };

  const previewClass =
    preset === 'cover'
      ? 'w-14 aspect-[2/3] object-cover'
      : preset === 'portrait'
        ? 'w-14 h-14 object-cover rounded-full'
        : preset === 'banner'
          ? 'w-28 aspect-[12/5] object-cover'
          : preset === 'news'
            ? 'w-20 aspect-[3/2] object-cover'
            : 'w-14 h-14 object-contain bg-white p-1';

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-xs font-medium text-[var(--muted)]">
        {label}
      </label>

      <div className="flex flex-wrap items-center gap-3 p-2.5 bg-[var(--bg)] border border-[var(--line)] rounded-[2px]">
        {hasPreview ? (
          <img
            src={value}
            alt="ছবি প্রিভিউ"
            className={`${previewClass} border border-[var(--line)] shrink-0`}
          />
        ) : (
          <div
            className={`${
              preset === 'cover'
                ? 'w-14 aspect-[2/3]'
                : preset === 'portrait'
                  ? 'w-14 h-14 rounded-full'
                  : 'w-14 h-14'
            } border border-dashed border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-[var(--muted)] shrink-0`}
          >
            <Upload className="w-4 h-4 opacity-60" />
          </div>
        )}

        <div className="flex-1 min-w-[10rem] space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id={`${id}-file`}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="sr-only"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[var(--deep)] text-[#f5f7f5] hover:bg-[#1e3d33] disabled:opacity-60 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {busy ? 'প্রস্তুত হচ্ছে…' : hasPreview ? 'অন্য ছবি নিন' : 'গ্যালারি / ডিভাইস থেকে নিন'}
            </button>

            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[var(--line)] text-[var(--ink)] hover:border-[var(--gold)] rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Link2 className="w-3.5 h-3.5" />
              {showUrlInput ? 'লিঙ্ক লুকান' : 'লিঙ্ক দিন'}
            </button>

            {extraAction}

            {hasPreview && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="ছবি মুছে ফেলুন"
                className="inline-flex items-center gap-1 px-2 py-1.5 text-xs text-[var(--accent)] hover:bg-[var(--accent)]/10 rounded-[2px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                মুছুন
              </button>
            )}
          </div>

          {statusNote && !error && (
            <p className="text-[11px] text-[var(--deep)] dark:text-[var(--gold)]">{statusNote}</p>
          )}
          {!statusNote && !error && isDataUrl && (
            <p className="text-[11px] text-[var(--muted)]">ডিভাইস থেকে যুক্ত করা ছবি সংরক্ষিত আছে।</p>
          )}
          {!statusNote && !error && !isDataUrl && helperText && (
            <p className="text-[11px] text-[var(--muted)]">{helperText}</p>
          )}
          {error && <p className="text-[11px] text-[var(--accent)]">{error}</p>}
        </div>
      </div>

      {showUrlInput && (
        <input
          id={id}
          type="text"
          maxLength={maxLength}
          placeholder={allowAssetPaths ? '/assets/... অথবা https://...' : placeholder}
          value={isDataUrl ? '' : value}
          onChange={(e) => {
            setStatusNote('');
            setError('');
            onChange(e.target.value);
          }}
          className="w-full px-3 py-2 text-sm bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-[2px] focus:border-[var(--gold)] focus:outline-none"
        />
      )}
    </div>
  );
}
