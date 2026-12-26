import assert from "node:assert/strict";
async function request(method, path, body, token, status) {
  const r = await fetch("http://127.0.0.1:3000/api/" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
    },
    body: JSON.stringify(body),
  });
  const data = r.status === 204 ? null : await r.json();
  if (status) assert.equal(r.status, status, JSON.stringify(data));
  return { status: r.status, ...data };
}
const opts = await request("GET", "options", undefined, null, 200);
assert(opts.demo);
const date = new Date(Date.parse(opts.today) + 86400000)
  .toISOString()
  .slice(0, 10);
const credentials = {
  email: Date.now() + "@example.org",
  password: "example123",
};
const { token } = await request("POST", "register", credentials, null, 201);
await request("POST", "register", credentials, null, 409);
await request(
  "POST",
  "login",
  { ...credentials, password: "incorrect" },
  null,
  401,
);
await request("GET", "bookings", undefined, null, 401);
const a = (
  await request(
    "POST",
    "login",
    { email: "admin@aspan.test", password: "Aspan2026" },
    null,
    200,
  )
).token;
const f = {
  origin: "ALA",
  destination: "NQZ",
  date,
  time: "11:23",
  minutes: 100,
  price: 10000,
  airline: 1,
};
await request("POST", "flights", f, token, 403);
await request("POST", "flights", { ...f, price: -1 }, a, 400);
const { id } = await request("POST", "flights", f, a, 201);
await request("PUT", "flights/" + id, { ...f, price: 13000 }, a, 200);
await request("DELETE", "flights/" + id, undefined, a, 204);
await request("GET", "flights/" + id + "/seats", undefined, null, 404);
const flight = (
  await request(
    "GET",
    "flights?from=ALA&to=NQZ&date=" + date,
    undefined,
    null,
    200,
  )
)[0];
const buy = () =>
  request(
    "POST",
    "bookings",
    {
      flight: flight.id,
      passengers: [{ fullname: "Demo Person", seat: "9C" }],
      total: flight.price,
      fare: "Basic",
    },
    token,
  );
const responses = await Promise.all([buy(), buy()]);
assert.deepEqual(responses.map((x) => x.status).sort(), [201, 409]);
await request(
  "DELETE",
  "bookings/" + responses.find((x) => x.id).id,
  undefined,
  token,
  204,
);
assert(
  !Object.values(
    await request(
      "GET",
      "flights/" + flight.id + "/seats",
      undefined,
      null,
      200,
    ),
  ).includes("9C"),
);
console.log(
  "PASS: access, validations, CRUD, simultaneous booking and release",
);
const next = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10);
const back = (
  await request(
    "GET",
    "flights?from=NQZ&to=ALA&date=" + next,
    undefined,
    null,
    200,
  )
)[0];
function part(f, seat) {
  return {
    flight: f.id,
    passengers: [{ seat, fullname: "Demo Person" }],
    fare: "Business",
    total: f.price + 45000,
  };
}
const occupied = await request(
  "POST",
  "bookings",
  part(back, "9D"),
  token,
  201,
);
const legs = [part(flight, "9E"), part(back, "9D")];
await request("POST", "bookings", { legs }, token, 409);
const free = await request(
  "GET",
  "flights/" + flight.id + "/seats",
  undefined,
  null,
  200,
);
assert(!Object.values(free).includes("9E"));
await request("DELETE", "bookings/" + occupied.id, undefined, token, 204);
const purchase = await request("POST", "bookings", { legs }, token, 201);
assert.equal(purchase.tickets.length, 2);
for (const b of purchase.tickets)
  await request("DELETE", "bookings/" + b.id, undefined, token, 204);
console.log("PASS: round trip, rollback and independent cancellations");
