// Frontend/src/features/teachingplan/TeacherTeachingPlan.jsx
import React, { useEffect, useState } from "react";
import API from "../../api";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";

// ── colors ──
const C = {
  blue: "#2563eb", line: "#e5e7eb", ink: "#111827", muted: "#6b7280",
  fieldLine: "#d1d5db", fieldBg: "#f9fafb", white: "#fff", green: "#3b6d11",
  blueBg: "#e6f1fb", blueInk: "#185fa5", teal: "#0f6e56", tealBg: "#e1f5ee",
  holBg: "#faf7f0", holLine: "#e7d9b8", holInk: "#854f0b",
  greyBg: "#f1efe8", greyInk: "#5f5e5a", amberBg: "#faeeda", amberInk: "#854f0b",
};

const DEMO_SUBJECTS = [{ id: "demo1", label: "English Essentials – I" }];
const DEMO_CLASSES = ["B.E EEE - Year 1 - Section A"];
const DEMO_SEMS = ["Semester 1"];

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fmt = (iso) => { const [y, m, d] = (iso || "").split("-").map(Number); return m ? `${MON[m - 1]} ${d}` : iso; };

const STATUS_META = {
  approved:    { bg: C.tealBg,  ink: C.teal,     bar: C.teal,    label: "Approved",     action: "View" },
  submitted:   { bg: C.blueBg,  ink: C.blueInk,  bar: C.blueInk, label: "Submitted",    action: "View" },
  draft:       { bg: C.amberBg, ink: C.amberInk, bar: C.amberInk,label: "Draft",        action: "Continue" },
  rejected:    { bg: "#fcebeb", ink: "#a32d2d",  bar: "#a32d2d", label: "Needs changes",action: "Continue" },
  not_started: { bg: C.greyBg,  ink: C.greyInk,  bar: "#b4b2a9", label: "Not started",  action: "Start" },
};

