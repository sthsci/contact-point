import { readFile, writeFile, mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

// Wrangler's migration ledger makes this safe to rerun after pulling updates.
const config = JSON.parse(await readFile("dist/server/wrangler.json", "utf8"));
await mkdir(".sites-runtime", { recursive: true });
const path = resolve(".sites-runtime/migrations.json");
await writeFile(
  path,
  JSON.stringify({
    name: "contact-point-local",
    compatibility_date: config.compatibility_date,
    d1_databases: config.d1_databases.map((d) => ({
      ...d,
      migrations_dir: resolve("drizzle"),
    })),
  }),
);
const result = spawnSync(
  process.execPath,
  [
    "--import",
    "./scripts/sites-env.mjs",
    "./node_modules/wrangler/bin/wrangler.js",
    "d1",
    "migrations",
    "apply",
    "DB",
    "--local",
    "--config",
    path,
    "--persist-to",
    ".wrangler/state",
  ],
  { stdio: "inherit", env: { ...process.env, CI: "1" } },
);
process.exit(result.status ?? 1);
