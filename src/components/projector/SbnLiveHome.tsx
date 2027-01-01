import { BookOpen, Music, FileText, ListOrdered, Monitor, Radio, Settings, Play, Smartphone, Tv, Mic2 } from 'lucide-react';
import type { Locale } from '../../types/bible';
import type { ReactNode } from 'react';
import { QUICK_SCRIPTURE_STARTERS } from './SbnLiveLaunchpad';
import horizon from '../../assets/images/projector_home_stage_horizon_1798376735523.jpg';
import './sbn-live-home.css';

interface Props {
  children?: ReactNode;
  locale: Locale; room: string; connected: boolean; remotes: number;
  title: string; mode: string; slides: number; queueCount: number;
  nextTitle: string; loadingRef: string | null;
  onBible: () => void; onSongs: () => void; onCustom: () => void;
  onQueue: () => void; onResume: () => void; onSettings: () => void;
  onSunday: () => void; onReference: (ref: string) => void;
  onOutput: (view: 'projector' | 'stage' | 'md' | 'broadcast' | 'remote') => void;
}

export function SbnLiveHome(p: Props) {
  const ml = p.locale === 'ml';
  const actions = [
    { name: ml ? 'ബൈബിൾ' : 'Project Bible', detail: ml ? 'വാക്യങ്ങളും വിവർത്തനങ്ങളും' : 'Find a passage or translation', Icon: BookOpen, tone: 'gold', run: p.onBible },
    { name: ml ? 'ഗാനങ്ങൾ' : 'Project Song', detail: ml ? 'ഗാനങ്ങളും സ്ലൈഡുകളും' : 'Find lyrics and arrangements', Icon: Music, tone: 'blue', run: p.onSongs },
    { name: ml ? 'പുതിയ സ്ലൈഡ്' : 'Custom Slide', detail: ml ? 'അറിയിപ്പും സന്ദേശവും' : 'Create an announcement', Icon: FileText, tone: 'violet', run: p.onCustom },
    { name: ml ? 'ആരാധന ക്രമം' : 'Service Queue', detail: `${p.queueCount} ${ml ? 'ഇനങ്ങൾ' : 'items in your service'}`, Icon: ListOrdered, tone: 'green', run: p.onQueue },
  ];
  return <div className="live-home">
    <header className="live-home-hero">
      <img src={horizon} alt="" />
      <div className="live-home-hero-content">
        <span className="live-home-eyebrow"><Radio size={14}/> SBN LIVE · {ml ? 'കൺട്രോൾ സെന്റർ' : 'CONTROL CENTER'}</span>
        <h1>{ml ? 'ആരാധനയ്ക്ക് തയ്യാറാകൂ.' : 'Ready for your service.'}</h1>
        <p>{ml ? 'വാക്യങ്ങൾ, ഗാനങ്ങൾ, സ്ക്രീനുകൾ — ഒരിടത്ത്.' : 'Scripture, worship and every screen. One workspace.'}</p>
        <div className="live-home-status"><span>Room <strong>{p.room}</strong></span><span>{p.connected ? 'Hall connected' : 'Hall not connected'}</span><span>{p.remotes} remotes</span></div>
      </div>
      <button className="live-home-settings" onClick={p.onSettings} aria-label="Open operator settings"><Settings size={19}/></button>
    </header>
    <nav className="live-home-actions" aria-label="Start projecting">
      {actions.map(({name, detail, Icon, tone, run}) => <button key={tone} className={`live-home-action ${tone}`} onClick={run}><span className="live-home-icon"><Icon size={27}/></span><strong>{name}</strong><small>{detail}</small></button>)}
    </nav>
    <section className="live-home-session" aria-label="Current session">
      <div><span className="live-home-eyebrow">{p.slides ? p.mode.toUpperCase() : 'READY'}</span><h2>{p.slides ? p.title : (ml ? 'സർവീസ് ആരംഭിക്കുക' : 'Your next service starts here')}</h2><p>{p.slides ? `${p.slides} slides · ${p.nextTitle ? `Up next: ${p.nextTitle}` : 'No next item queued'}` : 'Choose Bible, a song or a custom slide to begin.'}</p></div>
      <button className="live-home-primary" onClick={p.slides ? p.onResume : p.onBible}><Play size={17}/>{p.slides ? (ml ? 'കൺസോൾ തുറക്കുക' : 'Continue Service') : (ml ? 'ബൈബിൾ തുറക്കുക' : 'Start with Bible')}</button>
    </section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{ml ? 'സ്ക്രീനുകൾ' : 'Your screens'}</h2><button onClick={p.onSettings}>Connect & manage</button></div>
      <div className="live-home-outputs">{([
        ['projector', 'Hall', 'Audience display', Monitor], ['stage','Stage','Notes & next slide', Mic2], ['md','Music Director','Chords & keys', Music], ['broadcast','OBS','Stream overlay', Tv], ['remote','Phone Remote','Control on the go', Smartphone],
      ] as const).map(([id, name, detail, Icon])=><button key={id} onClick={()=>p.onOutput(id)}><Icon size={22}/><strong>{name}</strong><small>{detail}</small></button>)}</div>
    </section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{ml ? 'സർവീസ് തയ്യാറാക്കുക' : 'Prepare your service'}</h2><span>Saved automatically</span></div><div className="live-home-plans"><button onClick={p.onSunday}><ListOrdered size={22}/><span><strong>Sunday Worship</strong><small>Add the ready-made service plan</small></span></button><button onClick={p.onQueue}><ListOrdered size={22}/><span><strong>Build your own</strong><small>Arrange scripture, songs and notes</small></span></button></div></section>
    <section className="live-home-section"><div className="live-home-heading"><h2>{ml ? 'വേഗത്തിൽ വാക്യം തുറക്കുക' : 'Scripture shortcuts'}</h2><span>Opens on the live output</span></div><div className="live-home-references">{QUICK_SCRIPTURE_STARTERS.map(s=><button disabled={p.loadingRef !== null} key={s.ref} onClick={()=>p.onReference(s.ref)}><BookOpen size={17}/><strong>{p.loadingRef===s.ref ? 'Loading…' : ml?s.labelMl:s.labelEn}</strong><small>{ml?s.themeMl:s.themeEn}</small></button>)}</div></section>
    {p.children}
  </div>;
}
