import { periods } from '../lib/data.js'

export default function Summary({ rows, dateKey, stats }) {
  return Object.entries(periods).map(([name, key]) => {
    const groups = {}
    rows.forEach(r => (groups[key(r[dateKey])] ||= []).push(r))
    const list = Object.entries(groups).sort().reverse().slice(0, 12)
    return (
      <section key={name}>
        <h3>{name}{name === 'Weekly' && ' (week starting Monday)'}</h3>
        {!list.length ? <p>No entries yet.</p> : (
          <div className="scroll"><table>
            <thead><tr><th>Period</th>{Object.keys(stats([])).map(h => <th key={h}>{h}</th>)}</tr></thead>
            <tbody>{list.map(([k, g]) => <tr key={k}><td>{k}</td>{Object.values(stats(g)).map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
          </table></div>
        )}
      </section>
    )
  })
}
