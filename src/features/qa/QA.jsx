import Records from '../../components/Records.jsx'
import Summary from '../../components/Summary.jsx'
import { save, today, qaStats } from '../../lib/data.js'

export default function QA({ me, db, reload }) {
  const can = ['admin', 'qa_reviewer'].includes(me.role)
  const live = db.case_reports.filter(r => !r.archived_at)
  const rows = live.map(r => {
    const q = db.qa_evaluations.find(x => x.report_id === r.id)
    return { ...q, id: r.id, qaId: q?.id, poi_name: r.poi_name, case_url: r.case_url, qa_state: q ? 'Evaluated' : 'Awaiting QA' }
  })
  const fields = [
    { key: 'evaluation_date', label: 'Evaluation date', type: 'date', required: true, column: true },
    { key: 'poi_name', label: 'POI / Case name', readOnly: true, column: true, href: 'case_url' },
    { key: 'qa_state', label: 'QA state', readOnly: true, column: true, filter: true, badge: true, options: [['Awaiting QA', 'Awaiting QA'], ['Evaluated', 'Evaluated']] },
    { key: 'score', label: 'QA score', type: 'number', min: 0, max: 100, step: '0.01', required: true, column: true },
    { key: 'result', label: 'Result', required: true, column: true, filter: true, options: [['CP', 'CP'], ['F', 'F']] },
    { key: 'reviewer_id', label: 'Reviewer', readOnly: true, column: true, options: db.profiles.map(p => [p.id, p.full_name]) },
    { key: 'markdown_notes', label: 'Markdown notes', type: 'textarea' },
    { key: 'deduction_notes', label: 'Deduction notes', type: 'textarea' },
  ]
  async function onSave(v, row) {
    await save('qa_evaluations', row.qaId ? v : { ...v, team_id: me.team_id, report_id: row.id }, row.qaId)
    await reload()
  }
  const evaluated = rows.filter(r => r.qaId)
  return <>
    <Records title="QA monitoring" fields={fields} rows={rows.map(r => r.qaId ? r : { ...r, evaluation_date: today() })} canEdit={() => can} onSave={onSave} />
    <Summary rows={evaluated} dateKey="evaluation_date" stats={qaStats} />
  </>
}
