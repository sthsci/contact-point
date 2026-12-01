import { routes } from "./routes.js";

const byId = id => document.getElementById(id);
const states = Object.fromEntries(Object.keys(routes).map(key => [key, { index: 0, done: new Set() }]));
let routeKey = Object.hasOwn(routes, location.hash.slice(1)) ? location.hash.slice(1) : "local";
const create = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};
function links(container, items = []) {
  container.replaceChildren();
  for (const [label, url] of items) {
    const anchor = create("a", label);
    anchor.href = url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    container.append(anchor);
  }
}
function render(announce = false) {
  const route = routes[routeKey];
  const state = states[routeKey];
  const step = route.steps[state.index];
  for (const radio of document.querySelectorAll('input[name="route"]')) radio.checked = radio.value === routeKey;
  byId("route-title").textContent = route.title;
  byId("route-description").textContent = route.description;
  byId("storage").textContent = route.storage;
  byId("route-map").replaceChildren(...route.nodes.map((text, index) => {
    const node = create("div", undefined, "map-node");
    node.append(create("span", String(index + 1), "node-number"), create("strong", text));
    return node;
  }));
  byId("steps").replaceChildren(...route.steps.map((entry, index) => {
    const li = create("li");
    const button = create("button");
    button.type = "button";
    button.append(create("span", state.done.has(index) ? "✓" : String(index + 1), "step-dot"), create("span", entry.title));
    button.setAttribute("aria-label", `Step ${index + 1}: ${entry.title}${state.done.has(index) ? ", marked complete" : ""}`);
    if (index === state.index) button.setAttribute("aria-current", "step");
    button.addEventListener("click", () => {
      state.index = index;
      render(true);
      byId("steps").querySelector('[aria-current="step"]').focus();
    });
    li.append(button);
    return li;
  }));
  byId("progress").max = route.steps.length;
  byId("progress").value = state.done.size;
  byId("progress-text").textContent = `${state.done.size} of ${route.steps.length} marked complete`;
  byId("step-number").textContent = `STEP ${state.index + 1} OF ${route.steps.length}`;
  byId("step-owner").textContent = step.owner;
  byId("step-title").textContent = step.title;
  byId("step-where").textContent = step.where;
  byId("step-instruction").textContent = step.instruction;
  byId("command-box").hidden = !step.commands;
  byId("commands").textContent = step.commands || "";
  byId("copy").textContent = "Copy commands";
  byId("expected").textContent = step.expected;
  byId("help").open = false;
  byId("help-text").textContent = step.help;
  byId("done").checked = state.done.has(state.index);
  byId("previous").disabled = state.index === 0;
  byId("next").disabled = state.index === route.steps.length - 1;
  links(byId("step-links"), step.links);
  byId("notice").textContent = announce ? `Step ${state.index + 1}: ${step.title}. ${state.done.size} of ${route.steps.length} marked complete.` : "";
  byId("print-route").replaceChildren(...route.steps.map((entry, index) => {
    const section = create("section");
    section.append(create("h2", `${index + 1}. ${entry.title}`), create("p", `${entry.owner} · ${entry.where}`), create("p", entry.instruction));
    if (entry.commands) { const pre = create("pre"); pre.append(create("code", entry.commands)); section.append(pre); }
    section.append(create("h3", "What you should see"), create("p", entry.expected), create("p", `If this step does not work: ${entry.help}`));
    const references = create("div", undefined, "links"); links(references, entry.links); section.append(references);
    return section;
  }));
}
for (const radio of document.querySelectorAll('input[name="route"]')) radio.addEventListener("change", () => {
  routeKey = radio.value;
  history.replaceState(null, "", `#${routeKey}`);
  render(true);
});
window.addEventListener("hashchange", () => {
  const key = location.hash.slice(1);
  if (Object.hasOwn(routes, key)) { routeKey = key; render(true); }
});
byId("previous").addEventListener("click", () => { states[routeKey].index--; render(true); });
byId("next").addEventListener("click", () => { states[routeKey].index++; render(true); });
byId("done").addEventListener("change", event => {
  const state = states[routeKey];
  event.target.checked ? state.done.add(state.index) : state.done.delete(state.index);
  render(true);
});
byId("copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(routes[routeKey].steps[states[routeKey].index].commands);
    byId("copy").textContent = "Copied";
    byId("notice").textContent = "Commands copied. Paste them into the terminal identified in this step.";
  } catch {
    byId("notice").textContent = "Clipboard access is unavailable. Select and copy the commands shown above.";
  }
});
byId("print").addEventListener("click", () => window.print());
render();
