import { useState } from "react";
import { useAsteroids } from "./hooks/useAesteroids";
import { useStatus } from "./hooks/useStatus";

// Icons
import {  
  FiAlertTriangle, FiBarChart2, FiTrendingUp, 
  FiTarget, FiActivity, FiZap 
} from "react-icons/fi";
import {TbPlanet} from "react-icons/tb";

// Colors
const RED = "#f05d55"; 
const SAFE = "#39c98a";
const AMBER = "#f4b544";
const CYAN = "#45bfe5";
const PURPLE = "#9b59b6";

// Components
import AsteroidTable from "./components/AesteroidTable";
// import AsteroidKpi from "./components/AsteroidKpi"; 
import StatusKpi from "./components/statusKpi"; 
import BarChart from "./components/BarChart";   
import DonutCard from "./components/DonutCard";   
import TrendCard from "./components/TrendCard";
import TopFastestChart from "./components/TopFastestChart";

import Overview from "./pages/overview";

export default function App() {
  const [page, setPage] = useState("overview");
  const { items, loading, error } = useAsteroids();
  const { status, error: statusError } = useStatus();

  // --- Calculations for Donut Charts ---
  const total = items.length;
  const hazardous = items.filter((r) => r.is_hazardous).length;
  
  // Miss Distance (Close approach limit: e.g., 10 million km)
  const closeApproach = items.filter((r) => parseFloat(r.miss_distance_km) < 10000000).length;
  
  // Size (Large: e.g., > 1 km)
  const largeAsteroids = items.filter((r) => parseFloat(r.diameter_km) > 1).length;
  
  // Velocity (Fast: e.g., > 50,000 km/h)
  const fastAsteroids = items.filter((r) => parseFloat(r.velocity_kmh) > 50000).length;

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
                {status && <StatusKpi status={status} />}
              </div>
              
              {/* Row 2: Main Charts */}
              <div className="row row2">
                <BarChart items={items} icon={FiBarChart2} title="Approaches per day" />
                <TrendCard items={items} icon={FiTrendingUp} title="Total Approaches Trend" />
                <TopFastestChart items={items} />
              </div>

              {/* Row 3: 4 Donut Cards (Full Grid) */}
              <div className="row row3">
                <DonutCard
                  title="Hazard vs safe" icon={FiAlertTriangle}
                  slices={[
                    { label: "Potentially hazardous", value: hazardous, color: RED },
                    { label: "Not hazardous", value: total - hazardous, color: SAFE },
                  ]}
                  centerValue={total}
                  centerLabel="Tracked"
                />
                <DonutCard
                  title="Miss distance" icon={FiTarget}
                  slices={[
                    { label: "Close (< 10M km)", value: closeApproach, color: AMBER },
                    { label: "Far (> 10M km)", value: total - closeApproach, color: CYAN },
                  ]}
                  centerValue={closeApproach}
                  centerLabel="Close"
                />
                <DonutCard
                  title="Asteroid size" icon={FiActivity}
                  slices={[
                    { label: "Large (> 1 km)", value: largeAsteroids, color: PURPLE },
                    { label: "Small (< 1 km)", value: total - largeAsteroids, color: CYAN },
                  ]}
                  centerValue={largeAsteroids}
                  centerLabel="Large"
                />
                <DonutCard
                  title="Velocity" icon={FiZap}
                  slices={[
                    { label: "Fast (> 50k km/h)", value: fastAsteroids, color: RED },
                    { label: "Slow (< 50k km/h)", value: total - fastAsteroids, color: SAFE },
                  ]}
                  centerValue={fastAsteroids}
                  centerLabel="Fast"
                />
              </div>

              {/* Row 4: Data Table */}
              <div className="row row4">
                <AsteroidTable items={items} />
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}