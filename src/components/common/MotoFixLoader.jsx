import React from 'react';

/**
 * MotoFixLoader - Loader animado de superbike de alto cilindraje rodando sobre pista.
 */
export default function MotoFixLoader({
  message = 'Sincronizando NexStore...',
  subMessage = 'Calentando motores y cargando datos en tiempo real'
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-dark-bg select-none overflow-hidden">
      {/* Glow ambiental */}
      <div className="absolute w-96 h-96 bg-brand-500/10 rounded-full blur-[110px] pointer-events-none animate-pulse"></div>

      <div className="relative z-10 flex flex-col items-center max-w-sm w-full px-6 text-center">
        {/* Escenario de pista y superbike de alto cilindraje andando */}
        <div className="relative w-72 h-36 mb-3 flex items-end justify-center overflow-hidden">
          {/* Estelas de viento / velocidad */}
          <div className="absolute left-3 top-8 w-12 h-0.5 rounded-full bg-gradient-to-r from-transparent to-[#ed1c2b]/85 animate-[windStreak_0.55s_linear_infinite]"></div>
          <div className="absolute left-0 top-14 w-16 h-0.5 rounded-full bg-gradient-to-r from-transparent to-brand-400/65 animate-[windStreak_0.7s_linear_infinite_0.15s]"></div>
          <div className="absolute left-5 top-20 w-10 h-0.5 rounded-full bg-gradient-to-r from-transparent to-gray-400/50 animate-[windStreak_0.5s_linear_infinite_0.3s]"></div>

          {/* Superbike 1000cc SVG animada */}
          <div className="relative z-10 mb-2.5 animate-[motoBounce_0.34s_ease-in-out_infinite]">
            <svg
              viewBox="0 0 220 115"
              className="w-52 h-28 drop-shadow-[0_8px_18px_rgba(237,28,43,0.35)]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="sbHeadlightGlow" x1="176" y1="45" x2="220" y2="45" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#fff1f2" stopOpacity="0.9" />
                  <stop offset="0.35" stopColor="#ff4d5a" stopOpacity="0.65" />
                  <stop offset="1" stopColor="#ff4d5a" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="sbTankGrad" x1="88" y1="28" x2="134" y2="54" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#ff3342" />
                  <stop offset="0.55" stopColor="#ed1c2b" />
                  <stop offset="1" stopColor="#991b1b" />
                </linearGradient>
                <linearGradient id="sbExhaustTi" x1="138" y1="62" x2="72" y2="85" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#f59e0b" />
                  <stop offset="0.45" stopColor="#cbd5e1" />
                  <stop offset="1" stopColor="#64748b" />
                </linearGradient>
              </defs>

              {/* Haz de luz LED delantero */}
              <polygon points="176,43 220,30 220,60 175,48" fill="url(#sbHeadlightGlow)" opacity="0.8" />

              {/* Rueda trasera ancha Slick Racing */}
              <g style={{ transformOrigin: '46px 82px', animation: 'wheelSpin 0.36s linear infinite' }}>
                <circle cx="46" cy="82" r="22" stroke="#111827" strokeWidth="8.5" />
                <circle cx="46" cy="82" r="24" stroke="#475569" strokeWidth="1" opacity="0.7" />
                <circle cx="46" cy="82" r="16.5" stroke="#ed1c2b" strokeWidth="1.8" strokeDasharray="11 5" />
                <circle cx="46" cy="82" r="15" stroke="#334155" strokeWidth="1.5" />
                {/* 5 radios en Y */}
                <path d="M46 82 L46 67 M46 82 L60 77 M46 82 L55 94 M46 82 L37 94 M46 82 L32 77" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="46" cy="82" r="5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.5" />
              </g>

              {/* Rueda delantera Racing */}
              <g style={{ transformOrigin: '170px 83px', animation: 'wheelSpin 0.36s linear infinite' }}>
                <circle cx="170" cy="83" r="21" stroke="#111827" strokeWidth="8" />
                <circle cx="170" cy="83" r="23" stroke="#475569" strokeWidth="1" opacity="0.7" />
                <circle cx="170" cy="83" r="15.5" stroke="#ed1c2b" strokeWidth="1.8" strokeDasharray="10 5" />
                <circle cx="170" cy="83" r="14" stroke="#334155" strokeWidth="1.5" />
                <path d="M170 83 L170 69 M170 83 L183 78 M170 83 L178 94 M170 83 L162 94 M170 83 L157 78" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="170" cy="83" r="4.5" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.5" />
              </g>

              {/* Disco de freno trasero + corona */}
              <circle cx="46" cy="82" r="9.5" stroke="#cbd5e1" strokeWidth="1.8" strokeDasharray="3 2" opacity="0.75" />

              {/* Disco de freno delantero doble flotante 320mm */}
              <circle cx="170" cy="83" r="12.5" stroke="#cbd5e1" strokeWidth="2.2" strokeDasharray="4 2" opacity="0.85" />

              {/* Colectores 4-en-1 de titanio */}
              <path
                d="M134 55 C140 69 138 83 124 87 L94 87 L70 81"
                stroke="url(#sbExhaustTi)"
                strokeWidth="4.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M128 57 C134 70 132 81 120 84"
                stroke="#d97706"
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.7"
              />

              {/* Bloque motor tetra-cilíndrico y cárter */}
              <path d="M84 52 L126 50 L135 72 L120 84 L94 84 L84 70 Z" fill="#1e293b" stroke="#475569" strokeWidth="1.3" />
              <circle cx="105" cy="72" r="7.5" fill="#0f172a" stroke="#64748b" strokeWidth="1.5" />
              <circle cx="119" cy="67" r="4.5" fill="#334155" stroke="#94a3b8" strokeWidth="1" />

              {/* Basculante trasero robusto de aluminio */}
              <path d="M46 82 L95 69 L97 75 L50 84 Z" fill="#64748b" stroke="#94a3b8" strokeWidth="1.2" strokeLinejoin="round" />

              {/* Monoamortiguador trasero */}
              <line x1="76" y1="53" x2="86" y2="69" stroke="#ed1c2b" strokeWidth="4.2" strokeLinecap="round" />
              <line x1="76" y1="53" x2="86" y2="69" stroke="#f8fafc" strokeWidth="1.5" strokeDasharray="2 2" />

              {/* Escape deportivo elevado tipo MotoGP (fibra de carbono + punta titanio) */}
              <path d="M72 82 L36 60 L43 54 L76 75 Z" fill="#0f172a" stroke="#475569" strokeWidth="1.3" strokeLinejoin="round" />
              <path d="M36 60 L33 56 L40 52 L43 54 Z" fill="#cbd5e1" />

              {/* Subchasis multitubular */}
              <path d="M52 43 L92 54 L72 64" stroke="#cbd5e1" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
              {/* Chasis perimetral Twin-Spar aluminio */}
              <path d="M92 67 L133 38 L138 43 L98 72 Z" fill="#94a3b8" stroke="#cbd5e1" strokeWidth="1" />

              {/* Horquilla invertida dorada (USD Forks) */}
              <line x1="138" y1="30" x2="155" y2="61" stroke="#eab308" strokeWidth="5.5" strokeLinecap="round" />
              <line x1="155" y1="61" x2="170" y2="83" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
              {/* Pinza radial Brembo roja */}
              <path d="M156 76 L163 72 L166 80 L158 83 Z" fill="#ed1c2b" />

              {/* Guardabarros delantero carbono */}
              <path d="M148 63 Q170 53 189 64 L183 67 Q168 59 152 68 Z" fill="#0f172a" stroke="#334155" strokeWidth="1" />

              {/* Semimanillar clip-on deportivo */}
              <path d="M130 32 L141 33" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />

              {/* Colín trasero afilado de superbike */}
              <path d="M14 33 L54 41 L78 48 L67 54 L31 44 Z" fill="#ed1c2b" />
              <path d="M15 34 L26 37" stroke="#fda4af" strokeWidth="2.4" strokeLinecap="round" />

              {/* Asiento racing */}
              <path d="M53 41 Q71 48 86 45 L84 52 L51 46 Z" fill="#0f172a" />

              {/* Tanque musculoso 1000cc */}
              <path d="M83 47 Q96 27 128 29 L138 38 L122 51 L86 52 Z" fill="url(#sbTankGrad)" />
              <path d="M90 45 Q102 41 114 44 L110 50 L89 50 Z" fill="#0f172a" opacity="0.65" />

              {/* Carenado frontal tiburón + lateral aerodinámico + quilla */}
              <path
                d="M124 35 L154 33 L183 44 L177 51 L147 58 L131 79 L101 85 L95 75 L113 52 Z"
                fill="#ed1c2b"
              />
              {/* Branquias de refrigeración y toma ram-air en carbono */}
              <path d="M126 53 L145 48 L141 57 L122 62 Z" fill="#0f172a" />
              <path d="M97 77 L131 76 L127 86 L96 86 Z" fill="#0f172a" />
              {/* Alerón aerodinámico lateral (Winglet MotoGP) */}
              <path d="M152 44 L169 47 L162 52 L147 48 Z" fill="#0f172a" stroke="#ed1c2b" strokeWidth="0.9" />

              {/* Cúpula ahumada racing */}
              <path d="M134 29 Q153 16 168 35 L153 35 Z" fill="#0f172a" stroke="#64748b" strokeWidth="1" />

              {/* Faro LED agresivo DRL */}
              <path d="M164 41 L179 44 L176 47 L162 44 Z" fill="#ffffff" />
            </svg>
          </div>

          {/* Carretera / asfalto con líneas moviéndose */}
          <div className="absolute bottom-2 left-0 right-0 h-1 bg-dark-border rounded-full overflow-hidden"></div>
          <div className="absolute bottom-2 left-0 w-[200%] flex gap-5 animate-[roadDash_0.28s_linear_infinite]">
            {Array.from({ length: 12 }).map((_, i) => (
              <span key={i} className="w-8 h-1 rounded-full bg-[#ed1c2b]/85 shrink-0"></span>
            ))}
          </div>
        </div>

        {/* Badge NexStore */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ed1c2b]/10 border border-[#ed1c2b]/25 mb-2.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ed1c2b] animate-ping"></span>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#ed1c2b]">
            NEXSTORE
          </span>
        </div>

        {/* Mensaje */}
        <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
          {message}
        </h2>
        <p className="text-xs text-gray-400 mt-1 max-w-xs leading-relaxed">
          {subMessage}
        </p>
      </div>
    </div>
  );
}
