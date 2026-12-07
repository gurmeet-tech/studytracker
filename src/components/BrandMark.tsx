export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <span
      className="brand-mark"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.32) }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 28 28"
        width={Math.round(size * 0.7)}
        height={Math.round(size * 0.7)}
        fill="none"
        focusable="false"
      >
        <path
          d="M8.2 9.4h11.6M14 9.4v8.1c0 2.7 1.6 4.2 4.4 4.2h1.1"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="21.3" cy="21.7" r="1.45" fill="currentColor" />
      </svg>
    </span>
  );
}
