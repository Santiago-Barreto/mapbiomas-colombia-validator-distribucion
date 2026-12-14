import React, { useEffect, useRef, useState } from "react";
import { LEYENDA_DATA } from "../config/legendData";

/** Nivel 1 como título de grupo y nivel 2 como clases; "No observado" no tiene subclases. */
const GRUPOS = LEYENDA_DATA.reduce((acc, clase) => {
  if (clase.level === 1) acc.push({ ...clase, clases: [] });
  else acc[acc.length - 1].clases.push(clase);
  return acc;
}, []).map((g) => (g.clases.length ? g : { ...g, clases: [g] }));

export default function CoberturaLegend({ titulo }) {
  const [abierta, setAbierta] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (abierta) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [abierta]);

  return (
    <div ref={ref} className="tema-legend cobertura-legend" aria-label={titulo}>
      <button
        type="button"
        className="cobertura-legend__header"
        aria-expanded={abierta}
        onClick={() => setAbierta((v) => !v)}
      >
        <h4 className="tema-legend__title">{titulo}</h4>
        <span className="cobertura-legend__chevron" aria-hidden>
          {abierta ? "▾" : "▸"}
        </span>
      </button>

      {abierta && (
        <div className="cobertura-legend__body">
          {GRUPOS.map((grupo) => (
            <div key={grupo.id} className="cobertura-legend__grupo">
              <span className="cobertura-legend__grupo-titulo">{grupo.label}</span>
              <ul className="cobertura-legend__list">
                {grupo.clases.map((c) => (
                  <li key={c.id} className="tema-legend__item">
                    <span
                      className="degradacion-legend__swatch"
                      style={{ background: c.color }}
                      aria-hidden
                    />
                    {c.label}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
