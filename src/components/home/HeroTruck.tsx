/** Original, generic heavy-truck illustration. Replace with a real photo any time (see README). */
export function HeroTruck({ alt }: { alt: string }) {
  return (
    <svg viewBox="0 0 640 320" role="img" aria-label={alt} className="h-auto w-full">
      <rect x="0" y="262" width="640" height="3" fill="#E5E7EB" fillOpacity="0.25" />
      {/* cargo body */}
      <rect x="20" y="70" width="330" height="170" rx="6" fill="#FFFFFF" fillOpacity="0.07" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="2" />
      <g stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="2">
        {[80, 140, 200, 260, 320].map((x) => <line key={x} x1={x} y1="70" x2={x} y2="240" />)}
      </g>
      <rect x="20" y="240" width="480" height="16" rx="3" fill="#9CA3AF" />
      {/* cab */}
      <path d="M365 112 h92 q18 0 28 14 l34 50 q6 9 6 20 v44 h-160 z" fill="#F5A000" />
      <path d="M385 128 h62 q10 0 16 8 l24 34 h-102 z" fill="#16202A" />
      <rect x="365" y="214" width="160" height="26" fill="#F5A000" stroke="#16202A" strokeOpacity="0.25" />
      <rect x="505" y="200" width="22" height="12" rx="2" fill="#FEF7EA" />
      <rect x="360" y="108" width="6" height="132" fill="#9CA3AF" />
      {/* wheels */}
      {[110, 200, 430, 515].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="256" r="34" fill="#111827" />
          <circle cx={cx} cy="256" r="16" fill="#9CA3AF" />
          <circle cx={cx} cy="256" r="6" fill="#16202A" />
        </g>
      ))}
    </svg>
  );
}
