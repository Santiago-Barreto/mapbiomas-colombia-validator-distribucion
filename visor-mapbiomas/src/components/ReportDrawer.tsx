import { useState, type CSSProperties } from "react";
import { motion } from "framer-motion";
import { API_URL } from "../config/api";
import { LEYENDA_DATA } from "../config/legendData";
import { TEMA_CATEGORIES } from "../config/markerCategories";
import { TALLER_COPY } from "../config/tallerCopy";
import { enqueueOfflineReport, getQueuedCount } from "../services/offlineQueue";
import type { ReportDrawerProps, ReportPayload } from "../types/reportDrawer";

const inputClass = "report-drawer-input";
const textAreaClass = "report-drawer-textarea";

const ANIO_MIN = 1985;
const ANIO_MAX = 2025;
const ANIOS = Array.from({ length: ANIO_MAX - ANIO_MIN + 1 }, (_, i) => ANIO_MAX - i);

type TemaKey = "agua" | "fuego" | "degradacion" | "coberturas";

interface TemaOption {
  readonly key: TemaKey;
  readonly label: string;
  readonly emoji: string;
  readonly color: string;
  readonly ring: string;
}

const TEMAS = TEMA_CATEGORIES as readonly TemaOption[];

const clampAnio = (n: number) => Math.max(ANIO_MIN, Math.min(ANIO_MAX, n));

