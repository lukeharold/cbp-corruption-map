import { useState, useMemo, useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "./App.css";

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SOURCE_NOTE = "Source: Federal court records (PACER/CourtListener), Department of Justice and U.S. Attorney's Office press releases, and news reporting. Cases reflect publicly available charging documents, plea agreements, and sentencing records. Defendants in pending cases are presumed innocent until proven guilty.";

const createPinIcon = (color, count, isSelected) => {
  const w = isSelected ? 32 : 25;
  const h = isSelected ? 44 : 34;
  const badge = count > 1
    ? `<div style="position:absolute;top:-4px;right:-4px;background:#14161A;color:#fff;border:1.5px solid #fff;border-radius:50%;width:16px;height:16px;font-size:9px;line-height:16px;text-align:center;font-family:${SANS};font-weight:500;">${count}</div>`
    : "";
  return L.divIcon({
    className: "case-pin",
    html: `<div style="position:relative;width:${w}px;height:${h}px;">
      <svg width="${w}" height="${h}" viewBox="0 0 24 32" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 0C5.4 0 0 5.4 0 12c0 8.5 12 20 12 20s12-11.5 12-20C24 5.4 18.6 0 12 0z" fill="${color}" stroke="#14161A" stroke-width="1.5"/>
        <circle cx="12" cy="12" r="4.5" fill="#fff"/>
      </svg>
      ${badge}
    </div>`,
    iconSize: [w, h],
    iconAnchor: [w / 2, h],
    popupAnchor: [0, -h + 6],
  });
};

const groupByLocation = (items) => {
  const groups = new Map();
  items.filter(i => i.lat && i.lng).forEach(item => {
    const key = `${item.lat},${item.lng}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });
  return Array.from(groups.entries()).map(([key, cases]) => ({ key, cases }));
};

const STATE_ABBR = { California: "CA", Texas: "TX", Arizona: "AZ" };

const bucketStatus = (status) => {
  if (!status) return "Pending";
  const s = status.toLowerCase();
  if (s.startsWith("convicted")) return "Convicted";
  return "Pending";
};

const STATUS_COLORS = {
  Convicted: "#c0392b",
  Pending: "#1a7a4c",
};

const STATUS_BADGE = {
  Convicted: { bg: "#FCE8E6", text: "#8B241A" },
  Pending: { bg: "#E3F2EA", text: "#146C43" },
};

const StatusBadge = ({ status }) => {
  const bucket = bucketStatus(status);
  const colors = STATUS_BADGE[bucket];
  return (
    <span style={{ display: "inline-block", fontSize: 10, letterSpacing: "0.04em", textTransform: "uppercase", padding: "3px 9px", background: colors.bg, color: colors.text, fontFamily: SANS, fontWeight: 500, borderRadius: 4, marginRight: 6 }}>
      {bucket}
    </span>
  );
};

const StateBadge = ({ state }) => (
  <span style={{ fontFamily: SANS, fontSize: 11, color: "#8A8F98", letterSpacing: "0.02em" }}>{STATE_ABBR[state] || state}</span>
);

const FlyToSelected = ({ selected }) => {
  const map = useMap();
  useEffect(() => {
    if (selected && selected.lat && selected.lng) {
      map.flyTo([selected.lat, selected.lng], 11, { duration: 0.6 });
    }
  }, [selected, map]);
  return null;
};

const PinPopup = ({ cases }) => {
  const [idx, setIdx] = useState(0);
  const item = cases[idx];
  const hasMultiple = cases.length > 1;
  const prev = () => setIdx((idx - 1 + cases.length) % cases.length);
  const next = () => setIdx((idx + 1) % cases.length);
  return (
    <div style={{ fontFamily: SANS }}>
      {hasMultiple && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <button onClick={prev} aria-label="Previous case" style={{ background: "#fff", border: "1px solid #E4E7EB", borderRadius: 4, cursor: "pointer", fontSize: 13, lineHeight: 1, padding: "3px 9px", color: "#4B5563" }}>‹</button>
          <span style={{ fontSize: 10, color: "#8A8F98", letterSpacing: "0.02em" }}>{idx + 1} of {cases.length} at this location</span>
          <button onClick={next} aria-label="Next case" style={{ background: "#fff", border: "1px solid #E4E7EB", borderRadius: 4, cursor: "pointer", fontSize: 13, lineHeight: 1, padding: "3px 9px", color: "#4B5563" }}>›</button>
        </div>
      )}
      <div style={{ marginBottom: 6 }}>
        <StatusBadge status={item.caseStatus} />
        <StateBadge state={item.state} />
      </div>
      <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: 15, color: "#14161A", marginBottom: 4 }}>{item.defendant}</div>
      <div style={{ fontSize: 11, color: "#6B7280", marginBottom: 8 }}>{item.court}</div>
      <div style={{ fontFamily: SANS, fontSize: 12.5, color: "#374151", lineHeight: 1.5, marginBottom: 8 }}>{item.narrative}</div>
      <div style={{ fontSize: 11, color: "#4B5563", marginBottom: 2 }}>Charges filed: {item.chargesFiled}</div>
      <div style={{ fontSize: 11, color: "#4B5563", marginBottom: 2 }}>Case type: {item.caseType}</div>
      <div style={{ fontSize: 11, color: "#4B5563", marginBottom: 2 }}>Case no.: {item.caseNo}</div>
      {item.sentence && item.sentence !== "n/a" && <div style={{ fontSize: 11, color: "#4B5563", marginBottom: 2 }}>Sentence: {item.sentence}</div>}
      {item.source && (
        <div style={{ marginTop: 8 }}>
          <a href={item.source} target="_blank" rel="noreferrer" style={{ fontSize: 11, color: "#1D5FA8", fontWeight: 500 }}>View Source Document ↗</a>
        </div>
      )}
      <div style={{ marginTop: 10, paddingTop: 8, borderTop: "1px solid #E4E7EB", fontSize: 9, color: "#8A8F98", lineHeight: 1.5 }}>
        {SOURCE_NOTE}
      </div>
    </div>
  );
};

const CaseMap = ({ items, selected, onSelect }) => (
  <div className="map-wrap">
    <MapContainer center={[31.8, -110.5]} zoom={5} scrollWheelZoom={true}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FlyToSelected selected={selected} />
      {groupByLocation(items).map(({ key, cases }) => {
        const primary = cases[0];
        const isSelected = cases.some(c => c.id === selected?.id);
        const groupBucket = cases.some(c => bucketStatus(c.caseStatus) === "Pending") ? "Pending" : "Convicted";
        return (
          <Marker
            key={key}
            position={[primary.lat, primary.lng]}
            icon={createPinIcon(STATUS_COLORS[groupBucket], cases.length, isSelected)}
            eventHandlers={{ click: () => onSelect(primary) }}
          >
            <Popup minWidth={260} maxWidth={300}>
              <PinPopup cases={cases} />
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  </div>
);

export default function App() {
  const [allCases, setAllCases] = useState([]);
  const [selectedCase, setSelectedCase] = useState(null);

  useEffect(() => {
    fetch("/cases.json")
      .then(r => r.json())
      .then(data => setAllCases(Array.isArray(data) ? data : []))
      .catch(() => setAllCases([]));
  }, []);

  const convictedCount = useMemo(() => allCases.filter(c => bucketStatus(c.caseStatus) === "Convicted").length, [allCases]);
  const pendingCount = useMemo(() => allCases.filter(c => bucketStatus(c.caseStatus) === "Pending").length, [allCases]);

  return (
    <div style={{ background: "#fff", minHeight: "100vh", color: "#14161A", fontFamily: SANS }}>
      <div style={{ padding: "32px 32px 28px", borderBottom: "1px solid #E4E7EB" }}>
        <div style={{ maxWidth: 1100, margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#1D5FA8" }} />
            <span style={{ fontFamily: SANS, fontSize: 11, letterSpacing: "0.08em", textTransform: "uppercase", color: "#1D5FA8", fontWeight: 500 }}>Border enforcement</span>
          </div>
          <h1 style={{ fontFamily: SANS, fontWeight: 500, fontSize: 26, color: "#14161A", margin: "0 0 8px", letterSpacing: "-0.01em", lineHeight: 1.3 }}>
            CBP officers charged or convicted for smuggling drugs and migrants
          </h1>
          <div style={{ fontFamily: SANS, fontSize: 13, color: "#6B7280", lineHeight: 1.6, marginBottom: 10 }}>
            Tracking federal criminal cases against CBP and Border Patrol agents in California, Arizona, and Texas.
          </div>
          <div style={{ fontFamily: SANS, fontSize: 12, color: "#8A8F98", letterSpacing: "0.01em", lineHeight: 1.7 }}>
            Data compiled by Luke Harold. Coding by Claude.ai.<br />
            Last updated Aug. 11, 2026.
          </div>
        </div>
      </div>

      <div style={{ padding: "24px 32px", maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Total Cases", value: allCases.length },
            { label: "Convicted", value: convictedCount },
            { label: "Pending", value: pendingCount },
          ].map(s => (
            <div key={s.label} style={{ background: "#F4F6F8", borderRadius: 6, padding: "14px 18px" }}>
              <div style={{ fontFamily: SANS, fontSize: 10, color: "#8A8F98", letterSpacing: "0.05em", textTransform: "uppercase", marginBottom: 4 }}>{s.label}</div>
              <div style={{ fontFamily: SANS, fontSize: 22, color: "#14161A", fontWeight: 500 }}>{s.value}</div>
            </div>
          ))}
        </div>

        <CaseMap items={allCases} selected={selectedCase} onSelect={setSelectedCase} />

        <div style={{ display: "flex", gap: 16, margin: "10px 0", fontFamily: SANS, fontSize: 12, color: "#6B7280" }}>
          <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS.Convicted, marginRight: 6 }} />Convicted</span>
          <span><span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: STATUS_COLORS.Pending, marginRight: 6 }} />Pending / In Progress</span>
        </div>
      </div>
    </div>
  );
}
