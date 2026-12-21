import { useState } from 'react'
import {
  Activity, AlertTriangle, CheckCircle2, Clock3, Database, LockKeyhole,
  RefreshCw, Server, ShieldCheck, Wifi, X, XCircle,
} from 'lucide-react'
import { hasSupabaseConfig, supabase } from './lib/supabase'

type CheckState = 'Passed' | 'Warning' | 'Failed' | 'Skipped'
type Check = { label: string; state: CheckState; detail: string; duration?: number }

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return 'An unexpected error occurred.'
}

function StatusIcon({ state }: { state: CheckState }) {
  if (state === 'Passed') return <CheckCircle2 size={17} />
  if (state === 'Failed') return <XCircle size={17} />
  if (state === 'Warning') return <AlertTriangle size={17} />
  return <Clock3 size={17} />
}

export default function BackendOperations({ onClose }: { onClose: () => void }) {
  const [busy, setBusy] = useState(false)
  const [checks, setChecks] = useState<Check[]>([])
  const [lastRun, setLastRun] = useState<string | null>(null)

  async function runDiagnostics() {
    if (busy) return
    setBusy(true)
    const results: Check[] = []
    const add = (label: string, state: CheckState, detail: string, duration?: number) =>
      results.push({ label, state, detail, duration })

    if (!hasSupabaseConfig || !supabase) {
      add('Supabase configuration', 'Failed', 'The deployment is missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY. Add them to the hosting environment and redeploy.')
      add('Authentication service', 'Skipped', 'Cannot test authentication until Supabase configuration is available.')
      add('Database connectivity', 'Skipped', 'Cannot run a database query until Supabase configuration is available.')
      add('Founder authorisation', 'Skipped', 'Cannot verify the owner role until Supabase is configured.')
      setChecks(results)
      setLastRun(new Date().toLocaleString())
      setBusy(false)
      return
    }

    let userId: string | null = null
    const authStarted = performance.now()
    try {
      const { data, error } = await supabase.auth.getUser()
      const duration = Math.round(performance.now() - authStarted)
      if (error) {
        add('Authentication service', 'Failed', error.message, duration)
      } else if (!data.user) {
        add('Authentication service', 'Warning', 'Supabase Auth is reachable, but there is no signed-in user in this browser session.', duration)
      } else {
        userId = data.user.id
        add('Authentication service', 'Passed', 'Supabase Auth responded and returned the current signed-in user.', duration)
      }
    } catch (error) {
      add('Authentication service', 'Failed', errorMessage(error), Math.round(performance.now() - authStarted))
    }

    const dbStarted = performance.now()
    try {
      const { error } = await supabase.from('owner_profiles').select('id').limit(1)
      const duration = Math.round(performance.now() - dbStarted)
      if (error) add('Database connectivity', 'Failed', error.message, duration)
      else add('Database connectivity', 'Passed', 'A read-only query to owner_profiles completed successfully.', duration)
    } catch (error) {
      add('Database connectivity', 'Failed', errorMessage(error), Math.round(performance.now() - dbStarted))
    }

    if (!userId) {
      add('Founder authorisation', 'Skipped', 'Sign in with the founder account to verify its app_access role.')
    } else {
      const accessStarted = performance.now()
      try {
        const { data, error } = await supabase
          .from('app_access')
          .select('role')
          .eq('user_id', userId)
          .maybeSingle()
        const duration = Math.round(performance.now() - accessStarted)
        if (error) add('Founder authorisation', 'Failed', error.message, duration)
        else if (data?.role === 'owner') add('Founder authorisation', 'Passed', 'The current account has the owner role in app_access.', duration)
        else add('Founder authorisation', 'Failed', 'This account does not have an owner role. No administrative actions are available.', duration)
      } catch (error) {
        add('Founder authorisation', 'Failed', errorMessage(error), Math.round(performance.now() - accessStarted))
      }
    }

    add('Deployment monitoring', 'Skipped', 'Vercel build and runtime logs need a server-side integration. No deployment status is being guessed.')
    add('Storage monitoring', 'Skipped', 'Bucket usage and file diagnostics need a protected server-side endpoint.')
    add('Backup & recovery', 'Skipped', 'Backup status cannot be confirmed until a secure provider integration is configured.')

    const counts = {
      passed: results.filter(item => item.state === 'Passed').length,
      warning: results.filter(item => item.state === 'Warning').length,
      failed: results.filter(item => item.state === 'Failed').length,
      skipped: results.filter(item => item.state === 'Skipped').length,
    }
    const overall = counts.failed > 0 ? 'attention' : counts.warning > 0 || counts.skipped > 0 ? 'warning' : 'healthy'
    try {
      const { error } = await supabase.rpc('record_backend_diagnostic', {
        p_overall_status: overall,
        p_passed_count: counts.passed,
        p_warning_count: counts.warning,
        p_failed_count: counts.failed,
        p_skipped_count: counts.skipped,
        p_checks: results.map(({ label, state, detail, duration }) => ({ label, state, detail, duration: duration ?? null })),
      })
      if (error) add('Diagnostic history', 'Warning', `Checks ran, but history was not saved. Apply migration 002_backend_diagnostics.sql. ${error.message}`)
      else add('Diagnostic history', 'Passed', 'This diagnostic run was securely saved to the owner-only history table.')
    } catch (error) {
      add('Diagnostic history', 'Warning', `Checks ran, but history could not be saved: ${errorMessage(error)}`)
    }

    setChecks(results)
    setLastRun(new Date().toLocaleString())
    setBusy(false)
  }

  const passed = checks.filter(item => item.state === 'Passed').length
  const failed = checks.filter(item => item.state === 'Failed').length
  const warnings = checks.filter(item => item.state === 'Warning').length

  return <div className="backend-overlay" role="dialog" aria-modal="true" aria-labelledby="backend-title">
    <section className="backend-panel">
      <div className="backend-panel-head">
        <div><span className="eyebrow">FOUNDER CONTROL ROOM · PHASE 01</span><h2 id="backend-title"><Server size={22}/> Backend Operations</h2><p>Inspect ADEVERSE connectivity and founder access from one place.</p></div>
        <button className="backend-close" onClick={onClose} aria-label="Close"><X size={19}/></button>
      </div>

      <div className="backend-warning"><AlertTriangle size={17}/><span>Diagnostics are read-only. This screen does not expose secrets or run unrestricted SQL. Deployment logs, storage administration, backups and repair actions are not connected yet.</span></div>

      <div className="backend-check-grid">
        <div><Database size={18}/><strong>Database</strong><small>Read-only connectivity test</small></div>
        <div><ShieldCheck size={18}/><strong>Founder access</strong><small>Checks your app_access role</small></div>
        <div><Wifi size={18}/><strong>Integrations</strong><small>Shows connected vs. pending checks</small></div>
      </div>

      <button className="backend-run" onClick={runDiagnostics} disabled={busy}><RefreshCw size={16} className={busy ? 'backend-spin' : ''}/>{busy ? 'Running read-only checks…' : 'Run system diagnostics'}</button>

      {checks.length > 0 && <div className="backend-results">
        <div className="backend-results-heading"><h3>Diagnostic results</h3><div className="backend-summary"><span className="summary-good">{passed} passed</span><span className="summary-alert">{failed} failed</span><span>{warnings} warnings</span></div></div>
        {checks.map(item => <div className="backend-result" key={item.label}>
          <div className="backend-result-main"><div className={`backend-status-icon status-${item.state.toLowerCase()}`}><StatusIcon state={item.state}/></div><div><strong>{item.label}</strong><p>{item.detail}</p>{item.duration !== undefined && <small>{item.duration} ms response time</small>}</div></div>
          <span className={`result-${item.state.toLowerCase()}`}>{item.state}</span>
        </div>)}
        {lastRun && <p className="backend-last-run"><Activity size={13}/> Last checked: {lastRun}</p>}
      </div>}

      <div className="backend-footnote"><LockKeyhole size={14}/> Founder-only controls must be enforced again on the server for every privileged action. Client-side role checks alone are never sufficient.</div>
    </section>
  </div>
}
