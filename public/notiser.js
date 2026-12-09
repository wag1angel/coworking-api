// Det här är min testsida för notiserna (public/notiser.html).
// 1. Den loggar in via API:t och får en token.
// 2. Den ansluter med socket.io och skickar med token.
// 3. Den visar varje notis som en rad i listan.
const form = document.querySelector("#login");
const statusText = document.querySelector("#status");
const list = document.querySelector("#list");
let socket; // anslutningen, den sätts när man har loggat in

// Det här körs när man klickar på "Logga in och lyssna"
form.addEventListener("submit", async (event) => {
  event.preventDefault(); // ladda inte om sidan

  // 1. Logga in med namnet och lösenordet från formuläret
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

  // 2. Stäng en gammal anslutning och öppna en ny med token.
  //    Servern kollar token i io.use innan anslutningen godkänns.
  socket?.disconnect();
  socket = io({ auth: { token: data.token } });

  socket.on("connect", () => {
    statusText.textContent = `Ansluten som ${data.user.username} (${data.user.role})`;
  });
  socket.on("connect_error", (err) => {
    statusText.textContent = `Kunde inte ansluta: ${err.message}`;
  });

  // 3. Lyssna på de tre händelserna och visa varje notis
  for (const name of ["booking:created", "booking:updated", "booking:deleted"]) {
    socket.on(name, (note) => show(note));
  }
});

// Den här lägger en notis överst i listan, med tiderna i svensk tid
function show(note) {
  const time = (value) => new Date(value).toLocaleString("sv-SE");
  const item = document.createElement("li");
  // textContent och inte innerHTML: texten visas som text och kan aldrig köras som kod (XSS)
  item.textContent = `${time(note.at)} · ${note.message} av ${note.by} · ${time(note.booking.startTime)} till ${time(note.booking.endTime)}`;
  list.prepend(item);
}
