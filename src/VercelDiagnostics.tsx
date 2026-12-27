import { useState } from 'react'\nimport type React from 'react'
import { AlertTriangle, Bot, RefreshCw, Search, TerminalSquare } from 'lucide-react'
import { supabase } from './lib/supabase'

type Deployment = { id: string; name: string; url: string | null; state: string; target: string | null; created_at: string | null; meta: { commit_sha: string | null; commit_message: string | null; branch: string | null } }
type Inspection = { deployment: Record<string, unknown>; logs: string[]; log_event_count: number; diagnosis: { answer: string; provider?: string; model?: string } | null }

function StatusPill({ children, tone = 'pending' }: { children: React.ReactNode; tone?: 'ready' | 'pending' | 'locked' }) {\n  return <span className={`hq-pill hq-pill-${tone}`}>{children}</span>\n}\n\nexport default function VercelDiagnostics() {
  const [deployments, setDeployments] = useState<Deployment[]>([])
  const [selected, setSelected] = useState('')
  const [inspection, setInspection] = useState<Inspection | null>(null)
  const [busy, setBusy] = useState(false)
  const [diagnosing, setDiagnosing] = useState(false)
  const [error, setError] = useState('')
  const [loadedAt, setLoadedAt] = useState('')

  async function refresh() {
    if (!supabase || busy) return
    setBusy(true); setError('')
    try {
      const { data, error } = await supabase.functions.invoke('adeverse-vercel-monitor', { body: {} })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      const rows = (data?.deployments ?? []) as Deployment[]
      setDeployments(rows)
      setLoadedAt(new Date().toLocaleString())
      if (!selected && rows[0]) setSelected(rows[0].id)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load Vercel deployments.') }
    finally { setBusy(false) }
  }

  async function inspect(withAi: boolean) {
    if (!supabase || !selected || diagnosing) return
    setDiagnosing(true); setError('')
    try {
      const { data, error } = await supabase.functions.invoke('adeverse-vercel-diagnostics', { body: { deployment_id: selected, analyse_with_ai: withAi } })
      if (error) throw error
      if (data?.error) throw new Error(data.error)
      setInspection(data as Inspection)
    } catch (e) { setError(e instanceof Error ? e.message : 'Deployment inspection failed.') }
    finally { setDiagnosing(false) }
  }

  const selectedDeployment = deployments.find(item => item.id === selected)
  return <div className="hq-workspace-section">
    <div className="hq-info-banner"><TerminalSquare size={19}/><div><strong>Vercel deployment intelligence</strong><p>Read-only access to deployment metadata and build events. AI can analyse the selected deployment and recommend corrections; it cannot change code or deploy.</p></div></div>
    <div className="hq-db-toolbar"><div><strong>{deployments.length} recent deployments</strong><small>{loadedAt ? 'Last refreshed: ' + loadedAt : 'Deployment history not loaded'}</small></div><button onClick={refresh} disabled={busy}><RefreshCw size={15}/>{busy ? 'Loading…' : 'Load / refresh deployments'}</button></div>
    {error && <div className="hq-db-error"><AlertTriangle size={16}/><span>{error}</span></div>}
    {deployments.length > 0 && <div className="hq-ai-sql-compose"><label>Select deployment<select value={selected} onChange={e => { setSelected(e.target.value); setInspection(null) }}>{deployments.map(d => <option key={d.id} value={d.id}>{d.state} · {d.name} · {d.meta.branch || 'branch unknown'} · {d.created_at ? new Date(d.created_at).toLocaleString() : 'date unknown'}</option>)}</select></label>
      {selectedDeployment && <p className="hq-muted">Commit: {selectedDeployment.meta.commit_message || selectedDeployment.meta.commit_sha || 'Not supplied'} · Environment: {selectedDeployment.target || 'Unknown'}</p>}
      <div className="hq-ai-sql-compose-footer"><button type="button" onClick={() => inspect(false)} disabled={diagnosing}><Search size={15}/> {diagnosing ? 'Inspecting…' : 'Inspect deployment & build logs'}</button><button type="button" onClick={() => inspect(true)} disabled={diagnosing}><Bot size={15}/>{diagnosing ? 'AI analysing…' : 'AI detect cause & recommend fixes'}</button></div>
    </div>}
    {inspection && <div className="hq-sql-analysis"><div className="hq-sql-analysis-head"><div><strong>Deployment inspection</strong><small>{inspection.log_event_count} Vercel build event(s) returned</small></div><StatusPill tone={String(inspection.deployment.state).toUpperCase() === 'READY' ? 'ready' : 'locked'}>{String(inspection.deployment.state || 'UNKNOWN')}</StatusPill></div>
      <p>{String(inspection.deployment.error_message || 'Vercel did not provide a deployment error summary.')}</p>
      {inspection.diagnosis && <div className="hq-ai-notice"><Bot size={17}/><div><strong>AI diagnosis · {inspection.diagnosis.provider || 'AI provider'} {inspection.diagnosis.model || ''}</strong><p style={{whiteSpace:'pre-wrap'}}>{inspection.diagnosis.answer}</p></div></div>}
      <details open><summary>Build log events</summary><pre className="hq-code-editor" style={{whiteSpace:'pre-wrap',maxHeight:360,overflow:'auto'}}>{inspection.logs.length ? inspection.logs.join('\n') : 'No build log text was returned for this deployment.'}</pre></details>
    </div>}
    <div className="hq-ai-notice"><AlertTriangle size={17}/>AI findings are recommendations, not verified fixes. Source changes, secret changes, production promotion and rollback remain separate approval-gated actions.</div>
  </div>
}