export default function TeacherTeachingPlan() {
  const [open, setOpen] = useState(false);

  const [subjects, setSubjects] = useState(DEMO_SUBJECTS);
  const [classes, setClasses] = useState(DEMO_CLASSES);
  const [sems, setSems] = useState(DEMO_SEMS);

  // null = show the panel; an id = show the form for that subject
  const [subjectId, setSubjectId] = useState(null);
  const [classSel, setClassSel] = useState(DEMO_CLASSES[0]);
  const [semSel, setSemSel] = useState(DEMO_SEMS[0]);

  const [allDays, setAllDays] = useState([]);
  const [allotted, setAllotted] = useState(0);
  const [rows, setRows] = useState([]);
  const [msg, setMsg] = useState("");
  const [showTT, setShowTT] = useState(false);

  const [subjStatus, setSubjStatus] = useState([]);
  const [curStatus, setCurStatus] = useState(null);

  const subjectLabel = subjects.find((s) => String(s.id) === String(subjectId))?.label
    || subjStatus.find((s) => String(s.subject_id) === String(subjectId))?.subject
    || "";

  const classDays = allDays.filter((d) => !d.holiday);
  const holidays = allDays.filter((d) => d.holiday);

  // options (subjects/classes/semesters) — do NOT auto-select a subject
  useEffect(() => {
    API.get("teaching-plans/options/")
      .then((res) => {
        if (res.data?.subjects?.length) setSubjects(res.data.subjects);
        if (res.data?.classes?.length) { setClasses(res.data.classes); setClassSel(res.data.classes[0]); }
        if (res.data?.semesters?.length) { setSems(res.data.semesters); setSemSel(res.data.semesters[0]); }
      })
      .catch(() => {});
  }, []);

  const loadStatus = () => {
    API.get("teaching-plans/subject_status/")
      .then((res) => setSubjStatus(res.data?.subjects || []))
      .catch(() => setSubjStatus([]));
  };
  useEffect(() => { loadStatus(); }, []);

  useEffect(() => {
    const s = subjStatus.find((x) => String(x.subject_id) === String(subjectId));
    setCurStatus(s ? s.status : null);
  }, [subjStatus, subjectId]);

  const subjectLabelFor = (id) =>
    (subjStatus.find((s) => String(s.subject_id) === String(id))?.subject) || "";

  const firstRow = (list) => {
    const first = list.find((d) => !d.holiday);
    return first ? [{ ...first, topic: "" }] : [];
  };

  // when a subject is chosen, load its class days + any saved plan
  useEffect(() => {
    if (!subjectId || String(subjectId).startsWith("demo")) return;
    setMsg("");
    API.get(`teaching-plans/class_days/?subject=${subjectId}`)
      .then(async (res) => {
        const days = Array.isArray(res.data?.days) ? res.data.days : [];
        setAllotted(res.data?.allotted || 0);
        setAllDays(days);

        let savedUnits = [];
        try {
          const mine = await API.get("teaching-plans/my/");
          const plan = (mine.data || []).find(
            (p) => String(p.subject_id ?? p.subject) === String(subjectId) ||
                   p.subject === subjectLabelFor(subjectId)
          );
          if (plan && Array.isArray(plan.units)) savedUnits = plan.units;
        } catch { /* none saved */ }

        const classDayList = days.filter((d) => !d.holiday);
        if (savedUnits.length) {
          const rebuilt = classDayList
            .slice(0, savedUnits.length)
            .map((d, i) => ({ ...d, topic: savedUnits[i]?.topic || "" }));
          setRows(rebuilt.length ? rebuilt : firstRow(classDayList));
        } else {
          setRows(firstRow(classDayList));
        }
      })
      .catch(() => { setAllotted(0); setAllDays([]); setRows([]); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId]);

  const plannedHours = rows.reduce((a, r) => a + (r.hours || 0), 0);

  const keyOf = (d) => `${d.date}__${d.period_label || ""}`;
  const addUnit = () => {
    const used = new Set(rows.map((r) => keyOf(r)));
    const next = classDays.find((d) => !used.has(keyOf(d)));
    if (next) setRows((prev) => [...prev, { ...next, topic: "" }]);
  };
  const removeUnit = (k) => setRows((prev) => prev.filter((r) => keyOf(r) !== k));
  const setTopic = (k, val) => setRows((prev) => prev.map((r) => (keyOf(r) === k ? { ...r, topic: val } : r)));

  const lastDate = rows.length ? rows[rows.length - 1].date : null;
  const shownHolidays = lastDate ? holidays.filter((h) => h.date <= lastDate) : [];
  const display = [...rows, ...shownHolidays].sort((a, b) => (a.date < b.date ? -1 : 1));

  const moreToAdd = rows.length < classDays.length;

  const save = async (status) => {
    const payload = {
      subject: subjectId, class_section: classSel, semester: semSel,
      allotted_hours: allotted, status,
      units: rows.map((r, i) => ({ topic: r.topic, hours: r.hours, complete_by: r.date, sequence_no: i + 1 })),
    };
    try {
      await API.post("teaching-plans/", payload);
      setMsg(status === "submitted" ? "Submitted to HOD for review." : "Saved as draft.");
      loadStatus();
    } catch {
      setMsg(status === "submitted"
        ? "Submitted (demo mode — connect /teaching-plans/ to persist)."
        : "Saved (demo mode — connect /teaching-plans/ to persist).");
    }
  };

  const noTimetable = classDays.length === 0;
  const counts = subjStatus.reduce((a, s) => { a[s.status] = (a[s.status] || 0) + 1; return a; }, {});

  const openSubject = (id) => { setSubjectId(id); window.scrollTo(0, 0); };
  const backToPanel = () => { setSubjectId(null); setMsg(""); window.scrollTo(0, 0); };

  return (
    <div className="app">
      <Navbar setOpen={setOpen} />
      <div className="layout">
        <Sidebar open={open} setOpen={setOpen} />
        <div className="main">
          <div className="content">

            <h1 style={{ fontSize: 21, fontWeight: 600, margin: 0 }}>Teaching plan</h1>
            <p style={{ fontSize: 13, color: C.muted, margin: "3px 0 20px" }}>
              {subjectId
                ? "Fill the topic for each class day, then submit to your HOD."
                : "Your subjects at a glance. Pick one to write or edit its plan."}
            </p>

            {/* ========== PANEL (shown when no subject is selected) ========== */}
            {!subjectId && (
              subjStatus.length > 0 ? (
                <div style={{ maxWidth: 920 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 16 }}>
                    <CountBox n={counts.approved || 0}    label="Approved"    bg={C.tealBg}  ink={C.teal} />
                    <CountBox n={counts.submitted || 0}   label="Submitted"   bg={C.blueBg}  ink={C.blueInk} />
                    <CountBox n={(counts.draft || 0) + (counts.rejected || 0)} label="Draft" bg={C.amberBg} ink={C.amberInk} />
                    <CountBox n={counts.not_started || 0} label="Not started" bg={C.greyBg}  ink={C.greyInk} />
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    {subjStatus.map((s) => {
                      const m = STATUS_META[s.status] || STATUS_META.not_started;
                      return (
                        <div key={s.subject_id}
                          onClick={() => openSubject(s.subject_id)}
                          style={{ display: "flex", alignItems: "center", gap: 15, cursor: "pointer",
                            background: C.white, borderRadius: 12, padding: "18px 18px",
                            border: `1px solid ${C.line}` }}>
                          <div style={{ width: 5, height: 46, borderRadius: 3, background: m.bar }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 16, fontWeight: 600, color: C.ink }}>{s.subject}</div>
                            <div style={{ fontSize: 13, color: C.muted, marginTop: 2 }}>
                              {s.class_label}
                              {s.allotted_hours ? ` · ${s.planned_hours} / ${s.allotted_hours} hrs`
                                                : s.status === "not_started" ? " · no plan yet" : ""}
                            </div>
                          </div>
                          <span style={{ fontSize: 13, padding: "6px 14px", borderRadius: 7, background: m.bg, color: m.ink }}>{m.label}</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); openSubject(s.subject_id); }}
                            style={{ fontSize: 14, borderRadius: 8, padding: "10px 20px", cursor: "pointer",
                              border: "none", background: C.blue, color: "#fff" }}>
                            {m.action}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div style={{ maxWidth: 920, fontSize: 13, color: C.muted,
                  background: C.white, border: `1px solid ${C.line}`, borderRadius: 12, padding: 20 }}>
                  No subjects assigned to you yet. Ask the admin to add your teaching assignments.
                </div>
              )
            )}

            {/* ========== FORM (shown only after a subject is chosen) ========== */}
            {subjectId && (
              <div style={{ background: C.white, border: `1px solid ${C.line}`, borderRadius: 14, padding: 22, maxWidth: 920 }}>
                <button onClick={backToPanel}
                  style={{ background: "none", border: "none", color: C.blue, fontSize: 13, cursor: "pointer", padding: 0, marginBottom: 14 }}>
                  ← Back to my subjects
                </button>

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                  <div style={{ fontSize: 15, fontWeight: 600 }}>Teaching plan · {subjectLabel}</div>
                  <button onClick={() => setShowTT(true)} style={{ background: "none", border: "none", color: C.blue, fontSize: 12, cursor: "pointer" }}>
                    ▦ View timetable
                  </button>
                </div>

                {curStatus && curStatus !== "not_started" && (
                  <div style={{ fontSize: 12, borderRadius: 8, padding: "8px 11px", marginBottom: 12,
                    background: (STATUS_META[curStatus] || {}).bg, color: (STATUS_META[curStatus] || {}).ink }}>
                    {curStatus === "submitted" && "Submitted · waiting for HOD review."}
                    {curStatus === "approved" && "Approved by HOD · published to the class."}
                    {curStatus === "draft" && "Draft · not submitted yet. Continue where you left off."}
                    {curStatus === "rejected" && "Sent back by HOD · please revise and resubmit."}
                  </div>
                )}

                <div style={{ fontSize: 12, color: C.blueInk, background: C.blueBg, borderRadius: 8, padding: "9px 11px", marginBottom: 16 }}>
                  Add each class day and type the topic. The date, period and hours come from your timetable. Holidays are shown greyed and skipped automatically.
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 14 }}>
                  <Field label="Subject">
                    <select style={field} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                      {subjStatus.length
                        ? subjStatus.map((s) => <option key={s.subject_id} value={s.subject_id}>{s.subject}</option>)
                        : subjects.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
                    </select>
                  </Field>
                  <Field label="Class / section">
                    <select style={field} value={classSel} onChange={(e) => setClassSel(e.target.value)}>
                      {classes.map((c) => <option key={c}>{c}</option>)}
                    </select>
                  </Field>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 18 }}>
                  <Field label="Semester">
                    <select style={field} value={semSel} onChange={(e) => setSemSel(e.target.value)}>
                      {sems.map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </Field>
                  <Field label="Allotted hours (from timetable)">
                    <input style={{ ...field, background: C.fieldBg, color: C.muted }} readOnly value={`${allotted} hrs`} />
                  </Field>
                </div>

                <div style={{ fontSize: 13, fontWeight: 600, borderTop: `1px solid ${C.line}`, paddingTop: 16, marginBottom: 10 }}>
                  Day-by-day plan
                </div>

                {noTimetable ? (
                  <div style={{ fontSize: 13, color: C.muted, padding: "10px 2px" }}>
                    No timetable found for this subject yet. Ask the admin to add it to the timetable.
                  </div>
                ) : (
                  <>
                    <div style={{ ...grid, fontSize: 11, color: "#9ca3af", marginBottom: 6, padding: "0 2px" }}>
                      <div>Date</div><div>Day · period</div><div>Hours</div><div>Topic for the day</div><div></div>
                    </div>

                    {display.map((r) =>
                      r.holiday ? (
                        <div key={r.date} style={{ display: "grid", gridTemplateColumns: "58px 1fr", gap: 9, alignItems: "center",
                          background: C.holBg, border: `1px dashed ${C.holLine}`, borderRadius: 7, padding: "8px 10px", marginBottom: 8 }}>
                          <div style={{ fontSize: 12, color: "#9ca3af" }}>{fmt(r.date)}</div>
                          <div style={{ fontSize: 12, color: C.holInk }}>⊘ {r.weekday} · Holiday — {r.holiday_name} · skipped</div>
                        </div>
                      ) : (
                        <div key={keyOf(r)} style={{ ...grid, marginBottom: 8, alignItems: "center" }}>
                          <div style={{ fontSize: 12, color: C.muted }}>{fmt(r.date)}</div>
                          <div style={{ lineHeight: 1.2 }}>
                            <div style={{ fontSize: 12, color: "#374151" }}>{r.weekday}</div>
                            <div style={{ fontSize: 10, color: "#9ca3af" }}>{r.period_label} · {r.time_label}</div>
                          </div>
                          <div style={{ fontSize: 12, textAlign: "center", background: C.fieldBg, borderRadius: 6, padding: "7px 0", color: C.muted }}>
                            {r.hours} {r.hours > 1 ? "hrs" : "hr"}
                          </div>
                          <input style={field} value={r.topic} placeholder="What will you teach?"
                            onChange={(e) => setTopic(keyOf(r), e.target.value)} />
                          <button onClick={() => removeUnit(keyOf(r))} aria-label="Remove day"
                            style={{ width: 32, height: 32, border: `1px solid ${C.fieldLine}`, borderRadius: 8, background: C.white, color: "#9ca3af", cursor: "pointer" }}>✕</button>
                        </div>
                      )
                    )}

                    {moreToAdd ? (
                      <button onClick={addUnit} style={{ background: "none", border: "none", color: C.blue, fontSize: 12, cursor: "pointer", padding: "6px 2px" }}>
                        + Add unit
                      </button>
                    ) : (
                      <div style={{ fontSize: 12, color: C.muted, padding: "6px 2px" }}>All class days for the semester added.</div>
                    )}
                  </>
                )}

                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: `1px solid ${C.line}`, paddingTop: 16, marginTop: 14 }}>
                  <div style={{ fontSize: 13, color: C.muted }}>
                    {rows.length} class day{rows.length === 1 ? "" : "s"} · {plannedHours} / {allotted} hrs
                    {shownHolidays.length ? ` · ${shownHolidays.length} holiday skipped` : ""}
                  </div>
                  <div style={{ display: "flex", gap: 9 }}>
                    <button onClick={() => save("draft")} style={btn}>Save draft</button>
                    <button onClick={() => save("submitted")} style={{ ...btn, background: C.blue, color: "#fff", border: "none" }}>Submit for review</button>
                  </div>
                </div>

                {msg && <div style={{ marginTop: 14, fontSize: 13, color: C.green }}>{msg}</div>}
              </div>
            )}

          </div>
        </div>
      </div>

      {showTT && <TimetablePanel subjectLabel={subjectLabel} subjectId={subjectId} onClose={() => setShowTT(false)} />}
    </div>
  );
}

