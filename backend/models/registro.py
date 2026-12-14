from typing import Literal, Optional

from pydantic import BaseModel, model_validator


CAMPOS_OBLIGATORIOS = {"nombre", "comentario", "clasificacion"}

"""
backend/models/registro.py

Define la estructura de datos para el registro de puntos de validacion.
clasificacion: visited | aspiration (talleres anteriores) |
agua | fuego | degradacion | coberturas (taller de comentarios por tema).
periodo_desde / periodo_hasta: rango de anios opcional del fenomeno observado.
"""


class Registro(BaseModel):
    lat: float
    lon: float
    nombre: str = ""
    comentario: str = ""
    clasificacion: Literal[
        "visited", "aspiration", "agua", "fuego", "degradacion", "coberturas"
    ]
    anio_contexto: Optional[int] = None
    periodo_desde: Optional[int] = None
    periodo_hasta: Optional[int] = None

    @model_validator(mode="after")
    def chequear_obligatorios(self):
        for campo in CAMPOS_OBLIGATORIOS:
            valor = getattr(self, campo)
            if not valor or str(valor).strip() == "":
                raise ValueError(f"El campo '{campo}' es obligatorio.")
        if (
            self.periodo_desde is not None
            and self.periodo_hasta is not None
            and self.periodo_desde > self.periodo_hasta
        ):
            raise ValueError("El periodo 'desde' no puede ser mayor que 'hasta'.")
        return self
