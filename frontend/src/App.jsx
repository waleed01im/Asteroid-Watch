import { useState } from "react";
import { useAsteroids } from "./hooks/useAesteroids";
import { useStatus } from "./hooks/useStatus";

// Icons
import {  
  FiAlertTriangle, FiBarChart2, FiTrendingUp 
} from "react-icons/fi";
import {TbPlanet} from "react-icons/tb";

// Colors
const RED = "#f05d55"; 
const SAFE = "#39c98a";

// Components
import AsteroidTable from "./components/AesteroidTable";
import AsteroidKpi from "./components/AsteroidKpi"; 
// import StatusKpi from "./components/statusKpi"; 
import ScatterCard from "./components/ScatterCard";
import BarChart from "./components/BarChart";   
import DonutCard from "./components/DonutCard";   
import TrendCard from "./components/TrendCard";
import TopFastestChart from "./components/TopFastestChart";


import Overview from "./pages/overview";
import MonitoringPanel from "./components/MonitoringPanel";

export default function App() {
  const [page, setPage] = useState("analytics");
  const { items, loading, error } = useAsteroids();
  const { status, error: statusError } = useStatus();

  // --- Calculations for Donut Charts ---
  const total = items.length;
  const hazardous = items.filter((r) => r.is_hazardous).length;
  
  return (
    <div className="app">
      <header className="topbar">
        <div className="app-logo">
          <TbPlanet className="logo-icon" size={20} />
          <h1>AsteroidWatch</h1>
        </div>
        
        <nav className="tabs">
          <button className={page === "overview" ? "tab active" : "tab"} onClick={() => setPage("overview")}>TRACKER</button>
          <button className={page === "analytics" ? "tab active" : "tab"} onClick={() => setPage("analytics")}>IMAGERY</button>
          <button className={page === "Grafana" ? "tab active" : "tab"} onClick={() => setPage("Grafana")}>GRAFANA</button>
        </nav>
        <div className="top-status">
          {page === "overview" && (
            <>
            <span className="live-dot"></span> LIVE TRACKING
            </>
          )}
          {page === "analytics" && (
            <>
            <span className="live-dot"></span> DATA ANALYTICS
            </>
          )}
          {page === "Grafana" && (
            <>
            <span className="live-dot"></span> PIPELINE DASHBOARD
            </>
          )}
          
        </div>
      </header>

      {page === "overview" && (
        <Overview items={items} status={status} />
      )}

      {page === "analytics" && (
        <>
          {statusError && <p style={{ color: "orange" }}>Status error: {statusError}</p>}
          {loading && <p>Loading...</p>}
          {error && <p style={{ color: "red" }}>Error: {error}</p>}
          
          {!loading && !error && (
            <>
              {/* Row 1: Status KPIs */}
              <div className="row row1">
                <AsteroidKpi items={items}/>
              </div>
              
              {/* Row 2: Main Charts */}
              <div className="row row2">
                <DonutCard
                  title="Hazard vs safe" icon={FiAlertTriangle}
                  slices={[
                    { label: "Potentially hazardous", value: hazardous, color: RED },
                    { label: "Not hazardous", value: total - hazardous, color: SAFE },
                  ]}
                  centerValue={total}
                  centerLabel="Tracked"
                />
                <TrendCard items={items} icon={FiTrendingUp} title="Total Approaches Trend" />
                <TopFastestChart items={items} />
              </div>

              {/* Row 3: 4 Donut Cards (Full Grid) */}
              <div className="row row3">
                <BarChart items={items} icon={FiBarChart2} title="Approaches per day" />
                <ScatterCard items={items} />
              </div>

              {/* Row 4: Data Table */}
              <div className="row row4">
                <AsteroidTable items={items} />
              </div>
            </>
          )}
        </>
      )}

      {page === "Grafana" && (
        <MonitoringPanel />
      )}
    </div>
  );
}