import { useEffect, useState } from 'react';

interface BookCoverProps {
  title: string;
  writerName?: string;
  color: string;
  coverUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export function BookCover({ title, writerName, color, coverUrl, size = 'md' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [coverUrl]);

  const showImage = Boolean(coverUrl && coverUrl.trim() && !imgFailed);

  if (showImage) {
    return (
      <div
        className="book-cloth-outer book-spine-overlay aspect-[2/3] w-full rounded-[2px] overflow-hidden p-0 bg-[var(--surface-subtle)] border border-[var(--line)]"
      >
        <img
          src={coverUrl}
          alt={title}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const outerPadStyle =
    size === 'xs' ? { backgroundColor: color, padding: '3px' } : { backgroundColor: color };

  const titleSizeClass =
    size === 'xs'
      ? 'text-[9px] leading-[1.25] line-clamp-2'
      : size === 'sm'
        ? 'text-[13px] leading-[1.32] line-clamp-3'
        : size === 'lg'
          ? 'text-[1.75rem] leading-[1.4] line-clamp-4'
          : 'text-[1.38rem] leading-[1.38] line-clamp-3';

  const paddingClass =
    size === 'xs' ? 'p-1' : size === 'sm' ? 'p-2' : size === 'lg' ? 'p-5' : 'p-4';

  const ruleWidthClass = size === 'xs' ? 'w-4' : 'w-8';

  return (
    <div
      className="book-cloth-outer aspect-[2/3] w-full rounded-[2px] overflow-hidden"
      style={outerPadStyle}
    >
      <div
        className={`book-cloth w-full h-full overflow-hidden flex flex-col justify-between items-center text-center text-[#fdfaf2] ${paddingClass}`}
        style={{ backgroundColor: color }}
      >
        <div className={`${ruleWidthClass} h-px bg-[#d9a93a]/70 shrink-0`} aria-hidden="true" />
        <div className={`font-display ${titleSizeClass} text-balance break-words w-full`}>
          {title}
        </div>
        <div className="flex flex-col items-center gap-1 w-full shrink-0">
          <div className={`${ruleWidthClass} h-px bg-[#d9a93a]/70`} aria-hidden="true" />
          {writerName && size !== 'xs' && size !== 'sm' && (
            <span className="text-[11px] text-[#f5ecd6]/85 tracking-wide truncate max-w-full">
              {writerName}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
