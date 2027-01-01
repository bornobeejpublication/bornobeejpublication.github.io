import { useEffect, useState } from 'react';

interface WriterPortraitProps {
  name: string;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function WriterPortrait({ name, photoUrl, size = 'lg' }: WriterPortraitProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [photoUrl]);

  const initial = name.trim()[0] || 'ল';
  const showImage = Boolean(photoUrl && photoUrl.trim() && !imgFailed);

  if (size === 'sm') {
    return (
      <div className="w-11 h-11 rounded-full overflow-hidden bg-[var(--deep)] text-[var(--gold)] border border-[var(--line)] shrink-0 grid place-items-center">
        {showImage ? (
          <img
            src={photoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <span className="font-display text-xl leading-none">{initial}</span>
        )}
      </div>
    );
  }

  const dimensions =
    size === 'md'
      ? 'w-20 h-24 sm:w-24 sm:h-28'
      : 'w-44 h-56 sm:w-48 sm:h-60';

  const initialSize = size === 'md' ? 'text-3xl sm:text-4xl' : 'text-6xl';

  return (
    <div
      className={`${dimensions} shrink-0 p-1.5 bg-[var(--surface)] border border-[var(--line)] shadow-[0_12px_28px_-14px_rgba(9,25,20,0.32)]`}
    >
      <div className="w-full h-full overflow-hidden bg-[var(--deep)] relative grid place-items-center border border-[var(--gold)]/45">
        {showImage ? (
          <img
            src={photoUrl}
            alt={name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-between py-4 px-3 bg-gradient-to-b from-[#14473a] to-[#0b2a22] text-[var(--gold)] select-none">
            <span className="w-6 h-px bg-[var(--gold)]/60" aria-hidden="true" />
            <span className={`font-display ${initialSize} leading-none`}>{initial}</span>
            <span className="w-6 h-px bg-[var(--gold)]/60" aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}
