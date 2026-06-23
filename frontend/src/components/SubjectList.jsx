export default function SubjectList({ years }) {
  return (
    <div className="card">
      <h3>Course Structure</h3>

      {years.length === 0 ? (
        <p>No years added</p>
      ) : (
        years.map((y) => (
          <div key={y.id} style={{ marginBottom: "15px" }}>
            <h4>Year {y.year_number}</h4>

            <ul>
              {y.subjects && y.subjects.length > 0 ? (
                y.subjects.map((s) => (
                  <li key={s.id}>{s.name}</li>
                ))
              ) : (
                <li>No subjects</li>
              )}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}