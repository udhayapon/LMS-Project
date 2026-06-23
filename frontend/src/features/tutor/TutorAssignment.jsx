import { useEffect, useMemo, useRef, useState } from "react";
import API from "../../api";

const initials = (name = "") =>
  name.replace(/[^A-Za-z. ]/g, "").split(/[ .]/).filter(Boolean)
    .map((p) => p[0]).slice(0, 2).join("").toUpperCase();

export default function TutorAssignment() {
  const [query, setQuery] = useState("");
  const [courses, setCourses] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [activeCourseId, setActiveCourseId] = useState(null);
  const [grid, setGrid] = useState(null); // { course, years, teachers }
  const [loadingGrid, setLoadingGrid] = useState(false);
  const [pickingSection, setPickingSection] = useState(null);
  const [pickValue, setPickValue] = useState("");
  const [toast, setToast] = useState("");
  const gridRef = useRef(null);

  useEffect(() => { fetchOverview(); }, []);

  useEffect(() => {
    if (activeCourseId && gridRef.current) {
      gridRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [activeCourseId, grid]);

  const fetchOverview = async () => {
    setLoadingList(true);
    try {
      const res = await API.get("courses/tutor_overview/");
      setCourses(res.data || []);
    } catch {
      setCourses([]);
    } finally {
      setLoadingList(false);
    }
  };

  const fetchGrid = async (courseId) => {
    setLoadingGrid(true);
    try {
      const res = await API.get(`courses/${courseId}/tutor_grid/`);
      setGrid(res.data);
    } catch {
      setGrid(null);
    } finally {
      setLoadingGrid(false);
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) => c.name.toLowerCase().includes(q));
  }, [courses, query]);

  const visibleCourses = activeCourseId
    ? courses.filter((c) => c.id === activeCourseId)
    : filtered;

  const openCourse = (id) => {
    setActiveCourseId(id);
    setPickingSection(null);
    fetchGrid(id);
  };

  const handleSearchEnter = () => {
    const q = query.trim().toLowerCase();
    if (!q) return;
    const matches = courses.filter((c) => c.name.toLowerCase().includes(q));
    if (matches.length === 1) {
      openCourse(matches[0].id);
    } else {
      setActiveCourseId(null);
      setGrid(null);
      setPickingSection(null);
    }
  };

  const closeGrid = () => {
    setActiveCourseId(null);
    setGrid(null);
    setPickingSection(null);
  };

  const startPick = (sectionId) => {
    setPickingSection(sectionId);
    setPickValue("");
  };

  const confirmPick = async (sectionId) => {
    if (!pickValue) return alert("Choose a teacher first");
    try {
      await API.post("class-advisors/", {
        course: activeCourseId,
        section: sectionId,
        teacher: pickValue,
      });
      const teacher = grid.teachers.find((t) => String(t.id) === String(pickValue));
      showToast(`${teacher?.username || "Teacher"} assigned as advisor`);
      setPickingSection(null);
      await fetchGrid(activeCourseId);
      fetchOverview();
    } catch (err) {
      alert(err.response?.data?.detail || JSON.stringify(err.response?.data) || "Could not assign advisor");
    }
  };

  const removeAdvisor = async (advisorId, teacherName) => {
    try {
      await API.delete(`class-advisors/${advisorId}/`);
      showToast(`${teacherName} removed as advisor`);
      await fetchGrid(activeCourseId);
      fetchOverview();
    } catch {
      alert("Could not remove advisor");
    }
  };

  return (
    <>
      {/* SEARCH */}
      <div className="card">
        <h3>Search course</h3>
        <p style={{ color: "#64748b", fontSize: 13.5, marginBottom: 16 }}>
          Find a course, then assign a class advisor (tutor) to each section.
        </p>
        <input
          placeholder="Department name…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSearchEnter(); }}
          style={{ width: "100%" }}
        />
        {loadingList && <div style={{ marginTop: 14, color: "#64748b" }}>Loading…</div>}
        {!loadingList && visibleCourses.length === 0 && (
          <div style={{ marginTop: 14, color: "#64748b" }}>No course matches "{query}".</div>
        )}
        {!loadingList && visibleCourses.map((c) => (
          <div
            key={c.id}
            onClick={() => openCourse(c.id)}
            style={{
              display: "flex", alignItems: "center", gap: 14,
              border: c.id === activeCourseId ? "1px solid #3b5bdb" : "1px solid #e7ecf3",
              background: c.id === activeCourseId ? "#f3f6ff" : "#fff",
              borderRadius: 14, padding: "16px 18px", cursor: "pointer", marginTop: 12,
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 15.5, fontWeight: 600 }}>{c.name}</div>
              <div style={{ fontSize: 13, color: "#64748b", marginTop: 3 }}>
                {c.total_sections} section{c.total_sections !== 1 ? "s" : ""} ·{" "}
                {c.pending > 0 ? (
                  <span style={{ color: "#b45309", fontWeight: 700 }}>
                    {c.pending} section(s) without an advisor
                  </span>
                ) : "all sections covered"}
              </div>
            </div>
            <span style={{ color: "#3b5bdb", fontWeight: 600, fontSize: 13.5 }}>Assign tutors ›</span>
          </div>
        ))}
      </div>

      {/* GRID */}
      {activeCourseId && (
        <div className="card" ref={gridRef}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
            <span style={{ fontSize: 18, fontWeight: 700, flex: 1 }}>
              {grid?.course?.name || "…"} · Class Tutors
            </span>
            <button className="btn-delete" onClick={closeGrid}>Change course</button>
          </div>
          {loadingGrid && <div style={{ color: "#64748b" }}>Loading…</div>}
          {!loadingGrid && grid && (() => {
            const allSections = grid.years.flatMap((y) => y.sections || []);
            const assignedCount = allSections.filter((s) => s.advisor).length;
            return (
              <>
                <p style={{ color: "#64748b", fontSize: 13.5, margin: "0 0 18px" }}>
                  Advisors assigned:{" "}
                  <b>{assignedCount} of {allSections.length}</b> sections
                </p>

                {grid.years.map((y) => (
                  <div key={y.year_id} style={{ marginBottom: 22 }}>
                    {/* YEAR HEADER */}
                    <div style={{
                      display: "flex", alignItems: "center",
                      background: "#f4f6fa", borderRadius: 10,
                      padding: "10px 14px", marginBottom: 12,
                    }}>
                      <span style={{ fontWeight: 700, fontSize: 15 }}>Year {y.year_number}</span>
                      <span style={{ marginLeft: "auto", fontSize: 12.5, color: "#94a3b8" }}>
                        {y.sections.filter((s) => s.advisor).length}/{y.sections.length} sections covered
                      </span>
                    </div>

                    {/* SECTION CARDS */}
                    {y.sections.length === 0 ? (
                      <p style={{ color: "#94a3b8", fontSize: 13, margin: "0 0 4px 2px" }}>
                        No sections created for this year yet.
                      </p>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
                        {y.sections.map((s) => (
                          <div
                            key={s.section_id}
                            style={{
                              border: "1px solid #e7ecf3", borderRadius: 12, padding: "14px 16px", minHeight: 76,
                              background: s.advisor ? "#f0faf4" : pickingSection === s.section_id ? "#f3f6ff" : "#fffaf2",
                              borderColor: s.advisor ? "#c6ebd4" : pickingSection === s.section_id ? "#3b5bdb" : "#f0c79a",
                              borderStyle: s.advisor || pickingSection === s.section_id ? "solid" : "dashed",
                            }}
                          >
                            <div style={{ fontSize: 11, fontWeight: 700, color: "#9aa4b6", letterSpacing: 0.5 }}>
                              SECTION {s.section_name}
                            </div>

                            {s.advisor ? (
                              <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
                                <span style={{
                                  width: 26, height: 26, borderRadius: "50%",
                                  background: "linear-gradient(135deg,#22a35a,#16a34a)", color: "#fff",
                                  fontSize: 10, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center",
                                }}>
                                  {initials(s.advisor.teacher_name)}
                                </span>
                                <span style={{ fontSize: 13.5, fontWeight: 600 }}>{s.advisor.teacher_name}</span>
                                <button
                                  title="Remove"
                                  onClick={() => removeAdvisor(s.advisor.id, s.advisor.teacher_name)}
                                  style={{ marginLeft: "auto", border: "none", background: "transparent", color: "#9aa4b6", cursor: "pointer", fontSize: 15 }}
                                >×</button>
                              </div>
                            ) : pickingSection === s.section_id ? (
                              <div style={{ marginTop: 6 }}>
                                <select value={pickValue} onChange={(e) => setPickValue(e.target.value)} style={{ width: "100%" }}>
                                  <option value="">Choose teacher…</option>
                                  {grid.teachers.map((t) => (
                                    <option key={t.id} value={t.id}>{t.username} · {t.employee_id || "—"}</option>
                                  ))}
                                </select>
                                <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                                  <button className="btn-primary" style={{ flex: 1, padding: "7px" }} onClick={() => confirmPick(s.section_id)}>Assign</button>
                                  <button className="btn-delete" style={{ flex: 1, padding: "7px" }} onClick={() => setPickingSection(null)}>Cancel</button>
                                </div>
                              </div>
                            ) : (
                              <div
                                onClick={() => startPick(s.section_id)}
                                style={{ color: "#b45309", fontWeight: 600, fontSize: 13, marginTop: 8, cursor: "pointer" }}
                              >+ Assign advisor</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {grid.teachers.length === 0 && (
                  <p style={{ marginTop: 14, color: "#94a3b8", fontSize: 13 }}>
                    No teachers are assigned to teach this course yet, so there's no one to pick from.
                  </p>
                )}
              </>
            );
          })()}
        </div>
      )}

      {toast && (
        <div style={{
          position: "fixed", right: 24, bottom: 24, background: "#0f3d2e", color: "#fff",
          padding: "14px 20px", borderRadius: 12, display: "flex", alignItems: "center",
          gap: 10, boxShadow: "0 12px 30px rgba(0,0,0,.25)", zIndex: 50,
        }}>
          <span style={{
            background: "#16a34a", width: 24, height: 24, borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13,
          }}>✓</span>
          <span>{toast}</span>
        </div>
      )}
    </>
  );
}