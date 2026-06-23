import { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import API from "../../api";
import "../../App.css";

export default function Users() {
  const [open, setOpen] = useState(false); // 🔥 mobile sidebar

  const [users, setUsers] = useState([]);
  const [toast, setToast] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  const [filter, setFilter] = useState("all");
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [search, setSearch] = useState("");

  const [newUser, setNewUser] = useState({
    username: "",
    password: "",
    email: "",
    role: "student",
    department: "CS",
  });

  const departments = ["CS", "IT", "ECE", "EEE"];

  useEffect(() => {
    fetchUsers();
  }, []);

  // Toast
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Fetch users
  const fetchUsers = async () => {
    try {
      const res = await API.get("users/");
      const data = res.data?.results || res.data;
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast("❌ Failed to load users");
    }
  };

  // Add user
  const handleAddUser = async () => {
    if (!newUser.username || !newUser.password || !newUser.email) {
      return showToast("⚠️ Please fill all required fields");
    }

    try {
      const res = await API.post("users/", newUser);
      setUsers([...users, res.data]);

      setNewUser({
        username: "",
        password: "",
        email: "",
        role: "student",
        department: "CS",
      });

      showToast("✅ User added successfully");
    } catch (err) {
      showToast("❌ " + JSON.stringify(err.response?.data));
    }
  };

  // Delete
  const handleDelete = async (id) => {
    if (!window.confirm("Delete this user?")) return;

    try {
      await API.delete(`users/${id}/`);
      setUsers(users.filter((u) => u.id !== id));
      showToast("🗑️ User deleted");
    } catch {
      showToast("❌ Delete failed");
    }
  };

  // Edit
  const handleEdit = (u) => {
    setEditingUser(u);
    setNewUser({
      username: u.username,
      password: "",
      email: u.email || "",
      role: u.role,
      department: u.department,
    });
  };

  // Cancel edit
  const handleCancelEdit = () => {
    setEditingUser(null);
    setNewUser({
      username: "",
      password: "",
      email: "",
      role: "student",
      department: "CS",
    });
  };

  // Update
  const handleUpdateUser = async () => {
    try {
      const payload = { ...newUser };
      if (!payload.password) delete payload.password;

      await API.patch(`users/${editingUser.id}/`, payload);

      setEditingUser(null);
      fetchUsers();

      showToast("✏️ Updated successfully");
    } catch (err) {
      showToast("❌ " + JSON.stringify(err.response?.data));
    }
  };

  // Filter
  const filteredUsers = users.filter((u) => {
    const roleMatch = filter === "all" || u.role === filter;
    const deptMatch =
      departmentFilter === "all" || u.department === departmentFilter;
    const searchMatch = u.username
      .toLowerCase()
      .includes(search.toLowerCase());

    return roleMatch && deptMatch && searchMatch;
  });

  return (
    <div className="app">

      {/* 🔥 FULL WIDTH NAVBAR */}
      <Navbar setOpen={setOpen} />

      {/* 🔥 BELOW NAVBAR */}
      <div className="layout">

        <Sidebar open={open} setOpen={setOpen} />

        <div className="main">
          <div className="content">

            <div className="header-box">
              <h2>User Management</h2>
              <p>Manage users, roles and departments</p>
            </div>

            {/* Filters */}
            <div className="top-filters">
              <input
                className="search-box"
                placeholder="Search..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />

              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                <option value="all">All Roles</option>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="admin">Admin</option>
              </select>

              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Form */}
            <div className="card">
              <h3>{editingUser ? "Edit User" : "Add User"}</h3>

              <div className="form-grid">
                <input
                  placeholder="Username"
                  value={newUser.username}
                  onChange={(e) =>
                    setNewUser({ ...newUser, username: e.target.value })
                  }
                />

                <input
                  type="email"
                  placeholder="Email"
                  value={newUser.email}
                  onChange={(e) =>
                    setNewUser({ ...newUser, email: e.target.value })
                  }
                />

                <input
                  type="password"
                  placeholder={
                    editingUser
                      ? "New Password (leave blank)"
                      : "Password"
                  }
                  value={newUser.password}
                  onChange={(e) =>
                    setNewUser({ ...newUser, password: e.target.value })
                  }
                />

                <select
                  value={newUser.role}
                  onChange={(e) =>
                    setNewUser({ ...newUser, role: e.target.value })
                  }
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>

                <select
                  value={newUser.department}
                  onChange={(e) =>
                    setNewUser({ ...newUser, department: e.target.value })
                  }
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>

                <button
                  className="btn-primary"
                  onClick={editingUser ? handleUpdateUser : handleAddUser}
                >
                  {editingUser ? "Update User" : "Create User"}
                </button>

                {editingUser && (
                  <button className="btn-delete" onClick={handleCancelEdit}>
                    Cancel
                  </button>
                )}
              </div>
            </div>

            {/* Table */}
            <div className="card">
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>ID</th>
                      <th>Department</th>
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id}>
                        <td>{u.username}</td>
                        <td>
                          {u.role === "student"
                            ? u.roll_number
                            : u.role === "teacher"
                            ? u.employee_id
                            : "-"}
                        </td>
                        <td>{u.department}</td>
                        <td>{u.role}</td>
                        <td>
                          <button
                            className="btn-edit"
                            onClick={() => handleEdit(u)}
                          >
                            Edit
                          </button>
                          <button
                            className="btn-delete"
                            onClick={() => handleDelete(u.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            </div>

          </div>
        </div>

      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}