import Records from '../../components/Records.jsx'
import { save } from '../../lib/data.js'
const yesNo = [[true, 'Yes'], [false, 'No']]
const active = { key: 'is_active', label: 'Active', required: true, column: true, options: yesNo }
const name = { key: 'name', label: 'Name', required: true, column: true }

export default function Settings({ me, db, reload }) {
  const write = table => async (v, row) => {
    await save(table, row.id ? v : { ...v, team_id: me.team_id }, row.id)
    await reload()
  }
  const table = (title, key, fields, canEdit = () => true) =>
    <Records title={title} fields={fields} rows={db[key]} canAdd canEdit={canEdit} defaults={{ is_active: true, sort_order: 0 }} onSave={write(key)} />
  return <>
    {table('Users', 'profiles', [
      { key: 'full_name', label: 'Full name', required: true, column: true },
      { key: 'id', label: 'User ID (from Supabase Authentication)', required: true, addOnly: true },
      { key: 'role', label: 'Role', required: true, column: true, options: [['admin', 'Admin'], ['analyst', 'Analyst'], ['qa_reviewer', 'QA Reviewer'], ['viewer', 'Viewer']] },
      active,
    ], r => r.id !== me.id)}
    {table('Clients', 'clients', [name, active])}
    {table('Workflow statuses', 'workflow_statuses', [name, { key: 'sort_order', label: 'Order', type: 'number', required: true, column: true }, active])}
  </>
}
