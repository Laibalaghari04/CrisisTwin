import asyncio
import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from fastapi import FastAPI

from app.core.config import Settings
from app.main import create_app


@dataclass
class AsgiResponse:
    status_code: int
    headers: dict[str, str]
    body: bytes

    def json(self) -> Any:
        return json.loads(self.body)


async def asgi_get(app: FastAPI, path: str) -> AsgiResponse:
    messages: list[dict[str, Any]] = []
    request_delivered = False

    async def receive() -> dict[str, Any]:
        nonlocal request_delivered
        if not request_delivered:
            request_delivered = True
            return {"type": "http.request", "body": b"", "more_body": False}
        return {"type": "http.disconnect"}

    async def send(message: dict[str, Any]) -> None:
        messages.append(message)

    scope = {
        "type": "http",
        "asgi": {"version": "3.0", "spec_version": "2.3"},
        "http_version": "1.1",
        "method": "GET",
        "scheme": "http",
        "path": path,
        "raw_path": path.encode("ascii"),
        "query_string": b"",
        "root_path": "",
        "headers": [(b"host", b"testserver")],
        "client": ("127.0.0.1", 50000),
        "server": ("testserver", 80),
    }
    await app(scope, receive, send)
    start = next(message for message in messages if message["type"] == "http.response.start")
    body = b"".join(
        message.get("body", b"")
        for message in messages
        if message["type"] == "http.response.body"
    )
    headers = {
        key.decode("latin-1"): value.decode("latin-1")
        for key, value in start["headers"]
    }
    return AsgiResponse(status_code=start["status"], headers=headers, body=body)


def get(app: FastAPI, path: str) -> AsgiResponse:
    return asyncio.run(asgi_get(app, path))


def test_health(api_app: FastAPI) -> None:
    response = get(api_app, "/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "service": "crisistwin-api"}


def test_boundary_endpoint_returns_valid_geojson(api_app: FastAPI) -> None:
    response = get(api_app, "/api/v1/geospatial/karachi/boundary")

    assert response.status_code == 200
    payload = response.json()
    assert payload["type"] == "FeatureCollection"
    assert payload["features"][0]["type"] == "Feature"
    assert payload["features"][0]["geometry"]["type"] == "Polygon"
    assert payload["features"][0]["properties"]["source"] == "OpenStreetMap"


def test_roads_endpoint_returns_stable_graph_properties(api_app: FastAPI) -> None:
    response = get(api_app, "/api/v1/geospatial/karachi/roads")

    assert response.status_code == 200
    payload = response.json()
    feature = payload["features"][0]
    assert payload["type"] == "FeatureCollection"
    assert feature["geometry"]["type"] == "LineString"
    assert feature["properties"]["edge_id"] == "123:456:0"
    assert feature["properties"]["length_m"] == 2410.0


def test_missing_geographic_file_returns_json_503(tmp_path: Path) -> None:
    settings = Settings(data_root=tmp_path, cors_origins="http://localhost:3000")
    response = get(create_app(settings), "/api/v1/geospatial/karachi/boundary")

    assert response.status_code == 503
    assert response.headers["content-type"].startswith("application/json")
    assert "karachi_boundary.geojson" in response.json()["detail"]


def test_invalid_geojson_is_contained(tmp_path: Path) -> None:
    (tmp_path / "karachi_roads_display.geojson").write_text(
        '{"type":"FeatureCollection","features":[{"type":"Feature"}]}',
        encoding="utf-8",
    )
    settings = Settings(data_root=tmp_path, cors_origins="http://localhost:3000")
    response = get(create_app(settings), "/api/v1/geospatial/karachi/roads")

    assert response.status_code == 503
    assert "invalid" in response.json()["detail"].lower()
