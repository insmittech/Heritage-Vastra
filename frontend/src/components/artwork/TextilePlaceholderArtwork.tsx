import type { CraftMotifId } from '../../types/catalogue';

export type ArtworkMotif = CraftMotifId | 'jacket-brocade' | 'kundan-jewellery';

export interface TextilePlaceholderArtworkProps {
  motif: ArtworkMotif;
  badgeText?: string;
  caption?: string;
  aspectClass?: string;
  className?: string;
}

/**
 * Bespoke vector textile & editorial motif artwork for Phase 1.
 * Clearly labelled as placeholder/editorial art — never masquerades as real studio product photography.
 */
export function TextilePlaceholderArtwork({
  motif,
  badgeText = 'Placeholder Visual',
  caption,
  aspectClass = 'aspect-[3/4]',
  className = '',
}: TextilePlaceholderArtworkProps) {
  return (
    <div
      className={`relative overflow-hidden bg-ivory ${aspectClass} ${className}`}
      aria-label={caption ? `${caption} (${badgeText})` : badgeText}
    >
      {renderMotifSvg(motif)}

      {/* Subtle warm editorial vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-charcoal/25 via-transparent to-transparent"
      />

      {badgeText && (
        <span className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-paper/45 bg-paper/88 px-2.5 py-1 text-[11px] font-medium tracking-wide text-charcoal backdrop-blur-sm">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-antique-gold" />
          {badgeText}
        </span>
      )}

      {caption && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 rounded-lg border border-paper/35 bg-paper/85 px-3 py-2 backdrop-blur-sm">
          <p className="text-xs font-medium text-charcoal">{caption}</p>
        </div>
      )}
    </div>
  );
}

function renderMotifSvg(motif: ArtworkMotif) {
  switch (motif) {
    case 'mirror-work':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="hv-mirror-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#641E2B" />
              <stop offset="100%" stopColor="#3B1018" />
            </linearGradient>
            <pattern id="hv-mirror-grid" width="80" height="80" patternUnits="userSpaceOnUse">
              <path
                d="M40 6 L74 40 L40 74 L6 40 Z"
                fill="none"
                stroke="#B89554"
                strokeWidth="1.25"
                strokeOpacity="0.55"
              />
              <circle
                cx="40"
                cy="40"
                r="11"
                fill="#F6F0E6"
                fillOpacity="0.88"
                stroke="#B89554"
                strokeWidth="1.5"
              />
              <circle cx="40" cy="40" r="5" fill="#FFFCF7" />
              <circle cx="40" cy="6" r="2.2" fill="#B89554" />
              <circle cx="74" cy="40" r="2.2" fill="#B89554" />
              <circle cx="40" cy="74" r="2.2" fill="#B89554" />
              <circle cx="6" cy="40" r="2.2" fill="#B89554" />
            </pattern>
          </defs>
          <rect width="400" height="520" fill="url(#hv-mirror-bg)" />
          <rect width="400" height="520" fill="url(#hv-mirror-grid)" />
          {/* Draped Chaniya silhouette linework */}
          <path
            d="M150 96 C175 112 225 112 250 96 L325 460 C245 486 155 486 75 460 Z"
            fill="#43131D"
            fillOpacity="0.48"
            stroke="#F6F0E6"
            strokeOpacity="0.45"
            strokeWidth="1.5"
          />
          <path d="M95 415 Q200 442 305 415" fill="none" stroke="#B89554" strokeWidth="2.2" />
          <path
            d="M84 440 Q200 468 316 440"
            fill="none"
            stroke="#F6F0E6"
            strokeOpacity="0.7"
            strokeWidth="1.4"
            strokeDasharray="4 5"
          />
        </svg>
      );

    case 'bandhani':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="hv-bandhani-bg" x1="0" y1="0" x2="0.8" y2="1">
              <stop offset="0%" stopColor="#7A2535" />
              <stop offset="100%" stopColor="#43131D" />
            </linearGradient>
            <pattern id="hv-bandhani-dots" width="44" height="44" patternUnits="userSpaceOnUse">
              <circle cx="22" cy="22" r="3" fill="#F6F0E6" fillOpacity="0.82" />
              <circle cx="22" cy="11" r="1.4" fill="#B89554" fillOpacity="0.78" />
              <circle cx="22" cy="33" r="1.4" fill="#B89554" fillOpacity="0.78" />
              <circle cx="11" cy="22" r="1.4" fill="#B89554" fillOpacity="0.78" />
              <circle cx="33" cy="22" r="1.4" fill="#B89554" fillOpacity="0.78" />
              <circle cx="14" cy="14" r="1" fill="#FFFCF7" fillOpacity="0.65" />
              <circle cx="30" cy="14" r="1" fill="#FFFCF7" fillOpacity="0.65" />
              <circle cx="14" cy="30" r="1" fill="#FFFCF7" fillOpacity="0.65" />
              <circle cx="30" cy="30" r="1" fill="#FFFCF7" fillOpacity="0.65" />
            </pattern>
          </defs>
          <rect width="400" height="520" fill="url(#hv-bandhani-bg)" />
          <rect width="400" height="520" fill="url(#hv-bandhani-dots)" />
          <circle
            cx="200"
            cy="240"
            r="105"
            fill="none"
            stroke="#F6F0E6"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeDasharray="3 6"
          />
          <circle
            cx="200"
            cy="240"
            r="65"
            fill="none"
            stroke="#B89554"
            strokeOpacity="0.85"
            strokeWidth="1.75"
            strokeDasharray="2 5"
          />
        </svg>
      );

    case 'ajrakh':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="hv-ajrakh-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#263B47" />
              <stop offset="100%" stopColor="#1B2830" />
            </linearGradient>
            <pattern id="hv-ajrakh-tile" width="64" height="64" patternUnits="userSpaceOnUse">
              <rect
                x="6"
                y="6"
                width="52"
                height="52"
                fill="none"
                stroke="#B89554"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
              <path
                d="M32 10 Q42 22 54 32 Q42 42 32 54 Q22 42 10 32 Q22 22 32 10 Z"
                fill="#641E2B"
                fillOpacity="0.75"
                stroke="#F6F0E6"
                strokeOpacity="0.65"
                strokeWidth="1"
              />
              <circle cx="32" cy="32" r="5" fill="#F6F0E6" fillOpacity="0.85" />
            </pattern>
          </defs>
          <rect width="400" height="520" fill="url(#hv-ajrakh-bg)" />
          <rect width="400" height="520" fill="url(#hv-ajrakh-tile)" />
        </svg>
      );

    case 'gota-patti':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="hv-gota-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#EAE0CF" />
              <stop offset="100%" stopColor="#D8C7AE" />
            </linearGradient>
            <pattern id="hv-gota-floral" width="80" height="80" patternUnits="userSpaceOnUse">
              <path
                d="M40 14 C46 26 54 34 66 40 C54 46 46 54 40 66 C34 54 26 46 14 40 C26 34 34 26 40 14 Z"
                fill="#B89554"
                fillOpacity="0.32"
                stroke="#8D6E33"
                strokeOpacity="0.65"
                strokeWidth="1.2"
              />
              <circle cx="40" cy="40" r="4" fill="#641E2B" fillOpacity="0.7" />
            </pattern>
          </defs>
          <rect width="400" height="520" fill="url(#hv-gota-bg)" />
          <rect width="400" height="520" fill="url(#hv-gota-floral)" />
          <path
            d="M0 440 Q50 415 100 440 T200 440 T300 440 T400 440"
            fill="none"
            stroke="#8D6E33"
            strokeWidth="2.5"
          />
          <path
            d="M0 455 Q50 430 100 455 T200 455 T300 455 T400 455"
            fill="none"
            stroke="#641E2B"
            strokeOpacity="0.55"
            strokeWidth="1.4"
          />
        </svg>
      );

    case 'jacket-brocade':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="hv-jacket-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2F2824" />
              <stop offset="100%" stopColor="#1D1917" />
            </linearGradient>
            <pattern id="hv-brocade" width="56" height="56" patternUnits="userSpaceOnUse">
              <path
                d="M28 4 L52 28 L28 52 L4 28 Z"
                fill="none"
                stroke="#B89554"
                strokeOpacity="0.35"
                strokeWidth="1"
              />
              <circle cx="28" cy="28" r="2.5" fill="#B89554" fillOpacity="0.45" />
            </pattern>
          </defs>
          <rect width="400" height="520" fill="url(#hv-jacket-bg)" />
          <rect width="400" height="520" fill="url(#hv-brocade)" />
          {/* Tailored Bandhgala / Traditional Jacket architectural contour */}
          <path
            d="M155 105 L182 90 L200 112 L218 90 L245 105 L288 152 L272 415 L206 415 L206 168 L194 168 L194 415 L128 415 L112 152 Z"
            fill="#641E2B"
            fillOpacity="0.55"
            stroke="#B89554"
            strokeWidth="1.8"
          />
          <circle cx="200" cy="195" r="3.5" fill="#F6F0E6" />
          <circle cx="200" cy="235" r="3.5" fill="#F6F0E6" />
          <circle cx="200" cy="275" r="3.5" fill="#F6F0E6" />
          <circle cx="200" cy="315" r="3.5" fill="#F6F0E6" />
        </svg>
      );

    case 'kundan-jewellery':
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 400 520"
          className="h-full w-full object-cover"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="hv-jewel-bg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F1E8D8" />
              <stop offset="100%" stopColor="#DFD0B7" />
            </linearGradient>
          </defs>
          <rect width="400" height="520" fill="url(#hv-jewel-bg)" />
          {/* Chandbali & necklace archival linework */}
          <path d="M90 120 C115 245 285 245 310 120" fill="none" stroke="#B89554" strokeWidth="3" />
          <path
            d="M112 130 C138 228 262 228 288 130"
            fill="none"
            stroke="#641E2B"
            strokeOpacity="0.6"
            strokeWidth="1.5"
            strokeDasharray="3 5"
          />
          <circle cx="200" cy="238" r="24" fill="#641E2B" stroke="#B89554" strokeWidth="3" />
          <circle cx="200" cy="238" r="11" fill="#FFFCF7" />
          <circle
            cx="152"
            cy="222"
            r="10"
            fill="#B89554"
            fillOpacity="0.7"
            stroke="#FFFCF7"
            strokeWidth="1.5"
          />
          <circle
            cx="248"
            cy="222"
            r="10"
            fill="#B89554"
            fillOpacity="0.7"
            stroke="#FFFCF7"
            strokeWidth="1.5"
          />
          {/* Pendant drops */}
          <circle cx="200" cy="274" r="5" fill="#FFFCF7" stroke="#B89554" strokeWidth="1.5" />
          <circle cx="182" cy="268" r="4" fill="#FFFCF7" stroke="#B89554" strokeWidth="1.5" />
          <circle cx="218" cy="268" r="4" fill="#FFFCF7" stroke="#B89554" strokeWidth="1.5" />
          {/* Pair of Chandbali silhouettes */}
          <circle cx="118" cy="365" r="34" fill="none" stroke="#B89554" strokeWidth="2.4" />
          <circle cx="118" cy="370" r="17" fill="#641E2B" fillOpacity="0.82" />
          <circle cx="282" cy="365" r="34" fill="none" stroke="#B89554" strokeWidth="2.4" />
          <circle cx="282" cy="370" r="17" fill="#641E2B" fillOpacity="0.82" />
        </svg>
      );
  }
}
