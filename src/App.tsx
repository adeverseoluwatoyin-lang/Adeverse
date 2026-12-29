import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabase'
import BackendOperations from './BackendOperations'
import ExecutiveOffice from './ExecutiveOffice'
import DocumentHeadquarters from './DocumentHeadquarters'
import TilingWorkshop from './TilingWorkshop'
import ASCreationsHQ from './ASCreationsHQ'
import VideoEditingStudio from './VideoEditingStudio'
import PhotoEditingStudio from './PhotoEditingStudio'
import MusicCreationStudio from './MusicCreationStudio'
import AcademicOffice from './AcademicOffice'
import GPACentre from './GPACentre'
import IslamicCentre from './IslamicCentre'
import MedicineHealthCentre from './MedicineHealthCentre'
import ScienceResearchCentre from './ScienceResearchCentre'
import ADEVERSEAI from './ADEVERSEAI'
import PersonalGallery from './PersonalGallery'
import PersonalMemories from './PersonalMemories'
import VirtualUniverse from './VirtualUniverse'
import VirtualRelationshipCentre from './VirtualRelationshipCentre'
import OrientationControl from './OrientationControl'
import FaceUnlockManager from './FaceUnlockManager'
import SoftwareDevelopmentOffice from './SoftwareDevelopmentOffice'
import EntertainmentComplex from './EntertainmentComplex'
import ADEVERSEVoiceControl from './ADEVERSEVoiceControl'
import {
  Activity, ArrowDownRight, ArrowRight, Atom, AudioWaveform, BookOpen,
  Box, BrainCircuit, CalendarDays, Camera, CheckCircle2, ChevronDown,
  Compass, Crown, FileText, FlaskConical, FolderHeart, Gamepad2,
  GraduationCap, Grid2X2, HeartHandshake, Home, Image, Layers3, LockKeyhole,
  MoonStar, MonitorCog, MoreHorizontal, Plus, Search, Settings2,
  ShieldCheck, Sparkles, Stars, Sun, Video, X, Zap, Users, UserPlus, Clock3, Mail, Fingerprint,
} from 'lucide-react'

type Department = { name: string; group: string; description: string; icon: typeof Atom; status: 'Planned' | 'Foundation'; tone: string }
type GuestInvitation = { id: string; invited_email: string; access_level: string; allowed_departments: string[]; expires_at: string; status: string; created_at: string }

