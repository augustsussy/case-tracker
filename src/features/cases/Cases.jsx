import Records from '../../components/Records.jsx'
import { save, today } from '../../lib/data.js'
const opts = list => list.map(v => [v, v])

export default function Cases({ me, db, reload }) {
  const names = list => list.map(x => [x.id, x.name || x.full_name])
  const admin = me.role === 'admin'
  const mine = r => admin || (me.role === 'analyst' && r.analyst_id === me.id)
  const fields = [
    { key: 'report_date', label: 'Report date', type: 'date', required: true, column: true },
    { key: 'poi_name', label: 'POI / Case name', required: true, column: true, href: 'case_url' },
    { key: 'case_url', label: 'Case URL', type: 'url', required: true },
    { key: 'analyst_id', label: 'Analyst', required: true, column: true, filter: true, options: names(admin ? db.profiles : db.profiles.filter(p => p.id === me.id)) },
    { key: 'client', label: 'Client', required: true, column: true },
    { key: 'status', label: 'Status', required: true, column: true, filter: true, badge: true, options: [['On going', 'On going'], ['Completed', 'Completed'], ['CI', 'CI'], ['CI Datacon', 'CI Datacon']] },
    { key: 'due_date', label: 'Due date', type: 'date', column: true },
    { key: 'order_type', label: 'Order type', required: true, filter: true, options: opts(['RR', 'FO', 'N/A']) },
    { key: 'report_type', label: 'Report type', required: true, filter: true, options: opts(['AQC', 'ADJ', 'AP', 'ADI', 'IQS', 'A/PRD', 'LEGAL']) },
    { key: 'is_rerun', label: 'Rerun', required: true, options: [[false, 'No'], [true, 'Yes']] },
    { key: 'webform_type', label: 'Webform type', required: true, options: opts(['Next', 'Legacy']) },
    { key: 'case_score', label: 'Case score', options: opts([1, 2, 3, 4]) },
    { key: 'notes', label: 'Notes', type: 'textarea' },
  ]
  const write = async (values, id) => { await save('case_reports', values, id); await reload() }
  return <Records title="Case reports" fields={fields} rows={db.case_reports.filter(r => !r.archived_at)}
    canAdd={admin || me.role === 'analyst'} canEdit={mine}
    defaults={{ report_date: today(), analyst_id: me.id, is_rerun: false }}
    onSave={(v, row) => write(row.id ? v : { ...v, team_id: me.team_id }, row.id)}
    actions={(row, close) => mine(row) && <button type="button" onClick={async () => {
      try { await write({ archived_at: new Date().toISOString() }, row.id); close() } catch (e) { alert(e.message) }
    }}>Archive</button>} />
}
