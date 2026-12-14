from datetime import datetime

from sqlalchemy import DateTime, Float, Integer, String, Text
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class PuntoValidacion(Base):
    """Filas equivalentes a la hoja 'validation' (sin fila de cabecera en API)."""

    __tablename__ = "puntos_validacion"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lon: Mapped[float] = mapped_column(Float, nullable=False)
    comentario: Mapped[str] = mapped_column(Text, default="", nullable=False)
    nombre: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    clasificacion: Mapped[str] = mapped_column(String(64), nullable=False)
    anio_contexto: Mapped[str] = mapped_column(String(32), default="", nullable=False)