/** Formulario de comentarios por tema: Agua, Fuego, Degradación o Coberturas, con periodo. */
export default function ReportDrawer({
  clickPos,
  onClose,
  clasesEnPunto,
  cargandoClase,
  collections = [],
  tempYear,
  onReportSaved,
  onQueueChanged,
}: ReportDrawerProps) {
  const [nombre, setNombre] = useState("");
  const [comentario, setComentario] = useState("");
  const [tema, setTema] = useState<TemaKey | "">("");
  const [periodoDesde, setPeriodoDesde] = useState(() => clampAnio(tempYear - 5));
  const [periodoHasta, setPeriodoHasta] = useState(() => clampAnio(tempYear));
  const [enviando, setEnviando] = useState(false);

  if (!clickPos) {
    return null;
  }

  const resolveClassId = (raw: unknown): number | null => {
    if (raw === null || raw === undefined) return null;
    const n = typeof raw === "number" ? raw : parseInt(String(raw), 10);
    return Number.isNaN(n) ? null : n;
  };

  const buscarInfoClase = (raw: unknown) => {
    const id = resolveClassId(raw);
    if (id === null) {
      return { label: "Sin dato", color: "#ccc" };
    }
    return LEYENDA_DATA.find((item) => item.id === id) ?? {
      label: `Clase ${id}`,
      color: "#ccc",
    };
  };

  const handleSave = async () => {
    if (!tema) {
      window.alert(TALLER_COPY.alertSinTema);
      return;
    }
    if (periodoDesde > periodoHasta) {
      window.alert(TALLER_COPY.alertPeriodo);
      return;
    }
    if (!comentario.trim()) {
      window.alert(TALLER_COPY.alertSinComentario);
      return;
    }
    if (!nombre.trim()) {
      window.alert(TALLER_COPY.alertSinNombre);
      return;
    }

    const payload: ReportPayload = {
      lat: clickPos.lat,
      lon: clickPos.lng,
      comentario: comentario.trim(),
      nombre: nombre.trim(),
      clasificacion: tema,
      anio_contexto: tempYear,
      periodo_desde: periodoDesde,
      periodo_hasta: periodoHasta,
    };

    const persistOffline = () => {
      enqueueOfflineReport(payload);
      const n = getQueuedCount();
      onQueueChanged?.(n);
      window.alert(TALLER_COPY.alertOffline);
      onClose();
    };

    setEnviando(true);

    try {
      if (!navigator.onLine) {
        persistOffline();
        return;
      }

      const res = await fetch(`${API_URL}/guardar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onReportSaved?.();
        onClose();
      } else {
        const errData: { detail?: string } = await res.json().catch(() => ({}));
        window.alert(`⚠️ ${errData.detail ?? TALLER_COPY.alertError}`);
      }
    } catch {
      persistOffline();
    } finally {
      setEnviando(false);
    }
  };

  const infoAnios = collections.reduce<Record<number, string>>((acc, col) => {
    const inicio = col.startYear ?? 1985;
    const fin = col.endYear ?? 2024;
    const anioReal = Math.max(inicio, Math.min(tempYear, fin));
    acc[col.id] = `${anioReal} (C${col.id})`;
    return acc;
  }, {});

  return (
    <motion.div
      className="report-drawer report-drawer--themed"
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: "spring", damping: 28, stiffness: 320, mass: 0.85 }}
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-drawer-title"
    >
      <div className="report-drawer-header">
        <h2 id="report-drawer-title">{TALLER_COPY.drawerTitle}</h2>
        <button type="button" className="report-drawer-close" onClick={onClose} aria-label="Cerrar">
          Cerrar
        </button>
      </div>

      <p className="report-drawer-lead">{TALLER_COPY.drawerLead}</p>

      <div className="report-drawer-meta">
        <strong>📍 Coordenadas:</strong> {clickPos.lat.toFixed(5)}, {clickPos.lng.toFixed(5)}
      </div>

      <section className="report-drawer-coverage">
        <h3>🛰️ Cobertura del territorio en {tempYear}</h3>
        {cargandoClase ? (
          <div className="shimmer shimmer-block" aria-hidden />
        ) : (
          clasesEnPunto && (
            <ul className="report-drawer-cover-list">
              {Object.entries(clasesEnPunto)
                .sort(([idA], [idB]) => parseInt(idB, 10) - parseInt(idA, 10))
                .map(([capaId, classId]) => {
                  const info = buscarInfoClase(classId);
                  const etiqueta = infoAnios[Number(capaId)] ?? `Colección ${capaId}`;
                  return (
                    <li key={capaId}>
                      <span className="report-drawer-cover-label">{etiqueta}</span>
                      <span className="report-drawer-cover-value">
                        {info.label}
                        <span
                          className="report-drawer-swatch"
                          style={{ background: info.color }}
                          aria-hidden
                        />
                      </span>
                    </li>
                  );
                })}
            </ul>
          )
        )}
      </section>

      <div className="report-drawer-form">
        <span className="report-drawer-label" id="report-tema-label">
          {TALLER_COPY.temaLabel}
        </span>
        <div className="tema-picker" role="radiogroup" aria-labelledby="report-tema-label">
          {TEMAS.map((t) => {
            const activo = tema === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="radio"
                aria-checked={activo}
                className={`tema-option${activo ? " tema-option--active" : ""}`}
                style={{ "--tema-color": t.color, "--tema-ring": t.ring } as CSSProperties}
                onClick={() => setTema(t.key)}
              >
                <span className="tema-option__emoji" aria-hidden>
                  {t.emoji}
                </span>
                <span className="tema-option__label">{t.label}</span>
              </button>
            );
          })}
        </div>

        <span className="report-drawer-label">{TALLER_COPY.periodoLabel}</span>
        <div className="periodo-row">
          <label className="periodo-field">
            <span>{TALLER_COPY.periodoDesde}</span>
            <select
              className={inputClass}
              value={periodoDesde}
              onChange={(e) => setPeriodoDesde(parseInt(e.target.value, 10))}
            >
              {ANIOS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
          <label className="periodo-field">
            <span>{TALLER_COPY.periodoHasta}</span>
            <select
              className={inputClass}
              value={periodoHasta}
              onChange={(e) => setPeriodoHasta(parseInt(e.target.value, 10))}
            >
              {ANIOS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="report-drawer-label" htmlFor="report-comment">
          {TALLER_COPY.comentarioLabel}
        </label>
        <textarea
          id="report-comment"
          className={textAreaClass}
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
          placeholder={TALLER_COPY.comentarioPlaceholder}
          rows={4}
        />

        <label className="report-drawer-label" htmlFor="report-nombre">
          {TALLER_COPY.nombreLabel}
        </label>
        <input
          id="report-nombre"
          className={inputClass}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          placeholder={TALLER_COPY.nombrePlaceholder}
          autoComplete="name"
        />
      </div>

      <button
        type="button"
        className="report-drawer-submit"
        onClick={handleSave}
        disabled={enviando}
      >
        {enviando ? TALLER_COPY.submitSending : TALLER_COPY.submitIdle}
      </button>
    </motion.div>
  );
}
