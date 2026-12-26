import { query, transaction } from "./db/index.js";
import { check } from "./auth.js";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
export const fares = { Basic: 0, Standard: 8000, Premium: 21000 };
export async function purchase(req, res) {
  const { flight, passengers, fare } = req.body;
  check(
    Number.isInteger(flight) &&
      typeof fare === "string" &&
      Object.hasOwn(fares, fare) &&
      Array.isArray(passengers) &&
      passengers.length >= 1 &&
      passengers.length <= 6,
  );
  for (const p of passengers)
    check(
      typeof p?.fullname === "string" &&
        /^[A-Za-z -]{3,50}$/.test(p.fullname) &&
        p.fullname.trim().includes(" ") &&
        typeof p.seat === "string" &&
        /^([1-9]|10)[A-F]$/.test(p.seat),
    );
  const result = await transaction(async (db) => {
    const [f] = (
      await db.query(
        "SELECT price FROM flights WHERE id=$1 AND day+departure>now() FOR UPDATE",
        [flight],
      )
    ).rows;
    check(f, 404, "Flight unavailable");
    const total = passengers.reduce(
      (sum, p) =>
        sum + f.price + fares[fare] + (parseInt(p.seat) <= 2 ? 4000 : 0),
      0,
    );
    check(total === req.body.total, 409, "Price changed. Search again.");
    const [b] = (
      await db.query(
        "INSERT INTO bookings(owner_id,flight,fare,total) VALUES($1,$2,$3,$4) RETURNING id,total",
        [req.user.id, flight, fare, total],
      )
    ).rows;
    for (const p of passengers) {
      await db.query("INSERT INTO seats VALUES($1,$2,$3)", [
        flight,
        p.seat,
        b.id,
      ]);
      await db.query(
        "INSERT INTO passengers(booking,fullname,seat) VALUES($1,$2,$3)",
        [b.id, p.fullname, p.seat],
      );
    }
    return b;
  });
  res.status(201).json(result);
}
export async function cancel(req, res) {
  await transaction(async (db) => {
    const r = await db.query(
      "UPDATE bookings SET active=false WHERE id=$1 AND (owner_id=$2 OR $3) AND active RETURNING id",
      [req.params.id, req.user.id, req.user.admin],
    );
    check(r.rows.length, 404, "Booking unavailable");
    await db.query("DELETE FROM seats WHERE booking=$1", [req.params.id]);
  });
  res.sendStatus(204);
}
export async function list(req, res) {
  const rows = await query(
    `SELECT b.*,f.origin,f.destination,f.day::text AS day,left(f.departure::text,5) as time,a.name,
(SELECT string_agg(fullname||' / '||seat,', ' ORDER BY id) FROM passengers WHERE booking=b.id) AS people
FROM bookings b JOIN flights f ON f.id=b.flight JOIN airlines a ON a.id=f.airline
WHERE b.owner_id=$1 OR $2 ORDER BY b.id DESC`,
    [req.user.id, req.user.admin],
  );
  res.json(rows);
}
export async function ticket(req, res) {
  const [b] = await query(
    `SELECT b.*,f.origin,f.destination,f.day::text AS day,f.departure::text AS departure FROM bookings b JOIN flights f ON f.id=b.flight WHERE b.id=$1 AND (owner_id=$2 OR $3) AND b.active`,
    [req.params.id, req.user.id, req.user.admin],
  );
  check(b, 404, "Ticket unavailable");
  const people = await query("SELECT * FROM passengers WHERE booking=$1", [
    b.id,
  ]);
  const qr = await QRCode.toBuffer("ASPAN DEMO #" + b.id);
  const doc = new PDFDocument();
  res.attachment("Aspan-" + b.id + ".pdf");
  doc.pipe(res);
  doc
    .fillColor("#1655db")
    .fontSize(30)
    .text("Aspan    /    AS" + b.id)
    .moveDown()
    .fillColor("#132342")
    .text(b.origin + "   >   " + b.destination)
    .fontSize(16)
    .text(b.day + "    " + b.departure + "   KZT " + b.total + "   " + b.fare)
    .moveDown();
  for (const p of people) doc.text(p.fullname + "    Seat " + p.seat);
  doc
    .image(qr, { width: 110 })
    .moveDown()
    .text("DEMO ONLY / NOT VALID FOR TRAVEL");
  doc.end();
}
