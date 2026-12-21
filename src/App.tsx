import { useMemo, useState } from 'react'
import {
  Activity, ArrowDownRight, ArrowRight, Atom, AudioWaveform, BookOpen,
  Box, BrainCircuit, CalendarDays, Camera, ChevronDown, CircleHelp,
  Command, Compass, Crown, FileText, FlaskConical, FolderHeart, Gamepad2,
  GraduationCap, Grid2X2, HeartHandshake, Home, Image, Layers3, LockKeyhole,
  Menu, MonitorCog, MoonStar, MoreHorizontal, Plus, Search,
  Settings2, ShieldCheck, Sparkles, Stars, Video, X, Zap,
} from 'lucide-react'

type Department = { name: string; group: string; description: string; icon: typeof Atom; status: 'Planned' | 'Foundation' }

const departments: Department[] = [
  { name: 'Academic Director’s Office', group: 'PERSONAL & ACADEMIC', description: 'Your academic command centre: courses, schedules, assignments and official documents.', icon: GraduationCap, status: 'Planned' },
  { name: 'GPA & CGPA Centre', group: 'PERSONAL & ACADEMIC', description: 'Track semester performance, model targets and plan your next academic move.', icon: Activity, status: 'Planned' },
  { name: 'Islamic Hub', group: 'PERSONAL & ACADEMIC', description: 'A calm space for Quran, Hadith, learning, reflection and personal practice.', icon: MoonStar, status: 'Planned' },
  { name: 'Personal Executive Office', group: 'PERSONAL & ACADEMIC', description: 'Bring tasks, plans, correspondence and personal projects into one command centre.', icon: Command, status: 'Foundation' },
  { name: 'Personal Gallery', group: 'CREATIVE STUDIOS', description: 'A private home for photographs, videos, albums and visual memories.', icon: FolderHeart, status: 'Planned' },
  { name: 'Video Editing Studio', group: 'CREATIVE STUDIOS', description: 'Shape footage, sound, captions and motion into finished stories.', icon: Video, status: 'Planned' },
  { name: 'Photo Editing Studio', group: 'CREATIVE STUDIOS', description: 'Retouch, compose, restore and bring your visual ideas to life.', icon: Image, status: 'Planned' },
  { name: 'Music & Writing Studio', group: 'CREATIVE STUDIOS', description: 'Compose, record, write and develop original creative work.', icon: AudioWaveform, status: 'Planned' },
  { name: 'A&S Creations HQ', group: 'CREATIVE STUDIOS', description: 'A professional workspace for client projects, design and creative services.', icon: Sparkles, status: 'Planned' },
  { name: 'Software Development Office', group: 'TECH & RESEARCH', description: 'Plan, build, debug and manage your software projects.', icon: MonitorCog, status: 'Planned' },
  { name: 'Science & Research Centre', group: 'TECH & RESEARCH', description: 'Explore scientific subjects, research workflows and virtual experiments.', icon: FlaskConical, status: 'Planned' },
  { name: 'Medicine & Health Sciences', group: 'TECH & RESEARCH', description: 'An educational environment for understanding the health sciences.', icon: HeartHandshake, status: 'Planned' },
  { name: 'Learning Academy', group: 'TECH & RESEARCH', description: 'Build knowledge through guided lessons, practice and revision.', icon: BookOpen, status: 'Planned' },
  { name: 'Tiling Workshop', group: 'REAL-WORLD SKILLS', description: 'Practise layouts, estimate materials and grow a professional portfolio.', icon: Layers3, status: 'Planned' },
  { name: 'Observation & Investigation', group: 'REAL-WORLD SKILLS', description: 'Record observations, examine evidence and sharpen analytical thinking.', icon: Search, status: 'Planned' },
  { name: 'Entertainment Complex', group: 'LIFE & EXPERIENCES', description: 'A place for games, puzzles, recreation and playful discovery.', icon: Gamepad2, status: 'Planned' },
  { name: 'Virtual Relationship & Human Interaction Centre', group: 'LIFE & EXPERIENCES', description: 'Explore fictional AI friendships, relationships and society simulations grounded in behavioural research.', icon: BrainCircuit, status: 'Planned' },
  { name: 'Personal Memories & Life History', group: 'PERSONAL & ACADEMIC', description: 'Privately preserve important people, relationships, conversations and defining life experiences.', icon: FolderHeart, status: 'Planned' },
  { name: 'Progress & Improvement Centre', group: 'PERSONAL & ACADEMIC', description: 'Review goals, habits, skills, milestones and monthly personal development reports.', icon: Activity, status: 'Planned' },
  { name: 'Document & Template Headquarters', group: 'PERSONAL & ACADEMIC', description: 'Create and manage reusable letters, reports, proposals, presentations and official documents.', icon: FileText, status: 'Planned' },
]

