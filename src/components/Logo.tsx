export default function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="14" fill="#F2B544" />
      <path d="M9 8h5a6 6 0 0 1 0 12H9z" fill="#0C0F0E" />
    </svg>
  );
}
