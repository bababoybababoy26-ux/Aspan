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
  el.textContent = text;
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
    ? `<button onclick="sessionStorage.clear();location.reload()">${user.admin ? "Admin · " : ""}Sign out</button>`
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
<section class=panel><div class=row><b>✈ &nbsp; One way</b><span>Direct flights</span></div>
<form id=search>${airport("origin", "ALA")}<button class=swap type=button onclick="swap()">⇄</button>${airport("destination", "NQZ")}<label>Departure<input name=date type=date required min="${options.today}" value="${date}"></label><label>Passengers<select name=count>${[1, 2, 3, 4, 5, 6].map((i) => `<option value=${i}>${i} adult${i > 1 ? "s" : ""}</option>`).join("")}</select></label><button class=blue>Search flights &nbsp; →</button></form></section>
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
  search();
}
async function search() {
  route = values($("#search"));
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
  $("#results").innerHTML =
    `<div class=row><h2>${route.origin} → ${route.destination} · ${route.date}</h2>${user?.admin ? '<button onclick="edit()">+ Add flight</button>' : ""}<select id=sort onchange="render()"><option>Lowest price</option><option>Earliest</option><option>Shortest</option></select></div><div id=list></div>`;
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
        return `<article><b>${f.name}<p>AS ${f.id}</p></b><strong>${f.time}<p>${f.origin}</p></strong><center>${Math.floor(f.minutes / 60)}h ${f.minutes % 60}m<br>─── ✈ ───</center><strong>${arrival.slice(11, 16)}${arrival.startsWith(f.date) ? "" : " +1"}<p>${f.destination}</p></strong><b>${money(f.price)}<p>${f.free} seats left</p></b><button class=blue onclick="book(${i})" ${f.free < route.count ? "disabled" : ""}>Select</button>${user?.admin ? `<button onclick="edit(${i})">Edit</button><button onclick="removeFlight(${i})">Delete</button>` : ""}</article>`;
      })
      .join("") ||
    "<p>No available flights. Try another date within the next 90 days.</p>";
}
async function book(i) {
  if (!user) return signin(() => book(i));
  const f = flights[i],
    taken = await api("flights/" + f.id + "/seats");
  chosen = [];
  popup(
    f.origin + " → " + f.destination,
    `<p>${f.date} · ${f.time} UTC · ${f.name}</p><form><select name=fare><option value=Basic>Basic · cabin bag</option><option value=Standard>Standard · 23 kg (+8,000 ₸)</option><option value=Premium>Premium · 32 kg (+21,000 ₸)</option></select><b>Select ${route.count} seat(s)</b><div class=seats>${Array.from(
      { length: 60 },
      (_, j) => {
        const seat = 1 + Math.floor(j / 6) + "ABCDEF"[j % 6];
        return `<button type=button ${taken.includes(seat) ? "disabled" : ""}>${seat}</button>`;
      },
    ).join(
      "",
    )}</div><p>Gold · extra legroom +4,000 ₸ &nbsp; Gray · taken</p>${Array.from({ length: +route.count }, (_, j) => `<label>Passenger ${j + 1} <em></em><input required name=p${j} placeholder="First Last · use fictional names" maxlength=50 pattern="[A-Za-z ]+ [A-Za-z ]+"></label>`).join("")}<button class=blue id=pay></button></form>`,
  );
  const form = $("dialog form");
  function update() {
    form
      .querySelectorAll("em")
      .forEach((el, j) => (el.textContent = chosen[j] || ""));
    const total =
      (f.price + options.fares[form.fare.value]) * route.count +
      chosen.filter((s) => parseInt(s) <= 2).length * 4000;
    $("#pay").textContent = "Simulate payment · " + money(total);
    $("#pay").disabled = chosen.length != route.count;
    return total;
  }
  form.onchange = update;
  update();
  form.querySelectorAll(".seats button").forEach(
    (btn) =>
      (btn.onclick = () => {
        const s = btn.textContent;
        if (chosen.includes(s)) chosen = chosen.filter((x) => x !== s);
        else if (chosen.length < route.count) chosen.push(s);
        btn.classList.toggle("selected", chosen.includes(s));
        update();
      }),
  );
  form.onsubmit = async (e) => {
    e.preventDefault();
    await api("bookings", "POST", {
      flight: f.id,
      passengers: chosen.map((seat, j) => ({
        seat,
        fullname: form.elements["p" + j].value.trim(),
      })),
      fare: form.fare.value,
      total: update(),
    });
    modal.close();
    await trips();
    notice("Demo payment successful");
  };
}
async function trips() {
  if (!user) return signin(trips);
  const rows = await api("bookings");
  main.innerHTML = `<section><h2>${user.admin ? "All bookings" : "My trips"}</h2>${user.admin ? "Active sales · " + money(rows.reduce((n, b) => n + (b.active ? b.total : 0), 0)) : ""}${rows.map((b) => `<article><strong>${b.origin} → ${b.destination}<p>AS${b.id} · ${b.name}</p></strong><b>${b.date} · ${b.time}<p>${b.people}</p></b><b>${money(b.total)}<p>${b.fare}</p></b>${b.active ? `<button class=blue onclick="pdf(${b.id})">PDF ticket</button><button onclick="cancelTrip(${b.id})">Cancel</button>` : "Cancelled"}</article>`).join("") || "<p>No bookings yet.</p>"}<button onclick="home()">← Find flights</button></section>`;
}
async function pdf(id) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(await api("bookings/" + id + "/pdf"));
  a.download = "Aspan-" + id + ".pdf";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
async function cancelTrip(id) {
  if (confirm("Cancel this booking?")) {
    await api("bookings/" + id, "DELETE");
    trips();
  }
}
async function removeFlight(i) {
  if (confirm("Delete this flight?")) {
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
