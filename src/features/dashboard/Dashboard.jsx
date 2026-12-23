import { useState } from 'react'
import Summary from '../../components/Summary.jsx'
import { qaStats, prodStats, today } from '../../lib/data.js'

export default function Dashboard({ db }) {
  const [from, setFrom] = useState(today().slice(0, 8) + '01')
  const [to, setTo] = useState(today())
  const within = key => r => r[key] >= from && r[key] <= to
  const live = db.case_reports.filter(r => !r.archived_at)
  const reports = live.filter(within('report_date'))
  const qa = db.qa_evaluations.filter(q => live.some(r => r.id === q.report_id)).filter(within('evaluation_date'))
  const eod = db.eod_entries.filter(within('work_date'))
  const cards = { 'Total reports': reports.length, ...qaStats(qa), ...prodStats(eod) }
  const recent = [...db.activity_logs].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 10)
  return (
    <section>
      <div className="filters">
        <label>From <input type="date" value={from} onChange={e => setFrom(e.target.value)} /></label>
        <label>To <input type="date" value={to} onChange={e => setTo(e.target.value)} /></label>
      </div>
      <div className="cards">{Object.entries(cards).map(([k, v]) => <div key={k}>{k}<strong>{v}</strong></div>)}</div>
      <h3>Reports by status</h3>
      {['On going', 'Completed', 'CI', 'CI Datacon'].map(status => {
        const n = reports.filter(r => r.status === status).length
        return <label key={status}>{status}: {n}<progress value={n} max={reports.length || 1} /></label>
      })}
      <Summary rows={eod} dateKey="work_date" stats={prodStats} />
      <h3>Recent activity</h3>
      <ul>{recent.map(l => <li key={l.id}>
        {new Date(l.created_at).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })}: {db.profiles.find(p => p.id === l.actor_id)?.full_name || 'System'} {l.action === 'INSERT' ? 'added' : 'updated'} {l.table_name.replace('_', ' ')}
      </li>)}</ul>
    </section>
  )
}
