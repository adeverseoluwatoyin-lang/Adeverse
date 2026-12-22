export type SocietyStatus = 'stranger'|'just-met'|'acquaintance'|'friend'|'family'|'rival'|'future';
export type SocietyPerson = { id:string; name:string; gender:'Woman'|'Man'; age:number; origin:string; occupation:string; personality:string; status:SocietyStatus; married:boolean; relationshipStage?:'courting'|'engaged'|'married'|'parent'; children?:number; household:string; lastEvent:string; };
const firstNames = {
  Woman:['Amara','Zainab','Aisha','Mariam','Nneka','Tomiwa','Imani','Adaeze','Sofia','Celine','Fatima','Grace','Laila','Chioma','Hannah','Maya','Nadia','Olivia','Damilola','Esther'],
  Man:['Tunde','Yusuf','Chinedu','Oluwaseun','Daniel','Oliver','Kwame','Ibrahim','David','Malik','Emeka','Samuel','Noah','Idris','Khalid','Ethan','Femi','Nathan','Kofi','Joseph']
};
const surnames=['Adebayo','Okafor','Bello','Mensah','Williams','Adeyemi','Nwosu','Johnson','Ibrahim','Clarke','Ogunleye','Hassan','Eze','Morgan','Suleiman','Campbell'];
const origins=['Nigeria','Ghana','United Kingdom','France','Kenya','South Africa','Canada','United States','Egypt','Türkiye','Japan','Brazil'];
const jobs=['Architect','Software developer','Microbiologist','Entrepreneur','Designer','Teacher','Doctor','Researcher','Photographer','Lawyer','Chef','Engineer','Musician','Accountant','Journalist','Urban planner'];
const traits=['warm and observant','ambitious and disciplined','playful and witty','calm and thoughtful','curious and adventurous','creative and expressive','reserved but kind','confident and sociable','analytical and patient','independent and practical'];
const key='adeverse-society-v1';
export function seededPeople():SocietyPerson[]{return Array.from({length:48},(_,i)=>{const gender=i%2===0?'Woman':'Man';const names=firstNames[gender];const name=names[(i*7+3)%names.length]+' '+surnames[(i*5+2)%surnames.length];return{id:'resident-'+String(i+1).padStart(3,'0'),name,gender,age:22+(i*7)%24,origin:origins[(i*3+1)%origins.length],occupation:jobs[(i*11+4)%jobs.length],personality:traits[(i*3+2)%traits.length],status:i<4?'just-met':i<8?'friend':i<10?'family':i<12?'rival':i<20?'future':'stranger',married:i===9,household:i===9?'The Bello household':'Independent household',lastEvent:i<4?'Recently encountered in ADEVERSE':i<8?'Existing friendship':'Living their own daily routine'};});}
export function loadSociety():SocietyPerson[]{try{const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw) as SocietyPerson[];if(Array.isArray(parsed)&&parsed.length>=48)return parsed;}}catch{}return seededPeople();}
export function saveSociety(people:SocietyPerson[]){try{localStorage.setItem(key,JSON.stringify(people));}catch{}}
