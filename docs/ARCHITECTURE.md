# Arquitectura

Backend FastAPI (Earth Engine + persistencia de puntos) y cliente React (Vite + Leaflet).

## Flujo

1. `GET /configuracion` → colecciones activas; `GET /mapbiomas/{id}?year=…`.
2. Capas auxiliares: `GET /landsat`, `GET /degradacion`, `GET /fuego`.
3. `GET /identificar-clase` → clase de cobertura en un punto.
4. `GET /puntos` / `POST /guardar` → comentarios.

## Persistencia

| `PUNTOS_BACKEND` | Comportamiento |
|------------------|----------------|
| `auto` | SQL si hay `DATABASE_URL`; si no, Sheets (`GOOGLE_SHEET_ID` obligatorio) con respaldo JSON |
| `sheets` | Solo Google Sheets |
| `database` | Solo SQL |
| `json` | Archivo local |

## Temas

Formulario: `agua`, `fuego`, `degradacion`, `coberturas`.  
Categoría `especiales` opcional vía `AUTORES_ESPECIALES` en `markerCategories.js`.

## Frontend

| Archivo | Rol |
|---------|-----|
| `config/api.js` | `VITE_API_URL` o localhost |
| `App.jsx` | Capas, año, filtros, drawer |
| `MapView.jsx` | Mapa, teselas, búsqueda, timeline |

## Health

- `GET /health`
- `GET /ready`
