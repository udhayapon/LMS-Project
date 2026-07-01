// Frontend/src/features/teachingplan/HODTeachingPlans.jsx
import React, { useEffect, useState } from "react";
import API from "../../api";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";

const C = {
  blue: "#2563eb", line: "#e5e7eb", ink: "#111827", muted: "#6b7280",
  fieldLine: "#d1d5db", fieldBg: "#f9fafb", white: "#fff",
  green: "#3b6d11", greenBar: "#639922", greenFill: "#16a34a", greenBg2: "#eaf3de",
  amber: "#854f0b", amberBar: "#ba7517",
  red: "#a32d2d", redFill: "#dc2626", redBg2: "#fcebeb", redLine: "#f3c0c0",
  blueBg: "#e6f1fb", blueInk: "#185fa5",
  greenBg: "#eaf3de", amberBg: "#faeeda", redBg: "#fcebeb",
  soft: "#fafafa", softLine: "#f0f1f3", divider: "#eef0f2",
};

const ORDER = { pending: 0, behind: 1, rejected: 2, ontrack: 3, approved: 4 };
const TINT = {
  pending: [C.blueBg, C.blueInk], behind: [C.amberBg, C.amber], rejected: [C.redBg, C.red],
  ontrack: [C.greenBg, C.green], approved: [C.greenBg, C.green],
};

