import React from "react";
import { createRoot } from "react-dom/client";
import Workspace from "../../app/workspace";
import { ClientRuntimeContext } from "../../app/client-runtime";
import { createSimulator } from "../../lib/simulator";
import "../../app/globals.css";

async function start() {
  const base = new URL("./", window.location.href).pathname;
  const adapter = await createSimulator(window.location.origin + base.replace(/\/$/, ""));
  const runtime = {
    simulator: true,
    request: adapter.request,
    path: (path: string) => base + path.replace(/^\//, ""),
    reset: () => window.location.assign(base),
  };
  createRoot(document.getElementById("root")!).render(
    <ClientRuntimeContext.Provider value={runtime}><Workspace /></ClientRuntimeContext.Provider>,
  );
}
void start().catch(() => {
  document.getElementById("root")!.textContent = "The simulator could not start. Refresh this page in a current browser. The DoLS README contains installation instructions.";
});
