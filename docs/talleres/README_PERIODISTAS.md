# GAIA Validación — Edición Periodistas 📰

Rama **`periodistas`**: visor MapBiomas adaptado para talleres de periodismo de datos y territorio. El backend no cambia; solo la experiencia del visor.

## ¿Qué cambia respecto a `main`?

| Aspecto | Versión general | Edición Periodistas |
|--------|------------------|---------------------|
| Reporte al hacer clic | Elegir «Ya estuve» / «Quiero ir» | Reporte directo, sin categorías |
| Marcador en mapa | Pin verde o estrella | Siempre **⭐** (se envía `aspiration` al API) |
| Pregunta principal | ¿Qué representa este lugar? | *(eliminada)* |
| Campo de texto | ¿Cómo fue tu experiencia…? | **¿Cuál nota interesante hay aquí?** |
| Capa Comunidades | Visible en panel | **Oculta** (no se carga en el mapa) |
| Leyenda MapBiomas (filtro clases) | Panel lateral | **Quitada** |
| Filtros Visitado / Aspiro a ir | Barra «Marcadores» | **Quitados** |
| Tono de la UI | Exploración / validación | Redacción, notas, emojis 📰🎙️ |

Los reportes antiguos con `visited` siguen guardados en el servidor; en esta rama **todos se muestran con estrella** para homogeneizar el muro de notas.

## Flujo para el taller

1. Abrir el visor (frontend + backend en marcha).
2. Activar capas MapBiomas / Landsat desde el panel si hace falta contexto territorial.
3. **Clic en el mapa** → panel «📰 Tu nota en el mapa».
4. Completar nombre/medio y la nota → **⭐ Publicar en el mapa**.
5. Sin internet: la nota queda en borrador local (`localStorage`) y se sincroniza al volver la señal.

## Desarrollo local

```bash
cd visor-mapbiomas
npm install
npm run dev
```

Backend (desde la raíz del repo, según tu entorno habitual):

```bash
# Ejemplo: uvicorn en backend/
```

`API_URL` se resuelve en `src/config/legendData.js` (hostname → backend).

## Comprobaciones realizadas en esta rama

```bash
npm run typecheck   # TypeScript sin emitir
npm run lint        # ESLint
npm run build       # tsc + vite build
```

## Despliegue / rama en GitHub

```bash
git checkout periodistas
git push -u origin periodistas
```

## API (sin cambios)

- `POST /guardar` — body con `clasificacion: "aspiration"` para nuevas notas.
- `GET /puntos` — lectura de marcadores existentes.
- Resto de endpoints MapBiomas, Landsat y configuración igual que en `main`.

## Volver a la versión general

```bash
git checkout main
```

Documentación técnica compartida: [`../README.md`](../README.md), [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md).
