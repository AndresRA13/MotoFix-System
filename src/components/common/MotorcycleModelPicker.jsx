import React, { useState, useMemo, useRef, useEffect } from 'react';
import { MOTORCYCLE_CATALOG } from '../../utils/motorcycleCatalog';

/**
 * Buscador y selector de marca, modelo y cilindraje de motocicletas.
 * Muestra todas las opciones del catálogo + motos registradas y permite escribir cualquier modelo nuevo.
 */
export default function MotorcycleModelPicker({
  value = '',
  vehicles = [],
  onSelect,
  onChangeText,
  placeholder = 'Buscar o escribir moto (ej: FZ 250, Pulsar, NMAX)...',
  required = false
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Combina catálogo base + modelos registrados en el taller sin duplicados
  const allOptions = useMemo(() => {
    const map = new Map();
    for (const item of MOTORCYCLE_CATALOG) {
      const key = `${item.brand.toLowerCase()}::${item.model.toLowerCase()}`;
      map.set(key, item);
    }
    for (const v of vehicles || []) {
      if (!v) continue;
      const brand = String(v.brand || '').trim();
      const model = String(v.model || '').trim();
      if (!brand && !model) continue;
      const key = `${brand.toLowerCase()}::${model.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, {
          brand: brand || 'Otra',
          model: model || brand,
          cylinder: v.cylinder || '',
          category: 'Registrada en taller'
        });
      }
    }
    return Array.from(map.values());
  }, [vehicles]);

  const filtered = useMemo(() => {
    const tokens = String(value || '')
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .filter(Boolean);

    if (tokens.length === 0) return allOptions;

    return allOptions.filter((m) => {
      const haystack = `${m.brand} ${m.model} ${m.cylinder} ${m.category}`.toLowerCase();
      return tokens.every((t) => haystack.includes(t));
    });
  }, [allOptions, value]);

  const handleChoose = (item) => {
    setOpen(false);
    onSelect?.(item);
  };

  return (
    <div className="relative" ref={containerRef}>
      <div className="relative">
        <input
          type="text"
          className="w-full bg-white/[0.03] border border-dark-border rounded-lg pl-3 pr-14 py-2 text-gray-100 text-sm focus:outline-none focus:border-brand-500 placeholder:text-gray-500"
          placeholder={placeholder}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChangeText?.(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
            } else if (e.key === 'Enter' && open) {
              e.preventDefault();
              setOpen(false);
            }
          }}
          autoComplete="off"
          required={required}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
          {value && (
            <button
              type="button"
              onClick={() => {
                onChangeText?.('');
                setOpen(true);
              }}
              className="text-gray-500 hover:text-white p-1 cursor-pointer text-xs"
              title="Limpiar"
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="text-gray-400 hover:text-brand-400 p-1 cursor-pointer text-xs"
            title="Ver listado de motos"
          >
            <i className={`fa-solid fa-chevron-down transition-transform ${open ? 'rotate-180 text-brand-400' : ''}`}></i>
          </button>
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 bg-dark-card border border-dark-border rounded-xl shadow-2xl z-[1200] overflow-hidden">
          <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.04]">
            {filtered.length === 0 ? (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full p-3 text-left text-xs text-gray-300 hover:bg-white/[0.03] cursor-pointer flex items-center justify-between gap-2"
              >
                <span className="truncate">
                  Se usará como modelo personalizado: <strong className="text-brand-400">"{value}"</strong>
                </span>
                <span className="text-[10px] text-gray-500 shrink-0">Enter</span>
              </button>
            ) : (
              filtered.map((item, idx) => (
                <button
                  key={`${item.brand}-${item.model}-${idx}`}
                  type="button"
                  onClick={() => handleChoose(item)}
                  className="w-full px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-brand-500/10 transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-black text-brand-400 shrink-0">{item.brand}</span>
                      <span className="text-xs font-semibold text-white truncate">{item.model}</span>
                    </div>
                    <span className="text-[10px] text-gray-500">{item.category}</span>
                  </div>
                  {item.cylinder && (
                    <span className="text-[10px] font-mono font-bold bg-white/5 border border-dark-border text-gray-300 px-1.5 py-0.5 rounded shrink-0">
                      {item.cylinder}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
