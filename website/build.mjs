import { readFile, writeFile, mkdir, rm, copyFile, cp } from "node:fs/promises";
import { dirname, resolve, posix } from "node:path";
import { fileURLToPath } from "node:url";
import { Marked } from "marked";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { routes as installationRoutes } from "./setup/routes.js";

const directory = dirname(fileURLToPath(import.meta.url));
const root = resolve(directory, "..");
const output = resolve(directory, "_site");
const repository = "https://github.com/sthsci/contact-point";
const applicationTitle = "International students visa compliance";
// Only reviewed guides and browser components are published; no server bundle or database.
const pages = [
  ["docs/SIMULATOR.md", "simulator-guide.html", "Simulator walkthrough"],
  ["docs/ADMIN_GUIDE.md", "administrator.html", "Administrator guide"],
  ["docs/STUDENT_GUIDE.md", "student.html", "Student guide"],
  ["docs/SUPERVISOR_GUIDE.md", "supervisor.html", "Supervisor guide"],
  ["docs/ABSENCE_REQUESTS.md", "absence-requests.html", "Absence requests"],
  ["docs/PRINTING.md", "printing.html", "Printing supplied forms"],
  ["docs/EMAIL_AND_SHARING.md", "email-and-sharing.html", "Record links and email"],
  ["docs/DATA_STORAGE.md", "data-storage.html", "Data storage and protection"],
  ["docs/DEPLOYMENT.md", "deployment.html", "Technical deployment"],
  ["docs/GITHUB_PAGES.md", "github-pages.html", "Publish the simulator"],
  ["docs/ACCEPTANCE.md", "acceptance.html", "Acceptance checks"],
  ["docs/FORM_MAPPING.md", "form-mapping.html", "Form specification"],
  ["docs/STUDENT_RIGHTS.md", "student-rights.html", "International students’ rights"],
];
const destinations = new Map(pages.map(([source, destination]) => [source, destination]));
destinations.set("README.md", `${repository}/blob/main/README.md`);
const escape = (text) => String(text).replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const baseSlug = (text) => text.toLowerCase().replace(/<[^>]*>/g, "")
  .replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
const builtPages = [];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await copyFile(resolve(directory, "styles.css"), resolve(output, "styles.css"));
await writeFile(resolve(output, ".nojekyll"), "");
await copyFile(resolve(root, "public/branding/imperial-college-london.png"), resolve(output, "imperial-college-london.png"));

