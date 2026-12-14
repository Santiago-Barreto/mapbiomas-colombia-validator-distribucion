import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { Marker, Tooltip, Popup, useMap } from "react-leaflet";

import { markerIconForCategory } from "./markers/markerIcons";
import { temaCategory } from "../config/markerCategories";

const COORD_FMT = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

/** Aprox. lo que cabe en 7 líneas de la vista previa (~440 px). */
const COMENTARIO_PREVIEW_CHARS = 400;

const popupWidth = () =>
  typeof window === "undefined" ? 480 : Math.max(240, Math.min(540, window.innerWidth - 48));

function formatPeriodo(punto) {
  const { periodoDesde, periodoHasta } = punto;
  if (periodoDesde && periodoHasta) {
    return periodoDesde === periodoHasta ? periodoDesde : `${periodoDesde}–${periodoHasta}`;
  }
  return periodoDesde || periodoHasta || "";
}

function MarkerMeta({ punto }) {
  const tema = temaCategory(punto.clasificacion);
  const periodo = formatPeriodo(punto);
  if (!tema && !periodo) return null;
  return (
    <span className="tooltip-meta">
      {tema && (
        <span className="tooltip-tema" style={{ color: tema.color }}>
          {tema.emoji} {tema.label}
        </span>
      )}
      {periodo && <span className="tooltip-periodo">📅 {periodo}</span>}
    </span>
  );
}

/** Comentario recortado a unas líneas; "Leer más" lo despliega solo si de verdad no cabe. */
function ComentarioExpandible({ texto }) {
  const ref = useRef(null);
  const [expandido, setExpandido] = useState(false);
  const [recortado, setRecortado] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el && !expandido) setRecortado(el.scrollHeight > el.clientHeight + 1);
  }, [texto, expandido]);

  return (
    <>
      <span
        ref={ref}
        className={`tooltip-comment comentario-texto${expandido ? " is-expandido" : " is-recortado"}`}
      >
        &ldquo;{texto || "—"}&rdquo;
      </span>
      {(recortado || expandido) && (
        <button
          type="button"
          className="comentario-leer-mas"
          aria-expanded={expandido}
          onClick={(e) => {
            e.stopPropagation();
            setExpandido((v) => !v);
          }}
        >
          {expandido ? "Leer menos" : "Leer más"}
        </button>
      )}
    </>
  );
}

function MarkerPopupContent({ punto }) {
  const coordStr = `${COORD_FMT.format(punto.lat)}, ${COORD_FMT.format(punto.lng)}`;

  const handleCopy = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(coordStr);
    } catch {
      window.prompt("Copia manualmente las coordenadas:", coordStr);
    }
  };

  return (
    <div className="custom-popup-content">
      <span className="tooltip-title">{punto.nombre || "Sin nombre"}</span>
      <MarkerMeta punto={punto} />
      <ComentarioExpandible texto={punto.comment} />
      <span className="tooltip-coords" style={{ display: "block", margin: "8px 0" }}>
        {coordStr}
      </span>
      <button type="button" className="marker-copy-btn" onClick={handleCopy}>
        Copiar coordenadas
      </button>
    </div>
  );
}

function puntoVisualEquals(a, b) {
  return (
    a.id === b.id &&
    a.lat === b.lat &&
    a.lng === b.lng &&
    a.nombre === b.nombre &&
    a.comment === b.comment &&
    a.clasificacion === b.clasificacion &&
    a.periodoDesde === b.periodoDesde &&
    a.periodoHasta === b.periodoHasta
  );
}

const CollaborativeMapMarker = React.memo(
  function CollaborativeMapMarker({ punto }) {
    const map = useMap();

    const onMarkerClick = useCallback(
      () => {
        const zoom = Math.max(map.getZoom(), 15);
        // Pin abajo: la ventana del comentario se abre hacia arriba.
        const centro = map
          .project([punto.lat, punto.lng], zoom)
          .subtract([0, map.getSize().y * 0.3]);
        map.flyTo(map.unproject(centro, zoom), zoom, {
          duration: 0.85,
          easeLinearity: 0.28,
        });
      },
      [map, punto.lat, punto.lng],
    );

    const icon = markerIconForCategory(punto.clasificacion);

    return (
      <Marker
        position={[punto.lat, punto.lng]}
        icon={icon}
        eventHandlers={{ click: onMarkerClick }}
      >
        <Tooltip
          direction="top"
          offset={[0, -44]}
          opacity={1}
          sticky={false}
          className="collaboration-tooltip-wrap collaboration-tooltip--hoverable"
        >
          <div className="custom-tooltip-content">
            <span className="tooltip-title">{punto.nombre || "Sin nombre"}</span>
            <MarkerMeta punto={punto} />
            <span className="tooltip-comment tooltip-comment--preview">
              &ldquo;{punto.comment || "—"}&rdquo;
            </span>
            {(punto.comment?.length ?? 0) > COMENTARIO_PREVIEW_CHARS && (
              <span className="tooltip-leer-mas">Clic para leer más</span>
            )}
          </div>
        </Tooltip>

        <Popup minWidth={popupWidth()} maxWidth={popupWidth()}>
          <MarkerPopupContent punto={punto} />
        </Popup>
      </Marker>
    );
  },
  (prev, next) => puntoVisualEquals(prev.punto, next.punto),
);

export default CollaborativeMapMarker;
