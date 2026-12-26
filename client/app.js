const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog");
let user = JSON.parse(sessionStorage.user || "null"),
  options,
  flights,
  route,
  chosen,
  timer;
const money = (n) => n.toLocaleString("en-US") + " ₸";
const values = (form) => Object.fromEntries(new FormData(form));
function notice(text) {
  const el = $("aside");
  (modal.open ? modal : document.body).append(el);
  el.hidden = false;
  el.textContent = tr(text);
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4000);
}
async function api(path, method = "GET", data) {
  document.body.classList.add("busy");
  try {
    const r = await fetch("/api/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + (user?.token || ""),
      },
      body: JSON.stringify(data),
    });
    if (!r.ok) {
      if (r.status === 401 && user) {
        sessionStorage.clear();
        user = null;
        nav();
      }
      throw Error((await r.json()).error);
    }
    return r.status === 204
      ? null
      : path.endsWith("/pdf")
        ? r.blob()
        : r.json();
  } finally {
    document.body.classList.remove("busy");
  }
}
window.onunhandledrejection = (e) => notice(e.reason.message);
function nav() {
  $("#account").innerHTML = user
    ? `${user.admin ? '<button onclick="trips(true)">Admin</button>' : ""}<button class=blue onclick="profile()">Profile</button>`
    : '<button class="blue" onclick="signin()">Sign in</button>';
}
function popup(title, html) {
  document.body.append($("aside"));
  $("aside").hidden = true;
  modal.innerHTML = `<button class="close" onclick="modal.close()">×</button><h2>${title}</h2>${html}`;
  modal.showModal();
}
function signin(after = home, register = false) {
  popup(
    register ? "Create account" : "Welcome back",
    `<form><label>Email<input type=email name=email required></label><label>Password<input type=password name=password minlength=8 placeholder="8+ characters" required></label><button class=blue>${register ? "Register" : "Sign in"}</button></form><button id=switch>${register ? "Already registered? Sign in" : "Create an account"}</button>${options.demo ? "<p>Demo admin · admin@aspan.test / Aspan2026</p>" : ""}`,
  );
  $("#switch").onclick = () => signin(after, !register);
  $("dialog form").onsubmit = async (e) => {
    e.preventDefault();
    user = await api(register ? "register" : "login", "POST", values(e.target));
    sessionStorage.user = JSON.stringify(user);
    modal.close();
    nav();
    after();
  };
}
function airport(key, code) {
  return `<label>${key === "origin" ? "From" : "To"}<select name=${key}>${options.airports.map((a) => `<option value="${a.code}" ${a.code === code ? "selected" : ""}>${a.city} · ${a.code}</option>`).join("")}</select></label>`;
}
function home() {
  nav();
  const date = new Date(Date.parse(options.today) + 7 * 86400000)
    .toISOString()
    .slice(0, 10);
  main.innerHTML = `<div class=hero><section><small>ASPAN &nbsp; / &nbsp; FLIGHTS</small><h1>Where to next?</h1>Find your next flight from Kazakhstan and beyond.</section></div>
<section class=panel><div class=row><select id=kind onchange="toggleReturn()"><option value=one>One way</option><option value=round>Round trip</option></select><select id=cabin><option value=Basic>Economy</option><option value=Business>Business</option></select><span>Direct flights</span></div>
<form id=search>${airport("origin", "ALA")}<button class=swap type=button onclick="swap()">⇄</button>${airport("destination", "NQZ")}<label>Departure<input name=date onchange="toggleReturn()" type=date required min="${options.today}" value="${date}"></label><label id=back hidden>Return<input name=back type=date disabled></label><label>Passengers<select name=count>${[1, 2, 3, 4, 5, 6].map((i) => `<option value=${i}>${i} adult${i > 1 ? "s" : ""}</option>`).join("")}</select></label><button class=blue>Search flights &nbsp; →</button></form></section>
<section id=results><h2>Popular destinations</h2><div class=cards>${[
    ["IST", "Istanbul", 109000],
    ["DXB", "Dubai", 87900],
    ["JFK", "New York", 295000],
  ]
    .map(
      ([code, name, price]) =>
        `<button style="background-image:linear-gradient(transparent 30%,#07172bd9),url(${code}.jpg)" onclick="quick('${code}')"><small>${code}</small><strong>${name}</strong>From ${money(price)} <i>↗</i></button>`,
    )
    .join("")}</div></section>`;
  $("#search").onsubmit = (e) => {
    e.preventDefault();
    search();
  };
}
function swap() {
  const f = $("#search").elements;
  [f.origin.value, f.destination.value] = [f.destination.value, f.origin.value];
}
function quick(code) {
  $("#search").elements.origin.value = "ALA";
  $("#search").elements.destination.value = code;
  $("#search").requestSubmit();
}
async function search() {
  itinerary = [];
  outbound = null;
  route = values($("#search"));
  route.cabin = $("#cabin").value;
  await results();
}
async function results() {
  if (route.origin === route.destination)
    return notice("Choose different cities");
  flights = await api(
    "flights?from=" +
      route.origin +
      "&to=" +
      route.destination +
      "&date=" +
      route.date,
  );
  if (outbound)
    flights = flights.filter(
      (f) =>
        Date.parse(f.date + "T" + f.time + "Z") >
        Date.parse(outbound.date + "T" + outbound.time + "Z") +
          outbound.minutes * 60000,
    );
  $("#results").innerHTML =
    `${outbound ? '<button onclick="search()">← Change outbound</button> <b>' + tr("Return") + "</b>" : ""}<div class=row><h2>${route.origin} → ${route.destination} · ${route.date}</h2>${user?.admin ? '<button onclick="edit()">+ Add flight</button>' : ""}<select id=sort onchange="render()"><option>Lowest price</option><option>Earliest</option><option>Shortest</option></select></div><div id=list></div>`;
  render();
  $("#results").scrollIntoView({ behavior: "smooth" });
}
function render() {
  const key = ["price", "time", "minutes"][$("#sort").selectedIndex];
  flights.sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0));
  $("#list").innerHTML =
    flights
      .map((f, i) => {
        const arrival = new Date(
          Date.parse(f.date + "T" + f.time + "Z") + 60000 * f.minutes,
        ).toISOString();
        return `<article><b><img width="118" height="47" alt="${f.name}" src="${["", "KC", "FS", "DV"][f.airline]}.png"><p>AS ${f.id}</p></b><strong>${f.time}<p>${f.origin}</p></strong><center>${Math.floor(f.minutes / 60)}h ${f.minutes % 60}m<br>─── ✈ ───</center><strong>${arrival.slice(11, 16)}${arrival.startsWith(f.date) ? "" : " +1"}<p>${f.destination}</p></strong><b>${money(f.price + options.fares[route.cabin])}<p>${f.free} seats left</p></b><button class=blue onclick="book(${i})" ${f.free < route.count ? "disabled" : ""}>Select</button>${user?.admin ? `<button onclick="edit(${i})">Edit</button><button onclick="removeFlight(${i})">Delete</button>` : ""}</article>`;
      })
      .join("") ||
    "<p>No available flights. Try another date within the next 90 days.</p>";
}
async function trips(all = false) {
  if (!user) return signin(trips);
  adminView = all && user.admin;
  const rows = await api(adminView ? "bookings?all=1" : "bookings");
  main.innerHTML = `<section><h2>${adminView ? "All bookings" : "My trips"}</h2>${adminView ? dashboard(rows) : ""}${rows.map((b) => `<article><strong>${b.origin} → ${b.destination}<p>AS${b.id} · ${b.name}</p></strong><b>${b.day} · ${b.time}<p>${b.people}</p></b><b>${money(b.total)}<p>${b.fare}</p></b>${b.active ? `<button class=blue onclick="pdf(${b.id})">PDF ticket</button><button onclick="cancelTrip(${b.id})">Cancel</button>` : "Cancelled"}</article>`).join("") || "<p>No bookings yet.</p>"}<button onclick="home()">← Find flights</button></section>`;
}
async function pdf(id) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await api("bookings/" + id + "/pdf"));
  a.download = "Aspan-" + id + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function cancelTrip(id) {
  if (confirm(tr("Cancel this booking?"))) {
    await api("bookings/" + id, "DELETE");
    trips(adminView);
  }
}
async function removeFlight(i) {
  if (confirm(tr("Delete this flight?"))) {
    await api("flights/" + flights[i].id, "DELETE");
    search();
  }
}
function edit(i) {
  const f = flights[i] || {
    ...route,
    time: "11:00",
    price: 25000,
    minutes: 105,
    airline: 1,
  };
  popup(
    "Flight details",
    `<form>${airport("origin", f.origin)}${airport("destination", f.destination)}<select name=airline>${options.airlines.map((a) => `<option value=${a.id} ${a.id === f.airline ? "selected" : ""}>${a.name}</option>`).join("")}</select>${["date", "time", "minutes", "price"].map((k) => `<label>${k}<input name=${k} type=${["minutes", "price"].includes(k) ? "number" : k} required value="${f[k]}"></label>`).join("")}<button class=blue>Save flight</button></form>`,
  );
  $("dialog form").onsubmit = async (e) => {
    e.preventDefault();
    const data = values(e.target);
    for (const key of ["airline", "price", "minutes"]) data[key] = +data[key];
    await api(
      "flights" + (f.id ? "/" + f.id : ""),
      f.id ? "PUT" : "POST",
      data,
    );
    modal.close();
    search();
  };
}
api("options").then((o) => {
  options = o;
  home();
});
