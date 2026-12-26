let itinerary = [],
  outbound = null,
  adminView = false;
function toggleReturn() {
  const f = $("#search").elements,
    round = $("#kind").value === "round";
  $("#back").hidden = !round;
  f.back.disabled = !round;
  f.back.required = round;
  f.back.min = f.date.value;
  if (f.back.value <= f.date.value && f.date.value)
    f.back.value = new Date(Date.parse(f.date.value) + 7 * 86400000)
      .toISOString()
      .slice(0, 10);
}
async function book(i) {
  if (!user) return signin(() => book(i));
  const f = flights[i];
  if (route.back && !outbound) {
    outbound = f;
    route = {
      ...route,
      origin: f.destination,
      destination: f.origin,
      date: route.back,
    };
    return results();
  }
  itinerary = (outbound ? [outbound, f] : [f]).map((flight) => ({
    flight,
    fare: route.cabin,
    seats: [],
  }));
  await seats(0);
}
async function seats(index) {
  const leg = itinerary[index],
    f = leg.flight;
  const occupied = await api("flights/" + f.id + "/seats");
  leg.seats = leg.seats.filter((s) => !occupied.includes(s));
  popup(
    f.origin + " → " + f.destination,
    `<p>${index + 1} / ${itinerary.length} · ${f.date} · ${f.time} UTC · ${f.name}</p>
<select id=fare>${Object.entries(options.fares)
      .filter(([k]) => (k === "Business") === (route.cabin === "Business"))
      .map(
        ([k, v]) =>
          `<option value="${k}" ${k === leg.fare ? "selected" : ""}>${tr(k)} · ${[5, 23, 32, 40][Object.keys(options.fares).indexOf(k)]} kg · ${money(f.price + v)}</option>`,
      )
      .join("")}</select>
<div class=plane><small>✈ &nbsp; ASPAN</small><div class=seats>${Array.from(
      { length: 60 },
      (_, j) => {
        const seat = 1 + Math.floor(j / 6) + "ABCDEF"[j % 6];
        return `<button class="${leg.seats.includes(seat) ? "selected" : ""}" ${occupied.includes(seat) ? "disabled" : ""}>${seat}</button>`;
      },
    ).join("")}</div></div>
<p>Gold · extra legroom +4,000 ₸</p><p>Gray · taken</p><button id=next class=blue></button>`,
  );
  function update() {
    leg.fare = $("#fare").value;
    $("#next").disabled = leg.seats.length !== +route.count;
    leg.total =
      (f.price + options.fares[leg.fare]) * route.count +
      4000 * leg.seats.filter((s) => parseInt(s) <= 2).length;
    $("#next").textContent =
      leg.seats.length + " / " + route.count + " · " + money(leg.total) + " →";
  }
  $("#fare").onchange = update;
  modal.querySelectorAll(".seats button").forEach(
    (b) =>
      (b.onclick = () => {
        const s = b.textContent;
        if (leg.seats.includes(s)) leg.seats = leg.seats.filter((x) => x !== s);
        else if (leg.seats.length < route.count) leg.seats.push(s);
        b.classList.toggle("selected", leg.seats.includes(s));
        update();
      }),
  );
  $("#next").onclick = () =>
    index + 1 < itinerary.length ? seats(index + 1) : checkout();
  update();
}
function checkout() {
  const total = itinerary.reduce((n, l) => n + l.total, 0);
  popup(
    tr("Checkout"),
    `<form>${itinerary.map(({ flight: f, total, fare }, i) => `<div><b>${f.origin} → ${f.destination} · ${money(total)}</b><button type=button onclick="seats(${i})">Edit</button><p>${f.date} · ${f.time} UTC · ${tr(fare)}</p></div>`).join("")}
${Array.from({ length: +route.count }, (_, j) => `<label>${tr("Passenger")} ${j + 1} · ${itinerary.map((l) => l.seats[j]).join(" / ")}<input name=p${j} required maxlength=50 pattern="[A-Za-z ]+ [A-Za-z ]+" placeholder="Alex Demo"></label>`).join("")}
<p>Use fictional names in Latin letters</p>
<div class=card>Aspan &nbsp; / &nbsp; DEMO<br><strong>•••• &nbsp; •••• &nbsp; •••• &nbsp; 4242</strong><br><small>TEST CARD &nbsp; / &nbsp; 12/30</small></div>
<p>No money will be charged</p><button class=blue id=pay>${tr("Simulate payment")} · ${money(total)}</button></form>`,
  );
  $("dialog form").onsubmit = async (e) => {
    e.preventDefault();
    const form = e.target;
    const legs = itinerary.map((l) => ({
      flight: l.flight.id,
      total: l.total,
      fare: l.fare,
      passengers: l.seats.map((seat, j) => ({
        seat,
        fullname: form.elements["p" + j].value.trim(),
      })),
    }));
    $("#pay").disabled = true;
    try {
      await api("bookings", "POST", { legs });
      modal.close();
      await trips();
      notice("Demo payment successful");
    } finally {
      if ($("#pay")) $("#pay").disabled = false;
    }
  };
}
async function profile() {
  const u = await api("profile");
  main.innerHTML = `<section class=profile><h2>Profile</h2><p id=email></p><form><label>Display name<input name=name maxlength=60></label><label>Current password<input type=password name=current></label><label>New password (optional)<input name=password type=password minlength=8></label><button class=blue>Save</button></form><button onclick="trips()">My trips</button><button onclick="sessionStorage.clear();location.reload()">Sign out</button></section>`;
  $("#email").textContent = u.email;
  $("input[name=name]").value = u.name;
  $(".profile form").onsubmit = async (e) => {
    e.preventDefault();
    await api("profile", "PUT", values(e.target));
    await profile();
    notice("Saved");
  };
}
function dashboard(rows) {
  const active = rows.filter((r) => r.active);
  return `<div class=stats>${[
    ["Revenue", money(active.reduce((n, r) => n + r.total, 0))],
    ["Active", active.length],
    ["Cancelled", rows.length - active.length],
  ]
    .map(([k, v]) => `<div><p>${k}</p><strong>${v}</strong></div>`)
    .join(
      "",
    )}</div><article>${options.airlines.map((a) => `<b>${a.name}<p>${money(active.filter((b) => b.name === a.name).reduce((n, b) => n + b.total, 0))}</p></b>`).join("")}<button class=blue onclick="home();search()">Manage flights</button></article>`;
}
function help() {
  popup(
    tr("Help"),
    "<p>Search within 90 days. Select one seat per passenger on each flight.</p><p>Open My trips to download or cancel each ticket separately.</p>",
  );
}
