/**
 * GAIA Validación — edición Comentarios: observaciones por tema (Agua, Fuego, Degradación, Coberturas).
 */

import React, { useEffect, useMemo, useState } from "react";
import MapView from "./components/MapView";
import LayersPanel from "./components/LayersPanel";
import ReportDrawer from "./components/ReportDrawer";
import TemaLegend from "./components/TemaLegend";
import CapaLegend from "./components/CapaLegend";
import CoberturaLegend from "./components/CoberturaLegend";
import { LEYENDA_DEGRADACION, LEYENDA_FUEGO } from "./config/capaLeyendas";
import { usePuntos } from "./hooks/usePuntos";
import { useDebounce } from "./hooks/useDebounce";
import { flushOfflineReportQueue, getQueuedCount } from "./services/offlineQueue";
import { API_URL } from "./config/api";
import { TALLER_COPY } from "./config/tallerCopy";
import "./App.css";
import "leaflet/dist/leaflet.css";

export default function App() {
  const [activeBasemap, setActiveBasemap] = useState("satelite");
  const [collections, setCollections] = useState([]);
  const [loadingConfig, setLoadingConfig] = useState(true);

  const [layersState, setLayersState] = useState({
    landsat: false,
    degradacion: false,
    fuego: false,
  });
  const [opacities, setOpacities] = useState({ landsat: 1.0, degradacion: 0.85, fuego: 0.9 });

  const [tempYear, setTempYear] = useState(2024);
  const debouncedYear = useDebounce(tempYear, 500);

  const [clickPos, setClickPos] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [clasesEnPunto, setClasesEnPunto] = useState(null);
  const [cargandoClase, setCargandoClase] = useState(false);

  const [queuedOfflineCount, setQueuedOfflineCount] = useState(() => getQueuedCount());

  const { puntos, refetchPuntos } = usePuntos(collections.length > 0);

  const [temasSeleccionados, setTemasSeleccionados] = useState(() => new Set());
  const toggleTema = (key) =>
    setTemasSeleccionados((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  const puntosVisibles = useMemo(
    () =>
      temasSeleccionados.size === 0
        ? puntos
        : puntos.filter((p) => temasSeleccionados.has(p.clasificacion)),
    [puntos, temasSeleccionados],
  );

  useEffect(() => {
    fetch(`${API_URL}/configuracion`)
      .then((res) => res.json())
      .then((data) => {
        setCollections(data);
        const initialVisibility = { landsat: false, degradacion: false, fuego: false };
        const initialOpacities = { landsat: 1.0, degradacion: 0.85, fuego: 0.9 };
        data.forEach((col) => {
          initialVisibility[col.id] = col.defaultShow;
          initialOpacities[col.id] = 1.0;
        });
        setLayersState(initialVisibility);
        setOpacities(initialOpacities);
        if (data.length > 0) setTempYear(Math.max(...data.map((col) => col.endYear ?? 2024)));
        setLoadingConfig(false);
      })
      .catch((err) => console.error("Error cargando configuración:", err));
  }, []);

  useEffect(() => {
    if (!navigator.onLine) return undefined;
    let cancelled = false;
    flushOfflineReportQueue().then((sent) => {
      if (cancelled) return;
      setQueuedOfflineCount(getQueuedCount());
      if (sent > 0) refetchPuntos();
    });
    return () => {
      cancelled = true;
    };
  }, [refetchPuntos]);

  useEffect(() => {
    const onOnline = () => {
      flushOfflineReportQueue().then((sent) => {
        setQueuedOfflineCount(getQueuedCount());
        if (sent > 0) refetchPuntos();
      });
    };
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, [refetchPuntos]);

  const toggleLayer = (key) => setLayersState((p) => ({ ...p, [key]: !p[key] }));
  const changeOpacity = (key, val) =>
    setOpacities((p) => ({
      ...p,
      [key]: parseFloat(val),
    }));

  const handleMapClick = async (latlng) => {
    setClickPos(latlng);
    setDrawerOpen(true);
    setCargandoClase(true);

    try {
      const res = await fetch(
        `${API_URL}/identificar-clase?lat=${latlng.lat}&lon=${latlng.lng}&year=${debouncedYear}`,
      );
      const data = await res.json();
      setClasesEnPunto(data);
    } catch (err) {
      console.error("Error identificando clase:", err);
    } finally {
      setCargandoClase(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="app-boot">
        <div className="boot-content">
          <h1>{TALLER_COPY.bootTitle}</h1>
          <p>{TALLER_COPY.bootSubtitle}</p>

          <div className="loader" />
        </div>
      </div>
    );
  }

  const coleccionVisible = collections.find((col) => layersState[col.id]);

  const layersConfig = [
    ...collections.map((col) => ({
      key: col.id,
      label: col.label,
      state: layersState[col.id],
      setter: () => toggleLayer(col.id),
    })),
    {
      key: "degradacion",
      label: "Degradación C1 (beta) 🍂",
      state: layersState.degradacion,
      setter: () => toggleLayer("degradacion"),
    },
    {
      key: "fuego",
      label: "Fuego C1 (2000–2025) 🔥",
      state: layersState.fuego,
      setter: () => toggleLayer("fuego"),
    },
    {
      key: "landsat",
      label: "Landsat mosaico 🛰️",
      state: layersState.landsat,
      setter: () => toggleLayer("landsat"),
    },
  ];

  return (
    <div className="app-shell">
      <MapView
        activeBasemap={activeBasemap}
        opacities={opacities}
        showLayers={layersState}
        collections={collections}
        puntos={puntosVisibles}
        clickPos={clickPos}
        drawerOpen={drawerOpen}
        onMapClick={handleMapClick}
        tempYear={tempYear}
        setTempYear={setTempYear}
        debouncedYear={debouncedYear}
        queuedOfflineCount={queuedOfflineCount}
      />

      <aside className="app-stack app-stack--panels">
        <LayersPanel
          layersConfig={layersConfig}
          activeBasemap={activeBasemap}
          setActiveBasemap={setActiveBasemap}
          opacities={opacities}
          onOpacityChange={changeOpacity}
        />
        <TemaLegend
          seleccionados={temasSeleccionados}
          onToggle={toggleTema}
          onVerTodos={() => setTemasSeleccionados(new Set())}
        />
        {coleccionVisible && <CoberturaLegend titulo={`Coberturas · ${coleccionVisible.label}`} />}
        {layersState.degradacion && <CapaLegend {...LEYENDA_DEGRADACION} />}
        {layersState.fuego && <CapaLegend {...LEYENDA_FUEGO} />}
      </aside>

      {drawerOpen && (
        <ReportDrawer
          clickPos={clickPos}
          clasesEnPunto={clasesEnPunto}
          cargandoClase={cargandoClase}
          collections={collections}
          tempYear={debouncedYear}
          onClose={() => setDrawerOpen(false)}
          onReportSaved={() => {
            refetchPuntos();
            setQueuedOfflineCount(getQueuedCount());
          }}
          onQueueChanged={setQueuedOfflineCount}
        />
      )}
    </div>
  );
}