function CountBox({ n, label, bg, ink }) {
  return (
    <div style={{ background: bg, borderRadius: 12, padding: "20px 14px", textAlign: "center" }}>
      <div style={{ fontSize: 30, fontWeight: 700, color: ink, lineHeight: 1.1 }}>{n}</div>
      <div style={{ fontSize: 13, color: ink, marginTop: 4 }}>{label}</div>
    </div>
  );
}

function TimetablePanel({ subjectLabel, subjectId, onClose }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    API.get("teaching-plans/my_timetable/")
      .then((res) => setData(res.data))
      .catch(() => setData({ weekdays: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], rows: [] }));
  }, []);

  const isPlan = (c) => c && subjectId != null && String(c.subject_id) === String(subjectId);

  const cellStyle = (c) => {
    if (!c) return { color: "#d1d5db" };
    if (isPlan(c)) return { background: C.blueBg, color: C.blueInk, borderRadius: 4 };
    return { background: C.tealBg, color: C.teal, borderRadius: 4 };
  };

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, background: "rgba(17,24,39,0.45)", display: "flex", alignItems: "flex-start", justifyContent: "center", padding: 24, zIndex: 50 }}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: "100%", maxWidth: 640, background: C.white, borderRadius: 12, overflow: "hidden", marginTop: 40 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", borderBottom: `1px solid ${C.line}` }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600 }}>My assigned timetable</div>
            <div style={{ fontSize: 11, color: C.muted }}>by period</div>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: "none", border: "none", fontSize: 18, color: C.muted, cursor: "pointer" }}>✕</button>
        </div>

        <div style={{ padding: "14px 16px" }}>
          {!data ? (
            <div style={{ fontSize: 13, color: C.muted, padding: 10 }}>Loading…</div>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
              <thead>
                <tr style={{ fontSize: 10, color: "#9ca3af" }}>
                  <th style={{ textAlign: "left", padding: 4, width: 54, fontWeight: 400 }}>Period</th>
                  {data.weekdays.map((w) => <th key={w} style={{ padding: 4, fontWeight: 400 }}>{w}</th>)}
                </tr>
              </thead>
              <tbody style={{ fontSize: 9 }}>
                {data.rows.map((row, ri) =>
                  row.is_break ? (
                    <tr key={ri}>
                      <td colSpan={data.weekdays.length + 1} style={{ padding: 2 }}>
                        <div style={{ background: "#f3f4f6", color: "#9ca3af", textAlign: "center", padding: 4, borderRadius: 4, fontSize: 10 }}>{row.label}</div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={ri}>
                      <td style={{ color: "#374151", padding: "3px 4px", fontSize: 11 }}>{row.label}</td>
                      {row.cells.map((c, ci) => (
                        <td key={ci} style={{ padding: 2 }}>
                          <div style={{ padding: "6px 1px", textAlign: "center", ...cellStyle(c) }}>{c ? c.name : "—"}</div>
                        </td>
                      ))}
                    </tr>
                  )
                )}
              </tbody>
            </table>
          )}

          <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 14, fontSize: 11, color: C.muted }}>
            <Legend color={C.blueBg} label={subjectLabel || "This subject"} />
            <Legend color={C.tealBg} label="Other subjects" />
            <Legend border label="Free period" />
          </div>
        </div>
      </div>
    </div>
  );
}

function Legend({ color, border, label }) {
  return (
    <span style={{ display: "flex", alignItems: "center", gap: 5 }}>
      <span style={{ width: 11, height: 11, borderRadius: 3, display: "inline-block",
        background: color || "#fff", border: border ? "1px solid #d1d5db" : "none" }} />
      {label}
    </span>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 5 }}>{label}</label>
      {children}
    </div>
  );
}

const field = {
  width: "100%", fontSize: 13, border: `1px solid ${C.fieldLine}`,
  borderRadius: 8, padding: "9px 10px", background: "#fff", color: C.ink, height: 38, boxSizing: "border-box",
};
const grid = { display: "grid", gridTemplateColumns: "58px 150px 56px 1fr 32px", gap: 9, alignItems: "center" };
const btn = { fontSize: 13, borderRadius: 8, padding: "9px 15px", cursor: "pointer", border: `1px solid ${C.fieldLine}`, background: "#fff", color: "#374151" };
