import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../lib/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'footer';
}

export function PWAInstallButton({ variant = 'topbar' }: PWAInstallButtonProps) {
  const { canInstall, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [iosGuideOpen, setIosGuideOpen] = useState(false);

  if (isInstalled || (!canInstall && !isIOS)) return null;

  const handleClick = () => {
    if (canInstall) {
      void promptInstall();
    } else if (isIOS) {
      setIosGuideOpen(true);
    }
  };

  return (
    <>
      {variant === 'footer' ? (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-[var(--gold)] text-[#14231e] font-semibold rounded-[2px] hover:brightness-95 transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          অ্যাপ হিসেবে ইনস্টল করুন
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1 text-[var(--gold)] hover:text-white transition-colors cursor-pointer whitespace-nowrap font-medium"
          title="বর্ণবীজ অ্যাপ ফোনে ইনস্টল করুন"
        >
          <Download className="w-3.5 h-3.5" />
          <span>অ্যাপ ইনস্টল</span>
        </button>
      )}

      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/65"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-title"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            className="modal-panel relative w-full max-w-sm bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] border-t-4 border-t-[var(--gold)] p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              aria-label="বন্ধ করুন"
              className="absolute top-3.5 right-3.5 p-1.5 text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <h3 id="ios-pwa-title" className="font-display text-xl text-[var(--ink)]">
              আইফোনে অ্যাপ ইনস্টল
            </h3>
            <ol className="text-sm text-[var(--muted)] space-y-2 list-decimal pl-4">
              <li>
                ব্রাউজারের নিচে{' '}
                <Share className="inline w-4 h-4 text-[var(--deep)] dark:text-[var(--gold)] mx-0.5" />{' '}
                <strong className="text-[var(--ink)]">Share</strong> বোতামে ট্যাপ করুন।
              </li>
              <li>
                নিচে স্ক্রল করে{' '}
                <strong className="text-[var(--ink)]">“Add to Home Screen”</strong> নির্বাচন করুন।
              </li>
              <li>
                উপরে ডানদিকে <strong className="text-[var(--ink)]">Add</strong> চাপুন।
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
