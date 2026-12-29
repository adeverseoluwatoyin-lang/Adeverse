export type ADEVERSEVoiceGender='female'|'male'|'neutral'
export type ADEVERSEVoiceProfile={id:string;name:string;gender:ADEVERSEVoiceGender;style:string;description:string;pitch:number;rate:number;keywords:string[]}
export const ADEVERSE_VOICE_KEY='adeverse-global-voice-profile'
export const ADEVERSE_DEVICE_VOICE_KEY='adeverse-global-device-voice'
export const ADEVERSE_VOICE_PROFILES:ADEVERSEVoiceProfile[]=[
{id:'marcus',name:'Marcus',gender:'male',style:'Deep & confident',description:'A composed male narrator for guidance and announcements.',pitch:.78,rate:.94,keywords:['male','man','david','daniel','alex','thomas','aaron','james','mark']},
{id:'tunde',name:'Tunde',gender:'male',style:'Warm Nigerian energy',description:'A lively male voice profile for friendly, energetic moments.',pitch:.9,rate:1.02,keywords:['male','man','nigeria','tunde','oluw','ayo','chidi','en-ng']},
{id:'daniel',name:'Daniel',gender:'male',style:'Clear & professional',description:'A balanced male presenter for learning and productivity.',pitch:.96,rate:1,keywords:['male','man','daniel','guy','ryan','matthew']},
{id:'amara',name:'Amara',gender:'female',style:'Warm & friendly',description:'A welcoming female voice for everyday conversations.',pitch:1.08,rate:.98,keywords:['female','woman','zira','samantha','victoria','karen','susan','aria']},
{id:'zara',name:'Zara',gender:'female',style:'Bright & energetic',description:'An upbeat female voice for games and celebrations.',pitch:1.2,rate:1.08,keywords:['female','woman','aria','jenny','natasha','salli']},
{id:'nia',name:'Nia',gender:'female',style:'Calm & reassuring',description:'A gentle female voice for reflective and focused spaces.',pitch:1.02,rate:.9,keywords:['female','woman','serena','moira','tessa','ava']},
{id:'atlas',name:'Atlas',gender:'neutral',style:'Cinematic & measured',description:'A lower, deliberate neutral-style narrator.',pitch:.88,rate:.88,keywords:['neutral','google','natural']}
]
export function getADEVERSEProfile(id?:string){const key=id||safeGet(ADEVERSE_VOICE_KEY)||'marcus';return ADEVERSE_VOICE_PROFILES.find(p=>p.id===key)||ADEVERSE_VOICE_PROFILES[0]}
function safeGet(key:string){try{return localStorage.getItem(key)||''}catch{return ''}}
export function getADEVERSEVoices():SpeechSynthesisVoice[]{if(typeof window==='undefined'||!('speechSynthesis'in window))return[];return window.speechSynthesis.getVoices()}
export function chooseADEVERSEDeviceVoice(profile=getADEVERSEProfile()):SpeechSynthesisVoice|undefined{
 const voices=getADEVERSEVoices();const saved=safeGet(ADEVERSE_DEVICE_VOICE_KEY)
 if(saved){const exact=voices.find(v=>v.voiceURI===saved);if(exact)return exact}
 const english=voices.filter(v=>/^en([_-]|$)/i.test(v.lang));const pool=english.length?english:voices
 const score=(v:SpeechSynthesisVoice)=>{const name=(v.name+' '+v.lang).toLowerCase();let n=0;for(const k of profile.keywords)if(name.includes(k))n+=k.length>4?4:2;if(profile.gender==='male'&&/female|woman|zira|samantha|victoria|karen/.test(name))n-=8;if(profile.gender==='female'&&/male|david|daniel|thomas/.test(name))n-=8;if(v.default)n+=.25;if(v.localService)n+=.1;return n}
 return [...pool].sort((a,b)=>score(b)-score(a))[0]
}
export function makeADEVERSEUtterance(text:string,profileId?:string){const profile=getADEVERSEProfile(profileId);const utterance=new SpeechSynthesisUtterance(text);const voice=chooseADEVERSEDeviceVoice(profile);if(voice)utterance.voice=voice;utterance.rate=profile.rate;utterance.pitch=profile.pitch;utterance.volume=1;return utterance}
export function speakADEVERSE(text:string,profileId?:string){if(typeof window==='undefined'||!('speechSynthesis'in window)||!text.trim())return;window.speechSynthesis.cancel();window.speechSynthesis.speak(makeADEVERSEUtterance(text,profileId))}


/** Select a stable voice identity for a character instead of inheriting the user's global narrator voice. */
export function getADEVERSECharacterVoice(characterId:string, gender?:string):string {
 const id=characterId.toLowerCase()
 const female=['amara','zara','nia','woman','female','sophia','aisha','amina']
 const male=['marcus','tunde','daniel','oliver','man','male','david','james']
 if(female.some(token=>id.includes(token))) return id.includes('zara')?'zara':id.includes('nia')?'nia':'amara'
 if(male.some(token=>id.includes(token))) return id.includes('tunde')?'tunde':id.includes('oliver')?'daniel':'marcus'
 const isFemale=/woman|female/i.test(gender||'')
 const pool=isFemale?['amara','zara','nia']:['marcus','tunde','daniel']
 let hash=0
 for(let i=0;i<characterId.length;i++) hash=(hash*31+characterId.charCodeAt(i))|0
 return pool[Math.abs(hash)%pool.length]
}
export function speakADEVERSECharacter(text:string,characterId:string,gender?:string){
 speakADEVERSE(text,getADEVERSECharacterVoice(characterId,gender))
}
