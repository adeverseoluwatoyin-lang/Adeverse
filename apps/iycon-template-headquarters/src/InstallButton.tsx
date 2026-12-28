import { useEffect, useState } from 'react';
type PromptEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:'accepted'|'dismissed'}>};
export default function InstallButton(){
 const [promptEvent,setPromptEvent]=useState<PromptEvent|null>(null);
 const [installed,setInstalled]=useState(false);
 const [help,setHelp]=useState(false);
 useEffect(()=>{const handler=(e:Event)=>{e.preventDefault();setPromptEvent(e as PromptEvent)};const done=()=>setInstalled(true);window.addEventListener('beforeinstallprompt',handler);window.addEventListener('appinstalled',done);if(window.matchMedia('(display-mode: standalone)').matches)setInstalled(true);return()=>{window.removeEventListener('beforeinstallprompt',handler);window.removeEventListener('appinstalled',done)}},[]);
 const install=async()=>{if(promptEvent){await promptEvent.prompt();const result=await promptEvent.userChoice;if(result.outcome==='accepted')setInstalled(true);setPromptEvent(null)}else setHelp(v=>!v)};
 return <div className="install-control"><button className="btn light" onClick={install}>{installed?'✓ App installed':'＋ Install app'}</button>{help&&<div className="install-help"><b>Install IYCON HQ</b><p><strong>iPhone / iPad:</strong> Open this page in Safari, tap Share, then choose “Add to Home Screen”.</p><p><strong>Android:</strong> Open in Chrome and choose “Install app” from the browser menu.</p><p><strong>Computer:</strong> Use the install icon in the browser address bar or menu.</p><button className="text-button" onClick={()=>setHelp(false)}>Close</button></div>}</div>
}
