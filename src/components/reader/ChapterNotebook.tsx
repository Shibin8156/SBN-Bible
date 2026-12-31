import { ReferenceMap } from "./ReferenceMap";
import type { ChapterCompanionData } from "../../lib/chapter-companion";
import type { VerseEntry } from "../../types/bible";
import { Network, Telescope, Wrench } from "lucide-react";
import { useEffect, useState } from "react";
import { BookOpenText, Compass, ListTree, Pencil, Save, Search } from "lucide-react";
import { offlineDb, type NoteRecord } from "../../lib/offline-db";

export function ChapterNotebook({ ml, chapterKey, title, verses, outline, context, jump, data, selected, entries, openPassage, mentor, words, compare, listen }: {
  data: ChapterCompanionData; selected:number[]; entries:VerseEntry[];
  openPassage:(slug:string,c:number,v:number)=>void; mentor:(key:string)=>void; words:(key:string)=>void;
  compare:()=>void; listen:()=>void;
  ml: boolean; chapterKey: string; title: string; verses: number[];
  outline: React.ReactNode; context: React.ReactNode; jump: (verse: number) => void;
}) {
  const [tab, setTab] = useState(0);
  const [notes, setNotes] = useState<NoteRecord[]>([]);
  const draftKey="journal.draft."+chapterKey+"."+selected.join("-");
  const [restored]=useState(()=>JSON.parse(localStorage.getItem(draftKey) || "{}"));
  const [draft,setDraft]=useState<string>(restored.draft ?? "");
  const [verse,setVerse]=useState<string>(restored.verse ?? String(selected[0] ?? ""));
  const empty={name:"",kind:"Observation",tags:"",collection:"",color:"#8875ef",pinned:false};
  const [meta,setMeta]=useState<typeof empty>(restored.meta ?? empty);
  const [byVerse,setByVerse]=useState(false);
  const [removed,setRemoved]=useState<NoteRecord>();
  const steps=["Read","Observe","Explore","Interpret","Apply","Pray"];
  const [step,setStep]=useState(Number(localStorage.getItem("guide."+chapterKey)||0));
  const passage=entries.filter(v=>selected.length?selected.includes(v.verse):v.verse===Number(verse||1));
  const focus=passage[0] ?? entries[0];
  const [answer,setAnswer]=useState("");
  const [reading,setReading]=useState<string[]>(()=>JSON.parse(localStorage.getItem("journal.plan")||"[]"));
  const [savedLinks,setSavedLinks]=useState<string[]>(()=>JSON.parse(localStorage.getItem("journal.refs")||"[]"));
  const [startX,setStartX]=useState(0);
  const [reveal,setReveal]=useState(false);
  const [all,setAll]=useState(false);
  const [library,setLibrary]=useState<NoteRecord[]>([]);
  const info=(n:NoteRecord)=>({...empty,...(n as NoteRecord & {details?:typeof empty}).details});
  const prompts:Record<string,string>={
    Observation:"What repeated words or ideas appear?",Question:"What questions does this raise?",
    Interpretation:"What does this reveal about God?",Application:"How can I apply this passage?",
    Prayer:"How can I turn this into a prayer?","Sermon idea":"Main idea • Supporting passages • Application",
    Reflection:"What stands out to me?",Reference:"How do the passages connect?"
  };
  const [editing, setEditing] = useState<NoteRecord | undefined>(restored.editing);
  useEffect(()=>{try {if(draft || meta.name) localStorage.setItem(draftKey,JSON.stringify({draft,verse,editing,meta})); else localStorage.removeItem(draftKey)} catch {setMessage("Draft storage unavailable")}},[draft,verse,editing,meta,draftKey]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const error = ml ? "കുറിപ്പുകൾ ലഭ്യമല്ല. വീണ്ടും ശ്രമിക്കുക." : "Couldn’t access notes. Please try again.";
  useEffect(() => {
    let active = true;
    offlineDb.notes.orderBy("updatedAt").reverse().toArray().then(rows => {
      if (active) setLibrary(rows); if (active) setNotes(rows.filter(n => n.targetType === "chapter" ? n.targetId === chapterKey :
        n.targetType === "verse" && n.targetId.startsWith(chapterKey + ".")).sort((a,b) => b.updatedAt-a.updatedAt));
    }).catch(() => setMessage(error));
    return () => {active = false};
  }, [chapterKey, error]);

  function clear() {
    setMeta(empty); setDraft(""); setEditing(undefined); setVerse("");
  }

  async function save() {
    if (!draft.trim() || busy) return;
    setBusy(true);
    try {
      const note: NoteRecord & {details:typeof empty} = { details:meta,
        targetType: verse ? "verse" : "chapter",
        targetId: chapterKey + (verse ? "." + verse : ""),
        title: meta.name.trim() || title + (verse ? ":" + verse : ""),
        content: draft.trim(), updatedAt: Date.now()
      };
      if (editing?.id != null) {
        note.id = editing.id;
        if (!await offlineDb.notes.update(editing.id, {...note})) throw Error();
      } else note.id = await offlineDb.notes.add(note);
      setLibrary(rows=>[note,...rows.filter(n=>n.id!==note.id)]);
      setNotes(rows => [note,...rows.filter(row => row.id !== note.id)]);
      clear(); setQuery(""); setMessage(ml ? "സൂക്ഷിച്ചു" : "Saved on this device");
    } catch { setMessage(error); }
    finally { setBusy(false); }
  }

  const results=(all?library:notes).filter(n=>[n.title,n.content,n.targetId,...Object.values(info(n))].join(" ").toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a,b)=>Number(info(b).pinned)-Number(info(a).pinned)||(byVerse?a.targetId.localeCompare(b.targetId,undefined,{numeric:true}):b.updatedAt-a.updatedAt));
  const labels=ml?["കുറിപ്പുകൾ","രൂപരേഖ","പശ്ചാത്തലം","പര്യവേക്ഷണം","ബന്ധങ്ങൾ","ഉപകരണങ്ങൾ"]:["My notes","Outline","Context","Explore","References","Tools"];
  function add(text:string,kind:string) {
    setDraft(d=>[d,text].filter(Boolean).join("\n\n"));
    setMeta(m=>({...m,kind}));setTab(0);
  }
  const links=data.linkingVerses.filter(l=>!selected.length||!l.sourceVerse||selected.includes(l.sourceVerse));
  return <div className="chapter-journal">
    {selected.length>0 && <blockquote>{passage.map(v=>v.verse+"  "+v.text).join(" ")}</blockquote>}
    <nav onTouchStart={e=>setStartX(e.touches[0].clientX)} onTouchEnd={e=>{
      const dx=startX-e.changedTouches[0].clientX;
      if(Math.abs(dx)>58)setTab(Math.max(0,Math.min(5,tab+Math.sign(dx))));
    }}>{[BookOpenText,ListTree,Compass,Telescope,Network,Wrench].map((Icon,index)=>
      <button key={index} aria-pressed={tab===index} onClick={()=>setTab(index)}><Icon/>{labels[index]}</button>)}</nav>
    {tab===1?outline:tab===2?context:tab===3?<section>
      <h3>{data.bookOverview.originalTitle}</h3>
      <p>{ml?data.bookOverview.synopsisMl:data.bookOverview.synopsisEn}</p>
      <details open><summary>Book themes</summary>{(ml?data.bookOverview.themesMl:data.bookOverview.themesEn).join(" · ")}</details>
      <details><summary>People & places</summary>
      {[...data.characters.map(c=>({name:ml?c.profile.nameMl:c.profile.nameEn,vs:c.verseNumbers})),...data.places.map(p=>({name:ml?p.place.ancientNameMl:p.place.ancientNameEn,vs:p.verseNumbers}))].map(({name,vs},i)=><div key={i}>{name} {vs.map(v=><button key={v} onClick={()=>jump(v)}>v.{v}</button>)}</div>)}</details>
      <details><summary>Original words · {data.originalWords.length}</summary>
      {data.originalWords.map((w,i)=><button key={i} onClick={()=>words(w.verseKey)}>{w.lemma} · {w.strongsId} · {ml?w.lexicalMeaningMl:w.lexicalMeaningEn}</button>)}</details>
      <details><summary>Chapter movements</summary>{data.mainPoints.map(p=><button key={p.id} onClick={()=>jump(p.verse)}>{p.verse} · {p.heading || p.excerpt}</button>)}</details>
    </section>:tab===4?<>
      <ReferenceMap title={title} links={links} ml={ml} open={l=>openPassage(l.targetBookSlug,l.targetChapter,l.targetVerse)} collect={text=>add(text,"Reference")}/>
      {!links.length && <p>No indexed links for this passage.</p>}
      {[...new Set(links.map(l=>l.relationType))].map(type=><section className="connections" key={type}><h3>{type}</h3>
      {links.filter(l=>l.relationType===type).map(l=>{
        const label=ml?l.refLabelMl:l.refLabelEn;
        const text=ml?l.explanationMl:l.explanationEn;
        return <details key={l.id}><summary>{l.sourceVerse?"v."+l.sourceVerse:title} → {label}</summary><p>{text}</p>
        <button aria-pressed={savedLinks.includes(l.id)} onClick={()=>{
          const next=savedLinks.includes(l.id)?savedLinks.filter(id=>id!==l.id):[...savedLinks,l.id];
          setSavedLinks(next);localStorage.setItem("journal.refs",JSON.stringify(next));
        }}>{savedLinks.includes(l.id)?"★ Saved":"☆ Save reference"}</button>
        <footer><button onClick={()=>openPassage(l.targetBookSlug,l.targetChapter,l.targetVerse)}>Open</button><button onClick={()=>add(label+" · "+text,"Reference")}>Add to notes</button></footer></details>
      })}</section>)}
    </>:tab===5?<><section><h3>Guided study · {steps[step] ?? "Complete"}</h3>
      <progress max={6} value={step}/>
      <p>{["Read the passage slowly.","What words recur?","Check related passages.","What does this mean?","Choose one practical action.","Write a prayer."][step]}</p>
      <footer><button onClick={()=>step===2?setTab(4):add(steps[step]+" · "+title,["Reflection","Observation","Reference","Interpretation","Application","Prayer"][step])} disabled={step===6}>Reflect</button>
      <button onClick={()=>{const next=(step+1)%7;setStep(next);localStorage.setItem("guide."+chapterKey,String(next))}}>{step===6?"Restart":"Next / skip"}</button></footer></section>
      {focus && <section><h3>Recall · {title}:{focus.verse}</h3>
        <p>{reveal?focus.text:focus.text.split(" ").map((w,i)=>i%3===1?"____":w).join(" ")}</p>
        <button onClick={()=>setReveal(!reveal)}>{reveal?"Practice again":"Reveal words"}</button>
        <details><summary>Quiz · what is the first word?</summary>
        <input value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Your answer"/>
        {answer && <small>{answer.trim().toLowerCase()===focus.text.trim().split(/\s+/)[0].toLowerCase()?"Correct":"Try again"}</small>}</details>
        <button onClick={()=>mentor(focus.verseKey)}>Ask Study Mentor</button>
        <button onClick={()=>add(passage.map(v=>v.text).join(" "),"Reflection")}>Collect passage</button>
      </section>}
      <section><h3>Reading plan</h3>
        <button onClick={()=>{
          const next=reading.includes(title)?reading.filter(t=>t!==title):[...reading,title];
          setReading(next);localStorage.setItem("journal.plan",JSON.stringify(next))
        }}>{reading.includes(title)?"Mark complete":"Add "+title}</button>
        <p>{reading.join(" → ")}</p>
      </section>
      <section><button onClick={compare}>Compare translations</button><button onClick={listen}>Listen / stop</button>
      <button onClick={()=>add(title+"\n\n1. Main idea\n\n2. Supporting passages\n\n3. Application","Sermon idea")}>Build sermon outline</button></section>
    </>:<>
      <section>
        <input aria-label="Note title" placeholder="Note title" value={meta.name} onChange={e=>setMeta({...meta,name:e.target.value})}/>
        <select aria-label="Note type" value={meta.kind} onChange={e=>setMeta({...meta,kind:e.target.value})}>{Object.keys(prompts).map(k=><option key={k}>{k}</option>)}</select>
        <small>{prompts[meta.kind]}</small>
        <select aria-label={ml ? "ഭാഗം" : "Attach note to"} disabled={busy || !!editing} value={verse} onChange={e => setVerse(e.target.value)}>
          <option value="">{title} · {ml ? "അധ്യായം" : "Whole chapter"}</option>
          {verses.map(v => <option key={v} value={v}>{title}:{v}</option>)}
        </select>
        <textarea disabled={busy} value={draft} onChange={e => {setDraft(e.target.value);setMessage("")}}
          placeholder={ml ? "ചിന്തകളും ചോദ്യങ്ങളും എഴുതുക…" : "Write a reflection or question…"} />
        <details><summary>Tags, collection & pin</summary>
          <input placeholder="Tags" value={meta.tags} onChange={e=>setMeta({...meta,tags:e.target.value})}/>
          <input placeholder="New or existing collection" list="collections" value={meta.collection} onChange={e=>setMeta({...meta,collection:e.target.value})}/>
          <datalist id="collections">{[...new Set(library.map(n=>info(n).collection).filter(Boolean))].map(c=><option key={c}>{c}</option>)}</datalist>
          <footer><input type="color" aria-label="Note colour" value={meta.color} onChange={e=>setMeta({...meta,color:e.target.value})}/>
          <button aria-pressed={meta.pinned} onClick={()=>setMeta({...meta,pinned:!meta.pinned})}>{meta.pinned?"Unpin":"Pin note"}</button></footer></details>
        <footer>
          {editing && <button disabled={busy} onClick={clear}>{ml ? "റദ്ദാക്കുക" : "Cancel"}</button>}
          {!editing && draft && <button onClick={clear}>Clear draft</button>}
          <button disabled={!draft.trim() || busy} onClick={save}><Save/>{ml ? "സൂക്ഷിക്കുക" : editing ? "Save changes" : "Save note"}</button>
        </footer>
        <small role="status">{message || (draft ? "Draft saved locally" : "")}</small>
      </section>
      <label><Search/><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={ml ? "കുറിപ്പുകൾ തിരയുക" : "Search this chapter’s notes"}/>{results.length}</label>
      <footer><button onClick={()=>setAll(!all)}>{all?"This chapter":"All notes"}</button>
      <button onClick={()=>setByVerse(!byVerse)}>{byVerse?"Sort by date":"Sort by verse"}</button>
      <a download="study-notes.json" href={"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(results,null,2))}>Export</a></footer>
      {removed && <button onClick={async()=>{await offlineDb.notes.add(removed);setLibrary(rows=>[removed,...rows]);setNotes(rows=>[removed,...rows]);setRemoved(undefined)}}>Undo deletion</button>}
      {!results.length && <small>{query?"No matching notes":"Your saved notes will appear here."}</small>}
      {results.map(n => <section key={n.id} style={{borderLeft:"4px solid "+info(n).color}}>
        <small>{info(n).pinned?"★ ":""}{info(n).kind} · {info(n).collection} {info(n).tags}</small>
        <footer>
          <button disabled={all || n.targetType !== "verse" || !!draft} onClick={() => jump(Number(n.targetId.split(".").pop()))}>{n.title}</button>
          <button disabled={all || !!draft || busy} onClick={e => {
            setMeta({...info(n),name:n.title});setEditing(n); setDraft(n.content); setMessage("");
            setVerse(n.targetType === "verse" ? n.targetId.split(".").pop()! : "");
            e.currentTarget.closest("dialog")?.scrollTo({top:0});
          }}><Pencil/>{ml ? "തിരുത്തുക" : "Edit"}</button>
        </footer>
        <p>{n.content}</p>
        {!all && !editing && <button onClick={async()=>{await offlineDb.notes.delete(n.id!);setRemoved(n);setNotes(rows=>rows.filter(r=>r.id!==n.id));setLibrary(rows=>rows.filter(r=>r.id!==n.id))}}>Delete</button>}
        <small>{new Date(n.updatedAt).toLocaleDateString()}</small>
      </section>)}
    </>}
  </div>
}
