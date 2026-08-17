# Karachi geospatial cache

`raw/` contains reproducible OSMnx source artifacts, including the full drive graph used by future routing work.

`processed/` contains validated, browser-oriented GeoJSON and provenance metadata served by FastAPI.

Both directories are generated locally by:

```powershell
cd services/api
.\.venv\Scripts\python.exe -m app.spatial.build_karachi_data
```

Generated artifacts are intentionally ignored because the full graph can be large. Do not edit generated files manually.