for (const [source, destination, label] of pages) {
  const headings = [];
  const ids = new Set();
  const links = [];
  const parser = new Marked({
    gfm: true,
    renderer: {
      // Authored Markdown is trusted content, but raw HTML is deliberately disabled.
      html({ text }) { return escape(text); },
      heading({ tokens, depth }) {
        const content = this.parser.parseInline(tokens);
        const plain = content.replace(/<[^>]*>/g, "");
        const base = baseSlug(plain);
        let id = base;
        for (let suffix = 1; ids.has(id); suffix++) id = `${base}-${suffix}`;
        ids.add(id);
        if (depth === 2) headings.push({ id, text: plain });
        return `<h${depth} id="${escape(id)}">${content}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        let target = href;
        if (!/^(https?:|mailto:|#)/i.test(href)) {
          if (/^[a-z][a-z\d+.-]*:/i.test(href)) throw new Error(`Unsupported link scheme: ${href}`);
          const [path, hash] = href.split("#");
          const document = posix.normalize(posix.join(posix.dirname(source), path));
          const route = destinations.get(document);
          if (!route) throw new Error(`Document not in publication list: ${source} -> ${href}`);
          target = route + (hash ? `#${hash}` : "");
        }
        links.push(target);
        return `<a href="${escape(target)}"${title ? ` title="${escape(title)}"` : ""}>${this.parser.parseInline(tokens)}</a>`;
      },
      image() { throw new Error("Images require explicit publication review."); },
    },
  });
  const markdown = await readFile(resolve(root, source), "utf8");
  const body = parser.parse(markdown);
  const navigation = `<a href="index.html">Open interactive simulator</a><a href="installation.html">Interactive installation guide</a><a href="${repository}/blob/main/README.md">DoLS operating guide (README)</a>` + pages.map(([, route, name]) =>
    `<a href="${route}"${route === destination ? ' aria-current="page"' : ""}>${escape(name)}</a>`).join("\n");
  const contents = headings.map(({ id, text }) => `<li><a href="#${escape(id)}">${text}</a></li>`).join("\n");
  const html = `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Installation, hosting and role guidance for the International students visa compliance prototype.">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
  <title>${escape(label)} | ${applicationTitle}</title>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <a class="skip-link" href="#document">Skip to the document</a>
  <header class="masthead">
    <div class="header-inner">
      <img class="institution-logo" src="imperial-college-london.png" alt="Imperial College London" width="542" height="143">
      <p class="eyebrow">Life Sciences · Postgraduate research</p>
      <a class="site-title" href="index.html">${applicationTitle}</a>
      <p>Academic engagement monitoring and supervisory meeting records</p>
      <span class="site-label">Project documentation</span>
    </div>
  </header>
  <div class="page-layout">
    <aside class="sidebar">
      <nav aria-label="Documentation">${navigation}</nav>
      <div class="source-note"><a href="${repository}">Application source on GitHub</a><p>The source repository is private. Request access from its owner to install the application.</p></div>
    </aside>
    <main id="document" tabindex="-1">
      <div class="document-label">${escape(label)}</div>
      <details class="contents"><summary>On this page</summary><ul>${contents}</ul></details>
      <article>${body}</article>
      <div class="document-source"><a href="${repository}/blob/main/${source}">View the source document on GitHub</a></div>
    </main>
  </div>
  <footer><p>Independent prototype for Life Sciences. No official Imperial College London endorsement is claimed.</p></footer>
</body>
</html>`;
  await writeFile(resolve(output, destination), html);
  builtPages.push({ destination, ids, links });
}

// Fail the build if an internal page or section link would be broken.
for (const page of builtPages) {
  for (const link of page.links) {
    if (/^(https?:|mailto:)/i.test(link)) continue;
    const [route, hash] = link.split("#");
    const target = builtPages.find((p) => p.destination === (route || page.destination));
    if (!target || (hash && !target.ids.has(decodeURIComponent(hash))))
      throw new Error(`Broken internal link: ${page.destination} -> ${link}`);
  }
}
await build({
  configFile: false,
  root: resolve(directory, "simulator"),
  base: "./",
  publicDir: false,
  plugins: [react()],
  build: { outDir: output, emptyOutDir: false, sourcemap: false },
});
for (const asset of ["branding", "templates", "fonts"])
  await cp(resolve(root, "public", asset), resolve(output, asset), { recursive: true });
await mkdir(resolve(output, "setup"), { recursive: true });
await copyFile(resolve(directory, "setup/index.html"), resolve(output, "installation.html"));
for (const asset of ["guide.css", "guide.js", "routes.js"])
  await copyFile(resolve(directory, "setup", asset), resolve(output, "setup", asset));
for (const route of Object.values(installationRoutes)) {
  for (const step of route.steps) {
    for (const [, link] of step.links || []) {
      if (/^https?:\/\//.test(link)) continue;
      const [file, anchor] = link.split("#");
      if (!/^[a-z-]+\.html$/.test(file)) throw new Error(`Unexpected installation guide link: ${link}`);
      const html = await readFile(resolve(output, file), "utf8");
      if (anchor && !html.includes(`id="${anchor}"`)) throw new Error(`Broken installation guide anchor: ${link}`);
    }
  }
}
const entry = await readFile(resolve(output, "index.html"), "utf8");
if (!entry.includes('type="module"') || entry.includes('src="/assets/')) throw new Error("Simulator must include a script and work under a repository subpath.");
console.log(`Built the simulator and installation walkthrough; checked ${pages.length} guides and ${Object.keys(installationRoutes).length} installation routes in ${output}`);
