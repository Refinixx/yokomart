/**
 * Stamps public/sw.js with a unique cache version derived from the Next.js build ID.
 * Every production build changes the service worker bytes, so installed PWAs detect
 * the update, activate it immediately and refresh themselves automatically.
 */
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const buildIdPath = path.join(root, ".next", "BUILD_ID");
const swPath = path.join(root, "public", "sw.js");
const prefix = process.env.PWA_CACHE_PREFIX || "yokamart";

if (!fs.existsSync(buildIdPath)) {
  console.error("[pwa] .next/BUILD_ID not found — run next build first.");
  process.exit(1);
}
if (!fs.existsSync(swPath)) {
  console.error("[pwa] public/sw.js not found.");
  process.exit(1);
}

const buildId = fs.readFileSync(buildIdPath, "utf8").trim();
const safeBuild = buildId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 10).toLowerCase() || Date.now().toString(36);
const version = `${prefix}-${safeBuild}`;

const original = fs.readFileSync(swPath, "utf8");
const next = original.replace(/const CACHE_VERSION = "[^"]+";/, `const CACHE_VERSION = "${version}";`);
if (next === original && !original.includes(`const CACHE_VERSION = "${version}";`)) {
  console.error("[pwa] CACHE_VERSION marker not found in public/sw.js.");
  process.exit(1);
}
fs.writeFileSync(swPath, next, "utf8");
console.log(`[pwa] stamped public/sw.js with ${version}`);
