import { query, transaction } from "./db/index.js";
import { check } from "./auth.js";
import PDFDocument from "pdfkit";
import QRCode from "qrcode";
export const fares = {
  Basic: 0,
  Standard: 8000,
  Premium: 21000,
  Business: 45000,
};
export async function purchase(req, res) {
  const legs = req.body.legs ?? [req.body];
  check(
    Array.isArray(legs) &&
      [1, 2].includes(legs.length) &&
      legs.every((l) => l && Number.isInteger(l.flight)),
  );
  const result = await transaction(async (db) => {
    const ids = legs.map((l) => l.flight);
    const locked = (
      await db.query(
        "SELECT id,origin,destination,day+departure AS start,day+departure+minutes*interval '1 minute' AS finish FROM flights WHERE id=ANY($1::int[]) ORDER BY id FOR UPDATE",
        [ids],
      )
    ).rows;
    if (legs.length === 2) {
      const [a, b] = ids.map((id) => locked.find((f) => f.id === id));
      check(
        a &&
          b &&
          a.origin === b.destination &&
          a.destination === b.origin &&
          a.finish < b.start &&
          legs[0].passengers?.length === legs[1].passengers?.length,
        400,
        "Invalid return flight",
      );
    }
    const tickets = [];
    for (const leg of legs) tickets.push(await reserve(db, leg, req.user.id));
    return tickets;
  });
  res.status(201).json(result.length === 1 ? result[0] : { tickets: result });
}
async function reserve(db, leg, owner) {
  const { flight, passengers, fare } = leg;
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
  check(total === leg.total, 409, "Price changed. Search again.");
  const [b] = (
    await db.query(
      "INSERT INTO bookings(owner_id,flight,fare,total) VALUES($1,$2,$3,$4) RETURNING id,total",
      [owner, flight, fare, total],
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
    [req.user.id, req.user.admin && req.query.all === "1"],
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
  const doc = new PDFDocument({ size: [680, 300], margin: 0 });
  res.attachment("Aspan-" + b.id + ".pdf");
  doc.pipe(res);
  for (const [i, p] of people.entries()) {
    if (i) doc.addPage();
    const label = (text, x, y, size = 12, color = "#132747") =>
      doc
        .fillColor(color)
        .fontSize(size)
        .text(text, x, y, { lineBreak: false });
    doc.rect(0, 0, 680, 60).fill("#1459de");
    label("Aspan", 28, 16, 25, "white");
    label("BOARDING PASS    /    DEMO", 427, 23, 13, "white");
    label(b.origin + "   >   " + b.destination, 28, 84, 34);
    label(
      "AS " +
        b.flight +
        "     /     " +
        b.day +
        "     /     " +
        b.departure.slice(0, 5) +
        " UTC",
      28,
      136,
      15,
    );
    label(p.fullname, 28, 171, 13);
    label(b.fare + "     /     Booking #" + b.id, 28, 207);
    label("SEAT", 469, 99);
    label(p.seat, 468, 122, 25);
    doc.image(
      await QRCode.toBuffer("ASPAN DEMO #" + b.id + " / " + p.seat),
      535,
      85,
      { width: 120 },
    );
    doc.moveTo(28, 238).lineTo(650, 238).strokeColor("#c5d4ed").stroke();
    label(
      "STUDENT DEMO     /     NOT VALID FOR TRAVEL",
      28,
      258,
      11,
      "#1459de",
    );
  }
  doc.end();
}
