import { readFile, writeFile } from "node:fs/promises";
const source = new URL("../lib/student-rights.json", import.meta.url);
const rights = JSON.parse(await readFile(source, "utf8"));
const content = [`# ${rights.title}`, rights.intro, `Sources checked **${rights.reviewed}**. ${rights.scope}`,
  ...rights.sections.flatMap(s => [`## ${s.title}`, s.summary, `**What you can do.** ${s.action}`,
    s.links.map(l => `- [${l.label}](${l.url})`).join("\n")]),
  "## Departmental use of this section",
  "DoLS should appoint a content owner to review these links and summaries when relevant rules change, and before a departmental rollout. The section provides information and signposting. It does not submit data requests, complaints, appeals or immigration applications. Administrators should provide the current institutional contacts and procedures through approved internal channels.",
  "[DoLS operating guide](../README.md) · [Simulator walkthrough](SIMULATOR.md)"];
await writeFile(new URL("../docs/STUDENT_RIGHTS.md", import.meta.url), content.join("\n\n") + "\n");
