#!/usr/bin/env node

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const playgroundDir = path.join(root, "playground");
const distDir = path.join(root, "dist");
const outDir = path.join(root, "gh-pages");

if (!existsSync(playgroundDir)) {
  throw new Error("Missing playground directory. Run from repository root.");
}

if (!existsSync(distDir)) {
  throw new Error("Missing dist directory. Run `npm run build` first.");
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

cpSync(playgroundDir, path.join(outDir, "playground"), { recursive: true });
cpSync(distDir, path.join(outDir, "dist"), { recursive: true });

writeFileSync(path.join(outDir, "index.html"), [
  "<!doctype html>",
  '<html lang="en">',
  "<head>",
  '  <meta charset="utf-8" />',
  '  <meta http-equiv="refresh" content="0; url=./playground/" />',
  '  <title>xcolor-rgb-convert playground</title>',
  "</head>",
  "<body>",
  '  <a href="./playground/">Open playground</a>',
  "</body>",
  "</html>",
  ""
].join("\n"));

writeFileSync(path.join(outDir, ".nojekyll"), "\n");

console.log("Prepared demo artifact at gh-pages/");
