import { useState } from 'react'

const text = (f, v) => f.options ? f.options.find(o => String(o[0]) === String(v))?.[1] ?? '' : v ?? ''

// Searchable, sortable, paged table with a detail panel and form.
export default function Records({ title, fields, rows, onSave, canAdd, canEdit, defaults = {}, actions }) {
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState({})
  const [sort, setSort] = useState({ key: fields[0].key, dir: -1 })
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState(null) // { row, edit }
  const [error, setError] = useState('')
  const columns = fields.filter(f => f.column)

  const shown = rows
    .filter(r => fields.some(f => String(text(f, r[f.key])).toLowerCase().includes(search.toLowerCase())))
    .filter(r => Object.entries(filters).every(([k, v]) => !v || String(r[k]) === v))
    .sort((a, b) => sort.dir * String(text(fields.find(f => f.key === sort.key), a[sort.key]))
      .localeCompare(String(text(fields.find(f => f.key === sort.key), b[sort.key])), undefined, { numeric: true }))
  const pages = Math.max(1, Math.ceil(shown.length / 15))
  const current = Math.min(page, pages - 1)

  const show = (row, edit) => { setError(''); setOpen({ row, edit }) }
  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.target)
    const values = {}
    fields.filter(f => !f.readOnly && !(f.addOnly && open.row.id))
      .forEach(f => { values[f.key] = form.get(f.key)?.trim() || null })
    try { await onSave(values, open.row); setOpen(null) } catch (err) { setError(err.message) }
  }

  return (
    <section>
      <header><h2>{title}</h2>{canAdd && <button onClick={() => show({ ...defaults }, true)}>Add</button>}</header>
      <div className="filters">
        <input placeholder="Search" aria-label="Search" value={search} onChange={e => { setSearch(e.target.value); setPage(0) }} />
        {fields.filter(f => f.filter).map(f => (
          <select key={f.key} aria-label={f.label} value={filters[f.key] || ''} onChange={e => { setFilters({ ...filters, [f.key]: e.target.value }); setPage(0) }}>
            <option value="">{f.label}: all</option>
            {f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ))}
      </div>
      <div className="scroll"><table>
        <thead><tr>{columns.map(f => (
          <th key={f.key}><button className="link" onClick={() => setSort({ key: f.key, dir: sort.key === f.key ? -sort.dir : 1 })}>{f.label}</button></th>
        ))}<th></th></tr></thead>
        <tbody>{shown.slice(current * 15, current * 15 + 15).map(r => (
          <tr key={r.id}>
            {columns.map(f => <td key={f.key}>
              {f.href && /^https?:\/\//i.test(r[f.href]) ? <a href={r[f.href]} target="_blank" rel="noreferrer">{r[f.key]}</a>
                : f.badge ? <span className="badge">{text(f, r[f.key])}</span> : text(f, r[f.key])}
            </td>)}
            <td><button className="link" onClick={() => show(r, false)}>View</button></td>
          </tr>
        ))}</tbody>
      </table></div>
      {!shown.length && <p>No records to show.</p>}
      <p>Page {current + 1} of {pages} <button disabled={!current} onClick={() => setPage(current - 1)}>Previous</button> <button disabled={current + 1 >= pages} onClick={() => setPage(current + 1)}>Next</button></p>

      {open && <div className="overlay"><form className="panel" onSubmit={submit}>
        {fields.map(f => open.edit && !f.readOnly && !(f.addOnly && open.row.id) ? (
          <label key={f.key}>{f.label}
            {f.options ? <select name={f.key} required={f.required} defaultValue={String(open.row[f.key] ?? '')}>
              <option value="">Select</option>{f.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
              : f.type === 'textarea' ? <textarea name={f.key} defaultValue={open.row[f.key] ?? ''} />
              : <input name={f.key} type={f.type || 'text'} required={f.required} min={f.min} max={f.max} step={f.step} defaultValue={open.row[f.key] ?? ''} />}
          </label>
        ) : <p key={f.key}><b>{f.label}:</b> {String(text(f, open.row[f.key]))}</p>)}
        {error && <p className="error" role="alert">{error}</p>}
        {open.edit ? <button>Save</button> : canEdit?.(open.row) && <button type="button" onClick={() => show(open.row, true)}>Edit</button>}
        {!open.edit && actions?.(open.row, () => setOpen(null))}
        <button type="button" onClick={() => setOpen(null)}>Close</button>
      </form></div>}
    </section>
  )
}
