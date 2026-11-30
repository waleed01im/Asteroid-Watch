import { useEffect, useState } from "react";
import { fetchAsteroids } from "../api";

export function rowKey(row) {
  return row.asteroid_id + ":" + row.approach_date;
}

// rows aik object main: { key: row }
export function addRow(rows, row) {
  const key = rowKey(row);
  const old = rows[key];
  if (old && row.version <= old.version) return rows; // purani row, ignore
  return { ...rows, [key]: row };
}

export function useAsteroids() {
  const [rows, setRows] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchAsteroids()
      .then((data) => {
        let all = {};
        for (const row of data.items) all = addRow(all, row);
        setRows(all);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function applyRow(row) {
    setRows((prev) => addRow(prev, row));
  }

  return { items: Object.values(rows), loading, error, applyRow };
}