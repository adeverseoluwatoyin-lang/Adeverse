import { useMemo, useState } from 'react'
import { BookOpen, ChevronRight, HeartPulse, Pill, RotateCcw, Search, ShieldCheck, Stethoscope } from 'lucide-react'

type ReferenceTab = 'Dictionary' | 'Disease Library' | 'Medicines' | 'First Aid' | 'Flashcards'
const terms = [
  ['Homeostasis','The regulation of the internal environment within ranges compatible with normal cell function.'],
  ['Anatomy','The study of the structure and relationships of body parts.'],
  ['Physiology','The study of how cells, tissues, organs and systems function.'],
  ['Pathology','The study of disease, including its causes and structural and functional effects.'],
  ['Aetiology','The cause or origin of a disease or condition.'],
  ['Pathogenesis','The biological mechanisms through which a disease develops.'],
  ['Haematology','The study of blood, blood-forming tissues and related disorders.'],
  ['Histology','The microscopic study of tissues and their organisation.'],
  ['Immunity','The ability of the body to recognise and respond to potentially harmful foreign material.'],
  ['Pharmacokinetics','What the body does to a medicine: absorption, distribution, metabolism and excretion.'],
  ['Pharmacodynamics','What a medicine does to the body, including its mechanisms and effects.'],
  ['Epidemiology','The study of the distribution and determinants of health-related states in populations.'],
  ['Incidence','The occurrence of new cases in a defined population over a specified period.'],
  ['Prevalence','The proportion of a population with a condition at a specified point or period.'],
  ['Differential diagnosis','A clinician’s structured consideration of possible explanations for a presentation.'],
  ['Sensitivity','The proportion of people with a condition who have a positive test result.'],
  ['Specificity','The proportion of people without a condition who have a negative test result.'],
  ['Antimicrobial resistance','The ability of microorganisms to survive or grow despite medicines designed to inhibit or kill them.'],
]
const diseases = [
  { name:'Malaria', area:'Infectious disease', cause:'Infection by Plasmodium parasites, transmitted through bites from infected female Anopheles mosquitoes.', science:'Parasites enter the bloodstream and infect liver cells before red blood cell stages contribute to illness. Species and disease severity vary.', learning:'Study parasite life cycle, transmission, epidemiology, prevention and the principles of laboratory confirmation.', prevention:'Mosquito control, insecticide-treated nets, appropriate preventive strategies and prompt assessment by qualified health professionals.' },
  { name:'Tuberculosis', area:'Infectious disease', cause:'Disease caused by Mycobacterium tuberculosis bacteria, most often affecting the lungs.', science:'Transmission is mainly airborne. Infection may be latent or active; immune responses and tissue inflammation shape disease progression.', learning:'Explore airborne transmission, granulomatous inflammation, screening concepts, laboratory testing and public-health control.', prevention:'Ventilation, early evaluation, appropriate infection-control measures and completion of clinician-directed treatment.' },
  { name:'Type 2 diabetes', area:'Metabolic disease', cause:'A multifactorial metabolic condition involving insulin resistance and progressive impairment of insulin secretion.', science:'Glucose regulation is disrupted through interactions among pancreatic beta cells, liver, skeletal muscle, adipose tissue and other factors.', learning:'Review insulin physiology, glucose homeostasis, risk factors, long-term complications and population prevention.', prevention:'Healthy food environments, regular physical activity, risk awareness and evidence-based preventive care.' },
  { name:'Hypertension', area:'Cardiovascular health', cause:'Persistently elevated arterial blood pressure, with primary and secondary causes.', science:'Blood pressure reflects cardiac output and systemic vascular resistance, influenced by renal, neural, hormonal and vascular regulation.', learning:'Study pressure regulation, measurement principles, population risk and target-organ effects.', prevention:'Understand population-level risk reduction and the importance of accurate measurement and professional assessment.' },
  { name:'Sickle cell disease', area:'Genetic haematology', cause:'A group of inherited haemoglobin disorders involving haemoglobin S.', science:'Deoxygenated haemoglobin S can polymerise, changing red-cell shape and contributing to haemolysis, vaso-occlusion and organ injury.', learning:'Connect inheritance, haemoglobin structure, red-cell physiology, haematology and health-system support.', prevention:'Genetic counselling and screening programmes can support informed decisions; care plans require specialist teams.' },
  { name:'Cholera', area:'Infectious disease', cause:'An acute intestinal infection caused by toxigenic Vibrio cholerae, usually acquired through contaminated water or food.', science:'Cholera toxin alters intestinal ion transport, causing large-volume watery diarrhoea and potentially rapid fluid loss.', learning:'Study water and sanitation, toxin action, outbreak investigation, oral rehydration principles and public-health response.', prevention:'Safe water, sanitation, hygiene, food safety and public-health vaccination programmes where recommended.' },
]
const medicines = [
  { name:'Antibiotics', group:'Antibacterial medicines', action:'Act against susceptible bacteria through mechanisms such as cell-wall disruption, protein-synthesis inhibition or interference with nucleic-acid processes.', safety:'They do not treat viral infections. Selection depends on the infection, organism, resistance patterns, allergies and clinical assessment. Misuse contributes to antimicrobial resistance.' },
  { name:'Antimalarial medicines', group:'Antiparasitic medicines', action:'Different classes act on different stages or processes in the Plasmodium life cycle.', safety:'Choice depends on species, disease severity, resistance patterns, pregnancy status and other clinical factors. This reference is not a treatment guide.' },
  { name:'Analgesics', group:'Pain-relieving medicines', action:'A broad group that reduces pain through different central or peripheral mechanisms.', safety:'Risks differ by medicine and person, including effects on the liver, kidneys, stomach, breathing or interactions. Follow qualified professional guidance and product information.' },
  { name:'Antihypertensives', group:'Cardiovascular medicines', action:'Lower blood pressure through mechanisms that may alter vascular tone, fluid balance, cardiac activity or hormonal pathways.', safety:'Classes are not interchangeable. Monitoring, contraindications, interactions and individual assessment matter.' },
  { name:'Insulin', group:'Hormone therapy', action:'Supports cellular glucose uptake and metabolic regulation; different formulations have different time-action profiles.', safety:'Insulin errors can cause severe hypoglycaemia. It requires an individualised clinician-led plan and safe storage and handling.' },
  { name:'Vaccines', group:'Immunisation', action:'Expose the immune system to antigens or antigen instructions so immune memory can develop without the risks of the corresponding natural infection.', safety:'Schedules and recommendations vary by age, health status, product and jurisdiction. Use current national guidance and qualified services.' },
]
const cards = [
  ['What is negative feedback?','A control process in which a response reduces the initial change, helping maintain a regulated variable within a workable range.'],
  ['What is the difference between incidence and prevalence?','Incidence counts new cases over time; prevalence describes existing cases at a point or across a defined period.'],
  ['What does ADME stand for?','Absorption, Distribution, Metabolism and Excretion — the four broad processes used to describe pharmacokinetics.'],
  ['What is a pathogen?','A biological agent capable of causing disease, such as certain bacteria, viruses, fungi or parasites.'],
  ['What is haemoglobin?','An iron-containing protein in red blood cells that binds oxygen and contributes to carbon dioxide transport.'],
  ['What is inflammation?','A coordinated tissue response to harmful stimuli or injury involving vascular, cellular and molecular processes.'],
]
export default function MedicineReferenceLibrary() {
  const [tab,setTab] = useState<ReferenceTab>('Dictionary')
  const [query,setQuery] = useState('')
  const [selected,setSelected] = useState<string | null>(null)
  const [cardIndex,setCardIndex] = useState(0)
  const [revealed,setRevealed] = useState(false)
  const filteredTerms = useMemo(()=>terms.filter(([name,definition])=>(name+' '+definition).toLowerCase().includes(query.toLowerCase())),[query])
  const filteredDiseases = useMemo(()=>diseases.filter(item=>(item.name+' '+item.area+' '+item.cause).toLowerCase().includes(query.toLowerCase())),[query])
  const filteredMedicines = useMemo(()=>medicines.filter(item=>(item.name+' '+item.group+' '+item.action).toLowerCase().includes(query.toLowerCase())),[query])
  const selectedDisease = diseases.find(item=>item.name===selected)
  const selectedMedicine = medicines.find(item=>item.name===selected)
  const tabs:ReferenceTab[]=['Dictionary','Disease Library','Medicines','First Aid','Flashcards']
  return <section className="mh-reference">
    <div className="mh-section-title"><div><span>MEDICAL KNOWLEDGE BASE</span><h2>Reference Library</h2><p>Explore core terminology, disease mechanisms, medicine science and emergency-response learning.</p></div></div>
    <nav className="mh-reference-tabs" aria-label="Reference library sections">{tabs.map(item=><button key={item} className={tab===item?'active':''} onClick={()=>{setTab(item);setQuery('');setSelected(null)}}>{item}</button>)}</nav>
    {tab!=='First Aid' && tab!=='Flashcards' && <label className="mh-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={tab==='Dictionary'?'Search medical terms…':tab==='Disease Library'?'Search conditions and mechanisms…':'Search medicine classes…'}/></label>}
    {tab==='Dictionary' && <div className="mh-reference-list">{filteredTerms.map(([name,definition])=><article key={name}><b>{name}</b><p>{definition}</p></article>)}</div>}
    {tab==='Disease Library' && (selectedDisease ? <article className="mh-reference-detail"><button className="mh-back" onClick={()=>setSelected(null)}>← All conditions</button><span>{selectedDisease.area}</span><h3>{selectedDisease.name}</h3><h4>Cause and context</h4><p>{selectedDisease.cause}</p><h4>What happens in the body?</h4><p>{selectedDisease.science}</p><h4>Study focus</h4><p>{selectedDisease.learning}</p><h4>Prevention and public health</h4><p>{selectedDisease.prevention}</p><div className="mh-learning-note"><ShieldCheck size={17}/> This is a learning summary, not a diagnostic checklist or treatment recommendation.</div></article>:<div className="mh-reference-grid">{filteredDiseases.map(item=><button key={item.name} onClick={()=>setSelected(item.name)}><span>{item.area}</span><b>{item.name}</b><p>{item.cause}</p><small>Explore disease pathway <ChevronRight size={14}/></small></button>)}</div>)}
    {tab==='Medicines' && (selectedMedicine ? <article className="mh-reference-detail"><button className="mh-back" onClick={()=>setSelected(null)}>← All medicine classes</button><span>{selectedMedicine.group}</span><h3>{selectedMedicine.name}</h3><h4>Scientific overview</h4><p>{selectedMedicine.action}</p><h4>Safety and responsible use</h4><p>{selectedMedicine.safety}</p><div className="mh-learning-note"><Pill size={17}/> Educational pharmacology only. No doses, prescriptions or personalised medication advice are provided.</div></article>:<div className="mh-reference-grid">{filteredMedicines.map(item=><button key={item.name} onClick={()=>setSelected(item.name)}><span>{item.group}</span><b>{item.name}</b><p>{item.action}</p><small>Study mechanisms and safety <ChevronRight size={14}/></small></button>)}</div>)}
    {tab==='First Aid' && <div className="mh-first-aid">
      <div className="mh-first-aid-alert"><HeartPulse size={22}/><div><b>In a real emergency, contact local emergency services immediately.</b><p>This section is for general education. It is not a substitute for accredited first-aid training or dispatcher instructions.</p></div></div>
      {[
        ['Make the scene safe','Check for hazards before approaching. Do not put yourself or others at risk. Use protective barriers where available.'],
        ['Check responsiveness','Speak clearly and gently tap the person. Ask someone nearby to call for emergency help and bring an AED if available.'],
        ['Check normal breathing','If the person is unresponsive and not breathing normally, treat this as a life-threatening emergency and follow dispatcher instructions.'],
        ['CPR and AED awareness','Start CPR and use an automated external defibrillator when indicated, following the emergency dispatcher and the device prompts. Accredited practical training is strongly recommended.'],
        ['Severe bleeding','Call for urgent help. Apply firm, direct pressure to the wound with a clean dressing or cloth if safe to do so. Follow dispatcher instructions.'],
        ['Burns','Stop the burning process and cool the affected area with cool running water. Do not apply ice, oils or creams. Seek urgent professional help for serious burns.'],
        ['Possible stroke','Sudden facial droop, arm weakness or speech difficulty requires immediate emergency assessment. Note when symptoms were first noticed; do not wait for symptoms to pass.'],
        ['Seizure','Protect the person from nearby hazards, cushion the head and time the seizure. Do not restrain them or put anything in their mouth. Seek emergency help for prolonged, repeated or first-time seizures.'],
      ].map(([title,body])=><article key={title}><b>{title}</b><p>{body}</p></article>)}
    </div>}
    {tab==='Flashcards' && <div className="mh-flashcard"><span>REVISION CARD {cardIndex+1} OF {cards.length}</span><button className="mh-flashcard-face" onClick={()=>setRevealed(v=>!v)}><b>{revealed?'ANSWER':'QUESTION'}</b><p>{revealed?cards[cardIndex][1]:cards[cardIndex][0]}</p><small>Tap to {revealed?'see question':'reveal answer'}</small></button><div><button onClick={()=>{setCardIndex(v=>(v+cards.length-1)%cards.length);setRevealed(false)}}>Previous</button><button onClick={()=>{setCardIndex(v=>(v+1)%cards.length);setRevealed(false)}}>Next card <ChevronRight size={15}/></button><button onClick={()=>setRevealed(false)}><RotateCcw size={14}/> Reset</button></div></div>}
    <div className="mh-reference-sources"><b>Suggested trusted learning sources</b><a href="https://www.who.int/health-topics" target="_blank" rel="noreferrer">World Health Organization</a><a href="https://medlineplus.gov/" target="_blank" rel="noreferrer">MedlinePlus</a><a href="https://www.cdc.gov/" target="_blank" rel="noreferrer">Centers for Disease Control and Prevention</a><a href="https://openstax.org/subjects/science" target="_blank" rel="noreferrer">OpenStax science textbooks</a></div>
  </section>
}
