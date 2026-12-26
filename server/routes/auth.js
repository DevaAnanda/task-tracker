import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import db from "../db.js";

const router = Router();

const authSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

function signToken(user) {
  return jwt.sign(
    { userId: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

router.post("/register", async (req, res) => {
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Input tidak valid", errors: parsed.error.flatten() });
  }

  const email = parsed.data.email.toLowerCase();
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) {
    return res.status(409).json({ message: "Email sudah terdaftar" });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const result = db
    .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
    .run(email, passwordHash);

  const user = { id: result.lastInsertRowid, email };
  const token = signToken(user);

  return res.status(201).json({ token, user });
});

router.post("/login", async (req, res) => {
  const parsed = authSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: "Email atau password wajib diisi" });
  }

  const email = parsed.data.email.toLowerCase();
  const user = db
    .prepare("SELECT id, email, password_hash FROM users WHERE email = ?")
    .get(email);

  if (!user) {
    return res.status(401).json({ message: "Kredensial tidak valid" });
  }

  const ok = await bcrypt.compare(parsed.data.password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ message: "Kredensial tidak valid" });
  }

  const token = signToken(user);
  return res.json({
    token,
    user: { id: user.id, email: user.email },
  });
});

export default router;
