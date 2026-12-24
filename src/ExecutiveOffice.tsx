import { Component, useCallback, useEffect, useMemo, useState } from 'react'
import type { ErrorInfo, FormEvent, ReactNode } from 'react'
import {
  Activity, ArrowLeft, BriefcaseBusiness, CalendarDays, CheckCircle2, Download,
  Clock3, FileText, Landmark, Mail, Plus, Search, ShieldCheck,
  Sparkles, Target, Trash2, Wallet, X, BookOpen, IdCard, Pencil,
} from 'lucide-react'
import { supabase } from './lib/supabase'
import './executive-office.css'
import FounderIdentity from './FounderIdentity'
import ExecutiveStudio from './ExecutiveStudio'
import { NinReferenceCard, CustomIdentityCard } from './IdentityTools'

type RecordType = 'task' | 'appointment' | 'project' | 'correspondence' | 'finance' | 'decision' | 'document'

class ExecutiveToolBoundary extends Component<{children:ReactNode;toolName:string},{failed:boolean}> {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  componentDidCatch(error:Error,info:ErrorInfo){console.error(this.props.toolName+' failed to render:',error,info)}
  render(){return this.state.failed?<section className="executive-tool-error" role="alert"><ShieldCheck size={22}/><div><strong>{this.props.toolName} could not open.</strong><p>The rest of your Personal Executive Office is still available. Refresh the office and try again; your private card details are not saved by this tool.</p><button type="button" onClick={()=>this.setState({failed:false})}>Try again</button></div></section>:this.props.children}
}
type OfficeRecord = {
  id: string
  record_type: RecordType
  title: string
  details: string | null
  status: string
  due_at: string | null
  amount: number | null
  finance_direction: 'income' | 'expense' | null
  finance_category: string | null
  payment_method: string | null
  reference_note: string | null
  priority: 'low' | 'normal' | 'high' | 'urgent'
  progress: number
  file_path: string | null
  file_name: string | null
  file_mime_type: string | null
  file_size: number | null
  created_at: string
}
type Tab = 'overview' | 'identity' | 'studio' | 'nin-card' | 'custom-card' | RecordType
const recordTypes: RecordType[] = ['task','appointment','project','correspondence','finance','decision','document']
const sections: { id: Tab; label: string; icon: typeof Target; description: string }[] = [
  { id: 'overview', label: 'Overview', icon: Activity, description: 'A calm view of what needs your attention.' },
  { id: 'identity', label: 'Profile & ID Card', icon: IdCard, description: 'Manage your founder profile and printable ADEVERSE identity card.' },
  { id: 'studio', label: 'Design Studio', icon: Sparkles, description: 'Create personal invitations, posters and certificates.' },
  { id: 'nin-card', label: 'NIN Reference Card', icon: ShieldCheck, description: 'Create a private, clearly unofficial reference card for your own NIN details.' },
  { id: 'custom-card', label: 'Custom ID Card Maker', icon: IdCard, description: 'Design original identity cards for private organisations and personal projects.' },
  { id: 'task', label: 'Tasks', icon: CheckCircle2, description: 'Capture priorities and move them forward.' },
  { id: 'appointment', label: 'Schedule', icon: CalendarDays, description: 'Keep appointments and important dates together.' },
  { id: 'project', label: 'Projects', icon: BriefcaseBusiness, description: 'Track personal and professional work.' },
  { id: 'correspondence', label: 'Correspondence', icon: Mail, description: 'Keep a record of letters, messages and follow-ups.' },
  { id: 'finance', label: 'Finance log', icon: Wallet, description: 'Record personal income and expenses.' },
  { id: 'decision', label: 'Decision journal', icon: BookOpen, description: 'Preserve the reasoning behind important decisions.' },
  { id: 'document', label: 'Document archive', icon: FileText, description: 'Keep an organised index of important documents.' },
]
const typeLabels: Record<RecordType, string> = {
  task: 'Task', appointment: 'Appointment', project: 'Project',
  correspondence: 'Correspondence', finance: 'Finance entry',
  decision: 'Decision note', document: 'Document record',
}
const emptyForm = { title: '', details: '', status: 'planned', due_at: '', amount: '', finance_direction: 'expense' as 'income' | 'expense', finance_category: '', payment_method: '', reference_note: '', priority: 'normal' as 'low' | 'normal' | 'high' | 'urgent', progress: 0 }

