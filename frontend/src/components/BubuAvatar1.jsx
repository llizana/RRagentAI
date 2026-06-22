/**
 * BUBU — Avatar 1 (diseño preservado).
 * Cabeza blanca con pantalla digital oscura (ojos de anillo y sonrisa glowing
 * cian), auriculares con centro magenta, cerebro tecnológico y cúpula de cristal.
 *
 * Estados: "idle" | "thinking" | "speaking" | "happy" | "sleeping" | "working".
 */
export default function BubuAvatar1({ state = "idle", size = 84, alive = false }) {
  const happy = state === "happy";
  const sleeping = state === "sleeping";
  return (
    <div className={`bubu bubu-${state}${alive ? " bubu-alive" : ""}`} style={{ width: size, height: size }}>
      <div className="bubu-bubble">
        {state === "working" && <div className="bubu-ring" />}
        <svg viewBox="0 0 100 100" className="bubu-svg" aria-hidden="true">
          <defs>
            <radialGradient id="bubuHead" cx="38%" cy="28%" r="78%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="58%" stopColor="#dbe3ec" />
              <stop offset="100%" stopColor="#8794a8" />
            </radialGradient>
            <linearGradient id="bubuBrain" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#3b82f6" />
              <stop offset="55%" stopColor="#6d28d9" />
              <stop offset="100%" stopColor="#a21caf" />
            </linearGradient>
          </defs>

          <g className="bubu-figure">
            <g className="bubu-neck">
              <rect x="46.5" y="80" width="7" height="6" fill="#8794a8" />
              <ellipse cx="50" cy="87" rx="7" ry="2.3" fill="#dbe3ec" />
              <ellipse cx="50" cy="90.5" rx="7" ry="2.3" fill="#8794a8" />
              <ellipse cx="50" cy="94" rx="7" ry="2.3" fill="#dbe3ec" />
            </g>

            {happy && (
              <g className="bubu-hand">
                <path d="M73 62 Q82 58 86 51" fill="none" stroke="url(#bubuHead)" strokeWidth="5" strokeLinecap="round" />
                <ellipse cx="87" cy="49" rx="6" ry="6.5" fill="url(#bubuHead)" />
              </g>
            )}

            <ellipse cx="50" cy="52" rx="31" ry="31" fill="url(#bubuHead)" />
            <ellipse cx="40" cy="35" rx="13" ry="9" fill="#ffffff" opacity="0.55" />

            <g className="bubu-ear">
              <circle cx="17" cy="54" r="9" fill="#1b2230" />
              <circle cx="17" cy="54" r="6" fill="none" stroke="#4b5563" strokeWidth="1.4" />
              <circle cx="17" cy="54" r="2.2" fill="#e879f9" />
            </g>
            <g className="bubu-ear">
              <circle cx="83" cy="54" r="9" fill="#1b2230" />
              <circle cx="83" cy="54" r="6" fill="none" stroke="#4b5563" strokeWidth="1.4" />
              <circle cx="83" cy="54" r="2.2" fill="#e879f9" />
            </g>

            <g className="bubu-brain">
              <path
                d="M37 30 C34 24 40 20 44 22 C46 18 53 18 56 22 C61 20 67 24 64 29 C68 30 68 35 63 36 C58 39 42 39 37 36 C32 35 33 31 37 30 Z"
                fill="url(#bubuBrain)"
              />
              <path d="M50 21 L50 38" stroke="#bfdbfe" strokeWidth="0.6" opacity="0.6" />
              <path d="M42 27 Q46 30 45 35" stroke="#bfdbfe" strokeWidth="0.5" fill="none" opacity="0.5" />
              <path d="M58 27 Q54 30 55 35" stroke="#bfdbfe" strokeWidth="0.5" fill="none" opacity="0.5" />
              <circle className="bubu-spark" cx="44" cy="28" r="1.1" fill="#ffffff" />
              <circle className="bubu-spark s2" cx="57" cy="27" r="1.1" fill="#ffffff" />
              <circle className="bubu-spark s3" cx="50" cy="33" r="1" fill="#ffffff" />
              <circle cx="40" cy="32" r="0.8" fill="#c4b5fd" />
              <circle cx="61" cy="32" r="0.8" fill="#c4b5fd" />
            </g>

            <rect x="27" y="39" width="46" height="34" rx="16" fill="#070b14" />
            <path d="M33 45 Q50 41 67 45" stroke="#1e3a8a" strokeWidth="2.6" fill="none" opacity="0.5" strokeLinecap="round" />

            <g className="bubu-face">
              {sleeping ? (
                <g stroke="#22d3ee" strokeWidth="2.6" fill="none" strokeLinecap="round">
                  <path d="M35 54 Q40 58 45 54" />
                  <path d="M55 54 Q60 58 65 54" />
                </g>
              ) : happy ? (
                <g stroke="#22d3ee" strokeWidth="2.8" fill="none" strokeLinecap="round">
                  <path d="M35 55 Q40 50 45 55" />
                  <path d="M55 55 Q60 50 65 55" />
                </g>
              ) : (
                <g className="bubu-eyes">
                  <circle cx="40" cy="53" r="5.3" fill="none" stroke="#22d3ee" strokeWidth="3.1" />
                  <circle cx="60" cy="53" r="5.3" fill="none" stroke="#22d3ee" strokeWidth="3.1" />
                </g>
              )}

              {state === "speaking" ? (
                <ellipse className="bubu-mouth-open" cx="50" cy="64" rx="3.6" ry="2.8" fill="#22d3ee" />
              ) : happy ? (
                <path d="M40 62 Q50 71 60 62" fill="none" stroke="#22d3ee" strokeWidth="2.8" strokeLinecap="round" />
              ) : sleeping ? (
                <path d="M44 63 Q50 67 56 63" fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" />
              ) : (
                <path d="M42 62 Q50 69 58 62" fill="none" stroke="#22d3ee" strokeWidth="2.6" strokeLinecap="round" />
              )}
            </g>
          </g>
        </svg>

        {state === "thinking" && (
          <div className="bubu-dots"><span /><span /><span /></div>
        )}
        {sleeping && (
          <div className="bubu-zzz"><span>z</span><span>z</span><span>z</span></div>
        )}
        {happy && (
          <div className="bubu-sparkles"><span>✦</span><span>✦</span><span>✦</span></div>
        )}
      </div>
    </div>
  );
}
