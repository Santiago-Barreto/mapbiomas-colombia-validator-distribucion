/**
 * MAP_EVENT_INTERCEPTOR: Gestión de eventos de interacción sobre el canvas de Leaflet.
 */
import { useMapEvents } from 'react-leaflet';

export default function MapEvents({ onMapClick }) {
  useMapEvents({
    click: (e) => {
      const t = e.originalEvent.target;
      if (t.closest(".leaflet-control")) return;
      if (t.closest(".leaflet-marker-icon, .marker-cluster")) return;
      onMapClick(e.latlng);
    },
  });
  return null;
}