import { useState } from "react";
import { rowKey } from "../hooks/useAesteroids";
import { FiSearch } from "react-icons/fi";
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
  const [visible, setVisible] = useState(10);
  
  // Naye States: Search aur Filter ke liye
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all"); // 'all' | 'hazardous' | 'close'

  // 1. Filter Logic
  const filteredItems = items.filter((item) => {
    // Search by Name or ID
    const matchesSearch = 
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      (item.asteroid_id && item.asteroid_id.toLowerCase().includes(searchQuery.toLowerCase()));
      
    // Filter by Type
    if (filterType === "hazardous") return matchesSearch && item.is_hazardous;
    if (filterType === "close") return matchesSearch && item.is_close;
    return matchesSearch;
  });

  // 2. Sort Logic
  const sorted = [...filteredItems].sort((a, b) => {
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
    <div className="table-container">
      {/* Controls: Search & Filters */}
      <div className="table-controls">
        <div className="search-box">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search by name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-buttons">
          <button 
            className={filterType === "all" ? "filter-btn active" : "filter-btn"} 
            onClick={() => setFilterType("all")}
          >
            All
          </button>
          <button 
            className={filterType === "hazardous" ? "filter-btn active red" : "filter-btn"} 
            onClick={() => setFilterType("hazardous")}
          >
            Hazardous
          </button>
          <button 
            className={filterType === "close" ? "filter-btn active amber" : "filter-btn"} 
            onClick={() => setFilterType("close")}
          >
            Close
          </button>
        </div>
      </div>

      {/* Table Wrapper for Mobile/Overflow */}
      <div className="table-responsive">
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
            {sorted.length === 0 ? (
              <tr>
                <td colSpan="6" className="empty-row">No asteroids found matching your criteria.</td>
              </tr>
            ) : (
              sorted.slice(0, visible).map((r) => (
                <tr key={rowKey(r)}>
                  <td className="text-mono">{r.approach_date}</td>
                  <td>{r.name}</td>
                  <td className="text-mono">{r.diameter_max_km.toFixed(3)}</td>
                  <td className="text-mono">{Math.round(r.velocity_kmh).toLocaleString()}</td>
                  <td className="text-mono">{Math.round(r.miss_distance_km).toLocaleString()}</td>
                  <td>
                    {r.is_hazardous && <span className="badge hazard">Hazardous</span>}
                    {r.is_close && <span className="badge close">Close</span>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="table-more">
  {visible < sorted.length && (
    <button className="filter-btn" onClick={() => setVisible(visible + 10)}>
      Show more ({sorted.length - visible} remaining)
    </button>
  )}
  {visible > 10 && (
    <button className="filter-btn" onClick={() => setVisible(10)}>
      Hide
    </button>
  )}
</div>
    </div>
  );
}