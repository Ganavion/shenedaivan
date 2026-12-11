export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`brand-mark${compact ? " brand-mark--compact" : ""}`} aria-hidden="true">
      <svg viewBox="0 0 42 42" fill="none">
        <path d="M21 34V10M21 20C13 20 9 16 8 9c7 0 12 3 13 11ZM21 27c8 0 12-4 13-11-7 0-12 3-13 11Z" />
        <path d="M15 34h12" />
      </svg>
    </span>
  );
}
