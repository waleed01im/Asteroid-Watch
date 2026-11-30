import { useState } from "react";
import { useAsteroids } from "./hooks/useAesteroids";
import { useStatus } from "./hooks/useStatus";

//Components
import AsteroidTable from "./components/AesteroidTable";
import KpiCards from "./components/KpiCards";
import WeekChart from "./components/WeekChart";

export default function App() {
  const [page, setPage] = useState("overview");
  const { items, loading, error } = useAsteroids();
  const { status, error: statusError } = useStatus();

  return (
    <div className="app">
      <header className="topbar">
        <h1>Asteroid Watch</h1>
        <nav className="tabs">
          <button
            className={page === "overview" ? "tab active" : "tab"}
            onClick={() => setPage("overview")}
          >
            Overview
          </button>
          <button
            className={page === "analytics" ? "tab active" : "tab"}
            onClick={() => setPage("analytics")}
          >
            Analytics
          </button>
        </nav>
      </header>

      {page === "overview" && <p className="empty">Overview (3D view) coming soon</p>}

      {page === "analytics" && (
        <>
          {statusError && <p style={{ color: "orange" }}>Status error: {statusError}</p>}
          {status && (
            <p>
              DB: {status.db} | workers: {status.active_workers ?? "n/a"} | queue:{" "}
              {status.queue_depth ?? "n/a"} | last update: {status.last_update ?? "n/a"}
            </p>
          )}
          {loading && <p>Loading...</p>}
          {error && <p style={{ color: "red" }}>Error: {error}</p>}
          {!loading && !error && (
            <>
            <div className = "row row1">
              <KpiCards items={items} />
            </div>
            <div className = "row row2">
              <WeekChart items={items} />
            </div>
            <div className = "row row3">
              <AsteroidTable items={items} />
            </div>
              
            </>
          )}
        </>
      )}
    </div>
  );
}