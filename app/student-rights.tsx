"use client";
import { ExternalLink, ShieldCheck } from "lucide-react";
import rights from "../lib/student-rights.json";

export default function StudentRights() {
  return <div className="student-rights">
    <div className="page-heading"><div>
      <span className="eyebrow">INFORMATION AND SUPPORT</span>
      <h1>{rights.title}</h1><p>{rights.intro}</p>
    </div></div>
    <div className="rights-introduction"><ShieldCheck size={25} aria-hidden="true" /><div>
      <strong>Your rights remain relevant throughout the reporting process.</strong>
      <p>You can ask for an explanation, report an inaccurate record or raise an accessibility concern. Contact the department for the appropriate procedure; signing a meeting record does not resolve those concerns.</p>
    </div></div>
    <nav className="rights-index" aria-label="Student rights topics">
      {rights.sections.map(s => <a key={s.id} href={`#rights-${s.id}`}>{s.title}</a>)}
    </nav>
    <div className="rights-grid">{rights.sections.map(s => <section className="rights-card" id={`rights-${s.id}`} key={s.id}>
      <h2>{s.title}</h2><p>{s.summary}</p>
      <div className="rights-action"><h3>What you can do</h3><p>{s.action}</p></div>
      <h3>Law and official guidance</h3>
      <ul>{s.links.map(l => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.label}<ExternalLink size={13} aria-hidden="true" /></a></li>)}</ul>
    </section>)}</div>
    <p className="rights-review">Sources checked {rights.reviewed}. {rights.scope}</p>
  </div>;
}
