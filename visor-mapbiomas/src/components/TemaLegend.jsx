import React from "react";
import { CAT_ESPECIALES, TEMAS_LEYENDA } from "../config/markerCategories";
import { TALLER_COPY } from "../config/tallerCopy";

/** Leyenda de temas; elegir temas deja en el mapa solo sus comentarios (ninguno elegido = todos). */
export default function TemaLegend({ seleccionados, onToggle, onVerTodos }) {
  const filtrando = seleccionados.size > 0;

  return (
    <div className="tema-legend" aria-label={TALLER_COPY.legendTitle}>
      <h4 className="tema-legend__title">{TALLER_COPY.legendTitle}</h4>
      <ul className="tema-legend__list">
        {TEMAS_LEYENDA.map((t) => {
          const activo = seleccionados.has(t.key);
          return (
            <li key={t.key} className={t.key === CAT_ESPECIALES ? "tema-legend__ancho" : undefined}>
              <button
                type="button"
                className={`tema-legend__item tema-legend__toggle${
                  filtrando && !activo ? " is-dimmed" : ""
                }`}
                style={{ "--tema-color": t.color, "--tema-ring": t.ring }}
                aria-pressed={activo}
                title={activo ? `Quitar ${t.label} del filtro` : `Ver solo ${t.label}`}
                onClick={() => onToggle(t.key)}
              >
                <span className="tema-legend__dot" aria-hidden>
                  {t.emoji}
                </span>
                {t.label}
              </button>
            </li>
          );
        })}
      </ul>
      <div className="tema-legend__footer">
        <p className="tema-legend__hint">{TALLER_COPY.legendHint}</p>
        {filtrando && (
          <button type="button" className="tema-legend__all" onClick={onVerTodos}>
            {TALLER_COPY.legendVerTodos}
          </button>
        )}
      </div>
    </div>
  );
}
