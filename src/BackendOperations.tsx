import { useState } from 'react'
import { AlertTriangle, Database, LockKeyhole, RefreshCw, Server, ShieldCheck, Wifi, X } from 'lucide-react'
import { supabase } from './lib/supabase'

type Check = { label: string; state: string; detail: string }

export default function BackendOperations({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [checks, setChecks] = useState<Check[]>([])

  async function runDiagnostics() {
    setBusy(true)
    const results: Check[] = []
    if (!supabase) {
      results.push({ label: 'Supabase connection', state: 'Not configured', detail: 'Add the Supabase URL and publishable key to the deployment environment.' })
      results.push({ label: 'Owner access', state: 'Not checked', detail: 'Authentication cannot be checked until Supabase is configured.' })
    } else {
      try {
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
        results.push({ label: 'Authentication service', state: sessionError ? 'Issue detected' : 'Reachable', detail: sessionError?.message ?? (sessionData.session ? 'A signed-in session is available.' : 'Supabase Auth responded; no active session was found.') })
        if (sessionData.session && !sessionError) {
          const { data, error } = await supabase.from('app_access').select('role').eq('user_id', sessionData.session.user.id).maybeSingle()
          results.push({ label: 'Founder access record', state: error ? 'Check required' : data?.role === 'owner' ? 'Verified' : 'Not authorised', detail: error?.message ?? (data?.role === 'owner' ? 'The signed-in account has the owner role.' : 'The current account does not have the owner role.') })
        } else {
          results.push({ label: 'Founder access record', state: 'Not checked', detail: 'Sign in to verify the owner access record.' })
        }
      } catch (error) {
        results.push({ label: 'Supabase connection', state: 'Unreachable', detail: error instanceof Error ? error.message : 'An unexpected connection error occurred.' })
      }
    }
    results.push({ label: 'Deployment diagnostics', state: 'Not connected', detail: 'Deployment logs and build status require a secure server-side integration.' })
    results.push({ label: 'Storage diagnostics', state: 'Not connected', detail: 'Storage usage and bucket checks will be added through a protected backend endpoint.' })
    setChecks(results)
    setBusy(false)
  }

  return <div className="backend-overlay" role="dialog" aria-modal="true" aria-labelledby="backend-title">
    <section className="backend-panel">
      <div className="backend-panel-head"><div><span className="eyebrow">FOUNDER CONTROL ROOM</span><h2 id="backend-title"><Server size={22}/> Backend Operations</h2><p>Run safe connection and owner-access checks from ADEVERSE.</p></div><button className="backend-close" onClick={onClose} aria-label="Close"><X size={19}/></button></div>
      <div className="backend-warning"><AlertTriangle size={17}/><span>This is the first control-room foundation. It checks Supabase authentication and your owner record. Deployment logs, database administration, backups and repair actions are not connected yet.</span></div>
      <div className="backend-check-grid">
        <div><Database size={18}/><strong>Database / API</strong><small>Checked through a protected table read</small></div>
        <div><ShieldCheck size={18}/><strong>Owner permissions</strong><small>Verified against app_access</small></div>
        <div><Wifi size={18}/><strong>Service integrations</strong><small>Additional monitors planned</small></div>
      </div>
      <button className="backend-run" onClick={runDiagnostics} disabled={busy}><RefreshCw size={16} className={busy ? 'backend-spin' : ''}/>{busy ? 'Running checks…' : 'Run system diagnostics'}</button>
      {checks.length > 0 && <div className="backend-results"><h3>Diagnostic results</h3>{checks.map(item => <div className="backend-result" key={item.label}><div><strong>{item.label}</strong><p>{item.detail}</p></div><span className={item.state === 'Verified' || item.state === 'Reachable' ? 'result-good' : item.state === 'Not connected' || item.state === 'Not checked' ? 'result-muted' : 'result-alert'}>{item.state}</span></div>)}</div>}
      <div className="backend-footnote"><LockKeyhole size={14}/> Administrative changes will require server-side authorization, confirmation and audit logging. No unrestricted SQL or secret keys are exposed here.</div>
    </section>
  </div>
}
