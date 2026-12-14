"""
Smoke de rendimiento local sobre la app FastAPI (TestClient, sin puerto TCP).

Ejecutar desde la raiz del repositorio:
  python backend/scripts/perf_smoke.py

Mide RPS y latencias aproximadas en /health, /ready y /puntos.
"""

from __future__ import annotations

import logging
import statistics
import sys
import time
from pathlib import Path


def _repo_root() -> Path:
    return Path(__file__).resolve().parents[2]


def _bench(name: str, fn, n: int) -> dict:
    times: list[float] = []
    t_wall0 = time.perf_counter()
    for _ in range(n):
        t0 = time.perf_counter()
        fn()
        times.append(time.perf_counter() - t0)
    wall = time.perf_counter() - t_wall0
    times.sort()
    ni = len(times)
    p50 = times[ni // 2]
    p95 = times[int(ni * 0.95)] if ni > 1 else times[0]
    return {
        "route": name,
        "requests": n,
        "wall_sec": wall,
        "rps": n / wall,
        "latency_p50_ms": p50 * 1000,
        "latency_p95_ms": p95 * 1000,
        "latency_mean_ms": statistics.mean(times) * 1000,
    }


def main() -> int:
    root = _repo_root()
    sys.path.insert(0, str(root))
    logging.getLogger("httpx").setLevel(logging.WARNING)

    from fastapi.testclient import TestClient

    from backend.main import app

    with TestClient(app) as client:

        def health():
            r = client.get("/health")
            assert r.status_code == 200

        def ready():
            r = client.get("/ready")
            assert r.status_code == 200

        def puntos():
            r = client.get("/puntos")
            assert r.status_code == 200

        suites = [
            ("/health", health, 600),
            ("/ready", ready, 300),
            ("/puntos", puntos, 150),
        ]

        print("Perf smoke (TestClient)\n")
        for name, fn, count in suites:
            r = _bench(name, fn, count)
            print(
                f"{r['route']}: {r['requests']} reqs | "
                f"{r['rps']:.1f} RPS | "
                f"mean {r['latency_mean_ms']:.2f} ms | "
                f"p50 {r['latency_p50_ms']:.2f} ms | "
                f"p95 {r['latency_p95_ms']:.2f} ms | "
                f"wall {r['wall_sec']:.3f}s"
            )

        print("\nPerf smoke completado.")
        return 0


if __name__ == "__main__":
    raise SystemExit(main())