export default function HODTeachingPlans() {
  const [open, setOpen] = useState(false);
  const [plans, setPlans] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState("list");
  const [sel, setSel] = useState(null);
  const [comment, setComment] = useState("");
  const [toast, setToast] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [dept, setDept] = useState("");

  useEffect(() => {
    API.get("teaching-plans/department/")
      .then((res) => {
        if (Array.isArray(res.data)) {
          setPlans(res.data);
          const d = res.data.find((p) => p.department || p.dept_name);
          if (d) setDept(d.department || d.dept_name);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const flash = (m) => { setToast(m); setTimeout(() => setToast(""), 2600); };

  const counts = plans.reduce((a, p) => { a[p.status] = (a[p.status] || 0) + 1; return a; }, {});
  const sorted = [...plans].sort((a, b) => ORDER[a.status] - ORDER[b.status]);

  const openReview = (p) => { setSel(p); setComment(""); setShowAll(false); setView("review"); window.scrollTo(0, 0); };
  const backToList = () => setView("list");

  const decide = async (action) => {
    const cmt = comment.trim();
    if (action === "reject" && !cmt) { flash("Add a comment so the teacher knows what to fix"); return; }
    const newStatus = action === "approve" ? "approved" : "rejected";
    try {
      await API.post(`teaching-plans/${sel.id}/${action}/`, { comment: cmt });
    } catch { /* demo mode */ }
    setPlans((prev) => prev.map((p) => (p.id === sel.id ? { ...p, status: newStatus, comment: cmt } : p)));
    flash(action === "approve" ? `Plan approved — published to ${sel.cls}` : `Plan sent back to ${sel.teacher} for revision`);
    backToList();
  };

  if (view === "review" && sel) {
    const units = sel.units || [];
    const total = units.reduce((a, u) => a + (Number(u.hours) || 0), 0);
    const hoursColor = total > sel.allotted ? C.red : total < sel.allotted ? C.amber : C.green;
    const initials = sel.initials || "?";
    const shown = showAll ? units : units.slice(0, 4);


    return (
      <div className="app">
        <Navbar setOpen={setOpen} />
        <div className="layout">
          <Sidebar open={open} setOpen={setOpen} />
          <div className="main">
            <div className="content" style={{ paddingBottom: 80 }}>
              <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 14, maxWidth: 860, marginBottom: 40 }}>

                <div style={{ padding: "18px 24px 0" }}>
                  <button onClick={backToList} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "none", border: "none", color: C.blue, fontSize: 14, cursor: "pointer", padding: 0 }}>
                    ← Back to plans
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 15, padding: "14px 24px 20px", borderBottom: `1px solid ${C.divider}` }}>
                  <div style={{ width: 52, height: 52, borderRadius: "50%", background: C.blueBg, color: C.blueInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 600, flexShrink: 0 }}>{initials}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 19, fontWeight: 600, color: C.ink }}>{sel.subject}{sel.code ? ` – ${sel.code}` : ""}</div>
                    <div style={{ fontSize: 14, color: C.muted, marginTop: 2 }}>{sel.teacher} · {sel.cls} · {sel.sem}</div>
                  </div>
                  {(() => {
                    const badge = {
                      pending:  ["Pending review", C.blueBg, C.blueInk],
                      approved: ["Approved", C.greenBg, C.green],
                      ontrack:  ["Approved", C.greenBg, C.green],
                      behind:   ["Behind schedule", C.amberBg, C.amber],
                      rejected: ["Sent back", C.redBg, C.red],
                    }[sel.status] || ["Pending review", C.blueBg, C.blueInk];
                    return <span style={{ fontSize: 13, padding: "7px 16px", borderRadius: 20, background: badge[1], color: badge[2] }}>{badge[0]}</span>;
                  })()}
                </div>


                <div style={{ display: "flex", gap: 12, padding: "18px 24px", borderBottom: `1px solid ${C.divider}` }}>
                  <div style={{ flex: 1, background: total === sel.allotted ? C.greenBg2 : C.fieldBg, borderRadius: 10, padding: "15px 17px" }}>
                    <div style={{ fontSize: 13, color: hoursColor }}>Hours</div>
                    <div style={{ fontSize: 22, fontWeight: 600, color: hoursColor, marginTop: 2 }}>
                      {total} / {sel.allotted} <span style={{ fontSize: 13, fontWeight: 400 }}>planned</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, background: C.fieldBg, borderRadius: 10, padding: "15px 17px" }}>
                    <div style={{ fontSize: 13, color: C.muted }}>Topics</div>
                    <div style={{ fontSize: 22, fontWeight: 600, color: C.ink, marginTop: 2 }}>{units.length} units</div>
                  </div>
                </div>

                <div style={{ padding: "18px 24px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div style={{ fontSize: 15, fontWeight: 600, color: C.ink }}>Topic units</div>
                    <div style={{ fontSize: 12, color: "#9ca3af" }}>showing {shown.length} of {units.length}</div>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 6,
                    maxHeight: showAll ? 260 : "none", overflowY: showAll ? "auto" : "visible", paddingRight: showAll ? 4 : 0 }}>
                    {shown.map((u, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", background: C.soft, border: `1px solid ${C.softLine}`, borderRadius: 9 }}>
                        <div style={{ width: 26, height: 26, borderRadius: 7, background: C.blueBg, color: C.blueInk, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 600, flexShrink: 0 }}>{i + 1}</div>
                        <div style={{ flex: 1, fontSize: 14, color: "#374151" }}>{u.topic}</div>
                        <div style={{ fontSize: 12, color: "#9ca3af" }}>
                          {u.hours} hr{Number(u.hours) === 1 ? "" : "s"}{u.due ? ` · ${monLabel(u.due)}` : ""}
                        </div>
                      </div>
                    ))}
                    {units.length > 4 && (
                      <div onClick={() => setShowAll((v) => !v)}
                        style={{ textAlign: "center", fontSize: 13, color: C.blue, padding: "10px 0", cursor: "pointer" }}>
                        {showAll ? "Show fewer" : `Show all ${units.length} topics`}
                      </div>
                    )}
                  </div>
                </div>

                {sel.status === "pending" ? (
                  <>
                    <div style={{ borderTop: `1px solid ${C.divider}`, padding: "18px 24px" }}>
                      <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>Comments for teacher (needed if sending back)</div>
                      <textarea value={comment} onChange={(e) => setComment(e.target.value)}
                        placeholder="Add feedback here…"
                        style={{ width: "100%", border: `1px solid ${C.fieldLine}`, borderRadius: 8, padding: 10, minHeight: 60, resize: "vertical", fontSize: 13, boxSizing: "border-box" }} />
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12, background: C.soft, borderTop: `1px solid ${C.divider}`, padding: "16px 24px", borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }}>
                      <span style={{ flex: 1, fontSize: 11, color: "#9ca3af" }}>Approving publishes the plan to the class.</span>
                      <button onClick={() => decide("reject")}
                        style={{ fontSize: 13, padding: "9px 18px", borderRadius: 8, background: C.redBg2, color: C.red, border: `1px solid ${C.redLine}`, cursor: "pointer" }}>
                        Send back
                      </button>
                      <button onClick={() => decide("approve")}
                        style={{ fontSize: 13, padding: "9px 20px", borderRadius: 8, background: C.greenFill, color: "#fff", border: "none", cursor: "pointer" }}>
                        Approve
                      </button>
                    </div>
                  </>
                ) : (
                  <div style={{ borderTop: `1px solid ${C.divider}`, padding: "18px 24px", background: C.soft, borderBottomLeftRadius: 12, borderBottomRightRadius: 12 }}>
                    <div style={{ fontSize: 15, color: sel.status === "rejected" ? C.red : C.green, fontWeight: 600 }}>
                      {sel.status === "rejected" ? "Sent back for revision" : "Approved · published to the class"}
                    </div>
                    {sel.hod_comment ? (
                      <div style={{ fontSize: 12, color: C.muted, marginTop: 6 }}>Your comment: {sel.hod_comment}</div>
                    ) : null}
                  </div>
                )}

              </div>
            </div>
          </div>
        </div>
        <Toast text={toast} />
      </div>
    );
  }

  return (
    <div className="app">
      <Navbar setOpen={setOpen} />
      <div className="layout">
        <Sidebar open={open} setOpen={setOpen} />
        <div className="main">
          <div className="content">

            <h1 style={{ fontSize: 21, fontWeight: 600, margin: 0 }}>Teaching plans</h1>
            <p style={{ fontSize: 13, color: C.muted, margin: "3px 0 20px" }}>
              {dept ? `${dept} department` : "Your department"} · plans submitted by your faculty
            </p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 18, maxWidth: 980 }}>
              <Kpi label="Total plans" value={plans.length} />
              <Kpi label="Pending review" value={counts.pending || 0} color={C.blueInk} />
              <Kpi label="On track" value={(counts.ontrack || 0) + (counts.approved || 0)} color={C.green} />
              <Kpi label="Behind / sent back" value={(counts.behind || 0) + (counts.rejected || 0)} color={C.amber} />
            </div>

            <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 14, padding: "6px 24px", maxWidth: 980 }}>
              {sorted.length === 0 ? (
                <div style={{ padding: "28px 4px", textAlign: "center", color: C.muted, fontSize: 13 }}>
                  {loaded ? "No teaching plans submitted in your department yet." : "Loading…"}
                </div>
              ) : sorted.map((p, i) => {
                const [bg, fg] = TINT[p.status];
                return (
                  <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "20px 4px", borderBottom: i === sorted.length - 1 ? "none" : "1px solid #f0f1f3" }}>
                    <Avatar tint={[bg, fg]} size={44}>{p.initials}</Avatar>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 16, fontWeight: 600 }}>{p.subject}{p.code ? ` - ${p.code}` : ""}</div>
                      <div style={{ fontSize: 14, color: C.muted, marginTop: 2 }}>{p.teacher} · {p.cls}</div>
                    </div>
                    {middle(p, openReview)}
                    {statusPill(p)}
                  </div>
                );
              })}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 14, fontSize: 12, color: C.muted, maxWidth: 980 }}>
              <Legend color={C.blueInk}>Awaiting your approval</Legend>
              <Legend color={C.greenBar}>Approved and on schedule</Legend>
              <Legend color={C.amberBar}>Planned date passed, unit not done</Legend>
              <Legend color={C.redFill}>Sent back for revision</Legend>
            </div>

          </div>
        </div>
      </div>
      <Toast text={toast} />
    </div>
  );
}

