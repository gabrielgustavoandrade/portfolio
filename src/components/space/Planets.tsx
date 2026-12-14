/** Small illustrated planets. Pure SVG, decorative, ids namespaced per body. */

export function GasGiant({ uid = 'gg' }: { uid?: string }) {
  return (
    <svg viewBox="0 0 400 300" className="planet planet--gas" focusable="false">
      <defs>
        <linearGradient id={`${uid}-bands`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9b384" />
          <stop offset="0.18" stopColor="#b98a5c" />
          <stop offset="0.32" stopColor="#e6caa0" />
          <stop offset="0.48" stopColor="#a8754a" />
          <stop offset="0.62" stopColor="#d7ae7e" />
          <stop offset="0.8" stopColor="#8f6040" />
          <stop offset="1" stopColor="#6a4530" />
        </linearGradient>
        <radialGradient id={`${uid}-shade`} cx="0.3" cy="0.28" r="0.95">
          <stop offset="0" stopColor="#000" stopOpacity="0" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0.25" />
          <stop offset="1" stopColor="#000" stopOpacity="0.92" />
        </radialGradient>
        <linearGradient id={`${uid}-ring`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e9d3ae" stopOpacity="0" />
          <stop offset="0.12" stopColor="#e9d3ae" stopOpacity="0.8" />
          <stop offset="0.5" stopColor="#c9a877" stopOpacity="0.55" />
          <stop offset="0.88" stopColor="#e9d3ae" stopOpacity="0.8" />
          <stop offset="1" stopColor="#e9d3ae" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`${uid}-disc`}>
          <circle cx="200" cy="150" r="82" />
        </clipPath>
        <clipPath id={`${uid}-front`}>
          <rect x="0" y="150" width="400" height="150" />
        </clipPath>
      </defs>
      <g transform="rotate(-16 200 150)">
        {/* back half of the ring, hidden behind the disc */}
        <ellipse cx="200" cy="150" rx="190" ry="40" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="14" />
        <ellipse cx="200" cy="150" rx="150" ry="31" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="5" opacity="0.7" />
        <g clipPath={`url(#${uid}-disc)`}>
          <rect x="110" y="60" width="180" height="180" fill={`url(#${uid}-bands)`} />
          <ellipse cx="226" cy="168" rx="16" ry="8" fill="#b4543a" opacity="0.75" />
        </g>
        <circle cx="200" cy="150" r="82" fill={`url(#${uid}-shade)`} />
        {/* front half of the ring crosses over the disc */}
        <g clipPath={`url(#${uid}-front)`}>
          <ellipse cx="200" cy="150" rx="190" ry="40" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="14" />
          <ellipse cx="200" cy="150" rx="150" ry="31" fill="none" stroke={`url(#${uid}-ring)`} strokeWidth="5" opacity="0.7" />
        </g>
      </g>
    </svg>
  );
}

export function RustWorld() {
  return (
    <svg viewBox="0 0 200 200" className="planet planet--rust" focusable="false">
      <defs>
        <radialGradient id="rw-base" cx="0.35" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#d9763f" />
          <stop offset="0.6" stopColor="#9a3d22" />
          <stop offset="1" stopColor="#5a1f12" />
        </radialGradient>
        <linearGradient id="rw-term" x1="0.15" y1="0.1" x2="0.95" y2="0.85">
          <stop offset="0.38" stopColor="#000" stopOpacity="0" />
          <stop offset="0.72" stopColor="#000" stopOpacity="0.88" />
          <stop offset="1" stopColor="#000" stopOpacity="0.98" />
        </linearGradient>
        <clipPath id="rw-disc">
          <circle cx="100" cy="100" r="70" />
        </clipPath>
      </defs>
      <circle cx="100" cy="100" r="76" fill="#ff6a2b" opacity="0.06" />
      <g clipPath="url(#rw-disc)">
        <circle cx="100" cy="100" r="70" fill="url(#rw-base)" />
        <ellipse cx="78" cy="74" rx="14" ry="10" fill="#6d2916" opacity="0.5" />
        <ellipse cx="124" cy="104" rx="20" ry="13" fill="#6d2916" opacity="0.4" />
        <ellipse cx="86" cy="128" rx="9" ry="6" fill="#4b1b0e" opacity="0.5" />
        <path d="M40 90 Q78 80 112 94 T170 86" fill="none" stroke="#e08a52" strokeOpacity="0.25" strokeWidth="3" />
        <circle cx="100" cy="100" r="70" fill="url(#rw-term)" />
      </g>
      <circle cx="100" cy="100" r="70" fill="none" stroke="#ffb04a" strokeOpacity="0.22" strokeWidth="1" />
    </svg>
  );
}

export function IceMoon() {
  return (
    <svg viewBox="0 0 120 120" className="planet planet--ice" focusable="false">
      <defs>
        <radialGradient id="im-base" cx="0.3" cy="0.28" r="0.95">
          <stop offset="0" stopColor="#f3f8ff" />
          <stop offset="0.55" stopColor="#a9c4e6" />
          <stop offset="1" stopColor="#4a6188" />
        </radialGradient>
        <linearGradient id="im-term" x1="0.1" y1="0.05" x2="1" y2="0.9">
          <stop offset="0.45" stopColor="#000" stopOpacity="0" />
          <stop offset="0.85" stopColor="#000" stopOpacity="0.85" />
        </linearGradient>
        <clipPath id="im-disc">
          <circle cx="60" cy="60" r="40" />
        </clipPath>
      </defs>
      <g clipPath="url(#im-disc)">
        <circle cx="60" cy="60" r="40" fill="url(#im-base)" />
        <circle cx="47" cy="48" r="7" fill="#7f9ec6" opacity="0.5" />
        <circle cx="70" cy="66" r="10" fill="#7f9ec6" opacity="0.4" />
        <circle cx="52" cy="76" r="4" fill="#7f9ec6" opacity="0.5" />
        <path d="M24 58 L50 52 L64 40 M70 66 L92 78" stroke="#dbe9ff" strokeOpacity="0.5" strokeWidth="0.8" fill="none" />
        <circle cx="60" cy="60" r="40" fill="url(#im-term)" />
      </g>
      <circle cx="60" cy="60" r="40" fill="none" stroke="#9fc0ff" strokeOpacity="0.25" strokeWidth="0.8" />
    </svg>
  );
}
