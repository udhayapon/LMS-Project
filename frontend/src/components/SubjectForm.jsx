import { useState } from "react";
import API from "../api";

export default function SubjectForm({ yearId, onSuccess }) {
  const [name, setName] = useState("");

  const handleAdd = async () => {
    if (!yearId || !name) {
      alert("Select year and enter subject");
      return;
    }

    try {
      await API.post("/subjects/", {
        name: name,
        year: Number(yearId),
      });

      setName("");
      onSuccess(); // refresh parent data
    } catch (err) {
      console.error(err.response?.data);
      alert("Failed to add subject");
    }
  };

  return (
    <div className="form-grid">
      <input
        placeholder="Subject Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <button className="btn-primary" onClick={handleAdd}>
        Add Subject
      </button>
    </div>
  );
}