const quickActions = [
  { label: 'New project', icon: Plus },
  { label: 'Open planner', icon: CalendarDays },
  { label: 'My documents', icon: FileText },
  { label: 'Personal gallery', icon: Camera },
]

function App() {
  const [active, setActive] = useState('Overview')
  const [query, setQuery] = useState('')
  const [mobileOpen, setMobileOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const filtered = useMemo(() => departments.filter((d) =>
    (d.name + ' ' + d.group + ' ' + d.description).toLowerCase().includes(query.toLowerCase())
  ), [query])

  const openDepartment = (name: string) => {
    setActive(name)
    setMobileOpen(false)
    setNotice(name === 'Personal Executive Office'
      ? 'The Executive Office foundation is being prepared. Its tools will be activated in the next build phase.'
      : `${name} is on the ADEVERSE development roadmap. This space will open as its features are built and tested.`)
  }

  const nav = (
    <>
      <div className="side-label">YOUR WORLD</div>
      {[
        { label: 'Overview', icon: Home },
        { label: 'My World', icon: Compass },
        { label: 'Departments', icon: Grid2X2 },
        { label: 'Projects', icon: Box },
        { label: 'Progress', icon: Activity },
      ].map(({ label, icon: Icon }) => (
        <button key={label} className={active === label ? 'nav-item active' : 'nav-item'} onClick={() => { setActive(label); setNotice('') }}>
          <Icon size={17} strokeWidth={1.8} /><span>{label}</span>{label === 'Projects' && <span className="nav-count">0</span>}
        </button>
      ))}
      <div className="side-label side-label-spaced">PERSONAL SPACES</div>
      {[
        { label: 'Academic Office', icon: GraduationCap, target: 'Academic Director’s Office' },
        { label: 'Creative Studios', icon: AudioWaveform, target: 'Music & Writing Studio' },
        { label: 'Research Lab', icon: Atom, target: 'Science & Research Centre' },
        { label: 'Life & Recreation', icon: Stars, target: 'Entertainment Complex' },
      ].map(({ label, icon: Icon, target }) => (
        <button key={label} className="nav-item" onClick={() => openDepartment(target)}>
          <Icon size={17} strokeWidth={1.8} /><span>{label}</span>
        </button>
      ))}
      <div className="sidebar-bottom">
        <div className="private-card"><div className="private-icon"><ShieldCheck size={16}/></div><div><strong>Private by design</strong><span>Your world. Your control.</span></div></div>
        <button className="nav-item" onClick={() => setNotice('Settings will be available as owner authentication and account controls are implemented.')}><Settings2 size={17}/><span>Settings</span></button>
        <button className="nav-item" onClick={() => setNotice('Help and guidance will be added as ADEVERSE features become available.')}><CircleHelp size={17}/><span>Help & support</span></button>
        <div className="profile-mini"><div className="avatar">AS</div><div className="profile-text"><strong>Abdul Rahman</strong><span>World owner</span></div><MoreHorizontal size={19}/></div>
      </div>
    </>
  )

  return (
    <div className="app-shell">
      <aside className={mobileOpen ? 'sidebar mobile-visible' : 'sidebar'}>
        <div className="brand"><div className="brand-mark"><span>A</span><i /></div><div className="brand-copy"><strong>ADEVERSE</strong><small>THE WORLD WITHIN YOUR WORLD</small></div><button className="mobile-close" onClick={() => setMobileOpen(false)}><X size={19}/></button></div>
        <div className="world-switch"><div className="world-orb"><Stars size={17}/></div><div><span>YOUR PRIVATE WORLD</span><strong>Main Residence</strong></div><ChevronDown size={15}/></div>
        {nav}
      </aside>
      {mobileOpen && <button aria-label="Close menu" className="scrim" onClick={() => setMobileOpen(false)} />}
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMobileOpen(true)}><Menu size={20}/></button>
          <div className="breadcrumb"><span>My World</span><span className="crumb-slash">/</span><strong>{active}</strong></div>
          <div className="top-actions"><div className="system-status"><span className="status-dot"/> SYSTEM INITIALISING</div><button className="icon-button" aria-label="Search" onClick={() => document.getElementById('department-search')?.focus()}><Search size={18}/></button><button className="owner-pill"><div className="avatar small">AS</div><span>Owner</span><ChevronDown size={14}/></button></div>
        </header>

        <div className="content">
          <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> MONDAY, 21 DECEMBER 2026</div><h1>Welcome to your <em>world.</em></h1><p>A space for everything you are building, learning and becoming.</p></div><div className="welcome-actions"><button className="secondary-button" onClick={() => setNotice('Your world map and walkable 3D environment are scheduled for the world-building phase.')}><Compass size={16}/> Explore my world</button><button className="primary-button" onClick={() => setNotice('Project creation will be enabled when the Executive Office and project database are connected.')}><Plus size={17}/> Create something</button></div></section>

          <section className="hero-panel">
            <div className="hero-glow glow-one"/><div className="hero-glow glow-two"/>
            <div className="hero-copy"><div className="hero-kicker"><Stars size={14}/> YOUR PERSONAL UNIVERSE</div><h2>One life. Many experiences.<br/><span>Unlimited possibilities.</span></h2><p>Your own digital universe — designed around your ambitions, interests and imagination. One place to create, discover, organise and grow.</p><button className="hero-button" onClick={() => {setActive('My World');setNotice('The immersive 3D world is part of the next foundation milestone.')}}>Enter your world <ArrowRight size={16}/></button></div>
            <div className="universe-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><div className="planet planet-main"><div className="planet-shade"/></div><div className="planet planet-small"/><div className="planet planet-ring"/><div className="star-field"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><div className="art-caption"><span>01 / 01</span><strong>THE BEGINNING</strong></div></div>
            <div className="hero-footer"><span><LockKeyhole size={13}/> PRIVATE BY DEFAULT</span><span>BUILT FOR ONE. OPEN TO POSSIBILITY.</span></div>
          </section>

          <section className="stats-grid">
            <div className="stat-card"><div className="stat-icon"><Grid2X2 size={18}/></div><div><span>DEPARTMENTS PLANNED</span><strong>20</strong><small>Across your personal universe</small></div><ArrowDownRight className="stat-arrow" size={17}/></div>
            <div className="stat-card"><div className="stat-icon"><Layers3 size={18}/></div><div><span>ACTIVE PROJECTS</span><strong>00</strong><small>Your next chapter starts here</small></div><ArrowDownRight className="stat-arrow" size={17}/></div>
            <div className="stat-card"><div className="stat-icon"><Zap size={18}/></div><div><span>WORLD STATUS</span><strong className="status-text">Building</strong><small>Foundation phase · 01</small></div><div className="pulse-ring"/></div>
          </section>

          <section className="section-heading"><div><div className="eyebrow">EXPLORE YOUR WORLD</div><h2>Your departments</h2><p>Different spaces. One connected life.</p></div><button className="text-button" onClick={() => setActive('Departments')}>View all departments <ArrowRight size={15}/></button></section>
          <div className="department-tools"><div className="search-box"><Search size={17}/><input id="department-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a department or explore an interest..." /></div><button className="filter-button" onClick={() => setQuery('')}>Clear search <X size={14}/></button></div>
          <div className="department-grid">
            {filtered.slice(0, active === 'Departments' ? filtered.length : 8).map((d, index) => { const Icon = d.icon; return <button className="department-card" key={d.name} onClick={() => openDepartment(d.name)}><div className="dept-card-top"><div className={`dept-icon dept-${index % 5}`}><Icon size={19} strokeWidth={1.7}/></div><span className={d.status === 'Foundation' ? 'tag tag-foundation' : 'tag'}>{d.status}</span></div><span className="dept-group">{d.group}</span><strong>{d.name}</strong><p>{d.description}</p><div className="dept-open">Explore space <ArrowRight size={14}/></div></button> })}
          </div>
          {filtered.length === 0 && <div className="empty-state">No spaces match that search. Try another name or keyword.</div>}
          <section className="bottom-grid"><div className="quick-panel"><div className="panel-heading"><div><span className="eyebrow">MAKE A MOVE</span><h3>Quick access</h3></div><MoreHorizontal size={19}/></div><div className="quick-actions">{quickActions.map(({label,icon:Icon})=><button key={label} onClick={()=>setNotice(`${label} will be enabled as its workspace is implemented.`)}><span><Icon size={18}/></span>{label}<ArrowRight size={14}/></button>)}</div></div><div className="principle-panel"><div className="principle-icon"><Crown size={19}/></div><span className="eyebrow">THE ADEVERSE PRINCIPLE</span><h3>Build a life.<br/><em>Not just a dashboard.</em></h3><p>Every space has a purpose. Every experience moves you forward.</p></div></section>
          <footer><span>© 2026 ADEVERSE</span><span>ONE LIFE. MANY EXPERIENCES. UNLIMITED POSSIBILITIES.</span><span><LockKeyhole size={12}/> OWNER-CONTROLLED</span></footer>
        </div>
      </main>
      {notice && <div className="toast"><div><Sparkles size={17}/></div><span>{notice}</span><button onClick={()=>setNotice('')}><X size={16}/></button></div>}
    </div>
  )
}

export default App
