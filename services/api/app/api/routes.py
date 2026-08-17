from fastapi import APIRouter, HTTPException, Request, status

from app.schemas.geojson import (
    BoundaryFeatureCollection,
    HealthResponse,
    RoadFeatureCollection,
)
from app.spatial.repository import GeoDataRepository, GeographicDataUnavailableError

router = APIRouter()


def repository_from(request: Request) -> GeoDataRepository:
    repository: GeoDataRepository = request.app.state.geo_repository
    return repository


@router.get("/health", response_model=HealthResponse, tags=["system"])
async def health() -> HealthResponse:
    return HealthResponse(status="ok", service="crisistwin-api")


@router.get(
    "/api/v1/geospatial/karachi/boundary",
    response_model=BoundaryFeatureCollection,
    response_model_exclude_none=True,
    tags=["geospatial"],
)
async def karachi_boundary(request: Request) -> BoundaryFeatureCollection:
    try:
        return repository_from(request).boundary()
    except GeographicDataUnavailableError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error


@router.get(
    "/api/v1/geospatial/karachi/roads",
    response_model=RoadFeatureCollection,
    response_model_exclude_none=True,
    tags=["geospatial"],
)
async def karachi_roads(request: Request) -> RoadFeatureCollection:
    try:
        return repository_from(request).roads()
    except GeographicDataUnavailableError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
