interface BookCoverProps {
  title: string;
  writerName?: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BookCover({ title, writerName, color, size = 'md' }: BookCoverProps) {
  const titleSizeClass =
    size === 'sm'
      ? 'text-base leading-snug'
      : size === 'lg'
        ? 'text-[1.75rem] leading-[1.4]'
        : 'text-[1.45rem] leading-[1.42]';

  const paddingClass = size === 'sm' ? 'p-2.5' : size === 'lg' ? 'p-5' : 'p-4';

  return (
    <div
      className="book-cloth-outer aspect-[2/3] w-full rounded-[2px]"
      style={{ backgroundColor: color }}
    >
      <div
        className={`book-cloth w-full h-full flex flex-col justify-between items-center text-center text-[#fdfaf2] ${paddingClass}`}
        style={{ backgroundColor: color }}
      >
        <div className="w-8 h-px bg-[#d9a93a]/70" aria-hidden="true" />
        <div className={`font-display ${titleSizeClass} text-balance break-words w-full`}>
          {title}
        </div>
        <div className="flex flex-col items-center gap-1.5 w-full">
          <div className="w-8 h-px bg-[#d9a93a]/70" aria-hidden="true" />
          {writerName && size !== 'sm' && (
            <span className="text-[11px] text-[#f5ecd6]/85 tracking-wide truncate max-w-full">
              {writerName}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
