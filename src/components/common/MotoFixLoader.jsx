import React from 'react';

/**
 * MotoFixLoader - Loader premium temático de motocicletas y taller mecánico.
 * Cuenta con silueta de motocicleta animada, efecto de aceleración en pista de neón ámbar,
 * tacómetro / engranaje giratorio con resplandor cyberpunk y barra de progreso de bucle suave.
 */
export default function MotoFixLoader({
  message = 'Sincronizando NexStore...',
  subMessage = 'Calentando motores y cargando datos en tiempo real'
}) {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-dark-bg select-none overflow-hidden">
      {/* Background ambient neon glows */}
      <div className="absolute w-96 h-96 bg-brand-500/10 rounded-full blur-[110px] pointer-events-none animate-pulse"></div>
      <div className="absolute -bottom-24 w-72 h-72 bg-brand-600/10 rounded-full blur-[90px] pointer-events-none"></div>

      {/* Grid line pattern overlay */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, #ed1c2b 1px, transparent 0)',
          backgroundSize: '24px 24px'
        }}
      ></div>

      <div className="relative z-10 flex flex-col items-center max-w-sm px-6 text-center">
        {/* Moto & Gear Stage */}
        <div className="relative w-28 h-28 mb-6 flex items-center justify-center">
          {/* Outer rotating mechanical sprocket / brake disc */}
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-brand-500/30 animate-[spin_6s_linear_infinite]"></div>

          {/* Glowing neon ring pulse */}
          <div className="absolute inset-1.5 rounded-full border border-brand-500/40 shadow-[0_0_25px_rgba(237,28,43,0.35)] animate-[ping_2.5s_cubic-bezier(0,0,0.2,1)_infinite]"></div>

          {/* Central dark metallic hub */}
          <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-dark-card to-dark-bg border border-[#ed1c2b]/40 shadow-inner flex items-center justify-center p-4">
            <img
              src="/assets/img/next-store.svg"
              alt="NexStore"
              className="w-full h-full object-contain animate-[bounce_0.8s_ease-in-out_infinite]"
            />

            {/* Spark plug / speed trail */}
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#ed1c2b]/20 border border-[#ed1c2b]/50 flex items-center justify-center text-[10px] text-[#ed1c2b] font-black animate-spin">
              <i className="fa-solid fa-gear"></i>
            </span>
          </div>
        </div>

        {/* Speed Track / Asphalt Stripes Effect */}
        <div className="relative w-44 h-1.5 bg-white/[0.04] rounded-full overflow-hidden border border-white/5 mb-5 shadow-inner">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-[#ed1c2b] to-transparent w-1/2 rounded-full animate-[shimmer_1.2s_infinite]"></div>
        </div>

        {/* Brand Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ed1c2b]/10 border border-[#ed1c2b]/25 mb-2.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ed1c2b] animate-ping"></span>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#ed1c2b]">
            NEXSTORE
          </span>
        </div>

        {/* Main message */}
        <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
          {message}
        </h2>

        {/* Subtitle / RPM status */}
        <p className="text-xs text-gray-400 mt-1 max-w-xs leading-relaxed">
          {subMessage}
        </p>
      </div>
    </div>
  );
}

