/** eskepe işareti: tek renkli, temaya göre tersine döner. */
export function BrandMark({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0">
      <circle cx="32" cy="32" r="32" fill="var(--label)" />
      <path fill="var(--bg)" fillRule="evenodd" d="M 14 32 A 18 18 0 0 1 50 32 L 14 32 Z M 21.96 26.6 A 11.4 11.4 0 0 1 42.04 26.6 Z" />
      <path fill="var(--bg)" d="M 47.59 41.0 A 18 18 0 0 1 16.41 41.0 L 22.13 37.7 A 11.4 11.4 0 0 0 41.87 37.7 Z" />
    </svg>
  );
}
