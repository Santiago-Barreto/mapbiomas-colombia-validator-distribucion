import React from "react";

export default function CapaLegend({ titulo, clases }) {
  return (
    <div className="tema-legend" aria-label={titulo}>
      <h4 className="tema-legend__title">{titulo}</h4>
      <ul className="tema-legend__list degradacion-legend__list">
        {clases.map((c) => (
          <li key={c.label} className="tema-legend__item">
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
  );
}
