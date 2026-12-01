import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { existsSync } from "node:fs";

const root = fileURLToPath(new URL("../", import.meta.url));
const major = Number(process.versions.node.split(".")[0]);
if (major < 24 || process.platform === "win32" || !process.env.npm_execpath) {
  console.error("Use Node.js 24 or newer in macOS, Linux or WSL2, then run npm run setup:local.");
  process.exit(1);
}
if (process.argv.length > 2) {
  console.error("This command takes no arguments. See the README for the separate start command.");
  process.exit(1);
}
console.log("Preparing the local fictional-data evaluation. No cloud deployment or email will be initiated.");
console.log("Existing .wrangler/state data is retained. Stop any running local application before continuing.");
const steps = [
  ["Install pinned dependencies", "install:ci"],
  ["Build the application", "build"],
  ["Apply pending local database migrations", "db:local"],
];
for (const [i, [label, script]] of steps.entries()) {
  console.log(`\n[${i + 1}/${steps.length}] ${label}`);
  const result = spawnSync(process.execPath, [process.env.npm_execpath, "run", script], {
    cwd: root, stdio: "inherit", env: process.env,
  });
  if (result.error || result.status !== 0) {
    console.error(`\nSetup stopped at: ${label}. Resolve the error above before retrying.`);
    console.error(`Retry this stage with npm run ${script}, then complete the remaining stages in the README.`);
    process.exit(result.status || 1);
  }
}
if (!existsSync(new URL("../dist/server/index.js", import.meta.url))) {
  console.error("The server build is missing. Review the build output before starting.");
  process.exit(1);
}
console.log("\nLocal setup complete. Start the application in this directory:");
console.log("  npm run dev -- --host 127.0.0.1 --strictPort");
console.log("Then open http://127.0.0.1:5173 and try Student, Supervisor and Administrator.");
console.log("Local records: .wrangler/state/ · Stop the running server with Ctrl+C.");
