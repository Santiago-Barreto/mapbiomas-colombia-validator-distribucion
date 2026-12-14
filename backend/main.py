"""
backend/main.py

Punto de entrada GAIA 2026. La conexion a Google Sheets es diferida (ver
backend.core.sheets_client) para que errores transitorios de la API no impidan el arranque.
"""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.routers import mapbiomas, landsat, puntos

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Arranque sin inicializar Google Sheets: solo DB si hay DATABASE_URL.
    Earth Engine sigue inicializandose al importar servicios que lo usan.
    """
    from backend.services.puntos_storage import validate_startup_settings
    from backend.db.session import configure_engine, init_db, dispose_engine

    validate_startup_settings()
    configure_engine()
    init_db()
    logger.info("Aplicacion lista (Sheets se conecta bajo demanda).")
    yield
    dispose_engine()


app = FastAPI(
    title="GAIA 2026 - MapBiomas Validator API",
    version="3.0.2",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(mapbiomas.router, tags=["MapBiomas"])
app.include_router(landsat.router, tags=["Landsat"])
app.include_router(puntos.router, tags=["Puntos"])


@app.get("/health")
def health_live():
    """Liveness: el proceso responde (Render/Kubernetes)."""
    return {"status": "ok"}


@app.get("/ready")
def health_ready():
    """
    Readiness: DB accesible cuando PUNTOS_BACKEND usa SQL; si no, siempre ok.
    """
    from backend.services.puntos_storage import readiness_info

    body = readiness_info()
    ok = body.get("ready", True)
    from fastapi.responses import JSONResponse

    return JSONResponse(content=body, status_code=200 if ok else 503)
