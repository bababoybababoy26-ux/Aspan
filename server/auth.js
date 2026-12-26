import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { secret, query } from "./db/index.js";
export function check(ok, status = 400, message = "Invalid input") {
  if (!ok) throw Object.assign(Error(message), { status });
}
export function auth(req, res, next) {
  try {
    req.user = jwt.verify(req.headers.authorization?.split(" ")[1], secret);
  } catch {
    return res.status(401).json({ error: "Please sign in" });
  }
  next();
}
export function admin(req, res, next) {
  check(req.user.admin, 403, "Admin only");
  next();
}
export async function login(req, res) {
  const { email, password } = req.body;
  check(
    typeof email === "string" &&
      /^\S+@\S+\.\S+$/.test(email) &&
      typeof password === "string" &&
      password.length >= 8 &&
      Buffer.byteLength(password) <= 72,
    400,
    "Check email and password (8–72 bytes)",
  );
  const key = email.toLowerCase();
  const register = req.path.endsWith("register");
  if (register)
    await query("INSERT INTO users(email,hash) VALUES($1,$2)", [
      key,
      await bcrypt.hash(password, 10),
    ]);
  const [u] = await query("SELECT * FROM users WHERE email=$1", [key]);
  check(
    u && (await bcrypt.compare(password, u.hash)),
    401,
    "Incorrect email or password",
  );
  const user = { id: u.id, email: u.email, admin: u.admin };
  res
    .status(register ? 201 : 200)
    .json({ ...user, token: jwt.sign(user, secret, { expiresIn: "3h" }) });
}
export async function profile(req, res) {
  if (req.method === "PUT") {
    const { name, current, password } = req.body;
    check(typeof name === "string" && name.length <= 60);
    let hash = null;
    if (password) {
      check(
        typeof password === "string" &&
          password.length >= 8 &&
          Buffer.byteLength(password) <= 72 &&
          typeof current === "string",
      );
      const [u] = await query("SELECT hash FROM users WHERE id=$1", [
        req.user.id,
      ]);
      check(await bcrypt.compare(current, u.hash), 400, "Incorrect password");
      hash = await bcrypt.hash(password, 10);
    }
    await query(
      "UPDATE users SET display_name=$1,hash=COALESCE($2,hash) WHERE id=$3",
      [name.trim(), hash, req.user.id],
    );
  }
  const [u] = await query(
    "SELECT display_name AS name,email,admin FROM users WHERE id=$1",
    [req.user.id],
  );
  res.json(u);
}
