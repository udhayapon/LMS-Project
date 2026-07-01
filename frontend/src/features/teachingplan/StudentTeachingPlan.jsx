// Frontend/src/features/teachingplan/StudentTeachingPlan.jsx
import React, { useEffect, useState } from "react";
import API from "../../api";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";

const C = {
  blue: "#2563eb", line: "#e5e7eb", ink: "#111827", muted: "#6b7280",
  fieldLine: "#d1d5db", fieldBg: "#f9fafb", white: "#fff",
  green: "#3b6d11", greenBg: "#eaf3de",
  blueBg: "#e6f1fb", blueInk: "#185fa5",
  soft: "#fafafa", softLine: "#f0f1f3", divider: "#eef0f2",
};

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso) => { const [y, m, d] = (iso || "").split("-").map(Number); return m ? `${MON[m - 1]} ${d}` : iso; };

export default function StudentTeachingPlan() {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState([]);   // approved plans for the student's class
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState(null);      // which plan is opened
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    API.get("teaching-plans/student/")
      .then((res) => setPlans(Array.isArray(res.data) ? res.data : []))
      .catch(() => setPlans([]))
      .finally(() => setLoaded(true));
  }, []);

  const openPlan = (p) => { setSel(p); setShowAll(false); window.scrollTo(0, 0); };
  const back = () => setSel(null);

  // ── DETAIL VIEW (one approved plan) ──
  if (sel) {
    const units = sel.units || [];
    const shown = showAll ? units : units.slice(0, 6);
    return (
      <div className="app">
        <Navbar setOpen={setOpen} />
        <div className="layout">
          <Sidebar open={open} setOpen={setOpen} />
          <div className="main">
            <div className="content" style={{ paddingBottom: 60 }}>
              <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 14, maxWidth: 820 }}>

                <div style={{ padding: "18px 22px 0" }}>
                  <button onClick={back} style={{ background: "none", border: "none", color: C.blue, fontSize: 14, cursor: "pointer", padding: 0 }}>
                    ← Back to my subjects
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 22px 18px", borderBottom: `1px solid ${C.divider}` }}>
                  <div style={{ width: 48, height: 48, borderRadius: "50%", background: C.blueBg, color: C.blueInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 600, flexShrink: 0 }}>
                    {(sel.subject || "?").slice(0, 2).toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 18, fontWeight: 600, color: C.ink }}>{sel.subject}{sel.code ? ` – ${sel.code}` : ""}</div>
                    <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>Taught by {sel.teacher} · {sel.cls}</div>
                  </div>
                  <span style={{ fontSize: 13, padding: "6px 14px", borderRadius: 20, background: C.greenBg, color: C.green, display: "inline-flex", alignItems: "center", gap: 5 }}>✓ Published</span>
                </div>

                <div style={{ display: "flex", gap: 12, padding: "18px 22px", borderBottom: `1px solid ${C.divider}` }}>
                  <Tile label="Total topics" value={`${units.length}`} />
                  <Tile label="Total hours" value={`${sel.allotted || units.reduce((a, u) => a + (Number(u.hours) || 0), 0)}`} />
                </div>

                <div style={{ padding: "18px 22px" }}>
                  <div style={{ fontSize: 15, fontWeight: 600, color: C.ink, marginBottom: 12 }}>What you'll learn this semester</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    {shown.map((u, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: C.soft, border: `1px solid ${C.softLine}`, borderRadius: 9 }}>
                        <div style={{ width: 26, height: 26, borderRadius: 7, background: C.blueBg, color: C.blueInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, flexShrink: 0 }}>{i + 1}</div>
                        <div style={{ flex: 1, fontSize: 14, color: "#374151" }}>{u.topic}</div>
                        <div style={{ fontSize: 12, color: "#9ca3af" }}>{u.due ? fmt(u.due) : ""}</div>
                      </div>
                    ))}
                    {units.length > 6 && (
                      <div onClick={() => setShowAll((v) => !v)} style={{ textAlign: "center", fontSize: 13, color: C.blue, padding: "10px 0", cursor: "pointer" }}>
                        {showAll ? "Show fewer" : `Show all ${units.length} topics`}
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── LIST VIEW (all approved subjects for the student) ──
  return (
    <div className="app">
      <Navbar setOpen={setOpen} />
      <div className="layout">
        <Sidebar open={open} setOpen={setOpen} />
        <div className="main">
          <div className="content">

            <h1 style={{ fontSize: 21, fontWeight: 600, margin: 0 }}>Teaching plans</h1>
            <p style={{ fontSize: 13, color: C.muted, margin: "3px 0 20px" }}>
              The approved plans your teachers have published for your class.
            </p>

            {!loaded ? (
              <div style={{ fontSize: 13, color: C.muted }}>Loading…</div>
            ) : plans.length === 0 ? (
              <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 12, padding: "34px 18px", textAlign: "center", maxWidth: 820 }}>
                <div style={{ width: 48, height: 48, borderRadius: "50%", background: C.soft, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px", fontSize: 22, color: C.muted }}>⏳</div>
                <div style={{ fontSize: 15, fontWeight: 600, color: C.ink, marginBottom: 5 }}>No plans published yet</div>
                <div style={{ fontSize: 13, color: C.muted, maxWidth: 360, margin: "0 auto" }}>
                  Your teachers' plans are still being reviewed. They'll appear here once the HOD approves them.
                </div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 820 }}>
                {plans.map((p) => (
                  <div key={p.id} onClick={() => openPlan(p)}
                    style={{ display: "flex", alignItems: "center", gap: 15, cursor: "pointer", background: C.white, border: `1px solid ${C.line}`, borderRadius: 12, padding: 18 }}>
                    <div style={{ width: 44, height: 44, borderRadius: "50%", background: C.blueBg, color: C.blueInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 15, fontWeight: 600, flexShrink: 0 }}>
                      {(p.subject || "?").slice(0, 2).toUpperCase()}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{p.subject}{p.code ? ` – ${p.code}` : ""}</div>
                      <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>{p.teacher} · {(p.units || []).length} topics</div>
                    </div>
                    <span style={{ fontSize: 13, padding: "6px 14px", borderRadius: 20, background: C.greenBg, color: C.green }}>✓ Published</span>
                    <button onClick={(e) => { e.stopPropagation(); openPlan(p); }}
                      style={{ fontSize: 14, color: "#fff", background: C.blue, border: "none", borderRadius: 8, padding: "10px 20px", cursor: "pointer", flexShrink: 0 }}>View</button>
                  </div>
                ))}
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}

function Tile({ label, value }) {
  return (
    <div style={{ flex: 1, background: C.fieldBg, borderRadius: 10, padding: "15px 17px" }}>
      <div style={{ fontSize: 13, color: C.muted }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 600, color: C.ink, marginTop: 2 }}>{value}</div>
    </div>
  );
}