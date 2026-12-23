import Records from '../../components/Records.jsx'
import Summary from '../../components/Summary.jsx'
import { save, today, prodStats } from '../../lib/data.js'

export default function Performance({ me, db, reload }) {
  const admin = me.role === 'admin'
  const num = (key, label, step = '1') => ({ key, label, type: 'number', min: 0, step, required: true, column: true })
  const fields = [
    { key: 'work_date', label: 'Work date', type: 'date', required: true, column: true },
    { key: 'analyst_id', label: 'Analyst', required: true, column: true, filter: true, options: db.profiles.filter(p => admin || me.role !== 'analyst' || p.id === me.id).map(p => [p.id, p.full_name]) },
    num('daily_prod', 'Daily PROD', '0.01'), num('submitted_count', 'Submitted'), num('case_assist_minutes', 'Assist minutes'),
    { key: 'eod_notes', label: 'EOD notes', type: 'textarea' },
  ]
  return <>
    <Records title="EOD entries" fields={fields} rows={db.eod_entries}
      canAdd={admin || me.role === 'analyst'} canEdit={r => admin || (me.role === 'analyst' && r.analyst_id === me.id)}
      defaults={{ work_date: today(), analyst_id: me.id }}
      onSave={async (v, row) => { await save('eod_entries', row.id ? v : { ...v, team_id: me.team_id }, row.id); await reload() }} />
    <Summary rows={db.eod_entries} dateKey="work_date" stats={prodStats} />
  </>
}
