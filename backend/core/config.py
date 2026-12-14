import os
import json
from google.oauth2 import service_account

"""
backend/core/config.py

Este modulo centraliza la configuracion global del sistema GAIA 2026. 
Incluye las definiciones de visualizacion (PALETTE), las logicas de 
agrupacion de coberturas (JERARQUIA) y la gestion de autenticacion 
para Google Earth Engine y Google Sheets.
"""

PALETTE = [
    'ffffff','1F8D49','ffffff','1F8D49','ffffff','04381D','026975','ffffff','ffffff','7A5900',
    'D6BC74','519799','D6BC74','D89F5C','ffffff','edde8e','FFFFB2','ffd966','E974ED','ffffff',
    'ffffff','FFEFC3','D4271E','FFA07A','D4271E','DB4D4F','2532E4','ffffff','ffffff','FFAA5F',
    '9C0027','091077','FC8114','2532E4','93DFE6','9065D0','ffffff','ffffff','ffffff','ffffff',
    'C71585','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','02D659',
    'AD5100','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff',
    'ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','ffffff','E97A7A','ffffff',
    'ffffff','ffffff','ffffff','ffffff','BE83F7','C12100','ffffff','ffffff','ffffff','ffffff',
    'ffffff','DFEB62','6FC179'
]

SCOPE = [
    "https://spreadsheets.google.com/feeds",
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/earthengine",
    "https://www.googleapis.com/auth/cloud-platform"
]

JERARQUIA = {
    1: [1, 3, 5, 6, 49],
    10: [10, 11, 12, 32, 29, 50, 13, 81, 82],
    14: [14, 9, 15, 18, 40, 35, 74, 21],
    22: [22, 23, 24, 30, 75, 68, 25],
    26: [26, 33, 31, 34]
}

# Requerido con PUNTOS_BACKEND=sheets|auto (sin DATABASE_URL).
SHEET_ID = os.environ.get("GOOGLE_SHEET_ID", "").strip()
SHEET_TAB = os.environ.get("GOOGLE_SHEET_TAB", "").strip()
SHEET_HEADERS = [
    "Fecha",
    "Lat",
    "Lon",
    "Comentario",
    "Nombre",
    "Clasificacion",
    "Anio",
    "PeriodoDesde",
    "PeriodoHasta",
]
# Proyecto al que Earth Engine factura el cómputo; puede ser distinto del dueño de los assets.
# No usar mapbiomas-colombia: su cómputo no debe consumirse desde el visor.
PROJECT_ID = os.environ.get("EE_PROJECT", "mapbiomas-global").strip()

# Almacenamiento de puntos: auto | database | sheets | json
# auto: DATABASE_URL -> PostgreSQL/SQLite; si no, Sheets con fallback JSON
PUNTOS_BACKEND = os.environ.get("PUNTOS_BACKEND", "auto").strip().lower()

_base_backend = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_default_json = os.path.join(_base_backend, "data", "registros_fallback.json")
PUNTOS_JSON_PATH = os.environ.get("PUNTOS_JSON_PATH", _default_json)


def _normalize_database_url(url: str) -> str:
    """Render usa postgres://; SQLAlchemy 2 espera postgresql://."""
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql://", 1)
    return url


_raw_db_url = os.environ.get("DATABASE_URL")
DATABASE_URL = _normalize_database_url(_raw_db_url) if _raw_db_url else None

def obtener_creds():
    """
    Gestiona la obtencion de credenciales de servicio de Google.
    
    Verifica primero la existencia de la variable de entorno GOOGLE_CREDENTIALS. 
    En su defecto, busca el archivo fisico 'credentials.json' en la raiz del backend.
    
    Returns:
        service_account.Credentials: Objeto de autenticacion con scopes configurados.
    """
    creds_json = os.environ.get("GOOGLE_CREDENTIALS")
    if creds_json:
        return service_account.Credentials.from_service_account_info(
            json.loads(creds_json), 
            scopes=SCOPE
        )
    
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    credentials_path = os.path.join(base_dir, 'credentials.json')
    
    return service_account.Credentials.from_service_account_file(
        credentials_path, 
        scopes=SCOPE
    )

CREDS = obtener_creds()


def obtener_creds_ee():
    """
    Credenciales para Earth Engine.

    Si EE_USER_CREDENTIALS contiene el JSON de `earthengine authenticate`
    (refresh_token, scopes...), EE usa esa cuenta de usuario; en otro caso,
    la cuenta de servicio de CREDS. Sheets siempre usa la cuenta de servicio.
    """
    raw = os.environ.get("EE_USER_CREDENTIALS", "").strip()
    if not raw:
        local = os.path.expanduser("~/.config/earthengine/credentials")
        if not os.path.exists(local):
            return CREDS
        with open(local, encoding="utf-8") as fh:
            raw = fh.read()

    import ee
    from google.oauth2.credentials import Credentials

    data = json.loads(raw)
    return Credentials(
        token=None,
        refresh_token=data["refresh_token"],
        token_uri=ee.oauth.TOKEN_URI,
        client_id=data.get("client_id", ee.oauth.CLIENT_ID),
        client_secret=data.get("client_secret", ee.oauth.CLIENT_SECRET),
        scopes=data.get("scopes", ee.oauth.SCOPES),
    )


EE_CREDS = obtener_creds_ee()