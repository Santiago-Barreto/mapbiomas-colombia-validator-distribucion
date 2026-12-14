/**
 * Puntos colaborativos (independientes del año): no se recargan al mover el slider temporal.
 */

import { useState, useEffect, useCallback } from "react";
import { API_URL } from "../config/api";
import { normalizeSheetRow } from "../utils/sheetRows";

export function usePuntos(enabled = true) {
  const [puntos, setPuntos] = useState([]);
  const [puntosNonce, setPuntosNonce] = useState(0);

  const refetchPuntos = useCallback(() => {
    setPuntosNonce((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    let cancelled = false;

    fetch(`${API_URL}/puntos`)
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setPuntos(Array.isArray(data) ? data.map(normalizeSheetRow).filter(Boolean) : []);
      })
      .catch((err) => console.error("Error obteniendo puntos:", err));

    return () => {
      cancelled = true;
    };
  }, [enabled, puntosNonce]);

  return { puntos, refetchPuntos };
}
