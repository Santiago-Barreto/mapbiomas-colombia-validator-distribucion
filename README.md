# Visor MapBiomas Colombia

Aplicación web para visualizar capas MapBiomas y registrar observaciones colaborativas por tema (Agua, Fuego, Degradación, Coberturas).

| Componente | Stack |
|------------|--------|
| Backend | FastAPI, Google Earth Engine, Google Sheets / SQL / JSON |
| Frontend | Vite, React, Leaflet |

## Estructura del repositorio

```
backend/              API, Earth Engine y persistencia de puntos
visor-mapbiomas/      Cliente web
docs/                 Arquitectura y documentación de ediciones
```

## Requisitos

- Python 3.10+
- Node.js 20+
- Proyecto Google Cloud con Earth Engine habilitado
- Acceso de lectura a los assets MapBiomas Colombia en Earth Engine
- (Opcional) Google Sheet y cuenta de servicio para comentarios en Sheets

## Instalación

### Backend

```bash
pip install -r backend/requirements.txt
cp backend/.env.example backend/.env
cp backend/credentials.example.json backend/credentials.json
```

Completar `backend/.env` y `backend/credentials.json` según [Variables de entorno](#variables-de-entorno).

```bash
python -m uvicorn backend.main:app --reload --port 8000
```

### Frontend

```bash
cd visor-mapbiomas
cp .env.example .env
npm install
npm run dev
```

Por defecto el cliente local consume `http://127.0.0.1:8000`. En otros entornos definir `VITE_API_URL`.

## Variables de entorno

### Backend (`backend/.env`)

| Variable | Descripción |
|----------|-------------|
| `EE_PROJECT` | Proyecto GCP al que se factura el cómputo de Earth Engine |
| `EE_USER_CREDENTIALS` | JSON OAuth de Earth Engine (alternativa: `earthengine authenticate`) |
| `GOOGLE_SHEET_ID` | ID del Google Sheet de comentarios (obligatorio con `PUNTOS_BACKEND=auto` o `sheets`) |
| `GOOGLE_SHEET_TAB` | Nombre de la pestaña (opcional) |
| `GOOGLE_CREDENTIALS` | JSON de cuenta de servicio (alternativa: `backend/credentials.json`) |
| `PUNTOS_BACKEND` | `auto` \| `sheets` \| `database` \| `json` |
| `DATABASE_URL` | Cadena SQLAlchemy (si `PUNTOS_BACKEND=database`) |

Desarrollo sin Sheets: `PUNTOS_BACKEND=json`.

### Frontend (`visor-mapbiomas/.env`)

| Variable | Descripción |
|----------|-------------|
| `VITE_API_URL` | URL base del backend (sin barra final) |

## Persistencia de comentarios

Columnas del Sheet:

`Fecha, Lat, Lon, Comentario, Nombre, Clasificacion, Anio, PeriodoDesde, PeriodoHasta`

La cuenta de servicio debe tener permiso de edición sobre el archivo.

## Temas y categoría especial

Configuración en `visor-mapbiomas/src/config/markerCategories.js`.

- `TEMA_CATEGORIES` — temas del formulario
- `AUTORES_ESPECIALES` — prefijos de nombre para la categoría especial (vacío = desactivada)
- `TEMA_ESPECIALES.label` — etiqueta en la leyenda

## Capas Earth Engine

`backend/core/mapbiomas_config.py` y `backend/services/mapbiomas_service.py` (Colección 4, degradación, fuego, Landsat).

## Documentación adicional

- [Arquitectura](docs/ARCHITECTURE.md)
- [Ediciones / talleres](docs/talleres/)
