import { supabase } from './supabase.js'

// Supabase returns up to 1000 rows per request, so read in pages.
export async function fetchAll(table) {
  const rows = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select('*').order('id').range(from, from + 999)
    if (error) throw error
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

export async function save(table, values, id) {
  const q = id ? supabase.from(table).update(values).eq('id', id) : supabase.from(table).insert(values)
  const { data, error } = await q.select()
  if (error) throw error
  if (!data.length) throw new Error('Nothing was saved. Check your permission.')
}

export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' }).format(new Date())
export const monday = s => {
  const d = new Date(s + 'T00:00Z')
  d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7)
  return d.toISOString().slice(0, 10)
}
export const periods = { Daily: s => s, Weekly: monday, Monthly: s => s.slice(0, 7) }
export const sum = (rows, k) => Math.round(rows.reduce((t, r) => t + Number(r[k] || 0), 0) * 100) / 100
export const qaStats = q => ({
  Evaluated: q.length,
  'QA average': q.length ? (sum(q, 'score') / q.length).toFixed(2) : 'None',
  CP: q.filter(r => r.result === 'CP').length,
  Fail: q.filter(r => r.result === 'F').length,
  Markdowns: q.filter(r => r.markdown_notes?.trim()).length,
})
export const prodStats = e => ({ PROD: sum(e, 'daily_prod'), Submitted: sum(e, 'submitted_count'), 'Assist minutes': sum(e, 'case_assist_minutes') })
