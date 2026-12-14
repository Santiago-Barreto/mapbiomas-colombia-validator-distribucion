import L from "leaflet";

import { CAT_ASPIRATION, CAT_VISITED, temaCategory } from "../../config/markerCategories";

/**
 * Pin didáctico “exploración”: forma amable + ícono de brújula/librito (tonos bosque / tierra).
 */
const visitedSvg = `
  <div class="marker-pin-drop marker-pin-drop--visited">
    <svg width="42" height="52" viewBox="0 0 42 52" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="pinGrad" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" style="stop-color:#34d399"/>
          <stop offset="100%" style="stop-color:#059669"/>
        </linearGradient>
      </defs>
      <path d="M21 2C11.06 2 3 10.06 3 20c0 14 18 30 18 30s18-16 18-30C39 10.06 30.94 2 21 2z" fill="url(#pinGrad)" stroke="#ecfdf5" stroke-width="2"/>
      <circle cx="21" cy="19" r="10" fill="#ecfdf5" opacity="0.95"/>
      <path d="M21 12l2 6 6 1-6 4 2 7-6-4-6 4 2-7-6-4 6-1 2-6z" fill="#047857" stroke="#a7f3d0" stroke-width="0.6"/>
      <circle cx="21" cy="19" r="3" fill="#fbbf24"/>
    </svg>
  </div>
`;

/** Estrella dorada (aspiración), mismo estilo de borde suave que el pin */
const aspirationSvg = `
  <div class="marker-pin-drop marker-pin-drop--aspiration">
    <svg width="44" height="44" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#fef3c7" stroke="#fbbf24" stroke-width="2"/>
      <path d="M22 8l4.5 9.2L36 18l-7.5 7.3L31 38l-9-5.3-9 5.3 2.5-12.7L8 18l9.5-.8L22 8z" fill="#fbbf24" stroke="#d97706" stroke-width="1"/>
      <circle cx="22" cy="21" r="3.5" fill="#fff7ed"/>
    </svg>
  </div>
`;

/** Pin de tema (Agua, Fuego, Degradación, Coberturas): gota de color con emoji. */
function temaPinHtml(tema) {
  return `
    <div class="marker-pin-drop marker-tema" style="--tema-color:${tema.color};--tema-ring:${tema.ring}">
      <span class="marker-tema__emoji" aria-hidden="true">${tema.emoji}</span>
    </div>
  `;
}

const iconCache = new Map();

function buildIcon(clasificacion) {
  const tema = temaCategory(clasificacion);
  if (tema) {
    return new L.DivIcon({
      className: `svg-marker-category marker-tema-wrap ${tema.key}`,
      html: temaPinHtml(tema),
      iconSize: [40, 48],
      iconAnchor: [20, 48],
      tooltipAnchor: [0, -40],
      popupAnchor: [0, -40],
    });
  }

  const isStar = clasificacion === CAT_ASPIRATION;
  const html = isStar ? aspirationSvg : visitedSvg;
  const size = isStar ? [44, 44] : [42, 52];
  const anchor = isStar ? [22, 44] : [21, 52];

  return new L.DivIcon({
    className: `svg-marker-category ${isStar ? CAT_ASPIRATION : CAT_VISITED}`,
    html,
    iconSize: size,
    iconAnchor: anchor,
    tooltipAnchor: [0, -40],
    popupAnchor: [0, -40],
  });
}

/** Instancias reutilizables para evitar que Leaflet re-dibuje el marcador en cada render. */
export function markerIconForCategory(clasificacion) {
  const key = temaCategory(clasificacion)
    ? clasificacion
    : clasificacion === CAT_ASPIRATION
      ? CAT_ASPIRATION
      : CAT_VISITED;
  if (!iconCache.has(key)) {
    iconCache.set(key, buildIcon(key));
  }
  return iconCache.get(key);
}

export function defaultMarkerFallback() {
  return markerIconForCategory(CAT_VISITED);
}
