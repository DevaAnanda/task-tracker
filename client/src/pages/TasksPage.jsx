import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../api";

export default function TasksPage() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | active | done
  const [editingId, setEditingId] = useState(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const user = JSON.parse(localStorage.getItem("user") || "null");

  async function fetchTasks(query = search) {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/tasks", {
        params: query.trim() ? { q: query.trim() } : {},
      });
      setTasks(data.data || []);
    } catch (err) {
      if (err.response?.status === 401) {
        navigate("/login");
        return;
      }
      setError(err.response?.data?.message || "Gagal memuat tugas");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchTasks(search);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);

  async function handleAddTask(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    setError("");
    try {
      const { data } = await api.post("/tasks", { title: trimmed });
      setTasks((prev) => [data.data, ...prev]);
      setTitle("");
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menambah tugas");
    }
  }

  async function handleToggleDone(task) {
    setError("");
    try {
      const { data } = await api.put(`/tasks/${task.id}`, {
        isDone: !task.isDone,
      });
      setTasks((prev) => prev.map((item) => (item.id === task.id ? data.data : item)));
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mengubah status");
    }
  }

  async function handleSaveEdit(id) {
    const trimmed = editingTitle.trim();
    if (!trimmed) return;
    setError("");
    try {
      const { data } = await api.put(`/tasks/${id}`, { title: trimmed });
      setTasks((prev) => prev.map((item) => (item.id === id ? data.data : item)));
      setEditingId(null);
      setEditingTitle("");
    } catch (err) {
      setError(err.response?.data?.message || "Gagal mengedit tugas");
    }
  }

  async function handleDelete(id) {
    setError("");
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.response?.data?.message || "Gagal menghapus tugas");
    }
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  }

  const visibleTasks = tasks.filter((t) => {
    if (statusFilter === "active") return !t.isDone;
    if (statusFilter === "done") return t.isDone;
    return true;
  });

  return (
    <main style={{ maxWidth: 640, margin: "32px auto", padding: 16 }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div>
          <h1 style={{ margin: 0 }}>Task Tracker</h1>
          {user && <small>{user.email}</small>}
        </div>
        <button onClick={handleLogout}>Logout</button>
      </header>

      <form onSubmit={handleAddTask} style={{ display: "flex", gap: 8, marginTop: 20 }}>
        <input
          type="text"
          placeholder="Tulis tugas baru..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ flex: 1 }}
        />
        <button type="submit">Tambah</button>
      </form>

      <div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <input
          type="search"
          placeholder="Cari tugas (?q=)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ flex: 1, minWidth: 180 }}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="all">Semua</option>
          <option value="active">Belum selesai</option>
          <option value="done">Selesai</option>
        </select>
      </div>

      {error && <p style={{ color: "crimson" }}>{error}</p>}

      {loading ? (
        <p style={{ marginTop: 20 }}>Memuat tugas...</p>
      ) : visibleTasks.length === 0 ? (
        <p style={{ marginTop: 20 }}>Belum ada tugas yang cocok.</p>
      ) : (
        <ul style={{ listStyle: "none", padding: 0, marginTop: 16 }}>
          {visibleTasks.map((task) => (
            <li
              key={task.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 0",
                borderBottom: "1px solid #e5e7eb",
              }}
            >
              <input
                type="checkbox"
                checked={task.isDone}
                onChange={() => handleToggleDone(task)}
              />
              {editingId === task.id ? (
                <>
                  <input
                    value={editingTitle}
                    onChange={(e) => setEditingTitle(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button onClick={() => handleSaveEdit(task.id)}>Simpan</button>
                  <button onClick={() => setEditingId(null)}>Batal</button>
                </>
              ) : (
                <>
                  <span
                    style={{
                      flex: 1,
                      textDecoration: task.isDone ? "line-through" : "none",
                    }}
                  >
                    {task.title}
                  </span>
                  <button
                    onClick={() => {
                      setEditingId(task.id);
                      setEditingTitle(task.title);
                    }}
                  >
                    Edit
                  </button>
                  <button onClick={() => handleDelete(task.id)}>Hapus</button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
