import { useState } from 'react';
import type { ReactNode } from 'react';
import type { WorshipScheduleItem } from '../../lib/projector-sync';
import { parseWorshipScheduleImport } from '../../lib/projector-sync';
import { loadSongUsageLog } from '../../lib/service-plan';
import type { RecentProjectorVerse } from '../../lib/recent-projector-verses';

const KEY = 'sbn-live-home-saved-plans-v1';
interface Plan { id: string; name: string; items: WorshipScheduleItem[] }
export const HOME_TEMPLATES = [
  { id: 'bible-study', name: 'Bible Study', steps: ['Welcome to Bible Study', 'Opening Prayer', 'Scripture Reading', 'Study & Discussion', 'Closing Prayer'] },
  { id: 'prayer', name: 'Prayer Meeting', steps: ['Welcome to Prayer Meeting', 'Praise & Thanksgiving', 'Prayer Requests', 'Intercession', 'Closing Prayer'] },
  { id: 'youth', name: 'Youth Meeting', steps: ['Welcome to Youth Fellowship', 'Praise & Worship', 'Scripture & Message', 'Discussion & Reflection', 'Closing Prayer'] },
];
export function buildHomeTemplate(id: string): WorshipScheduleItem[] {
  const template = HOME_TEMPLATES.find(t => t.id === id);
  return template ? template.steps.map((title, i) => ({ id: `tpl-${id}-${i}`, kind: 'custom', title, sectionLabel: title, plannedMinutes: i === 3 ? 20 : 5, slides: [title], slidesSecondary: [] })) : [];
}

export function HomeServiceLibrary(p: {
  queue: WorshipScheduleItem[]; recent: RecentProjectorVerse[]; ml: boolean;
  onAppend: (items: WorshipScheduleItem[]) => void; onEmpty: () => void;
  onVerse: (entry: RecentProjectorVerse) => void; onPin: (id: string) => void;
  onSong: (id: number) => Promise<void>; scenes: ReactNode;
}) {
  const [plans, setPlans] = useState<Plan[]>(() => {
    try { const raw = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(raw) ? raw.flatMap(v => {
      const items = parseWorshipScheduleImport(JSON.stringify(v.items));
      return items && typeof v.name === 'string' && typeof v.id === 'string' ? [{id:v.id,name:v.name,items}] : [];
    }) : []; } catch { return []; }
  });
  const [name, setName] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState<number | null>(null);
  const songs = loadSongUsageLog().slice().reverse().filter((s,i,a)=>a.findIndex(v=>v.songId===s.songId)===i).slice(0,6);
  function persist(next: Plan[]) { try { localStorage.setItem(KEY, JSON.stringify(next)); setPlans(next); return true; } catch { setNotice('Could not save on this device. Export your queue as a backup.'); return false; } }
  return <div className="live-home-library">
    <section className="live-home-section"><div className="live-home-heading"><h2>{p.ml?'കൂടുതൽ സർവീസ് പ്ലാനുകൾ':'More service templates'}</h2><span>Editable outlines · added to your queue</span></div>
      <div className="live-home-plans">{HOME_TEMPLATES.map(t=><button key={t.id} onClick={()=>{p.onAppend(buildHomeTemplate(t.id));setNotice(`${t.name} added to your queue.`);}}><span><strong>{t.name}</strong><small>{t.steps.length} sections · customize in the queue</small></span></button>)}<button onClick={p.onEmpty}><span><strong>Empty Service</strong><small>Start a fresh queue — current output stays live</small></span></button></div>
    </section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{p.ml?'സേവ് ചെയ്ത പ്ലാനുകൾ':'Saved service plans'}</h2><span>Stored on this device</span></div>
      <form className="live-home-save" onSubmit={e=>{e.preventDefault();if(!name.trim()||!p.queue.length)return;if(persist([...plans,{id:crypto.randomUUID(),name:name.trim(),items:JSON.parse(JSON.stringify(p.queue))}])){setName('');setNotice('Service plan saved.');}}}><input aria-label="Service plan name" value={name} onChange={e=>setName(e.target.value)} placeholder="Name this service plan" maxLength={80}/><button disabled={!name.trim()||!p.queue.length}>Save current queue</button></form>
      {!plans.length&&<p>No saved plans yet. Build your queue, then save it here.</p>}
      <div className="live-home-plans">{plans.map(plan=><div className="live-home-saved" key={plan.id}><strong>{plan.name}</strong><small>{plan.items.length} items</small><button onClick={()=>{p.onAppend(plan.items);setNotice(`${plan.name} added to your queue.`);}}>Add to queue</button><button aria-label={`Delete saved plan ${plan.name}`} onClick={()=>{if(window.confirm(`Delete saved plan “${plan.name}”?`))persist(plans.filter(v=>v.id!==plan.id));}}>Delete</button></div>)}</div>
    </section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{p.ml?'സമീപകാല വാക്യങ്ങളും പിൻ ചെയ്തവയും':'Recent & pinned passages'}</h2></div>{!p.recent.length&&<p>Passages you project appear here.</p>}<div className="live-home-plans">{[...p.recent].sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.openedAt-a.openedAt).slice(0,8).map(v=><div className="live-home-saved" key={v.id}><button onClick={()=>p.onVerse(v)}><strong>{p.ml?v.referenceMl:v.referenceEn}</strong><small>Project passage</small></button><button aria-label={`${v.pinned?'Unpin':'Pin'} ${v.referenceEn}`} aria-pressed={v.pinned} onClick={()=>p.onPin(v.id)}>{v.pinned?'Pinned':'Pin'}</button></div>)}</div></section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{p.ml?'സമീപകാല ഗാനങ്ങൾ':'Recent songs'}</h2></div>{!songs.length&&<p>Songs you project appear here.</p>}<div className="live-home-plans">{songs.map(s=><button disabled={busy!==null} key={s.songId} onClick={async()=>{setBusy(s.songId);try{await p.onSong(s.songId);}catch{setNotice('Could not load this song. Check your connection or open it from Songs.');}finally{setBusy(null);}}}><span><strong>{busy===s.songId?'Loading…':s.nativeTitle||s.title}</strong><small>Project song · {new Date(s.projectedAt).toLocaleDateString()}</small></span></button>)}</div></section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{p.ml?'സേവ് ചെയ്ത ലുക്കുകൾ':'Saved looks & scene presets'}</h2></div>{p.scenes}</section>
    <p role="status" aria-live="polite">{notice}</p>
  </div>;
}
