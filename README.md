# CrisisTwin

CrisisTwin is an urban disaster digital-twin prototype. This phase adds real Karachi geography: a FastAPI spatial service serves cached OpenStreetMap boundary and road GeoJSON, and the Next.js map renders those layers with deck.gl over MapLibre.

## Architecture

- `src/` — Next.js 16 web interface
- `services/api/` — FastAPI spatial API and deterministic tests
- `data/geospatial/raw/` — locally generated OSMnx source artifacts, including the full drive graph
- `data/geospatial/processed/` — browser-oriented GeoJSON and retrieval metadata

The existing root-level Next.js application remains in place. The Python service is isolated under `services/api` so the two runtimes can be developed and deployed independently.

## Prerequisites

- Node.js 20.9 or newer
- Python 3.11
- Internet access only when initially retrieving or explicitly refreshing OpenStreetMap data

## Frontend setup

From the repository root:

```powershell
Copy-Item .env.example .env.local
npm install
npm run dev
```

The app opens at [http://localhost:3000](http://localhost:3000). `NEXT_PUBLIC_CRISISTWIN_API_URL` defaults to `http://127.0.0.1:8000` in the example environment file.

## Spatial API setup

From the repository root:

```powershell
cd services/api
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
.\.venv\Scripts\python.exe -m app.spatial.build_karachi_data
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

The data build retrieves the Karachi administrative boundary and drivable street network with OSMnx on its first run. Later runs reuse both the OSMnx request cache and repository artifacts. Pass `--refresh` only when a fresh OpenStreetMap retrieval is intended:

```powershell
.\.venv\Scripts\python.exe -m app.spatial.build_karachi_data --refresh
```

Generated geospatial artifacts are intentionally ignored by Git because the raw GraphML is large. Each environment must run the build command once before serving spatial endpoints.

## API endpoints

- `GET /health` — service and dataset availability
- `GET /api/v1/geospatial/karachi/boundary` — Karachi Division boundary as a GeoJSON `FeatureCollection`
- `GET /api/v1/geospatial/karachi/roads` — major drivable OSM road classes as a GeoJSON `FeatureCollection`
- `GET /docs` — interactive OpenAPI documentation

The browser road layer includes motorway, trunk, primary, and secondary roads and their link classes. Reverse-direction display duplicates are collapsed and geometries are lightly simplified for rendering. The unmodified directed drive graph remains in `data/geospatial/raw/karachi_drive.graphml` for the next routing phase. Retrieval provenance and exact feature counts are recorded in `data/geospatial/processed/karachi_metadata.json`.

## Verification

Frontend:

```powershell
npm run lint
npm run typecheck
npm test
npm run build
```

Backend:

```powershell
cd services/api
.\.venv\Scripts\python.exe -m ruff check --no-cache app tests
.\.venv\Scripts\python.exe -m pytest
```

Backend tests use temporary GeoJSON fixtures and never make live OpenStreetMap requests.
