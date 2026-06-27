export default function Logo({ size = 26 }) {
  const radius = Math.round(size * 0.3);
  const glyph = Math.round(size * 0.62);
  return (
    <span
      className="brand-mark"
      style={{ width: size, height: size, borderRadius: radius }}
      aria-hidden="true"
    >
      <svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none">
        <path
          d="M4 16.5L9 11l4 3.2L20 6.5"
          stroke="#fff"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="20" cy="6.5" r="2.3" fill="#fff" />
      </svg>
    </span>
  );
}