export default function ExecutiveOffice({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>('overview')
  const [records, setRecords] = useState<OfficeRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [search, setSearch] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [recordType, setRecordType] = useState<RecordType>('task')
  const [attachment, setAttachment] = useState<File | null>(null)

  const loadRecords = useCallback(async () => {
    if (!supabase) { setMessage('Supabase is not configured. Add the project URL and publishable key before saving office records.'); setLoading(false); return }
    setLoading(true)
    const { data: auth, error: authError } = await supabase.auth.getUser()
    if (authError || !auth.user) { setRecords([]); setMessage('Your session is unavailable. Sign in again to access your private office records.'); setLoading(false); return }
    const { data, error } = await supabase.from('executive_office_records')
      .select('id,record_type,title,details,status,due_at,amount,finance_direction,finance_category,payment_method,reference_note,priority,progress,file_path,file_name,file_mime_type,file_size,created_at')
      .order('created_at', { ascending: false }).limit(250)
    if (error) setMessage('Could not load your office records: ' + error.message)
    else { setRecords((data ?? []) as OfficeRecord[]); setMessage('') }
    setLoading(false)
  }, [])

  useEffect(() => { void loadRecords() }, [loadRecords])

  const visible = useMemo(() => records.filter(r =>
    (tab === 'overview' || r.record_type === tab) &&
    (r.title + ' ' + (r.details ?? '')).toLowerCase().includes(search.toLowerCase())
  ), [records, tab, search])
  const counts = useMemo(() => ({
    tasks: records.filter(r => r.record_type === 'task' && r.status !== 'completed').length,
    appointments: records.filter(r => r.record_type === 'appointment').length,
    projects: records.filter(r => r.record_type === 'project').length,
    open: records.filter(r => r.status !== 'completed' && r.status !== 'archived').length,
  }), [records])

  function startCreate(type: RecordType = tab === 'overview' ? 'task' : tab as RecordType) {
    setRecordType(type); setForm(emptyForm); setEditingId(null); setAttachment(null); setFormOpen(true); setMessage('')
  }
  function startEdit(record: OfficeRecord) {
    setRecordType(record.record_type)
    setForm({ title: record.title, details: record.details ?? '', status: record.status, due_at: record.due_at ? new Date(record.due_at).toISOString().slice(0,16) : '', amount: record.amount === null ? '' : String(record.amount), finance_direction: record.finance_direction ?? 'expense', finance_category: record.finance_category ?? '', payment_method: record.payment_method ?? '', reference_note: record.reference_note ?? '', priority: record.priority ?? 'normal', progress: record.progress ?? 0 })
    setAttachment(null); setEditingId(record.id); setFormOpen(true); setMessage('')
  }
  async function saveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setSaving(true); setMessage('')
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) { setMessage('Your session has expired. Sign in again before saving.'); setSaving(false); return }
    if (form.due_at && Number.isNaN(new Date(form.due_at).getTime())) { setMessage('Please enter a valid date and time.'); setSaving(false); return }
    if (recordType === 'finance' && form.amount !== '' && (!Number.isFinite(Number(form.amount)) || Number(form.amount) < 0)) { setMessage('Enter a valid non-negative amount.'); setSaving(false); return }
    let uploadedFile: { path: string; name: string; type: string; size: number } | null = null
    if (attachment) {
      if (attachment.size > 20 * 1024 * 1024) { setMessage('Attachments must be 20 MB or smaller.'); setSaving(false); return }
      const allowed = ['application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','text/plain','text/csv','image/jpeg','image/png','image/webp']
      if (!allowed.includes(attachment.type)) { setMessage('This file type is not supported. Use PDF, Office documents, TXT, CSV or images.'); setSaving(false); return }
      const path = userData.user.id + '/' + crypto.randomUUID() + '-' + attachment.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const { error: uploadError } = await supabase.storage.from('executive-office-files').upload(path, attachment, { upsert: false, contentType: attachment.type })
      if (uploadError) { setMessage('Could not upload attachment: ' + uploadError.message + '. Confirm migration 015 has been run.'); setSaving(false); return }
      uploadedFile = { path, name: attachment.name, type: attachment.type, size: attachment.size }
    }
    const payload = {
      record_type: recordType,
      title: form.title.trim(),
      details: form.details.trim() || null,
      status: form.status,
      due_at: form.due_at ? new Date(form.due_at).toISOString() : null,
      amount: recordType === 'finance' && form.amount !== '' ? Number(form.amount) : null,
      finance_direction: recordType === 'finance' ? form.finance_direction : null,
      finance_category: recordType === 'finance' ? form.finance_category.trim() || null : null,
      payment_method: recordType === 'finance' ? form.payment_method.trim() || null : null,
      reference_note: recordType === 'finance' ? form.reference_note.trim() || null : null,
      priority: form.priority,
      progress: recordType === 'project' ? Math.max(0, Math.min(100, Number(form.progress) || 0)) : 0,
      ...(uploadedFile ? { file_path: uploadedFile.path, file_name: uploadedFile.name, file_mime_type: uploadedFile.type, file_size: uploadedFile.size } : {}),
    }
    const query = editingId
      ? supabase.from('executive_office_records').update(payload).eq('id', editingId).eq('owner_id', userData.user.id)
      : supabase.from('executive_office_records').insert({ ...payload, owner_id: userData.user.id })
    const { error } = await query
    if (error) {
      if (uploadedFile) await supabase.storage.from('executive-office-files').remove([uploadedFile.path])
      setMessage('Could not save this record: ' + error.message)
    } else {
      const previousFile = editingId ? records.find(record => record.id === editingId)?.file_path : null
      if (uploadedFile && previousFile) await supabase.storage.from('executive-office-files').remove([previousFile])
      setFormOpen(false); setForm(emptyForm); setEditingId(null); setAttachment(null); await loadRecords()
    }
    setSaving(false)
  }
  function exportRecords() {
    const columns = ['Type','Title','Details','Status','Due date','Amount NGN','Finance direction','Category','Payment method','Reference','Created at']
    const rows = visible.map(r => [
      typeLabels[r.record_type], r.title, r.details ?? '', r.status, r.due_at ?? '',
      r.amount ?? '', r.finance_direction ?? '', r.finance_category ?? '',
      r.payment_method ?? '', r.reference_note ?? '', r.created_at,
    ])
    const csv = [columns, ...rows].map(row => row.map(value => '"' + String(value ?? '').replace(/"/g, '""') + '"').join(',')).join('\\r\\n')
    const blob = new Blob(['\\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'adeverse-executive-' + tab + '-' + new Date().toISOString().slice(0,10) + '.csv'
    anchor.click()
    URL.revokeObjectURL(url)
  }

  async function downloadAttachment(record: OfficeRecord) {
    if (!supabase || !record.file_path) return
    const { data, error } = await supabase.storage.from('executive-office-files').createSignedUrl(record.file_path, 60)
    if (error) setMessage('Could not open attachment: ' + error.message)
    else if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }

  function printOfficeReport() {
    const rows = records.map(r => '<tr><td>' + typeLabels[r.record_type] + '</td><td>' + escapeHtml(r.title) + '</td><td>' + escapeHtml(r.status) + '</td><td>' + (r.due_at ? new Date(r.due_at).toLocaleDateString() : '—') + '</td><td>' + (r.record_type === 'project' ? (r.progress ?? 0) + '%' : '—') + '</td></tr>').join('')
    const html = '<!doctype html><html><head><title>ADEVERSE Executive Office Report</title><style>body{font:14px Arial;padding:32px;color:#172033}h1{color:#075b50}p{color:#53616d}table{width:100%;border-collapse:collapse;margin-top:24px}th,td{text-align:left;padding:10px;border-bottom:1px solid #dce4e8}th{background:#edf4f2}@media print{button{display:none}}</style></head><body><h1>ADEVERSE · Personal Executive Office</h1><p>Private owner report · Generated ' + new Date().toLocaleString() + '</p><p>Total records: ' + records.length + ' · Open: ' + counts.open + ' · Overdue: ' + agenda.overdue.length + '</p><table><thead><tr><th>Type</th><th>Title</th><th>Status</th><th>Date</th><th>Progress</th></tr></thead><tbody>' + rows + '</tbody></table><script>window.onload=()=>window.print()<\/script></body></html>'
    const win = window.open('', '_blank')
    if (!win) { setMessage('Allow pop-ups to print your report.'); return }
    win.document.write(html); win.document.close()
  }

  function escapeHtml(value: string) {
    const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
    return value.replace(/[&<>"']/g, char => entities[char] ?? char)
  }

  async function removeRecord(id: string) {
    if (!supabase || !window.confirm('Delete this office record permanently?')) return
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { setMessage('Your session has expired. Sign in again before deleting records.'); return }
    const record = records.find(item => item.id === id)
    const { error } = await supabase.from('executive_office_records').delete().eq('id', id).eq('owner_id', auth.user.id)
    if (error) setMessage('Could not delete record: ' + error.message)
    else {
      if (record?.file_path) await supabase.storage.from('executive-office-files').remove([record.file_path])
      setRecords(old => old.filter(r => r.id !== id))
    }
  }
  async function toggleComplete(record: OfficeRecord) {
    if (!supabase) return
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { setMessage('Your session has expired. Sign in again before updating records.'); return }
    const next = record.status === 'completed' ? 'in_progress' : 'completed'
    const { error } = await supabase.from('executive_office_records').update({ status: next }).eq('id', record.id).eq('owner_id', auth.user.id)
    if (error) setMessage('Could not update status: ' + error.message)
    else setRecords(old => old.map(r => r.id === record.id ? { ...r, status: next } : r))
  }

  const agenda = useMemo(() => {
    const now = Date.now()
    const upcoming = records
      .filter(r => r.due_at && new Date(r.due_at).getTime() >= now && r.status !== 'completed' && r.status !== 'archived')
      .sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime())
      .slice(0, 5)
    const overdue = records
      .filter(r => r.due_at && new Date(r.due_at).getTime() < now && r.status !== 'completed' && r.status !== 'archived')
      .sort((a, b) => new Date(a.due_at!).getTime() - new Date(b.due_at!).getTime())
    return { upcoming, overdue }
  }, [records])

  const financeTotals = useMemo(() => {
    const sum = (direction: 'income' | 'expense') => records
      .filter(r => r.record_type === 'finance' && r.finance_direction === direction && r.amount !== null)
      .reduce((total, r) => total + Number(r.amount ?? 0), 0)
    const income = sum('income')
    const expenses = sum('expense')
    return { income, expenses, balance: income - expenses }
  }, [records])

  const activeSection = sections.find(s => s.id === tab) ?? sections[0]
  return <div className="executive-overlay" role="dialog" aria-modal="true" aria-labelledby="executive-title">
    <section className="executive-shell">
      <header className="executive-header">
        <button className="executive-back" onClick={onClose}><ArrowLeft size={17}/> Back to ADEVERSE</button>
        <div className="executive-brand"><span className="executive-brand-icon"><Landmark size={20}/></span><div><span className="eyebrow">PERSONAL COMMAND CENTRE</span><h1 id="executive-title">Personal Executive Office</h1></div></div>
        <button className="backend-close" onClick={onClose} aria-label="Close office"><X size={18}/></button>
      </header>
      <div className="executive-body">
        <aside className="executive-sidebar">
          <div className="executive-owner"><div className="executive-avatar">AS</div><div><strong>Abdul Rahman Shuaib</strong><small>Founder · ADEVERSE</small></div></div>
          <span className="executive-nav-label">OFFICE SECTIONS</span>
          <nav>{sections.map(s => { const Icon = s.icon; return <button key={s.id} className={tab === s.id ? 'active' : ''} onClick={() => { setTab(s.id); setSearch('') }}><Icon size={16}/><span>{s.label}</span>{s.id !== 'overview' && <small>{records.filter(r => r.record_type === s.id).length}</small>}</button> })}</nav>
          <div className="executive-private"><ShieldCheck size={16}/><span>Private workspace<br/><small>Owner access only</small></span></div>
        </aside>
        <main className="executive-main">
          <div className="executive-page-heading"><div><span className="eyebrow">YOUR PERSONAL OPERATIONS</span><h2>{tab === 'overview' ? 'Good organisation starts here.' : activeSection.label}</h2><p>{activeSection.description}</p></div>{tab !== 'identity' && tab !== 'studio' && tab !== 'nin-card' && tab !== 'custom-card' && <button className="executive-create" onClick={() => startCreate()}><Plus size={16}/> Add {tab === 'overview' ? 'record' : tab === 'finance' ? 'entry' : tab === 'decision' ? 'note' : tab === 'document' ? 'document' : typeLabels[tab as RecordType].toLowerCase()}</button>}</div>
          {tab === 'identity' && <FounderIdentity />}
          {tab === 'studio' && <ExecutiveStudio />}
          {tab === 'nin-card' && <ExecutiveToolBoundary toolName="NIN Reference Card"><NinReferenceCard /></ExecutiveToolBoundary>}
          {tab === 'custom-card' && <ExecutiveToolBoundary toolName="Custom Identity Card Maker"><CustomIdentityCard /></ExecutiveToolBoundary>}
          {tab === 'overview' && <div className="executive-metrics">
            <article><span className="metric-icon blue"><CheckCircle2 size={18}/></span><small>OPEN TASKS</small><strong>{counts.tasks}</strong><em>Tasks not yet completed</em></article>
            <article><span className="metric-icon cyan"><CalendarDays size={18}/></span><small>APPOINTMENTS</small><strong>{counts.appointments}</strong><em>Saved schedule entries</em></article>
            <article><span className="metric-icon gold"><BriefcaseBusiness size={18}/></span><small>ACTIVE PROJECTS</small><strong>{counts.projects}</strong><em>Projects in your workspace</em></article>
            <article><span className="metric-icon green"><Target size={18}/></span><small>OPEN RECORDS</small><strong>{counts.open}</strong><em>Across all office sections</em></article>
          </div>}
          {tab === 'overview' && <section className="executive-agenda">
            <div className="executive-agenda-heading"><div><span className="eyebrow">STAY AHEAD</span><h3>Your upcoming agenda</h3><p>Appointments and open items with a date attached.</p></div><span className="agenda-count">{agenda.overdue.length} overdue</span></div>
            {agenda.overdue.length > 0 && <div className="executive-overdue-note"><Clock3 size={15}/><span><strong>{agenda.overdue.length} overdue item{agenda.overdue.length === 1 ? '' : 's'} need attention.</strong> Review each item and update its date or status.</span></div>}
            {agenda.overdue.length > 0 && <div className="executive-agenda-list executive-overdue-list">{agenda.overdue.slice(0,5).map(item => <article key={item.id}>
              <span className="agenda-date agenda-date-overdue"><strong>{new Date(item.due_at!).toLocaleDateString(undefined,{day:'2-digit'})}</strong><small>{new Date(item.due_at!).toLocaleDateString(undefined,{month:'short'})}</small></span>
              <div><strong>{item.title}</strong><small>{typeLabels[item.record_type]} · Was due {new Date(item.due_at!).toLocaleString()}</small></div>
              <span className="record-status status-overdue">Overdue</span>
              <button type="button" onClick={() => startEdit(item)}>Review</button>
            </article>)}</div>}
            {agenda.upcoming.length === 0 ? <div className="executive-agenda-empty">No upcoming dated items. Your schedule is clear for now.</div> : <div className="executive-agenda-list">{agenda.upcoming.map(item => <article key={item.id}>
              <span className="agenda-date"><strong>{new Date(item.due_at!).toLocaleDateString(undefined,{day:'2-digit'})}</strong><small>{new Date(item.due_at!).toLocaleDateString(undefined,{month:'short'})}</small></span>
              <div><strong>{item.title}</strong><small>{typeLabels[item.record_type]} · {new Date(item.due_at!).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}</small></div>
              <span className={'record-status status-' + item.status}>{item.status.replace('_',' ')}</span>
              <button type="button" onClick={() => startEdit(item)}>Review</button>
            </article>)}</div>}
          </section>}
          {tab === 'finance' && <div className="executive-finance-summary">
            <article><small>TOTAL INCOME</small><strong>{financeTotals.income.toLocaleString('en-NG',{style:'currency',currency:'NGN'})}</strong></article>
            <article><small>TOTAL EXPENSES</small><strong>{financeTotals.expenses.toLocaleString('en-NG',{style:'currency',currency:'NGN'})}</strong></article>
            <article><small>NET BALANCE</small><strong>{financeTotals.balance.toLocaleString('en-NG',{style:'currency',currency:'NGN'})}</strong></article>
          </div>}
          {tab === 'overview' && <div className="executive-welcome-card"><div><span className="eyebrow">A PLACE FOR CLEAR THINKING</span><h3>Plan with intention.<br/><em>Follow through with discipline.</em></h3><p>Keep your responsibilities in separate, well-labelled spaces. Add only what matters, review it regularly, and let the office stay calm rather than crowded.</p></div><div className="executive-orbit"><Sparkles size={28}/></div></div>}
          {tab !== 'studio' && <>
          <div className="executive-list-heading"><div><h3>{tab === 'overview' ? 'Recent records' : activeSection.label}</h3><span>{visible.length} {visible.length === 1 ? 'record' : 'records'}</span></div><label className="executive-search"><Search size={15}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search this section"/></label><button className="executive-export-button" type="button" onClick={exportRecords} disabled={visible.length === 0}><Download size={14}/> Export CSV</button><button className="executive-export-button" type="button" onClick={printOfficeReport}><FileText size={14}/> Full report</button></div>
          {message && <div className="executive-message" role="status">{message}</div>}
          {loading ? <div className="executive-empty">Loading your private office records…</div> : visible.length === 0 ? <div className="executive-empty"><span><FileText size={23}/></span><strong>Nothing here yet</strong><p>{search ? 'No records match your search.' : 'This section is ready when you are. Add one clear record to get started.'}</p><button onClick={() => startCreate()}> <Plus size={15}/> Create first record</button></div> : <div className="executive-record-list">{visible.map(r => <article className="executive-record" key={r.id}><div className={'record-type-icon type-' + r.record_type}>{(() => { const Icon = sections.find(s => s.id === r.record_type)?.icon ?? FileText; return <Icon size={17}/> })()}</div><div className="executive-record-content"><div className="executive-record-title"><strong>{r.title}</strong><span className={'record-status status-' + r.status}>{r.status.replace('_',' ')}</span></div>{r.details && <p>{r.details}</p>}{r.record_type === 'project' && <div className="executive-project-progress"><span style={{width: (r.progress ?? 0) + '%'}}/><small>{r.progress ?? 0}% complete</small></div>}<div className="executive-record-meta"><span>{typeLabels[r.record_type]}</span>{r.due_at && <span><Clock3 size={12}/>{new Date(r.due_at).toLocaleString()}</span>}{r.record_type === 'finance' && r.amount !== null && <span className="record-amount">{r.finance_direction === 'income' ? '+' : '−'}{Number(r.amount).toLocaleString(undefined,{style:'currency',currency:'NGN'})}</span>}{r.record_type === 'finance' && r.finance_category && <span>{r.finance_category}</span>}{r.record_type === 'finance' && r.payment_method && <span>{r.payment_method}</span>}{r.priority && r.priority !== 'normal' && <span className={'priority-' + r.priority}>{r.priority.toUpperCase()} PRIORITY</span>}{r.file_name && <button type="button" className="executive-attachment-link" onClick={() => void downloadAttachment(r)}><Download size={12}/>{r.file_name}</button>}</div></div><div className="executive-record-actions">{r.status !== 'archived' && <button title={r.status === 'completed' ? 'Reopen record' : 'Mark complete'} onClick={() => void toggleComplete(r)}><CheckCircle2 size={15}/></button>}<button title="Edit record" onClick={() => startEdit(r)}><Pencil size={15}/></button><button title="Delete record" onClick={() => void removeRecord(r.id)}><Trash2 size={15}/></button></div></article>)}</div>}
          <div className="executive-footer-note"><ShieldCheck size={14}/> Your records are stored in your private ADEVERSE account and protected by database access policies.</div>
          </>}
        </main>
      </div>
      {formOpen && <div className="executive-form-backdrop"><form className="executive-form" onSubmit={saveRecord}><div className="executive-form-head"><div><span className="eyebrow">{editingId ? "EDIT OFFICE RECORD" : "NEW OFFICE RECORD"}</span><h3>{editingId ? "Update" : "Create"} {typeLabels[recordType].toLowerCase()}</h3></div><button type="button" className="backend-close" onClick={() => setFormOpen(false)}><X size={17}/></button></div>
        <label>Record type<select value={recordType} onChange={e => setRecordType(e.target.value as RecordType)}>{recordTypes.map(type => <option key={type} value={type}>{typeLabels[type]}</option>)}</select></label>
        <label>Title<input required maxLength={140} value={form.title} onChange={e => setForm({...form,title:e.target.value})} placeholder="Give this record a clear title"/></label>
        <label>Priority<select value={form.priority} onChange={e => setForm({...form,priority:e.target.value as typeof form.priority})}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option><option value="urgent">Urgent</option></select></label>
        {recordType === 'project' && <label>Project progress · {form.progress}%<input type="range" min="0" max="100" step="5" value={form.progress} onChange={e => setForm({...form,progress:Number(e.target.value)})}/></label>}
        {recordType === 'document' && <label>Attach file (PDF, Word, Excel, TXT, CSV or image · max 20 MB)<input type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.jpg,.jpeg,.png,.webp" onChange={e => setAttachment(e.target.files?.[0] ?? null)}/>{attachment && <small>{attachment.name} · {(attachment.size/1024/1024).toFixed(2)} MB</small>}</label>}
        <label>Notes / details<textarea rows={4} value={form.details} onChange={e => setForm({...form,details:e.target.value})} placeholder="Add context, next steps or useful details…"/></label>
        <div className="executive-form-row"><label>Status<select value={form.status} onChange={e => setForm({...form,status:e.target.value})}><option value="planned">Planned</option><option value="in_progress">In progress</option><option value="pending">Pending</option><option value="completed">Completed</option><option value="archived">Archived</option></select></label><label>{recordType === 'appointment' ? 'Date & time' : 'Due date'}<input type="datetime-local" value={form.due_at} onChange={e => setForm({...form,due_at:e.target.value})}/></label></div>
        {recordType === 'finance' && <>
          <label>Transaction type<select value={form.finance_direction} onChange={e => setForm({...form,finance_direction:e.target.value as 'income' | 'expense'})}><option value="expense">Expense</option><option value="income">Income</option></select></label>
          <label>Amount (NGN)<input type="number" min="0" step="0.01" required value={form.amount} onChange={e => setForm({...form,amount:e.target.value})} placeholder="0.00"/></label>
          <label>Category<input maxLength={60} value={form.finance_category} onChange={e => setForm({...form,finance_category:e.target.value})} placeholder="e.g. Food, transport, salary, business"/></label>
          <label>Payment method<input maxLength={60} value={form.payment_method} onChange={e => setForm({...form,payment_method:e.target.value})} placeholder="Cash, transfer, card…"/></label>
          <label>Reference / receipt note<input maxLength={140} value={form.reference_note} onChange={e => setForm({...form,reference_note:e.target.value})} placeholder="Optional transaction reference"/></label>
        </>}
        <button className="executive-save" disabled={saving}><Plus size={16}/>{saving ? 'Saving securely…' : editingId ? 'Update record' : 'Save record'}</button>
      </form></div>}
    </section>
  </div>
}
