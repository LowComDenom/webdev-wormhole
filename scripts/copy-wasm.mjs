import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, "..");
const srcWasm = resolve(rootDir, "node_modules/sql.js/dist/sql-wasm.wasm");
const outDir = resolve(rootDir, "public");
const destWasm = resolve(outDir, "sql-wasm.wasm");

if (!existsSync(srcWasm)) {
  console.warn(`[copy-wasm] Source file not found: ${srcWasm}`);
  process.exit(0);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(srcWasm, destWasm);
console.log(`[copy-wasm] Copied sql-wasm.wasm -> public/sql-wasm.wasm`);
