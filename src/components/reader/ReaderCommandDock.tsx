import { BookOpenText, CheckCircle2, Columns2, NotebookPen, Search, SlidersHorizontal, Sparkles, Type } from "lucide-react";

export function ReaderCommandDock({ ml, reference, selectedCount, onSearch, onNotes, onCompare, onDisplay, onFocus }: {
  ml: boolean;
  reference: string;
  selectedCount: number;
  onSearch: () => void;
  onNotes: () => void;
  onCompare: () => void;
  onDisplay: () => void;
  onFocus: () => void;
}) {
  const actions = [
    { label: ml ? "വായിക്കുക" : "Read", icon: BookOpenText, action: onFocus, tone: "primary" },
    { label: ml ? "തിരയുക" : "Find", icon: Search, action: onSearch },
    { label: ml ? "പഠനം" : "Study", icon: Sparkles, action: onNotes },
    { label: ml ? "താരതമ്യം" : "Compare", icon: Columns2, action: onCompare },
    { label: ml ? "ദൃശ്യം" : "Display", icon: Type, action: onDisplay },
  ];
  return <section className="reader-command-dock" aria-label={ml ? "വായനാ ഉപകരണങ്ങൾ" : "Reading workspace"}>
    <div className="reader-command-intro">
      <div className="reader-command-mark"><BookOpenText/></div>
      <div><strong>{reference}</strong><span>{ml ? "ഇന്നത്തെ പഠന ഇടം" : "Your reading workspace"}</span></div>
      {selectedCount > 0 && <b><CheckCircle2/> {selectedCount} {ml ? "തിരഞ്ഞെടുത്തു" : "selected"}</b>}
    </div>
    <nav>{actions.map(({label, icon: Icon, action, tone}) =>
      <button key={label} className={tone} onClick={action}><Icon/><span>{label}</span></button>)}</nav>
    <button className="reader-command-settings" onClick={onDisplay} aria-label={ml ? "വായനാ ക്രമീകരണങ്ങൾ" : "Reading settings"}><SlidersHorizontal/></button>
  </section>;
}
