import json
from pathlib import Path
from typing import TypeVar

from pydantic import BaseModel, ValidationError

from app.schemas.geojson import BoundaryFeatureCollection, RoadFeatureCollection

GeoJsonContract = TypeVar("GeoJsonContract", bound=BaseModel)


class GeographicDataUnavailableError(RuntimeError):
    """Raised when prepared geographic data cannot be served safely."""


class GeoDataRepository:
    def __init__(self, data_root: Path) -> None:
        self.data_root = data_root
        self._cache: dict[Path, tuple[int, BaseModel]] = {}

    def boundary(self) -> BoundaryFeatureCollection:
        return self._load(
            self.data_root / "karachi_boundary.geojson",
            BoundaryFeatureCollection,
        )

    def roads(self) -> RoadFeatureCollection:
        return self._load(
            self.data_root / "karachi_roads_display.geojson",
            RoadFeatureCollection,
        )

    def _load(
        self,
        path: Path,
        contract: type[GeoJsonContract],
    ) -> GeoJsonContract:
        if not path.is_file():
            raise GeographicDataUnavailableError(
                f"Prepared geographic dataset is unavailable: {path.name}. "
                "Run the Karachi data build command."
            )

        modified_ns = path.stat().st_mtime_ns
        cached = self._cache.get(path)
        if cached and cached[0] == modified_ns:
            return contract.model_validate(cached[1])

        try:
            payload = json.loads(path.read_text(encoding="utf-8"))
            validated = contract.model_validate(payload)
        except (OSError, json.JSONDecodeError, ValidationError) as error:
            raise GeographicDataUnavailableError(
                f"Prepared geographic dataset is invalid: {path.name}. "
                "Regenerate the cached data."
            ) from error

        self._cache[path] = (modified_ns, validated)
        return validated
