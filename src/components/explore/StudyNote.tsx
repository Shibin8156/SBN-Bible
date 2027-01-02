import {useState} from 'react'
import {NotebookPen, ChevronDown} from 'lucide-react'

export function StudyNote({id,ml}:{id:string,ml:boolean}){
 return <Note key={id} storage={'sbn-explore-note-v1:'+id} ml={ml}/>
}

function Note({storage,ml}:{storage:string,ml:boolean}){
 const [failed,setFailed]=useState(false)
 const [value,setValue]=useState(()=>{try{return localStorage.getItem(storage)||''}catch{return ''}})
 return <details className="study-note">
 <summary><NotebookPen size={17}/>{ml?'എന്റെ കുറിപ്പ്':'My note'}{value.trim()&&<span>{value.trim().slice(0,70)}</span>}<ChevronDown size={16}/></summary>
 <textarea rows={4} aria-label={ml?'എന്റെ കുറിപ്പ്':'My note'} placeholder={ml?'എന്താണ് മനസ്സിലായത്?':'What did you notice?'} value={value}
 onChange={event=>{
 const next=event.target.value
 setValue(next)
 try{if(next)localStorage.setItem(storage,next);else localStorage.removeItem(storage);setFailed(false)}catch{setFailed(true)}
 }}/>
 <small role="status">{failed?(ml?'സൂക്ഷിക്കാൻ കഴിഞ്ഞില്ല':'Unable to save. Copy your text before leaving.'):(ml?'ഈ ബ്രൗസറിൽ മാത്രം സൂക്ഷിക്കുന്നു':'Autosaves in this browser only')}</small>
 </details>
}
