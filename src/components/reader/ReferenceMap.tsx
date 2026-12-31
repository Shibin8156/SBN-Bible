import { useState } from "react";
import type { ChapterLinkingVerse } from "../../lib/chapter-companion";

export function ReferenceMap({ title, links, ml, open, collect }: {
  title: string; links: ChapterLinkingVerse[]; ml: boolean;
  open: (link: ChapterLinkingVerse) => void; collect: (text: string) => void;
}) {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(0);
  const filtered = links.filter(link => !filter || link.relationType === filter);
  const visible = filtered.slice(page * 6, page * 6 + 6);
  const active = visible.find(link => link.id === selected) ?? visible[0];
  return <section className="reference-map">
    <label>{ml ? "ബന്ധം" : "Connection"}
      <select value={filter} onChange={event => { setFilter(event.target.value); setPage(0); }}>
        <option value="">{ml ? "എല്ലാം" : "All connections"}</option>
        {[...new Set(links.map(link => link.relationType))].map(type => <option key={type}>{type}</option>)}
      </select>
    </label>
    <div className="reference-network" aria-label={ml ? "വാക്യബന്ധങ്ങളുടെ ഭൂപടം" : "Interactive reference map"}>
      <div className="reference-origin">{title}</div>
      <div className="reference-branches">
        {visible.map(link => <button key={link.id} aria-pressed={link.id === active?.id}
          onClick={() => setSelected(link.id)}>
          <strong>{ml ? link.refLabelMl : link.refLabelEn}</strong>
          <small>{link.sourceVerse ? "v." + link.sourceVerse + " · " : ""}{link.relationType}</small>
        </button>)}
      </div>
    </div>
    {!visible.length && <p>{ml ? "ബന്ധങ്ങൾ ലഭ്യമല്ല" : "No indexed connections for this passage."}</p>}
    {active && <div aria-live="polite" className="reference-detail">
      <h3>{ml ? active.refLabelMl : active.refLabelEn}</h3>
      <p>{ml ? active.explanationMl : active.explanationEn}</p>
      {active.isBookLevel && <small>{ml ? "പുസ്തകതല ബന്ധം" : "Book-level connection"}</small>}
      <footer>
        <button onClick={() => open(active)}>{ml ? "വായിക്കുക" : "Read passage"}</button>
        <button onClick={() => collect((ml ? active.refLabelMl : active.refLabelEn) + "\n" + (ml ? active.explanationMl : active.explanationEn))}>{ml ? "കുറിപ്പിൽ ചേർക്കുക" : "Add to notes"}</button>
      </footer>
    </div>}
    {filtered.length > 6 && <footer>
      <button disabled={page === 0} onClick={() => setPage(page - 1)}>←</button>
      <span>{page + 1} / {Math.ceil(filtered.length / 6)}</span>
      <button disabled={(page + 1) * 6 >= filtered.length} onClick={() => setPage(page + 1)}>→</button>
    </footer>}
  </section>;
}
