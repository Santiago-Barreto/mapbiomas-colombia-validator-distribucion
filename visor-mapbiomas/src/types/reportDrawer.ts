export interface LatLng {
  readonly lat: number;
  readonly lng: number;
}

export interface MapCollectionConfig {
  readonly id: number;
  readonly startYear?: number;
  readonly endYear?: number;
  readonly label?: string;
  readonly year?: number;
  readonly zIndex?: number;
  readonly defaultShow?: boolean;
}

export type ClasesEnPunto = Readonly<Record<string, number>>;

export interface ReportPayload {
  readonly lat: number;
  readonly lon: number;
  readonly comentario: string;
  readonly nombre: string;
  readonly clasificacion:
    | "visited"
    | "aspiration"
    | "agua"
    | "fuego"
    | "degradacion"
    | "coberturas";
  readonly anio_contexto: number;
  readonly periodo_desde?: number;
  readonly periodo_hasta?: number;
}

export interface ReportDrawerProps {
  readonly clickPos: LatLng | null;
  readonly onClose: () => void;
  readonly clasesEnPunto: ClasesEnPunto | null;
  readonly cargandoClase: boolean;
  readonly collections: readonly MapCollectionConfig[];
  readonly tempYear: number;
  readonly onReportSaved?: () => void;
  readonly onQueueChanged?: (count: number) => void;
}
