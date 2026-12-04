// scripts/prepare-app-web.mjs
// Run after `vite build`, before `cap sync`: the app shouldn't carry the website's download
// folder (it holds the app itself, so every build would pack the previous APK inside the new one).
import fs from "node:fs";

fs.rmSync(new URL("../dist/downloads", import.meta.url), { recursive: true, force: true });
console.log("App web files ready (dist/downloads left out)");