function monLabel(iso) {
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const [y, m, d] = (iso || "").split("-").map(Number);
  return m ? `${MON[m - 1]} ${d}` : iso;
}

function middle(p, openReview) {
  if (p.status === "pending")
    return <button onClick={() => openReview(p)} style={{ fontSize: 14, color: "#fff", background: C.blue, border: "none", borderRadius: 8, padding: "10px 20px", cursor: "pointer", flexShrink: 0 }}>Review</button>;
  // every other status: a small "View" button so the HOD can re-open the plan
  return (
    <button onClick={() => openReview(p)}
      style={{ fontSize: 14, color: "#374151", background: "#fff", border: `1px solid ${C.fieldLine}`, borderRadius: 8, padding: "10px 22px", cursor: "pointer", flexShrink: 0 }}>
      View
    </button>
  );
}
function statusPill(p) {
  const map = {
    pending: ["pending", "Pending review"], approved: ["ontrack", "Approved"],
    rejected: ["rejected", "Sent back"], behind: ["behind", "Behind schedule"], ontrack: ["ontrack", "On track"],
  };
  const [kind, text] = map[p.status] || map.ontrack;
  return <Pill kind={kind}>{text}</Pill>;
}
function Pill({ kind, children }) {
  const tints = {
    pending: [C.blueBg, C.blueInk], ontrack: [C.greenBg, C.green],
    behind: [C.amberBg, C.amber], rejected: [C.redBg, C.red],
  };
  const [bg, color] = tints[kind] || tints.ontrack;
  return <span style={{ fontSize: 13, borderRadius: 8, padding: "8px 12px", width: 130, textAlign: "center", flexShrink: 0, background: bg, color }}>{children}</span>;
}
function Avatar({ tint, size, children }) {
  const [bg, color] = tint;
  return <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: size > 38 ? 13 : 11, flexShrink: 0 }}>{children}</div>;
}
function Kpi({ label, value, color }) {
  return (
    <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 12, padding: "18px 20px" }}>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 600, color: color || C.ink }}>{value}</div>
    </div>
  );
}
function Legend({ color, children }) {
  return <span style={{ display: "flex", alignItems: "center", gap: 6 }}><i style={{ width: 9, height: 9, borderRadius: "50%", background: color, display: "inline-block" }} />{children}</span>;
}
function Toast({ text }) {
  if (!text) return null;
  return <div style={{ position: "fixed", left: "50%", bottom: 26, transform: "translateX(-50%)", background: "#111827", color: "#fff", fontSize: 13, padding: "11px 18px", borderRadius: 9, zIndex: 60 }}>{text}</div>;
}