// news-image-20261205 — entry program (Node 22, standard library only).
//
// The finished picture already lives in this repository as entry.png: a
// newspaper front page drawn from 47 date-checked stories about Saturday
// 5 December 2026 (lead: the Fort Hood firing-squad execution; also the
// Tianwen-2 asteroid sample, the Fujian tunnel fire, the Gambia election,
// a timeline, briefs and a markets strip). This program does one thing:
// it places an exact copy of that file at
// $MAKEFUN_OUTPUT_DIR/entry.png, or /output/entry.png when the variable
// is unset. It draws nothing, downloads nothing and never touches the
// network, so the bytes it writes are identical on every run.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// The gate's limits for the picture: a whole PNG of at most 1 MiB and at
// most 1024 pixels on a side. A breach is fatal: the program exits 1 with
// a plain message instead of handing the grader a file it would refuse.
const MAX_BYTES = 1024 * 1024;
const MAX_SIDE = 1024;
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const here = dirname(fileURLToPath(import.meta.url));
const source = join(here, "entry.png");
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const target = join(targetDir, "entry.png");

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function pngSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 24 || !PNG_MAGIC.every((v, i) => bytes[i] === v)) {
    fail("entry.png is not a PNG (bad magic bytes)");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    fail("entry.png has no IHDR chunk where one belongs");
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const picture = readFileSync(source);
if (picture.length > MAX_BYTES) {
  fail(`entry.png is ${picture.length} bytes, over the ${MAX_BYTES} cap`);
}
const { width, height } = pngSize(picture);
if (width > MAX_SIDE || height > MAX_SIDE) {
  fail(`entry.png is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} cap`);
}

mkdirSync(targetDir, { recursive: true });
writeFileSync(target, picture);

// Read the copy back and compare hashes, so a silent write failure can
// never pass as a successful run. The hash is also the fingerprint the
// submitter records, so the same value appears in the run log and the
// registry.
const digest = (b: Buffer): string => createHash("sha256").update(b).digest("hex");
const written = readFileSync(target);
if (digest(written) !== digest(picture)) {
  fail("the copy at the output path does not match entry.png");
}
console.log(`main.ts: wrote ${target} (${width}x${height}, ${written.length} bytes, sha256 ${digest(written)})`);
