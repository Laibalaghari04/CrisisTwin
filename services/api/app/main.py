from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware

from app.api.routes import router
from app.core.config import Settings, get_settings
from app.spatial.repository import GeoDataRepository


def create_app(settings: Settings | None = None) -> FastAPI:
    active_settings = settings or get_settings()
    application = FastAPI(
        title=active_settings.api_title,
        version=active_settings.api_version,
        description="Validated, cached geographic data for the CrisisTwin Karachi experience.",
    )
    application.state.geo_repository = GeoDataRepository(active_settings.data_root)
    application.add_middleware(GZipMiddleware, minimum_size=1_000, compresslevel=6)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.allowed_origins,
        allow_credentials=False,
        allow_methods=["GET"],
        allow_headers=["Accept", "Content-Type"],
    )
    application.include_router(router)
    return application


app = create_app()
