import { copyFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const maplibreDistribution = resolve(
  repositoryRoot,
  "node_modules",
  "maplibre-gl",
  "dist",
);
const publicWorkerDirectory = resolve(
  repositoryRoot,
  "public",
  "vendor",
  "maplibre-gl",
);
const workerFiles = ["maplibre-gl-worker.mjs", "maplibre-gl-shared.mjs"];

await mkdir(publicWorkerDirectory, { recursive: true });
await Promise.all(
  workerFiles.map((fileName) =>
    copyFile(
      resolve(maplibreDistribution, fileName),
      resolve(publicWorkerDirectory, fileName),
    ),
  ),
);
