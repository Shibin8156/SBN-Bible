import {useState, type ReactNode} from 'react'
import {Compass,BookOpen,Users,Layers,Images,Bookmark,ArrowUpRight,Check,Shuffle,X,GraduationCap} from 'lucide-react'
import type {ExploreSection as S} from '../../types/bible'
import {BOOK_ENCYCLOPEDIA,CHARACTERS_DATA,PLACES_DATA,TOPICS_CUSTOMS_DATA,TIMELINE_EVENTS,VISUAL_GALLERY} from '../../data/encyclopedia'
import {ORIGINAL_WORDS_DATA} from '../../data/original-words'
import {CROSS_REFERENCES_DATA} from '../../data/cross-references'
import hero from '../../assets/images/explore_archive_hero_1798279225107.jpg'
import './discovery.css'

export type Entry={section:S,id:string,en:string,ml:string,refs:string[],extra?:string,image?:string}
const entries:Entry[]=[
 ...BOOK_ENCYCLOPEDIA.map(b=>({section:'books' as const,id:b.bookId,en:b.nameEn,ml:b.nameMl,refs:b.keyVerses,extra:b.authorEn+' '+b.authorMl})),
 ...CHARACTERS_DATA.map(c=>({section:'characters' as const,id:c.id,en:c.nameEn,ml:c.nameMl,refs:c.keyRefs,image:c.imageUrl,extra:c.titleRoleEn+' '+c.titleRoleMl})),
 ...PLACES_DATA.map(p=>({section:'places' as const,id:p.id,en:p.ancientNameEn,ml:p.ancientNameMl,refs:p.keyVerses,image:p.imageUrl,extra:p.modernName+' '+p.country})),
 ...TOPICS_CUSTOMS_DATA.map(t=>({section:'topics' as const,id:t.id,en:t.titleEn,ml:t.titleMl,refs:t.keyVerses,extra:t.summaryEn+' '+t.summaryMl})),
 ...TIMELINE_EVENTS.map(t=>({section:'timeline' as const,id:t.id,en:t.titleEn,ml:t.titleMl,refs:t.verseRefs})),
 ...VISUAL_GALLERY.map(t=>({section:'visuals' as const,id:t.id,en:t.titleEn,ml:t.titleMl,refs:[],image:t.imageUrl})),
 ...ORIGINAL_WORDS_DATA.map(w=>({section:'languages' as const,id:w.verseKey+'-'+w.wordPosition,en:w.transliteration+' · '+w.lemma,ml:w.lexicalMeaningMl+' · '+w.lemma,refs:[w.verseKey],extra:w.strongsId+' '+w.lexicalMeaningEn})),
 ...CROSS_REFERENCES_DATA.map(x=>({section:'crossrefs' as const,id:x.id,en:x.fromVerseKey+' → '+x.toRefLabelEn,ml:x.fromVerseKey+' → '+x.toRefLabelMl,refs:[x.fromVerseKey,x.toVerseKey],extra:x.explanationEn+' '+x.explanationMl}))
]
const key=(e:Entry)=>e.section+':'+e.id
const index=new Map(entries.map(e=>[key(e),e]))
function useList(name:string){
 const storage='sbn-discover-'+name
 const [list,set]=useState<string[]>(()=>{try{const v=JSON.parse(localStorage.getItem(storage)||'[]');return Array.isArray(v)?v.filter(x=>typeof x==='string'):[]}catch{return []}})
 return [list,(next:string[])=>{set(next);try{localStorage.setItem(storage,JSON.stringify(next))}catch{/* session only */}}] as const
}
const paths=[
 ['Life of Jesus','യേശുവിന്റെ ജീവിതം','places:bethlehem','places:nazareth','characters:jesus','places:jerusalem'],
 ['Journeys of Paul','പൗലോസിന്റെ യാത്രകൾ','characters:paul','places:damascus','books:ACT','places:rome'],
 ['Women of the Bible','ബൈബിളിലെ സ്ത്രീകൾ','characters:ruth','characters:mary-mother','characters:samaritan-woman','characters:mary-magdalene'],
 ['Exodus','പുറപ്പാട്','characters:moses','books:EXO','books:NUM','books:DEU'],
 ['At the well','കിണറ്റിനരികിൽ','characters:samaritan-woman','places:sychar','books:JHN']
]
export function Discovery({ml,section,tabs,change,open,tool,query,children,current,read,study}:{
 ml:boolean,section:S,tabs:{id:S,label:string}[],change:(s:S)=>void,open:(e:Entry)=>void,tool:(t:'measurements'|'sanctuary3d')=>void,query:string,children:ReactNode,current:string,read:(ref:string)=>void,study:(s:string)=>void
}){
 const tr=(en:string,m:string)=>ml?m:en
 const groups:[string,typeof Compass,S[]][]=[
 [tr('Discover','കണ്ടെത്തുക'),Compass,['search']],[tr('Bible Library','പുസ്തകങ്ങൾ'),BookOpen,['books']],[tr('People & Places','ആളുകളും സ്ഥലങ്ങളും'),Users,['characters','places']],[tr('Study Tools','പഠനസഹായികൾ'),Layers,['topics','timeline','languages','crossrefs','patterns']],[tr('Visuals & Quizzes','ചിത്രങ്ങളും ക്വിസും'),Images,['visuals','quizzes']]]
 const group=groups.findIndex(g=>g[2].includes(section))
 const label=(s:S)=>tabs.find(t=>t.id===s)?.label
 const [saved,save]=useList('saved'),[recent,remember]=useList('recent'),[done,complete]=useList('steps')
 const [feature,setFeature]=useState('characters:samaritan-woman')
 const [path,setPath]=useState(0)
 const [limit,setLimit]=useState(6)
 const [selected,select]=useState('')
 const active=index.get(current||selected)
 const name=(e:Entry)=>tr(e.en,e.ml)||e.en
 function visit(e:Entry){
 const k=key(e)
 remember([k,...recent.filter(x=>x!==k)].slice(0,8))
 select(k);open(e)
 }
 function pin(e:Entry){
 const k=key(e),on=saved.includes(k)
 return <button aria-label={(on?tr('Unsave ','നീക്കുക '):tr('Save ','സൂക്ഷിക്കുക '))+name(e)} aria-pressed={on} onClick={()=>save(on?saved.filter(x=>x!==k):[k,...saved])}><Bookmark fill={on?'currentColor':'none'}/></button>
 }
 const row=(e:Entry,history=false)=><div className="ds-row" key={key(e)}>
 <button onClick={()=>visit(e)}>{e.image&&<img loading="lazy" src={e.image} alt=""/>}<span><small>{label(e.section)}</small>{name(e)}</span></button>{pin(e)}
 {history&&<button aria-label={tr('Remove ','നീക്കുക ')+name(e)} onClick={()=>remember(recent.filter(x=>x!==key(e)))}><X/></button>}</div>
 const q=query.trim().toLowerCase()
 const matches=q?entries.filter(e=>[e.en,e.ml,e.extra,...e.refs].join(' ').toLowerCase().includes(q)):[]
 const featured=index.get(feature)!
 const related=active?entries.filter(e=>e!==active&&['books','characters','places','topics'].includes(e.section)&&e.refs.some(r=>active.refs.some(a=>a.split('.').slice(0,2).join('.')===r.split('.').slice(0,2).join('.')))).slice(0,4):[]
 const steps=paths[path].slice(2).filter(k=>index.has(k))
 const home=section==='search'
 return <div className="ds">
 <nav>{groups.map(([title,Icon,ids],i)=><button key={title} aria-pressed={i===group} onClick={()=>{select('');change(ids[0])}}><Icon/>{title}</button>)}</nav>
 {!home&&<div className="ds-links">{groups[group][2].map(s=><button key={s} aria-pressed={section===s} onClick={()=>{select('');change(s)}}>{label(s)}</button>)}
 {group===3&&<button onClick={()=>tool('measurements')}>{tr('Measurements','അളവുകൾ')} ↗</button>}
 {group===4&&<button onClick={()=>tool('sanctuary3d')}>{tr('3D Sanctuary','3D മന്ദിരം')} ↗</button>}
 <button onClick={()=>change('search')}>{tr('Search all','എല്ലാം തിരയുക')}</button></div>}
 {home?<><h1>{tr('Explore Scripture','തിരുവെഴുത്ത് പര്യവേക്ഷണം ചെയ്യുക')}</h1>
 {children}
 {q?<> {tabs.map(t=>{
 const results=matches.filter(e=>e.section===t.id)
 return results.length?<section key={t.id}><h2>{t.label} · {results.length}</h2><div className="ds-grid">{results.slice(0,limit).map(e=>row(e))}</div>{results.length>limit&&<button onClick={()=>setLimit(limit+12)}>{tr('Show more','കൂടുതൽ')}</button>}</section>:null
 })}{!matches.length&&<p>{tr('No archive matches. Try another name or spelling.','ശേഖരത്തിൽ ഫലങ്ങളില്ല.')}</p>}</>:<>
 <div className="ds-links">{(['characters','places','books','topics','timeline'] as S[]).map(s=><button key={s} onClick={()=>change(s)}>{label(s)} <ArrowUpRight/></button>)}</div>
 <div className="ds-feature" style={{backgroundImage:'linear-gradient(90deg,#0b132efc 5%,#111731bc 50%,#11173122),url("'+(featured.image||hero)+'")'}}>
 <small>{label(featured.section)}</small><h2>{name(featured)}</h2>
 <div className="ds-links"><button onClick={()=>visit(featured)}>{tr('Explore','കാണുക')} <ArrowUpRight/></button>
 <button onClick={()=>{const pool=entries.filter(e=>e.image&&e!==featured);setFeature(key(pool[Math.floor(Math.random()*pool.length)]))}}><Shuffle/>{tr('Surprise me','മറ്റൊന്ന്')}</button>{pin(featured)}</div></div>
 {[recent,saved].map((ids,i)=>ids.length>0&&<section key={i}><h2>{i?tr('My discoveries','സൂക്ഷിച്ചവ'):tr('Continue exploring','തുടരുക')}</h2><div className="ds-grid">{ids.map(k=>index.get(k)&&row(index.get(k)!,!i))}</div></section>)}
 <section><h2>{tr('Learning paths','പഠനപാതകൾ')}</h2><div className="ds-links">{paths.map((p,i)=><button key={i} aria-pressed={path===i} onClick={()=>setPath(i)}>{p[ml?1:0]}</button>)}</div>
 <progress max={steps.length} value={steps.filter(k=>done.includes(path+k)).length}/> {steps.filter(k=>done.includes(path+k)).length} / {steps.length}
 <div className="ds-grid">{steps.map((k,i)=>{const checked=done.includes(path+k);return <div key={k} className="ds-row"><button onClick={()=>visit(index.get(k)!)}>{i+1}. {name(index.get(k)!)}</button><button aria-label={tr('Complete ','പൂർത്തിയാക്കുക ')+name(index.get(k)!)} aria-pressed={checked} onClick={()=>complete(checked?done.filter(x=>x!==path+k):[...done,path+k])}><Check/></button></div>})}</div></section>
 <div className="ds-links">{groups[3][2].map(s=><button key={s} onClick={()=>change(s)}>{label(s)}</button>)}</div></>}</>:active?.section===section&&<><div className="ds-links"><strong>{name(active)}</strong>{pin(active)}{active.refs[0]&&<button onClick={()=>read(active.section==='books'?active.id+'.1.1':active.refs[0])}><BookOpen/>{tr('Read in Bible','വായിക്കുക')}</button>}<button onClick={()=>study(name(active))}><GraduationCap/>{tr('Study deeper','പഠിക്കുക')}</button></div>
 {related.length>0&&<details><summary>{tr('In related chapters','ബന്ധപ്പെട്ട അധ്യായങ്ങളിൽ')}</summary><div className="ds-grid">{related.map(e=>row(e))}</div></details>}</>}
 </div>
}