const departments: Department[] = [
  { name: 'Backend Operations & System Control Centre', group: 'FOUNDER CONTROL', description: 'Monitor backend connectivity, diagnose access issues and review system readiness.', icon: MonitorCog, status: 'Foundation', tone: 'cyan' },
  { name: 'Academic Director’s Office', group: 'PERSONAL & ACADEMIC', description: 'Your academic command centre: group letters, tutorial timetables, courses and academic documents.', icon: GraduationCap, status: 'Foundation', tone: 'blue' },
  { name: 'GPA & CGPA Centre', group: 'PERSONAL & ACADEMIC', description: 'Manage your own semester results, calculate GPA and CGPA, and plan your academic targets.', icon: Activity, status: 'Foundation', tone: 'blue' },
  { name: 'Islamic Centre', group: 'PERSONAL & ACADEMIC', description: 'A sourced Qur’an and Sunnah library, tafsir, khutbah studio, Islamic history and private life-practice tools.', icon: MoonStar, status: 'Foundation', tone: 'emerald' },
  { name: 'Personal Executive Office', group: 'PERSONAL & ACADEMIC', description: 'Bring tasks, plans, correspondence and personal projects into one command centre.', icon: Crown, status: 'Foundation', tone: 'gold' },
  { name: 'Personal Gallery', group: 'CREATIVE STUDIOS', description: 'A private home for photographs, videos, albums and visual memories.', icon: FolderHeart, status: 'Foundation', tone: 'silver' },
  { name: 'ADEVERSE AI Intelligence', group: 'PERSONAL & ACADEMIC', description: 'Your central Personal AI ecosystem, with contextual memory and specialised assistants across authorised departments.', icon: BrainCircuit, status: 'Foundation', tone: 'violet' },
  { name: 'Video Editing Studio', group: 'CREATIVE STUDIOS', description: 'Multi-track video editing, audio mixing, visual controls, export settings and an AI editing assistant.', icon: Video, status: 'Foundation', tone: 'violet' },
  { name: 'Photo Editing Studio', group: 'CREATIVE STUDIOS', description: 'Camera effects, professional photo adjustments, editable creative templates and an AI-assisted editing workspace.', icon: Image, status: 'Foundation', tone: 'cyan' },
  { name: 'Music Creation & Audio Production Centre', group: 'CREATIVE STUDIOS', description: 'Compose melodies, programme beats, play virtual instruments, record audio, mix projects and write original songs and creative work.', icon: AudioWaveform, status: 'Foundation', tone: 'violet' },
  { name: 'A&S Creations HQ', group: 'CREATIVE STUDIOS', description: 'A professional workspace for client projects, design and creative services.', icon: Sparkles, status: 'Foundation', tone: 'gold' },
  { name: 'Software Development Office', group: 'TECH & RESEARCH', description: 'Manage projects, code, integrations, client billing and secure releases.', icon: MonitorCog, status: 'Foundation', tone: 'cyan' },
  { name: 'Science & Research Centre', group: 'TECH & RESEARCH', description: 'Plan research projects, explore virtual experiments, analyse scientific data, organise literature and prepare research writing.', icon: FlaskConical, status: 'Foundation', tone: 'emerald' },
  { name: 'Medicine & Health Sciences', group: 'TECH & RESEARCH', description: 'A structured learning environment for anatomy, physiology, biomedical science, microbiology, pathology, pharmacology and public health.', icon: HeartHandshake, status: 'Foundation', tone: 'blue' },
  { name: 'Learning Academy', group: 'TECH & RESEARCH', description: 'Build knowledge through guided lessons, practice and revision.', icon: BookOpen, status: 'Planned', tone: 'indigo' },
  { name: 'Tiling Simulator & Virtual Tiling Career', group: 'REAL-WORLD SKILLS', description: 'Practise tile layouts, calculate materials, learn professional methods and manage tiling projects.', icon: Layers3, status: 'Foundation', tone: 'orange' },
  { name: 'Observation & Investigation', group: 'REAL-WORLD SKILLS', description: 'Record observations, examine evidence and sharpen analytical thinking.', icon: Search, status: 'Planned', tone: 'gold' },
  { name: 'Entertainment Complex', group: 'LIFE & EXPERIENCES', description: 'Explore games, enjoy music and videos, create game concepts and discover recreation experiences.', icon: Gamepad2, status: 'Foundation', tone: 'violet' },
  { name: 'Virtual Relationship & Human Interaction Centre', group: 'LIFE & EXPERIENCES', description: 'Explore fictional AI friendships, relationships and society simulations grounded in behavioural research.', icon: BrainCircuit, status: 'Foundation', tone: 'rose' },
  { name: 'Personal Memories & Life History', group: 'PERSONAL & ACADEMIC', description: 'Privately preserve important people, relationships, conversations and defining life experiences.', icon: FolderHeart, status: 'Foundation', tone: 'gold' },
  { name: 'Progress & Improvement Centre', group: 'PERSONAL & ACADEMIC', description: 'Review goals, habits, skills, milestones and monthly personal development reports.', icon: Activity, status: 'Planned', tone: 'emerald' },
  { name: 'Document & Template Headquarters', group: 'PERSONAL & ACADEMIC', description: 'Create and manage reusable letters, reports, proposals, presentations and official documents.', icon: FileText, status: 'Foundation', tone: 'silver' },
  { name: 'IYCON Template Headquarters', group: 'COMMUNITY & ORGANISATION', description: 'Create, customise, share and download IYCON official templates, documents, posters, invitations and public directories.', icon: FileText, status: 'Foundation', tone: 'emerald' },
  { name: 'Guest Network', group: 'FOUNDER CONTROL', description: 'Invite people into selected parts of ADEVERSE while keeping your private spaces protected.', icon: Users, status: 'Foundation', tone: 'cyan' },
]

const quickActions = [
  { label: 'New project', icon: Plus },
  { label: 'Open planner', icon: CalendarDays },
  { label: 'My documents', icon: FileText },
  { label: 'Personal gallery', icon: Camera },
]

