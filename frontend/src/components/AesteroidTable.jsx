import { useState } from "react";
import { rowKey } from "../hooks/useAesteroids";
import '../styles/AsteroidTable.css';

const COLUMNS = [
  { id: "approach_date", label: "Date" },
  { id: "name", label: "Name" },
  { id: "diameter_max_km", label: "Diameter (km)" },
  { id: "velocity_kmh", label: "Velocity (km/h)" },
  { id: "miss_distance_km", label: "Miss distance (km)" },
];

export default function AsteroidTable({ items }) {
  const [sortBy, setSortBy] = useState("approach_date");
  const [asc, setAsc] = useState(true);

  if (items.length === 0) return <p className="empty">Koi asteroid nahi mila.</p>;

  const sorted = [...items].sort((a, b) => {
    if (a[sortBy] < b[sortBy]) return asc ? -1 : 1;
    if (a[sortBy] > b[sortBy]) return asc ? 1 : -1;
    return 0;
  });

  function clickHeader(id) {
    if (id === sortBy) setAsc(!asc);
    else {
      setSortBy(id);
      setAsc(true);
    }
  }

  return (
    <table className="asteroid-table">
      <thead>
        <tr>
          {COLUMNS.map((c) => (
            <th key={c.id} className="sortable" onClick={() => clickHeader(c.id)}>
              {c.label}
              {sortBy === c.id ? (asc ? " ▲" : " ▼") : ""}
            </th>
          ))}
          <th>Flags</th>
        </tr>
      </thead>
      <tbody>
        {sorted.map((r) => (
          <tr key={rowKey(r)}>
            <td>{r.approach_date}</td>
            <td>{r.name}</td>
            <td>{r.diameter_max_km}</td>
            <td>{Math.round(r.velocity_kmh).toLocaleString()}</td>
            <td>{Math.round(r.miss_distance_km).toLocaleString()}</td>
            <td>
              {r.is_hazardous && <span className="badge hazard">Hazardous</span>}
              {r.is_close && <span className="badge close">Close</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}