import express from "express";
import { query, demo } from "./db/index.js";
import { auth, admin, login, check, profile } from "./auth.js";
import { purchase, cancel, list, ticket, fares } from "./bookings.js";
const app = express();
app.use(express.static("client"), express.json());
const api = express.Router();
app.use("/api", api);
api.post(["/register", "/login"], login);
api.route("/profile").get(auth, profile).put(auth, profile);
api.get("/options", async (req, res) =>
  res.json({
    demo,
    fares,
    airports: await query("SELECT * FROM airports ORDER BY code"),
    airlines: await query("SELECT * FROM airlines ORDER BY id"),
    today: (await query("SELECT current_date::text AS d"))[0].d,
  }),
);
api.get("/flights", async (req, res) => {
  const { from, to, date } = req.query;
  check(from && to && from !== to && date);
  res.json(
    await query(
      `SELECT f.*,f.day::text AS date,left(departure::text,5) AS time,a.name,60-(SELECT count(*) FROM seats WHERE flight=f.id)::int AS free FROM flights f JOIN airlines a ON a.id=f.airline WHERE origin=$1 AND destination=$2 AND day=$3 AND day+departure>now() ORDER BY price`,
      [from, to, date],
    ),
  );
});
api.get("/flights/:id/seats", async (req, res) => {
  check(
    (await query("SELECT id FROM flights WHERE id=$1", [req.params.id])).length,
    404,
    "Flight not found",
  );
  res.json(
    (
      await query("SELECT seat FROM seats WHERE flight=$1", [req.params.id])
    ).map((x) => x.seat),
  );
});
async function save(req, res) {
  const { origin, destination, date, time, airline, minutes, price } = req.body;
  check(
    origin &&
      destination &&
      origin !== destination &&
      /^\d{4}-\d\d-\d\d$/.test(date) &&
      /^\d\d:\d\d$/.test(time) &&
      [airline, minutes, price].every((n) => Number.isInteger(n) && n > 0),
  );
  const args = [origin, destination, date, time, airline, minutes, price];
  const id = req.params.id;
  if (id) args.push(id);
  const [row] = await query(
    id
      ? "UPDATE flights SET origin=$1,destination=$2,day=$3,departure=$4,airline=$5,minutes=$6,price=$7 WHERE id=$8 AND NOT EXISTS(SELECT FROM bookings WHERE flight=$8) RETURNING id"
      : "INSERT INTO flights(origin,destination,day,departure,airline,minutes,price) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id",
    args,
  );
  if (!row) {
    check(
      (await query("SELECT id FROM flights WHERE id=$1", [id])).length,
      404,
      "Flight missing",
    );
    check(false, 409, "Booked flight is locked");
  }
  res.status(id ? 200 : 201).json(row);
}
api.post("/flights", auth, admin, save);
api.put("/flights/:id", auth, admin, save);
api.delete("/flights/:id", auth, admin, async (req, res) => {
  check(
    (
      await query("DELETE FROM flights WHERE id=$1 RETURNING id", [
        req.params.id,
      ])
    ).length,
    404,
    "Flight missing",
  );
  res.sendStatus(204);
});
api.get("/bookings", auth, list);
api.post("/bookings", auth, purchase);
api.delete("/bookings/:id", auth, cancel);
api.get("/bookings/:id/pdf", auth, ticket);
api.use((req, res) => res.status(404).json({ error: "Unknown endpoint" }));
app.use((err, req, res, next) => {
  if (["23505", "23503"].includes(err.code))
    return res
      .status(409)
      .json({ error: "Duplicate entry, occupied seat or linked record" });
  if (err.status === 400 || /^22|^235/.test(err.code))
    return res.status(400).json({ error: "Check input values" });
  if (!err.status) console.error(err);
  res
    .status(err.status || 500)
    .json({ error: err.status ? err.message : "Server error" });
});
app.listen(process.env.PORT || 3000, "127.0.0.1", () =>
  console.log("Aspan http://127.0.0.1:" + (process.env.PORT || 3000)),
);
