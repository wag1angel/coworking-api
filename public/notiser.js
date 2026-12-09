// Testsida för notiserna. Loggar in via API:t och ansluter sedan med socket.io.
const form = document.querySelector("#login");
const statusText = document.querySelector("#status");
const list = document.querySelector("#list");
let socket;

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const credentials = Object.fromEntries(new FormData(form));
  const res = await fetch("/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(credentials),
  });
  const data = await res.json();
  if (!res.ok) {
    statusText.textContent = data.error;
    return;
  }

  // Stäng en gammal anslutning och öppna en ny med token.
  // Servern kontrollerar token i io.use innan anslutningen godkänns.
  socket?.disconnect();
  socket = io({ auth: { token: data.token } });

  socket.on("connect", () => {
    statusText.textContent = `Ansluten som ${data.user.username} (${data.user.role})`;
  });
  socket.on("connect_error", (err) => {
    statusText.textContent = `Kunde inte ansluta: ${err.message}`;
  });

  for (const name of ["booking:created", "booking:updated", "booking:deleted"]) {
    socket.on(name, (note) => show(note));
  }
});

function show(note) {
  const time = (value) => new Date(value).toLocaleString("sv-SE");
  const item = document.createElement("li");
  // textContent och inte innerHTML: texten visas som text och kan aldrig köras som kod (XSS)
  item.textContent = `${time(note.at)} · ${note.message} av ${note.by} · ${time(note.booking.startTime)} till ${time(note.booking.endTime)}`;
  list.prepend(item);
}
