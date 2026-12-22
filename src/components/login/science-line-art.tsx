import { cn } from "@/lib/utils"

type ScienceLineArtProps = {
  className?: string
}

/**
 * Decorative only (aria-hidden). Motion is subtle and disabled via prefers-reduced-motion.
 */
export function ScienceLineArt({ className }: ScienceLineArtProps) {
  return (
    <div
      className={cn("login-anim relative mx-auto w-full max-w-[420px]", className)}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 420 280"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mx-auto h-auto max-h-[220px] w-full lg:max-h-[240px] xl:max-h-[300px]"
        role="presentation"
      >
        <defs>
          <linearGradient id="flaskLiquid" x1="210" y1="150" x2="210" y2="245" gradientUnits="userSpaceOnUse">
            <stop stopColor="#5CC9B7" stopOpacity="0.42" />
            <stop offset="1" stopColor="#3EAF9D" stopOpacity="0.22" />
          </linearGradient>
          <linearGradient id="flaskGlass" x1="170" y1="70" x2="260" y2="250" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" stopOpacity="0.18" />
            <stop offset="1" stopColor="#FFFFFF" stopOpacity="0.02" />
          </linearGradient>
          <filter id="softGlow" x="-10%" y="-10%" width="120%" height="130%" colorInterpolationFilters="sRGB">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* FIG.01 label */}
        <text
          x="18"
          y="262"
          fill="rgba(255,255,255,0.55)"
          fontSize="10"
          letterSpacing="2"
          style={{ fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace" }}
        >
          ZAT ADITIF
        </text>

        {/* IPA / VIII label */}
        <text
          x="332"
          y="38"
          fill="rgba(255,255,255,0.55)"
          fontSize="10"
          letterSpacing="2"
          style={{ fontFamily: "var(--font-jetbrains-mono), ui-monospace, monospace" }}
        >
          IPA
        </text>

        {/* Left molecular ring */}
        <g style={{ animation: "float-gentle 8s ease-in-out infinite", transformOrigin: "92px 132px" }}>
          <polygon
            points="92,78 128,98 128,140 92,160 56,140 56,98"
            stroke="rgba(255,255,255,0.62)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <polygon
            points="92,92 114,104 114,134 92,146 70,134 70,104"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {/* nodes */}
          {[
            [92, 78],
            [128, 98],
            [128, 140],
            [92, 160],
            [56, 140],
            [56, 98],
          ].map(([cx, cy], i) => (
            <g key={`l-${i}`}>
              <circle cx={cx} cy={cy} r="3.2" fill="#0F766E" stroke="rgba(255,255,255,0.75)" strokeWidth="1" />
              <circle cx={cx} cy={cy} r="1.2" fill="rgba(255,255,255,0.7)" />
            </g>
          ))}
          {/* bond accents */}
          <line x1="92" y1="78" x2="92" y2="92" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <line x1="128" y1="140" x2="114" y2="134" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <line x1="56" y1="140" x2="70" y2="134" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        </g>

        {/* Connector left to flask */}
        <line x1="128" y1="118" x2="165" y2="128" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="146" cy="123" r="2" fill="rgba(255,255,255,0.35)" />

        {/* Right molecular ring */}
        <g style={{ animation: "float-gentle-alt 9s ease-in-out infinite", transformOrigin: "332px 132px" }}>
          <polygon
            points="332,78 368,98 368,140 332,160 296,140 296,98"
            stroke="rgba(255,255,255,0.62)"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <polygon
            points="332,92 354,104 354,134 332,146 310,134 310,104"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          {[
            [332, 78],
            [368, 98],
            [368, 140],
            [332, 160],
            [296, 140],
            [296, 98],
          ].map(([cx, cy], i) => (
            <g key={`r-${i}`}>
              <circle cx={cx} cy={cy} r="3.2" fill="#0F766E" stroke="rgba(255,255,255,0.75)" strokeWidth="1" />
              <circle cx={cx} cy={cy} r="1.2" fill="rgba(255,255,255,0.7)" />
            </g>
          ))}
          <line x1="332" y1="78" x2="332" y2="92" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <line x1="296" y1="140" x2="310" y2="134" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
          <line x1="368" y1="140" x2="354" y2="134" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
        </g>

        {/* Connector right to flask */}
        <line x1="296" y1="118" x2="258" y2="128" stroke="rgba(255,255,255,0.28)" strokeWidth="1" strokeDasharray="3 4" />
        <circle cx="277" cy="123" r="2" fill="rgba(255,255,255,0.35)" />

        {/* Sparkles */}
        <g style={{ animation: "sparkle-pulse 3.6s ease-in-out infinite", transformOrigin: "150px 58px" }}>
          <line x1="150" y1="52" x2="150" y2="64" stroke="rgba(255,255,255,0.7)" strokeWidth="1" strokeLinecap="round" />
          <line x1="144" y1="58" x2="156" y2="58" stroke="rgba(255,255,255,0.7)" strokeWidth="1" strokeLinecap="round" />
        </g>
        <g style={{ animation: "sparkle-pulse 4.4s ease-in-out 0.8s infinite", transformOrigin: "286px 64px" }}>
          <line x1="286" y1="58" x2="286" y2="70" stroke="rgba(255,255,255,0.6)" strokeWidth="1" strokeLinecap="round" />
          <line x1="280" y1="64" x2="292" y2="64" stroke="rgba(255,255,255,0.6)" strokeWidth="1" strokeLinecap="round" />
        </g>
        <g style={{ animation: "sparkle-pulse 5s ease-in-out 1.4s infinite", transformOrigin: "210px 28px" }}>
          <line x1="210" y1="22" x2="210" y2="34" stroke="rgba(255,255,255,0.55)" strokeWidth="1" strokeLinecap="round" />
          <line x1="204" y1="28" x2="216" y2="28" stroke="rgba(255,255,255,0.55)" strokeWidth="1" strokeLinecap="round" />
        </g>
        <g style={{ animation: "sparkle-pulse 4.8s ease-in-out 0.3s infinite", transformOrigin: "108px 206px" }}>
          <line x1="108" y1="201" x2="108" y2="211" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
          <line x1="103" y1="206" x2="113" y2="206" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
        </g>
        <g style={{ animation: "sparkle-pulse 5.2s ease-in-out 1.1s infinite", transformOrigin: "318px 210px" }}>
          <line x1="318" y1="205" x2="318" y2="215" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
          <line x1="313" y1="210" x2="323" y2="210" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeLinecap="round" />
        </g>

        {/* Flask group */}
        <g>
          {/* Flask outer glass */}
          <path
            d="M190 72 L190 118 L148 214 C140 232 152 248 172 248 L252 248 C272 248 284 232 276 214 L234 118 L234 72"
            fill="url(#flaskGlass)"
            stroke="rgba(255,255,255,0.72)"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Flask rim */}
          <path d="M184 72 L240 72" stroke="rgba(255,255,255,0.82)" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M188 66 L236 66" stroke="rgba(255,255,255,0.35)" strokeWidth="1" strokeLinecap="round" />
          {/* Neck inner lines */}
          <path d="M196 78 L196 120 L160 206" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
          <path d="M228 78 L228 120 L264 206" stroke="rgba(255,255,255,0.12)" strokeWidth="1" />

          {/* Liquid */}
          <g style={{ transformOrigin: "212px 210px", animation: "liquid-breathe 5.5s ease-in-out infinite" }}>
            <path
              d="M163 206 C176 198 194 202 212 198 C230 194 246 200 261 206 L272 224 C276 234 268 242 252 242 L172 242 C156 242 148 234 152 224 Z"
              fill="url(#flaskLiquid)"
            />
            {/* Meniscus */}
            <path
              d="M163 206 C176 198 194 202 212 198 C230 194 246 200 261 206"
              stroke="rgba(190, 242, 233, 0.85)"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <path
              d="M168 210 C182 204 196 206 212 203 C228 200 242 204 256 210"
              stroke="rgba(255,255,255,0.22)"
              strokeWidth="1"
              strokeLinecap="round"
            />
          </g>

          {/* Bubbles inside liquid */}
          <g filter="url(#softGlow)">
            <circle cx="196" cy="226" r="3.5" fill="rgba(255,255,255,0.12)" stroke="rgba(220,252,247,0.75)" strokeWidth="0.9" style={{ animation: "bubble-rise 4.8s ease-in infinite" }} />
            <circle cx="214" cy="232" r="2.6" fill="rgba(255,255,255,0.1)" stroke="rgba(220,252,247,0.7)" strokeWidth="0.8" style={{ animation: "bubble-rise 5.6s ease-in 0.9s infinite" }} />
            <circle cx="232" cy="224" r="4.2" fill="rgba(255,255,255,0.1)" stroke="rgba(220,252,247,0.7)" strokeWidth="0.9" style={{ animation: "bubble-rise 6.2s ease-in 1.8s infinite" }} />
            <circle cx="206" cy="218" r="1.8" fill="rgba(255,255,255,0.1)" stroke="rgba(220,252,247,0.65)" strokeWidth="0.7" style={{ animation: "bubble-rise 4.2s ease-in 1.2s infinite" }} />
            <circle cx="224" cy="236" r="2.1" fill="rgba(255,255,255,0.1)" stroke="rgba(220,252,247,0.65)" strokeWidth="0.7" style={{ animation: "bubble-rise 5.1s ease-in 2.4s infinite" }} />
          </g>

          {/* Bubbles rising above neck */}
          <g>
            <circle cx="205" cy="92" r="2.4" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" style={{ animation: "bubble-rise 5.4s ease-in 0.4s infinite" }} />
            <circle cx="220" cy="84" r="1.8" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.8" style={{ animation: "bubble-rise 6.4s ease-in 1.6s infinite" }} />
            <circle cx="212" cy="72" r="1.3" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.7" style={{ animation: "bubble-rise 7s ease-in 2.8s infinite" }} />
          </g>

          {/* Highlight */}
          <path d="M176 150 L160 196 C156 208 160 220 170 228" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M244 142 L258 186" stroke="rgba(255,255,255,0.12)" strokeWidth="1" strokeLinecap="round" />
        </g>

        {/* Base shadow / ground line */}
        <ellipse cx="212" cy="256" rx="92" ry="6" fill="rgba(0,0,0,0.08)" />
        <path d="M132 256 L292 256" stroke="rgba(255,255,255,0.16)" strokeWidth="1" strokeLinecap="round" />
      </svg>
    </div>
  )
}
