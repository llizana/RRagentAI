/**
 * BUBU — Avatar 2 (animado). Personaje en su burbuja de cristal: cabeza redonda,
 * pantalla digital integrada (frente con cerebro → ojos → boca), ojos de anillo
 * y sonrisa glowing cian, auriculares. Vivo: parpadea, piensa, habla, saluda,
 * duerme y trabaja. Reutiliza los @keyframes globales de BUBU.
 *
 * Estados: "idle" | "thinking" | "speaking" | "happy" | "sleeping" | "working".
 */
import { useId, useState, useEffect } from "react";

export default function BubuAvatar2({ state = "idle", size = 84, alive = false }) {
  const uid = useId().replace(/:/g, "");
  const happy = state === "happy";
  const sleeping = state === "sleeping";

  // Mantiene la mano en DOM durante el fade-out para transición suave
  const [handVisible, setHandVisible] = useState(false);
  const [handFading, setHandFading] = useState(false);
  useEffect(() => {
    if (happy) {
      setHandFading(false);
      setHandVisible(true);
    } else if (handVisible) {
      setHandFading(true);
      const t = setTimeout(() => { setHandVisible(false); setHandFading(false); }, 450);
      return () => clearTimeout(t);
    }
  }, [happy]);
  return (
    <div className={`bubu2 bubu2-${state}${alive ? " bubu2-alive" : ""}`} style={{ width: size, height: size }}>
      <div className="bubu2-orb">
        {state === "working" && <div className="bubu-ring" />}
        <div className="bubu2-gloss"><span className="g1" /></div>
        <svg viewBox="0 0 100 100" className="bubu2-svg" aria-hidden="true">
          <defs>
            <radialGradient id={`${uid}b2head`} cx="42%" cy="32%" r="92%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="70%" stopColor="#fbfdff" />
              <stop offset="100%" stopColor="#eaeff7" />
            </radialGradient>
            <radialGradient id={`${uid}b2brainFill`} cx="50%" cy="42%" r="62%">
              <stop offset="0%" stopColor="#3450d6" />
              <stop offset="100%" stopColor="#141a4a" />
            </radialGradient>
            <clipPath id={`${uid}b2brainClip`}>
              <path d="M28 42 C24 35 29 27 36 28 C39 23 48 23 50 27 C52 23 61 23 64 28 C71 27 76 35 72 42 C73 46 68 50 64 47 C60 50 56 47 52 49 C50 50 50 50 48 49 C44 47 40 50 36 47 C32 50 27 46 28 42 Z" />
            </clipPath>
            <linearGradient id={`${uid}b2earDark`} gradientUnits="userSpaceOnUse" x1="14" y1="43" x2="14" y2="59">
              <stop offset="0%" stopColor="#46536a" />
              <stop offset="55%" stopColor="#222b3a" />
              <stop offset="100%" stopColor="#0c1018" />
            </linearGradient>
          </defs>

          <g className="bubu2-figure">
            {/* cabeza redonda */}
            <circle cx="50" cy="51" r="32" fill={`url(#${uid}b2head)`} />
            <ellipse cx="38" cy="31" rx="13" ry="9" fill="#ffffff" opacity="0.5" />

            {/* auriculares: 3 líneas gruesas con puntas redondeadas — negra, blanca, lila */}
            <g className="bubu2-ear" strokeLinecap="round">
              <line x1="14" y1="44" x2="14" y2="58" stroke={`url(#${uid}b2earDark)`} strokeWidth="9" />
              <line x1="14" y1="46.5" x2="14" y2="55.5" stroke="#e7ecf3" strokeWidth="5" />
              <line x1="14" y1="49.5" x2="14" y2="52.5" stroke="#a855f7" strokeWidth="2.2" />
            </g>
            <g className="bubu2-ear" strokeLinecap="round">
              <line x1="86" y1="44" x2="86" y2="58" stroke={`url(#${uid}b2earDark)`} strokeWidth="9" />
              <line x1="86" y1="46.5" x2="86" y2="55.5" stroke="#e7ecf3" strokeWidth="5" />
              <line x1="86" y1="49.5" x2="86" y2="52.5" stroke="#a855f7" strokeWidth="2.2" />
            </g>

            {/* pantalla digital integrada (frente → cara) */}
            <rect x="24" y="23" width="52" height="45" rx="21" fill="#060a12" />

            {/* cerebro de circuito DENTRO de la frente (ancho, unido a los ojos) */}
            <g className="bubu2-brain">
              <path
                d="M28 42 C24 35 29 27 36 28 C39 23 48 23 50 27 C52 23 61 23 64 28 C71 27 76 35 72 42 C73 46 68 50 64 47 C60 50 56 47 52 49 C50 50 50 50 48 49 C44 47 40 50 36 47 C32 50 27 46 28 42 Z"
                fill={`url(#${uid}b2brainFill)`}
              />
              <g clipPath={`url(#${uid}b2brainClip)`}>
                {/* trazas del circuito (árbol simétrico) */}
                <g stroke="#7dd3fc" strokeWidth="0.5" fill="none" opacity="0.85" strokeLinecap="round">
                  <path d="M50 31 L50 48" />
                  <path d="M50 31 L41 27" /><path d="M50 31 L59 27" />
                  <path d="M41 27 L34 31" /><path d="M59 27 L66 31" />
                  <path d="M50 38 L37 35" /><path d="M50 38 L63 35" />
                  <path d="M50 44 L35 44" /><path d="M50 44 L65 44" />
                  <path d="M37 35 L33 40" /><path d="M63 35 L67 40" />
                  <path d="M45 30 L43 34" /><path d="M55 30 L57 34" />
                </g>
                {/* nodos cian */}
                <g fill="#67e8f9">
                  <circle cx="41" cy="27" r="1" /><circle cx="59" cy="27" r="1" />
                  <circle cx="34" cy="31" r="1" /><circle cx="66" cy="31" r="1" />
                  <circle cx="37" cy="35" r="0.9" /><circle cx="63" cy="35" r="0.9" />
                  <circle cx="35" cy="44" r="0.9" /><circle cx="65" cy="44" r="0.9" />
                  <circle cx="33" cy="40" r="0.8" /><circle cx="67" cy="40" r="0.8" />
                  <circle cx="50" cy="48" r="0.9" />
                </g>
                {/* estrellas titilando */}
                <circle className="bubu-spark" cx="43" cy="34" r="1" fill="#ffffff" />
                <circle className="bubu-spark s2" cx="57" cy="34" r="1" fill="#ffffff" />
                <circle className="bubu-spark s3" cx="50" cy="39" r="0.9" fill="#ffffff" />
                {/* nodo central brillante */}
                <circle cx="50" cy="31" r="3" fill="#e879f9" opacity="0.5" />
                <circle cx="50" cy="31" r="1.7" fill="#ffffff" />
              </g>
            </g>

            <g className="bubu2-face">
              {sleeping ? (
                <g stroke="#22d3ee" strokeWidth="2.7" fill="none" strokeLinecap="round">
                  <path d="M35 55 Q40 59 45 55" />
                  <path d="M55 55 Q60 59 65 55" />
                </g>
              ) : happy ? (
                <g stroke="#22d3ee" strokeWidth="2.9" fill="none" strokeLinecap="round">
                  <path d="M35 56 Q40 51 45 56" />
                  <path d="M55 56 Q60 51 65 56" />
                </g>
              ) : (
                <g className="bubu2-eyes">
                  <circle cx="40" cy="54" r="5.4" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
                  <circle cx="60" cy="54" r="5.4" fill="none" stroke="#22d3ee" strokeWidth="2.2" />
                </g>
              )}

              {state === "speaking" ? (
                <ellipse className="bubu2-mouth-open" cx="50" cy="63" rx="3" ry="2.3" fill="#22d3ee" />
              ) : happy ? (
                <path d="M45 63 Q50 68 55 63" fill="none" stroke="#22d3ee" strokeWidth="2.6" strokeLinecap="round" />
              ) : sleeping ? (
                <path d="M45 63 L55 63" fill="none" stroke="#22d3ee" strokeWidth="2.3" strokeLinecap="round" />
              ) : (
                <path d="M45.5 63 Q50 67 54.5 63" fill="none" stroke="#22d3ee" strokeWidth="2.4" strokeLinecap="round" />
              )}
            </g>

            {/* mano que saluda — fade-in/out suave */}
            {handVisible && (
              <g className={`bubu2-hand ${handFading ? "bubu2-hand-out" : ""}`}>
                <path d="M80 63 Q83 59 85 55" fill="none" stroke={`url(#${uid}b2head)`} strokeWidth="7.5" strokeLinecap="round" />
                <ellipse cx="86" cy="52" rx="7" ry="7.5" fill={`url(#${uid}b2head)`} />
              </g>
            )}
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
