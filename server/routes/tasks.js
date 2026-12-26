import { Router } from "express";
import { z } from "zod";
import db from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  isDone: z.boolean().optional(),
});

// Helper untuk merapikan nama kolom DB ke format JSON frontend
function formatTask(row) {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    isDone: Boolean(row.is_done),
    createdAt: row.created_at,
  };
}

router.get("/", (req, res) => {
  const q = String(req.query.q || "").trim();

  let rows;
  if (q) {
    rows = db
      .prepare("SELECT * FROM tasks WHERE user_id = ? AND title LIKE ? ORDER BY id DESC")
      .all(req.user.id, `%${q}%`);
  } else {
    rows = db
      .prepare("SELECT * FROM tasks WHERE user_id = ? ORDER BY id DESC")
      .all(req.user.id);
  }

  return res.json({ data: rows.map(formatTask) });
});

router.post("/", (req, res) => {
  const parsed = createTaskSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Judul tugas wajib diisi" });
  }

  const result = db
    .prepare("INSERT INTO tasks (user_id, title, is_done) VALUES (?, ?, 0)")
    .run(req.user.id, parsed.data.title);

  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(result.lastInsertRowid);
  return res.status(201).json({ data: formatTask(task) });
});

router.put("/:id", (req, res) => {
  const id = Number(req.params.id);
  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);

  if (!task) {
    return res.status(404).json({ message: "Tugas tidak ditemukan" });
  }
  if (task.user_id !== req.user.id) {
    return res.status(403).json({ message: "Tidak berhak mengubah tugas ini" });
  }

  const parsed = updateTaskSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Data update tidak valid" });
  }

  const nextTitle = parsed.data.title !== undefined ? parsed.data.title : task.title;
  const nextIsDone = parsed.data.isDone !== undefined ? (parsed.data.isDone ? 1 : 0) : task.is_done;

  db.prepare("UPDATE tasks SET title = ?, is_done = ? WHERE id = ?").run(nextTitle, nextIsDone, id);
  const updated = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);

  return res.json({ data: formatTask(updated) });
});

router.delete("/:id", (req, res) => {
  const id = Number(req.params.id);
  const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);

  if (!task) {
    return res.status(404).json({ message: "Tugas tidak ditemukan" });
  }
  if (task.user_id !== req.user.id) {
    return res.status(403).json({ message: "Tidak berhak menghapus tugas ini" });
  }

  db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
  return res.status(204).send();
});

export default router;