function App() {
  const [active, setActive] = useState(() => { try { return sessionStorage.getItem('adeverse-active-workspace') || 'Overview' } catch { return 'Overview' } })
  const [query, setQuery] = useState('')
  const [notice, setNotice] = useState('')
  const [backendOpen, setBackendOpen] = useState(false)
  const [executiveOpen, setExecutiveOpen] = useState(false)
  const [documentsOpen, setDocumentsOpen] = useState(false)
  const [tilingOpen, setTilingOpen] = useState(false)
  const [asCreationsOpen, setAsCreationsOpen] = useState(false)
  const [videoStudioOpen, setVideoStudioOpen] = useState(false)
  const [photoStudioOpen, setPhotoStudioOpen] = useState(false)
  const [musicStudioOpen, setMusicStudioOpen] = useState(false)
  const [academicOpen, setAcademicOpen] = useState(false)
  const [gpaOpen, setGpaOpen] = useState(false)
  const [islamicOpen, setIslamicOpen] = useState(false)
  const [medicineOpen, setMedicineOpen] = useState(false)
  const [scienceOpen, setScienceOpen] = useState(false)
  const [softwareOfficeOpen, setSoftwareOfficeOpen] = useState(false)
  const [aiOpen, setAiOpen] = useState(false)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [memoriesOpen, setMemoriesOpen] = useState(false)
  const [universeOpen, setUniverseOpen] = useState(false)
  const [relationshipOpen, setRelationshipOpen] = useState(false)
  const [entertainmentOpen, setEntertainmentOpen] = useState(false)
  const [guestOpen, setGuestOpen] = useState(false)
  const [faceUnlockOpen, setFaceUnlockOpen] = useState(false)
  const [guestEmail, setGuestEmail] = useState('')
  const [guestLevel, setGuestLevel] = useState('explorer')
  const [guestExpiryAmount, setGuestExpiryAmount] = useState('7')
  const [guestExpiryUnit, setGuestExpiryUnit] = useState<'hours' | 'days'>('days')
  const [guestDepartments, setGuestDepartments] = useState<string[]>([])
  const [guestInvitations, setGuestInvitations] = useState<GuestInvitation[]>([])
  const [guestBusy, setGuestBusy] = useState(false)
  const [guestMessage, setGuestMessage] = useState('')
  const [guestShareLink, setGuestShareLink] = useState('')
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('adeverse-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('adeverse-theme', theme) } catch { /* storage may be unavailable */ }
  }, [theme])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  // Keep the current workspace when the app is refreshed or reopened in the same tab.
  useEffect(() => {
    try { sessionStorage.setItem('adeverse-active-workspace', active) } catch { /* session storage may be unavailable */ }
  }, [active])

  // Treat Android/browser Back as in-app navigation, not as an instruction to leave ADEVERSE.
  useEffect(() => {
    const closeWorkspaces = () => {
      setBackendOpen(false); setExecutiveOpen(false); setDocumentsOpen(false); setTilingOpen(false)
      setAsCreationsOpen(false); setVideoStudioOpen(false); setPhotoStudioOpen(false); setMusicStudioOpen(false)
      setAcademicOpen(false); setGpaOpen(false); setIslamicOpen(false); setMedicineOpen(false); setScienceOpen(false)
      setSoftwareOfficeOpen(false); setAiOpen(false); setGalleryOpen(false); setMemoriesOpen(false)
      setUniverseOpen(false); setRelationshipOpen(false); setEntertainmentOpen(false); setGuestOpen(false); setFaceUnlockOpen(false)
    }
    const openRestoredWorkspace = () => {
      if (active === 'Backend Operations & System Control Centre') setBackendOpen(true)
      else if (active === 'Personal Executive Office') setExecutiveOpen(true)
      else if (active === 'Academic Director’s Office') setAcademicOpen(true)
      else if (active === 'Document & Template Headquarters') setDocumentsOpen(true)
      else if (active === 'Tiling Simulator & Virtual Tiling Career') setTilingOpen(true)
      else if (active === 'A&S Creations HQ') setAsCreationsOpen(true)
      else if (active === 'Video Editing Studio') setVideoStudioOpen(true)
      else if (active === 'Photo Editing Studio') setPhotoStudioOpen(true)
      else if (active === 'Music Creation & Audio Production Centre') setMusicStudioOpen(true)
      else if (active === 'GPA & CGPA Centre') setGpaOpen(true)
      else if (active === 'Islamic Centre') setIslamicOpen(true)
      else if (active === 'Medicine & Health Sciences') setMedicineOpen(true)
      else if (active === 'Science & Research Centre') setScienceOpen(true)
      else if (active === 'Software Development Office') setSoftwareOfficeOpen(true)
      else if (active === 'ADEVERSE AI Intelligence') setAiOpen(true)
      else if (active === 'Personal Gallery') setGalleryOpen(true)
      else if (active === 'Personal Memories & Life History') setMemoriesOpen(true)
      else if (active === 'Virtual Relationship & Human Interaction Centre') setRelationshipOpen(true)
      else if (active === 'Entertainment Complex') setEntertainmentOpen(true)
      else if (active === 'Guest Network') setGuestOpen(true)
    }
    // A sentinel entry gives the app one Back-button step before the browser can leave it.
    window.history.pushState({ adeverse: true, workspace: active }, '', window.location.href)
    openRestoredWorkspace()
    const onPopState = () => {
      closeWorkspaces()
      setActive('Overview')
      // Do not push another entry here: one Back press should close the workspace; a second may leave the app.
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
    // Run once on mount; workspace restoration uses the persisted initial state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const filtered = useMemo(() => departments.filter((d) =>
    (d.name + ' ' + d.group + ' ' + d.description).toLowerCase().includes(query.toLowerCase())
  ), [query])

  const openDepartment = (name: string) => {
    try { window.history.replaceState({ adeverse: true, workspace: name }, '', window.location.href) } catch { /* history may be unavailable */ }
    setActive(name)
    if (name === 'IYCON Template Headquarters') { window.location.assign('/iycon-template-headquarters'); return }
    if (name === 'Backend Operations & System Control Centre') { setBackendOpen(true); setNotice(''); return }
    if (name === 'Personal Executive Office') { setExecutiveOpen(true); setNotice(''); return }
    if (name === 'Academic Director’s Office') { setAcademicOpen(true); setNotice(''); return }
    if (name === 'Document & Template Headquarters') { setDocumentsOpen(true); setNotice(''); return }
    if (name === 'Tiling Simulator & Virtual Tiling Career') { setTilingOpen(true); setNotice(''); return }
    if (name === 'A&S Creations HQ') { setAsCreationsOpen(true); setNotice(''); return }
    if (name === 'Video Editing Studio') { setVideoStudioOpen(true); setNotice(''); return }
    if (name === 'Photo Editing Studio') { setPhotoStudioOpen(true); setNotice(''); return }
    if (name === 'Music Creation & Audio Production Centre') { setMusicStudioOpen(true); setNotice(''); return }
    if (name === 'GPA & CGPA Centre') { setGpaOpen(true); setNotice(''); return }
    if (name === 'Islamic Centre') { setIslamicOpen(true); setNotice(''); return }
    if (name === 'Medicine & Health Sciences') { setMedicineOpen(true); setNotice(''); return }
    if (name === 'Science & Research Centre') { setScienceOpen(true); setNotice(''); return }
    if (name === 'Software Development Office') { setSoftwareOfficeOpen(true); setNotice(''); return }
    if (name === 'ADEVERSE AI Intelligence') { setAiOpen(true); setNotice(''); return }
    if (name === 'Personal Gallery') { setGalleryOpen(true); setNotice(''); return }
    if (name === 'Personal Memories & Life History') { setMemoriesOpen(true); setNotice(''); return }
    if (name === 'Virtual Relationship & Human Interaction Centre') { setRelationshipOpen(true); setNotice(''); return }
    if (name === 'Entertainment Complex') { setEntertainmentOpen(true); setNotice(''); return }
    if (name === 'Guest Network') { setGuestOpen(true); setNotice(''); void loadGuestInvitations(); return }
    setNotice(name === 'Personal Executive Office'
      ? 'The Executive Office foundation is being prepared. Its tools will be activated in a later build phase.'
      : `${name} is on the ADEVERSE master roadmap. This space will open as its features are built and tested.`)
  }

  async function loadGuestInvitations() {
    if (!supabase) return
    setGuestBusy(true)
    const { error: expiryError } = await supabase.rpc('expire_adeverse_guest_access')
    if (expiryError) setGuestMessage(`Expiry status refresh failed: ${expiryError.message}`)
    const { data, error } = await supabase.from('guest_invitations').select('*').order('created_at', { ascending: false }).limit(50)
    if (error) setGuestMessage(`Guest Network database is not ready: ${error.message}. Run migration 005 in Supabase first.`)
    else { setGuestInvitations((data ?? []) as GuestInvitation[]); setGuestMessage('') }
    setGuestBusy(false)
  }

  async function revokeGuestInvitation(invitationId: string) {
    if (!supabase || guestBusy) return
    const confirmed = window.confirm('Revoke this invitation immediately? Any active guest access will be blocked and the invitation link will stop working.')
    if (!confirmed) return
    setGuestBusy(true)
    setGuestMessage('')
    try {
      const { data, error } = await supabase.rpc('revoke_adeverse_guest_invitation', { p_invitation_id: invitationId })
      if (error) throw error
      if (!data?.success) throw new Error(data?.error || 'The invitation could not be revoked.')
      setGuestMessage(data.message || 'Invitation revoked.')
      await loadGuestInvitations()
    } catch (error) {
      setGuestMessage(`Could not revoke invitation: ${error instanceof Error ? error.message : 'Unexpected error'}`)
    } finally {
      setGuestBusy(false)
    }
  }

  async function createGuestInvitation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setGuestBusy(true); setGuestMessage('')
    const amount = Number(guestExpiryAmount)
    const maximum = guestExpiryUnit === 'days' ? 365 : 8760
    if (!Number.isInteger(amount) || amount < 1 || amount > maximum) {
      setGuestMessage(`Enter a whole number between 1 and ${maximum} ${guestExpiryUnit}.`)
      setGuestBusy(false)
      return
    }
    const durationMs = amount * (guestExpiryUnit === 'days' ? 24 * 60 * 60 * 1000 : 60 * 60 * 1000)
    const expires = new Date(Date.now() + durationMs).toISOString()
    const { error } = await supabase.from('guest_invitations').insert({
      invited_email: guestEmail.trim().toLowerCase(),
      access_level: guestLevel,
      allowed_departments: guestDepartments,
      expires_at: expires,
      status: 'draft',
      created_by: (await supabase.auth.getUser()).data.user?.id,
    })
    if (error) setGuestMessage(`Could not save invitation: ${error.message}`)
    else { setGuestEmail(''); setGuestDepartments([]); setGuestMessage('Invitation draft saved. Generate its secure shareable link below.'); await loadGuestInvitations() }
    setGuestBusy(false)
  }

  async function generateGuestInvitationLink(invitationId: string) {
    if (!supabase || guestBusy) return
    setGuestBusy(true)
    setGuestMessage('')
    setGuestShareLink('')
    try {
      const { data, error } = await supabase.functions.invoke('create-guest-invitation-link', {
        body: { invitation_id: invitationId },
      })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      setGuestShareLink(String(data.invitation_link || ''))
      setGuestMessage('Your secure invitation link is ready. Copy it and share it privately with the invited person.')
      await loadGuestInvitations()
    } catch (error) {
      setGuestMessage(`Could not generate invitation link: ${error instanceof Error ? error.message : 'Unexpected error'}`)
    } finally {
      setGuestBusy(false)
    }
  }

  async function copyGuestInvitationLink() {
    if (!guestShareLink) return
    try {
      await navigator.clipboard.writeText(guestShareLink)
      setGuestMessage('Invitation link copied. You can now paste it into WhatsApp or another private channel.')
    } catch {
      setGuestMessage('Copy was blocked by this browser. Select and copy the invitation link below.')
    }
  }

  const guestSpaceOptions = ['Personal Executive Office','Academic Director’s Office','GPA & CGPA Centre','Islamic Centre','Personal Gallery','ADEVERSE AI Intelligence','Learning Academy','Science & Research Centre','A&S Creations HQ','Tiling Simulator & Virtual Tiling Career','Entertainment Complex']
  const dateLabel = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const timeLabel = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <div className="app-shell">
      <ADEVERSEVoiceControl/>
      <header className="topbar">
        <a className="brand" href="#" onClick={e => { e.preventDefault(); setActive('Overview'); setNotice('') }}>
          <div className="brand-mark">A<span/></div>
          <div className="brand-copy"><strong>ADEVERSE</strong><small>THE WORLD WITHIN YOUR WORLD</small></div>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          {[['Overview', Home], ['My Universe', Compass], ['Departments', Grid2X2], ['Projects', Box], ['Progress', Activity]].map(([label, Icon]) => {
            const NavIcon = Icon as typeof Home
            const textLabel = label as string
            return <button key={textLabel} className={active === textLabel ? 'nav-link active' : 'nav-link'} onClick={() => { setActive(textLabel); setNotice(''); if(textLabel === 'My Universe') setUniverseOpen(true) }}><NavIcon size={16}/>{textLabel}</button>
          })}
        </nav>
        <div className="top-actions">
          <OrientationControl/>
          <button className="theme-toggle" aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun size={17}/> : <MoonStar size={17}/>}</button>
          <button className="icon-button" aria-label="Search departments" onClick={() => document.getElementById('department-search')?.focus()}><Search size={17}/></button>
          <button className="icon-button" aria-label="Face Unlock settings" title="Face Unlock" onClick={() => setFaceUnlockOpen(true)}><Fingerprint size={17}/></button>
          <button className="notification-button" aria-label="Notifications" onClick={() => setNotice('Your notification centre will appear here as connected features become available.')}><Zap size={17}/><i/></button>
          <div className="owner-pill"><div className="avatar">AS</div><span>Owner</span><ChevronDown size={14}/></div>
        </div>
      </header>

      <main className="content">
        <section className="welcome-row">
          <div><div className="eyebrow"><span className="eyebrow-line"/> {dateLabel.toUpperCase()} <span className="date-time">{timeLabel}</span></div><h1>Welcome to your <em>world.</em></h1><p>A space for everything you are building, learning and becoming.</p></div>
          <div className="welcome-actions"><button className="secondary-button" onClick={() => {setActive('My Universe');setUniverseOpen(true);setNotice('')}}><Compass size={16}/> Explore my world</button><button className="primary-button" onClick={() => setNotice('Project creation will be enabled when the Executive Office and project database are connected.')}><Plus size={17}/> Create something</button></div>
        </section>

        <section className="hero-panel">
          <div className="hero-glow glow-one"/><div className="hero-glow glow-two"/>
          <div className="hero-copy"><div className="hero-kicker"><Stars size={14}/> YOUR PERSONAL UNIVERSE</div><h2>One life. Many experiences.<br/><span>Unlimited possibilities.</span></h2><p>Your own digital universe — designed around your ambitions, interests and imagination. One place to create, discover, organise and grow.</p><button className="hero-button" onClick={() => {setActive('My Universe');setUniverseOpen(true);setNotice('')}}>Enter your universe <ArrowRight size={16}/></button></div>
          <div className="universe-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><div className="planet planet-main"/><div className="planet planet-small"/><div className="planet planet-ring"/><div className="star-field">{Array.from({length:12},(_,i)=><i key={i}/>)}</div><div className="art-caption"><span>01 / 01</span><strong>THE BEGINNING</strong></div></div>
          <div className="hero-footer"><span><LockKeyhole size={13}/> PRIVATE BY DEFAULT</span><span>BUILT FOR ONE. OPEN TO POSSIBILITY.</span></div>
        </section>

        <section className="stats-grid">
          <div className="stat-card"><div className="stat-icon blue"><Grid2X2 size={18}/></div><div><span>DEPARTMENTS IN MASTER PLAN</span><strong>23</strong><small>Across your personal universe</small></div><ArrowDownRight className="stat-arrow" size={17}/></div>
          <div className="stat-card"><div className="stat-icon violet"><Layers3 size={18}/></div><div><span>ACTIVE PROJECTS</span><strong>00</strong><small>Your next chapter starts here</small></div><ArrowDownRight className="stat-arrow" size={17}/></div>
          <div className="stat-card"><div className="stat-icon emerald"><CheckCircle2 size={18}/></div><div><span>WORLD STATUS</span><strong className="status-text">Foundation</strong><small>Building carefully · Phase 01</small></div><div className="pulse-ring"/></div>
        </section>

        <section className="section-heading"><div><div className="eyebrow">EXPLORE YOUR WORLD</div><h2>Your departments</h2><p>Different spaces. One connected life.</p></div><span className="section-count">23 SPACES IN THE MASTER PLAN</span></section>
        <div className="department-tools"><div className="search-box"><Search size={17}/><input id="department-search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Find a department or explore an interest..." /></div><button className="filter-button" onClick={() => setQuery('')}>Clear search <X size={14}/></button></div>
        <div className="department-grid">
          {filtered.map((d) => { const Icon = d.icon; return <button className="department-card" key={d.name} onClick={() => openDepartment(d.name)}><div className="dept-card-top"><div className={`dept-icon tone-${d.tone}`}><Icon size={19} strokeWidth={1.7}/></div><span className={d.status === 'Foundation' ? 'tag tag-foundation' : 'tag'}>{d.status}</span></div><span className="dept-group">{d.group}</span><strong>{d.name}</strong><p>{d.description}</p><div className="dept-open">Explore space <ArrowRight size={14}/></div></button> })}
        </div>
        {filtered.length === 0 && <div className="empty-state">No spaces match that search. Try another name or keyword.</div>}

        <section className="bottom-grid"><div className="quick-panel"><div className="panel-heading"><div><span className="eyebrow">MAKE A MOVE</span><h3>Quick access</h3></div><MoreHorizontal size={19}/></div><div className="quick-actions">{quickActions.map(({label,icon:Icon})=><button key={label} onClick={()=>{if(label==='My documents'){setActive('Document & Template Headquarters');setDocumentsOpen(true);setNotice('')}else setNotice(`${label} will be enabled as its workspace is implemented.`)}}><span><Icon size={18}/></span>{label}<ArrowRight size={14}/></button>)}</div></div><div className="principle-panel"><div className="principle-icon"><Crown size={19}/></div><span className="eyebrow">THE ADEVERSE PRINCIPLE</span><h3>Build a life.<br/><em>Not just a dashboard.</em></h3><p>Every space has a purpose. Every experience moves you forward.</p></div></section>
        <footer><span>© 2026 ADEVERSE</span><span>ONE LIFE. MANY EXPERIENCES. UNLIMITED POSSIBILITIES.</span><span><ShieldCheck size={12}/> OWNER-CONTROLLED</span></footer>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {[[Home,'Home','Overview'],[Compass,'Universe','My Universe'],[Grid2X2,'Spaces','Departments'],[Activity,'Progress','Progress'],[Fingerprint,'Face ID','Face Unlock'],[Settings2,'More','More']].map(([Icon,label,target])=>{const NavIcon=Icon as typeof Home;return <button key={label as string} className={active===target?'active':''} aria-label={target==='Face Unlock'?'Open Face Unlock settings':String(label)} onClick={()=>{if(target==='Face Unlock'){setFaceUnlockOpen(true);return}setActive(target as string);if(target==='Universe')setUniverseOpen(true);if(target==='More')setNotice('Account settings and additional controls will be added in a later phase.')}}><NavIcon size={18}/><span>{label as string}</span></button>})}
      </nav>
      {guestOpen && <div className="guest-overlay" role="dialog" aria-modal="true" aria-labelledby="guest-title"><section className="guest-panel">
        <div className="guest-head"><div><span className="eyebrow">FOUNDER CONTROL · INVITATION MANAGEMENT</span><h2 id="guest-title"><Users size={22}/> Guest Network</h2><p>Welcome people into selected ADEVERSE spaces without exposing your private universe.</p></div><button className="backend-close" onClick={()=>setGuestOpen(false)} aria-label="Close"><X size={18}/></button></div>
        <div className="guest-safety"><ShieldCheck size={17}/><span>Your private gallery, personal AI conversations, academic records, documents, finances and spiritual journal remain private by default.</span></div>
        <form className="guest-form" onSubmit={createGuestInvitation}>
          <label>Guest email<input type="email" required value={guestEmail} onChange={e=>setGuestEmail(e.target.value)} placeholder="friend@example.com"/></label>
          <div className="guest-form-row"><label>Access level<select value={guestLevel} onChange={e=>setGuestLevel(e.target.value)}><option value="explorer">Explorer</option><option value="visitor">Visitor</option><option value="collaborator">Collaborator</option><option value="special_guest">Special Guest</option></select></label><label>Access duration<div className="guest-duration-control"><input type="number" min="1" max={guestExpiryUnit==='days'?365:8760} step="1" required value={guestExpiryAmount} onChange={e=>setGuestExpiryAmount(e.target.value)} aria-label="Access duration amount" placeholder="Enter duration"/><select value={guestExpiryUnit} onChange={e=>setGuestExpiryUnit(e.target.value as 'hours'|'days')} aria-label="Access duration unit"><option value="hours">Hours</option><option value="days">Days</option></select></div><small>Enter any whole number: 1–8760 hours or 1–365 days.</small></label></div>
          <fieldset><legend>Spaces being considered for access</legend><div className="guest-space-grid">{guestSpaceOptions.map(space=><label key={space}><input type="checkbox" checked={guestDepartments.includes(space)} onChange={e=>setGuestDepartments(old=>e.target.checked?[...old,space]:old.filter(x=>x!==space))}/>{space}</label>)}</div></fieldset>
          <button className="backend-run" disabled={guestBusy}><UserPlus size={16}/>{guestBusy?'Saving…':'Save invitation draft'}</button>
        </form>
        {guestMessage && <div className="guest-message" role="status">{guestMessage}</div>}
        {guestShareLink && <div className="guest-share-card"><strong>Invitation link · share privately</strong><input aria-label="Generated invitation link" readOnly value={guestShareLink}/><button type="button" className="guest-send" onClick={()=>void copyGuestInvitationLink()}><Mail size={14}/>Copy invitation link</button><small>This link can be accepted once, by the invited email address, before its expiry date.</small></div>}
        <div className="guest-list-head"><h3>Invitation records</h3><button className="guest-refresh" onClick={()=>void loadGuestInvitations()} disabled={guestBusy}>Refresh</button></div>
        {guestInvitations.length===0 ? <div className="guest-empty">{guestBusy?'Loading invitation records…':'No invitation drafts yet.'}</div> : <div className="guest-list">{guestInvitations.map(inv=><article className="guest-item" key={inv.id}><div className="guest-item-icon"><Mail size={16}/></div><div className="guest-item-main"><strong>{inv.invited_email}</strong><span>{inv.access_level.replace('_',' ')} · {inv.allowed_departments.length?inv.allowed_departments.join(', '):'No department selected'}</span><small><Clock3 size={12}/> Expires {new Date(inv.expires_at).toLocaleDateString()} · {inv.status}</small>{inv.status==='draft' && <button className="guest-send" disabled={guestBusy || !inv.allowed_departments?.length || new Date(inv.expires_at).getTime()<=Date.now()} onClick={()=>void generateGuestInvitationLink(inv.id)}><UserPlus size={14}/>{guestBusy?'Generating…':'Generate shareable link'}</button>}{!['revoked','expired'].includes(inv.status) && <button className="guest-revoke" disabled={guestBusy} onClick={()=>void revokeGuestInvitation(inv.id)}><ShieldCheck size={13}/>Revoke access</button>}</div></article>)}</div>}
        <div className="guest-notice"><strong>Secure invitations:</strong> Links are single-use, tied to the invited email address, expire automatically, and grant only the departments selected above. Resend is not required. Department access remains limited to spaces with explicit guest-access enforcement.</div>
      </section></div>}
      {faceUnlockOpen && <FaceUnlockManager onClose={() => setFaceUnlockOpen(false)} />}
      {universeOpen && <VirtualUniverse onClose={() => {setUniverseOpen(false);setActive('Overview')}} />}
      {relationshipOpen && <VirtualRelationshipCentre onClose={() => setRelationshipOpen(false)} />}
      {entertainmentOpen && <EntertainmentComplex onClose={() => { setEntertainmentOpen(false); setActive('Overview') }} />}
      {backendOpen && <BackendOperations onClose={() => setBackendOpen(false)} />}
      {executiveOpen && <ExecutiveOffice onClose={() => setExecutiveOpen(false)} />}
      {documentsOpen && <DocumentHeadquarters onClose={() => setDocumentsOpen(false)} />}
      {tilingOpen && <TilingWorkshop onClose={() => setTilingOpen(false)} />}
      {asCreationsOpen && <ASCreationsHQ onClose={() => setAsCreationsOpen(false)} />}
      {videoStudioOpen && <VideoEditingStudio onClose={() => setVideoStudioOpen(false)} />}
      {photoStudioOpen && <PhotoEditingStudio onClose={() => setPhotoStudioOpen(false)} />}
      {musicStudioOpen && <MusicCreationStudio onClose={() => setMusicStudioOpen(false)} />}
      {academicOpen && <AcademicOffice onClose={() => setAcademicOpen(false)} />}
      {gpaOpen && <GPACentre onClose={() => setGpaOpen(false)} />}
      {islamicOpen && <IslamicCentre onClose={() => setIslamicOpen(false)} />}
      {medicineOpen && <MedicineHealthCentre onClose={() => setMedicineOpen(false)} />}
      {scienceOpen && <ScienceResearchCentre onClose={() => setScienceOpen(false)} />}
      {softwareOfficeOpen && <SoftwareDevelopmentOffice onClose={() => setSoftwareOfficeOpen(false)} onOpenMusic={() => { setSoftwareOfficeOpen(false); setMusicStudioOpen(true) }} />}
      {aiOpen && <ADEVERSEAI onClose={() => setAiOpen(false)} />}
      {galleryOpen && <PersonalGallery onClose={() => setGalleryOpen(false)} />}
      {memoriesOpen && <PersonalMemories onClose={() => setMemoriesOpen(false)} />}
      {notice && <div className="toast"><div><Sparkles size={17}/></div><span>{notice}</span><button aria-label="Dismiss" onClick={()=>setNotice('')}><X size={16}/></button></div>}
    </div>
  )
}

export default App
