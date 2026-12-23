/* QR Hotel Connect — Live Preview (sample data only).
   Uses the real Guest Web App UI and Reception Desktop App UI from QRHCV2.
   The laptop (reception) holds the state. A phone that scans the QR joins it over PeerJS:
   the phone sends actions, the laptop applies them and broadcasts the new state back. */

const HOTEL = "Demo Grand Hotel";
const GUEST = "Aarav Sharma";
const ROOM = "204";
const VACANT_ROOMS = ["201", "202", "203"];

const MENU = [
  { name: "Masala Chai", price: 60, img: "chai", desc: "Freshly brewed spiced milk tea served hot." },
  { name: "Veg Sandwich", price: 180, img: "sandwich", desc: "Grilled club sandwich with mint chutney." },
  { name: "Paneer Butter Masala", price: 320, img: "paneer", desc: "Cottage cheese in rich tomato-butter gravy." },
  { name: "Butter Naan", price: 70, img: "naan", desc: "Soft tandoor flatbread brushed with butter." },
  { name: "Gulab Jamun", price: 120, img: "jamun", desc: "Warm milk dumplings soaked in cardamom syrup." }
];

const SERVICES = [
  { value: "housekeeping", label: "Housekeeping", hint: "Cleaning, towels, amenities", color: "#3478f6", icon: "sparkles" },
  { value: "laundry", label: "Laundry", hint: "Wash, dry, or press", color: "#5ac8fa", icon: "shirt" },
  { value: "maintenance", label: "Maintenance", hint: "Something isn't working", color: "#8e8e93", icon: "wrench" },
  { value: "other", label: "Something else", hint: "Anything not listed above", color: "#af52de", icon: "chat" }
];

const REQ_LABELS = { open: "Open", in_progress: "In progress", done: "Done", cancelled: "Cancelled" };
const REQ_TONE = { open: "warning", in_progress: "info", done: "success", cancelled: "neutral" };
const FOOD_LABELS = { new: "Received", preparing: "Preparing", delivered: "Delivered", cancelled: "Cancelled" };
const FOOD_TONE = { new: "warning", preparing: "info", delivered: "success", cancelled: "neutral" };

/* Real Reception Sidebar groups from frontend/src/app/Sidebar.tsx */
const NAV_GROUPS = [
  {
    label: "Front desk",
    entries: [
      ["dashboard", "Dashboard", "dashboard"],
      ["rooms", "Rooms", "rooms"],
      ["stays", "Guest Stays", "stays"],
      ["messages", "Messages", "messages"]
    ]
  },
  {
    label: "Activity",
    entries: [
      ["history", "Call History", "history"],
      ["service-requests", "Service Requests", "service-requests"],
      ["food-orders", "Food Orders", "dining"],
      ["recordings", "Recordings", "recordings"],
      ["notifications", "Notifications", "notifications"]
    ]
  },
  {
    label: "Help",
    entries: [["support", "Support", "support"]]
  }
];
const ALL_NAV = NAV_GROUPS.flatMap(g => g.entries);

/* Hand-authored SVG icons matching NavIcon.tsx (reception) & icons.tsx (guest) */
const ICON = {
  dashboard: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.5"/><rect x="13" y="3.5" width="7.5" height="4.5" rx="1.5"/><rect x="13" y="10.5" width="7.5" height="10" rx="1.5"/><rect x="3.5" y="13.5" width="7.5" height="7" rx="1.5"/>',
  rooms: '<path d="M3.5 20.5V9.5L12 4l8.5 5.5v11"/><path d="M9.5 20.5v-6h5v6"/>',
  stays: '<path d="M3 18.5V8"/><path d="M3 14h18v4.5"/><path d="M21 14v-2.5a3 3 0 0 0-3-3h-7v5.5"/><circle cx="7" cy="11" r="1.8"/>',
  messages: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  history: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  "service-requests": '<path d="M5 4.5h11a2 2 0 0 1 2 2V16l-4 4H7a2 2 0 0 1-2-2V4.5Z"/><path d="M8.5 9h6M8.5 12.5h4"/>',
  dining: '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-1.7 0-3 2.2-3 5v4h3v9M17 3v18"/>',
  recordings: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0"/><path d="M12 17v3.5M9 20.5h6"/>',
  notifications: '<path d="M6 10a6 6 0 0 1 12 0c0 4 1.5 5.5 1.5 5.5h-15S6 14 6 10Z"/><path d="M10 18.5a2 2 0 0 0 4 0"/>',
  support: '<circle cx="12" cy="12" r="8.5"/><path d="M9.3 9.3a2.7 2.7 0 0 1 5.2 1c0 1.5-2.2 1.8-2.5 3.2"/><path d="M12 17.2h.01"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M6.5 14h.01M17 14h.01M9.5 14h5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 3.5v2M12 18.5v2M20.5 12h-2M5.5 12h-2M17.7 6.3l-1.4 1.4M7.7 16.3l-1.4 1.4M17.7 17.7l-1.4-1.4M7.7 7.7 6.3 6.3"/>',
  qr: '<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="14" y="3.5" width="6.5" height="6.5" rx="1.2"/><rect x="3.5" y="14" width="6.5" height="6.5" rx="1.2"/><path d="M14 14h2.5v2.5H14zM18 18h2.5v2.5H18zM14 18.5h1.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
  phone: '<path d="M21.5 16.9v2.6a2 2 0 0 1-2.2 2 19.5 19.5 0 0 1-8.5-3 19.2 19.2 0 0 1-5.9-5.9 19.5 19.5 0 0 1-3-8.6 2 2 0 0 1 2-2.2h2.6a2 2 0 0 1 2 1.7c.13.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.1L9.7 9.7a16 16 0 0 0 6 6l1.3-1.05a2 2 0 0 1 2.1-.45c.9.34 1.84.57 2.8.7a2 2 0 0 1 1.7 2z"/>',
  smartphone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/>',
  building: '<path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18"/><path d="M2 22h20"/><path d="M10 6h1M13 6h1M10 10h1M13 10h1M10 14h1M13 14h1"/><path d="M10 22v-4h4v4"/>',
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
  menu: '<path d="M4 2v7a3 3 0 0 0 3 3h0a3 3 0 0 0 3-3V2M7 2v20"/><path d="M20 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2zm0 0v7"/>',
  chat: '<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 9 9 0 0 1-3.3-.6L3 21l1.7-5a8.2 8.2 0 0 1-.7-3.4 8.4 8.4 0 0 1 8.5-8.1 8.4 8.4 0 0 1 8.5 7.5z"/>',
  requests: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/>',
  sparkles: '<path d="M11 3 12.6 7.4 17 9l-4.4 1.6L11 15l-1.6-4.4L5 9l4.4-1.6z"/><path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/>',
  shirt: '<path d="M15 2a3 3 0 0 1-6 0L4 4.5 2 8l3.5 2L6 22h12l.5-12L22 8l-2-3.5z"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0 5 5l-9.4 9.4a2.1 2.1 0 0 1-3-3z"/><path d="M14.7 6.3 17.5 3.5a4 4 0 0 1 3 7"/>',
  check: '<path d="m20 6-11 11-5-5"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  send: '<path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4 20-7z"/>',
  mic: '<path d="M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4M8 22h8"/>',
  micoff: '<path d="M2 2l20 20"/><path d="M9 9v2a3 3 0 0 0 4.5 2.6"/><path d="M15 10.5V5a3 3 0 0 0-5.7-1.3"/><path d="M19 10v1a7 7 0 0 1-1 3.6M5 10v1a7 7 0 0 0 10.3 6.2"/><path d="M12 18v4M8 22h8"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>'
};

const icon = (name, size = 18, sw = 1.9) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name] || ""}</svg>`;

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const btn = (act, label, cls = "", arg = "", extra = "") =>
  `<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}" ${extra}>${label}</button>`;
const timeNow = () => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const dateLabel = (offsetDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
};
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
};
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");

/* ---------- State ---------- */
const session = new URLSearchParams(location.search).get("s");
const isPhone = !!session;
if (isPhone) document.body.classList.add("is-phone");

const fresh = () => ({
  out: false,
  call: null, // { from: "guest"|"desk", state: "ringing"|"active", since?: number, code: string }
  whatsapp: "",
  chat: [], // { from: "guest"|"desk", text, at }
  unreadG: 0,
  unreadD: 0,
  req: [], // { id, category, note, status: "open"|"in_progress"|"done"|"cancelled", at }
  orders: [], // { code, status: "new"|"preparing"|"delivered"|"cancelled", total, items: [{name,qty,price}], note, at }
  history: [], // { code, outcome: "Answered"|"Missed"|"Cancelled", duration, at, recorded }
  notifs: [], // { kind, title, detail, at, unread, page }
  nextReqId: 101,
  nextOrderId: 501,
  nextCallId: 1001
});

const hydrate = raw => {
  const base = fresh();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    chat: Array.isArray(raw.chat) ? raw.chat : [],
    req: Array.isArray(raw.req) ? raw.req : [],
    orders: Array.isArray(raw.orders) ? raw.orders : [],
    history: Array.isArray(raw.history) ? raw.history : [],
    notifs: Array.isArray(raw.notifs) ? raw.notifs : []
  };
};

let S = fresh();
let ui = {
  tab: "home",
  cart: {},
  menuView: "menu", // "menu" | "checkout" | "orders"
  orderNote: "",
  sheetCat: null,
  reqNote: "",
  waOpen: false,
  waInput: "",
  dg: "",
  dd: "",
  muted: false
};
let page = "dashboard";
let srView = "board"; // "board" | "list"
let deskMuted = false;
let deskAvail = true;
let theme = "dark";
let modal = null; // null | "settings" | "shortcuts"
let roomFilter = "all";
let roomSearch = "";
let stayFilter = "active";
let started = false;
let localPhone = false;
let guests = [];
let peer = null;
let host = null;
let link = "connecting";
let ended = false;
let saved = null;

try { saved = JSON.parse(sessionStorage.getItem("qrc-preview-v2")); } catch (e) {}
try { theme = localStorage.getItem("qrc-preview-theme") === "light" ? "light" : "dark"; } catch (e) {}
document.documentElement.dataset.theme = theme;

if (!isPhone && saved) {
  S = hydrate(saved.S);
  started = !!saved.started;
}
const newId = () => "eazenet-qrc-" + Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, "0")).join("");
let hostId = (!isPhone && saved?.id) || newId();

const elapsed = () => S.call?.since ? Math.max(0, Math.floor((Date.now() - S.call.since) / 1000)) : 0;
const clock = () => Math.floor(elapsed() / 60) + ":" + String(elapsed() % 60).padStart(2, "0");
const cartCount = () => Object.values(ui.cart).reduce((a, b) => a + b, 0);
const cartTotal = () => Object.entries(ui.cart).reduce((t, [i, q]) => t + (MENU[i]?.price || 0) * q, 0);

function pushNotif(kind, title, detail, targetPage) {
  S.notifs.unshift({ kind, title, detail, at: timeNow(), unread: page !== targetPage, page: targetPage });
  if (S.notifs.length > 40) S.notifs.length = 40;
}

function endCall(reason) {
  if (!S.call) return;
  const c = S.call;
  const answered = c.state === "active";
  const dur = answered ? clock() : "—";
  const outcome = answered ? "Answered" : reason === "cancel" ? "Cancelled" : "Missed";
  S.history.unshift({
    code: c.code || "CALL-" + S.nextCallId++,
    outcome,
    duration: dur,
    at: timeNow(),
    recorded: answered
  });
  if (!answered && c.from === "guest") {
    pushNotif("missed", `Missed call · Room ${ROOM}`, GUEST, "history");
  }
  S.call = null;
  ui.muted = false;
  deskMuted = false;
}

/* ---------- Shared State Actions (Reception owns S) ---------- */
const ACT = {
  call() {
    if (S.call || S.out) return;
    const code = "CALL-" + S.nextCallId++;
    S.call = { from: "guest", state: "ringing", code };
    pushNotif("call", `Incoming call · Room ${ROOM}`, `${GUEST} is calling reception`, "dashboard");
    notify(`Incoming call · Room ${ROOM}`);
  },
  deskcall() {
    if (S.call || S.out) return;
    const code = "CALL-" + S.nextCallId++;
    S.call = { from: "desk", state: "ringing", code };
    toast(`Calling Room ${ROOM}…`);
  },
  answer() {
    if (!S.call) return;
    S.call.state = "active";
    S.call.since = Date.now();
  },
  hangup() {
    endCall("hangup");
  },
  whatsapp(num) {
    const clean = String(num || "").trim().slice(0, 24);
    if (!clean || S.out) return;
    S.whatsapp = clean;
    pushNotif("message", `WhatsApp saved · Room ${ROOM}`, clean, "stays");
    notify(`WhatsApp added · Room ${ROOM}`);
  },
  request(payload) {
    if (S.out) return;
    const category = typeof payload === "string" ? payload : payload?.category;
    const note = typeof payload === "object" ? String(payload?.note || "").trim().slice(0, 300) : "";
    const svc = SERVICES.find(s => s.value === category || s.label === category);
    if (!svc) return;
    S.req.unshift({
      id: S.nextReqId++,
      category: svc.value,
      note,
      status: "open",
      at: timeNow()
    });
    pushNotif("request", `New ${svc.label.toLowerCase()} request · Room ${ROOM}`, note || GUEST, "service-requests");
    notify(`New request · ${svc.label}`);
  },
  reqnext(arg) {
    const [idStr, next] = String(arg).split(":");
    const item = S.req.find(r => String(r.id) === idStr);
    if (!item) return;
    if (next && REQ_LABELS[next]) item.status = next;
  },
  reqcancel(idStr) {
    const item = S.req.find(r => String(r.id) === String(idStr));
    if (item && item.status === "open") item.status = "cancelled";
  },
  order(payload) {
    if (S.out || !payload) return;
    const cart = payload.cart || payload;
    const note = String(payload.note || "").trim().slice(0, 300);
    const lines = Object.entries(cart)
      .filter(([i, q]) => MENU[i] && Number.isInteger(q) && q > 0 && q < 21)
      .map(([i, q]) => ({ name: MENU[i].name, qty: q, price: MENU[i].price }));
    if (!lines.length) return;
    const total = lines.reduce((t, l) => t + l.qty * l.price, 0);
    const code = "ORD-" + S.nextOrderId++;
    S.orders.unshift({ code, status: "new", total, items: lines, note, at: timeNow() });
    pushNotif("food", `New food order · Room ${ROOM}`, `${code} · ${money(total)}`, "food-orders");
    notify(`New food order · Room ${ROOM}`);
  },
  foodnext(arg) {
    const [code, next] = String(arg).split(":");
    const ord = S.orders.find(o => o.code === code);
    if (ord && FOOD_LABELS[next]) ord.status = next;
  },
  ordercancel(code) {
    const ord = S.orders.find(o => o.code === String(code));
    if (ord && ord.status === "new") ord.status = "cancelled";
  },
  chat(m) {
    const text = String(m?.text || "").trim().slice(0, 500);
    const from = m?.from === "desk" ? "desk" : "guest";
    if (!text || S.out) return;
    S.chat.push({ from, text, at: timeNow() });
    if (from === "guest") {
      if (page !== "messages") S.unreadD++;
      pushNotif("message", `New message · Room ${ROOM}`, text, "messages");
      notify(`New message · Room ${ROOM}`);
    } else {
      S.unreadG++;
    }
  },
  readG() { S.unreadG = 0; },
  checkout() {
    endCall("hangup");
    S.out = true;
    pushNotif("message", `Room ${ROOM} checked out`, `${GUEST}'s access has ended.`, "stays");
    toast(`Room ${ROOM} checked out`);
  }
};

const GUEST_ACTS = ["call", "answer", "hangup", "whatsapp", "request", "reqcancel", "order", "ordercancel", "chat", "readG"];

function apply(act, arg) {
  if (!ACT[act]) return;
  ACT[act](arg);
  sync();
  render();
}

function send(act, arg) {
  if (isPhone) {
    if (host?.open) host.send({ act, arg });
    else toast("Not connected to reception");
  } else {
    apply(act, arg);
  }
}

function snapshot() {
  return { S, elapsed: S.call?.state === "active" && S.call.since ? Date.now() - S.call.since : 0 };
}

function sync() {
  if (isPhone) return;
  guests.forEach(c => c.open && c.send(snapshot()));
  try { sessionStorage.setItem("qrc-preview-v2", JSON.stringify({ S, started, id: hostId })); } catch (e) {}
}

/* ---------- PeerJS QR pairing ---------- */
function startHost() {
  if (!window.Peer) { link = "failed"; render(); return; }
  const p = peer = new Peer(hostId, window.PEER_OPTS || {});
  p.on("open", () => { if (peer === p) { link = "ready"; render(); } });
  p.on("connection", c => {
    c.on("open", () => {
      if (peer !== p) return;
      guests.push(c);
      started = true;
      localPhone = false;
      c.send(snapshot());
      sync();
      toast("Guest phone connected");
      render();
    });
    c.on("data", d => {
      if (peer !== p || !guests.includes(c) || !d || !GUEST_ACTS.includes(d.act)) return;
      apply(d.act, d.act === "chat" ? { from: "guest", text: d.arg?.text } : d.arg);
    });
    c.on("close", () => { if (peer === p) { guests = guests.filter(g => g !== c); render(); } });
  });
  p.on("disconnected", () => setTimeout(() => peer === p && !p.destroyed && p.reconnect(), 2000));
  p.on("error", e => {
    if (peer !== p) return;
    if (e.type === "unavailable-id") setTimeout(() => location.reload(), 3000);
    else if (!guests.length && link !== "ready") { link = "failed"; render(); }
  });
}

function restart() {
  const old = peer;
  guests.forEach(c => c.open && c.send({ ended: true }));
  guests = [];
  peer = null;
  link = "connecting";
  setTimeout(() => old?.destroy(), 500);
  S = fresh();
  ui = { tab: "home", cart: {}, menuView: "menu", orderNote: "", sheetCat: null, reqNote: "", waOpen: false, waInput: "", dg: "", dd: "", muted: false };
  page = "dashboard";
  modal = null;
  started = false;
  localPhone = false;
  hostId = newId();
  startHost();
  sync();
}

let retry = null;
function again() { if (ended) return; link = "connecting"; render(); clearTimeout(retry); retry = setTimeout(join, 3000); }
function join() {
  if (ended) return;
  if (!window.Peer) { link = "failed"; render(); return; }
  peer?.destroy();
  const p = peer = new Peer(window.PEER_OPTS || {});
  p.on("open", () => {
    const c = host = p.connect(session, { reliable: true });
    c.on("open", () => { link = "ready"; render(); });
    c.on("data", d => {
      if (d.ended) { ended = true; clearTimeout(retry); setTimeout(() => p.destroy(), 0); render(); return; }
      S = hydrate(d.S);
      if (S.call?.state === "active") S.call.since = Date.now() - (d.elapsed || 0);
      render();
    });
    c.on("close", () => { if (peer === p) again(); });
  });
  p.on("error", () => { if (peer === p) again(); });
}

/* ---------- Toast + notification chime ---------- */
let toastTimer, audio;
function toast(t) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = t;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}
function notify(t) {
  if (isPhone) return;
  toast(t);
  if (!audio || !deskAvail) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.06, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.35);
    o.connect(g).connect(audio.destination);
    o.start();
    o.stop(audio.currentTime + 0.35);
  } catch (e) {}
}

/* ============================================================================
   GUEST WEB APP RENDERER (exact QRHCV2 Guest UI)
   ============================================================================ */
function renderGuestCall() {
  const c = S.call;
  const active = c.state === "active";
  const incoming = c.state === "ringing" && c.from === "desk";
  return `
  <div class="guest-app guest-app--call">
    <div class="guest-call">
      <h1 class="guest-call__room">Room ${ROOM}</h1>
      <p class="guest-call__sub">${HOTEL}</p>
      <span class="guest-call__chip ${active ? "" : "guest-call__chip--warn"}">
        <span class="guest-call__chip-dot"></span>
        ${active ? `Connected · <span class="timer">${clock()}</span>` : incoming ? "Reception is calling…" : "Calling reception…"}
      </span>
      <div class="guest-call__avatar">
        <div class="guest-call__avatar-inner">${icon("phone", 38, 2)}</div>
      </div>
      <h2 class="guest-call__headline">${active ? "Connected to reception" : incoming ? "Incoming room call" : "Waiting for reception"}</h2>
      <p class="guest-call__detail">${active ? "Simulated live preview audio" : incoming ? "Tap accept to answer reception" : "Hold on while the front desk answers"}</p>
      ${active ? `<div class="guest-call__bars" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span></div>` : ""}
      <div class="guest-call__spacer"></div>
      <div class="guest-call__controls">
        ${active ? btn("gmute", icon(ui.muted ? "micoff" : "mic", 24, 2), `guest-call__round ${ui.muted ? "guest-call__round--on" : ""}`, "", `aria-label="${ui.muted ? "Unmute" : "Mute"}"`) : ""}
        ${incoming ? btn("answer", icon("phone", 28, 2), "guest-call__round guest-call__round--accept", "", `aria-label="Accept call"`) : ""}
        ${btn("hangup", icon("phone", 28, 2), "guest-call__round guest-call__round--end", "", `aria-label="${active ? "End call" : incoming ? "Decline" : "Cancel"}"`)}
      </div>
      <p class="guest-call__recording"><span class="guest-call__recording-dot"></span><span>Recording will be attempted for this call.</span></p>
    </div>
  </div>`;
}

function renderGuestHome() {
  const waBlock = S.whatsapp
    ? `<div class="guest-saved">
         <span class="guest-saved__check">${icon("check", 16, 2.5)}</span>
         <div>
           <span class="guest-saved__number">${esc(S.whatsapp)}</span>
           <span class="guest-saved__caption">Reception can reach you on WhatsApp</span>
         </div>
       </div>`
    : ui.waOpen
      ? `<form class="guest-wa-form" data-form="wa">
           <label class="guest-wa-add-desc" for="wa-in">WhatsApp number</label>
           <div class="guest-numberrow">
             <input id="wa-in" class="guest-numberrow__input" data-bind="waInput" inputmode="tel" placeholder="+91 98765 43210" value="${esc(ui.waInput)}" maxlength="24" autocomplete="off">
             <button type="submit" class="guest-numberrow__action">Save</button>
           </div>
         </form>`
      : `<button type="button" class="guest-wa-add-btn" data-act="openwa">+ Add WhatsApp</button>
         <p class="guest-wa-add-desc">Add WhatsApp no. so Reception can contact you directly</p>`;

  return `
    <section class="guest-hero">
      <img class="guest-hero__img" src="assets/hotel-hero.webp" alt="" aria-hidden="true">
      <span class="guest-hero__scrim" aria-hidden="true"></span>
      <p class="guest-hero__badge">
        <span class="guest-hero__badge-icon">${icon("building", 12, 2.5)}</span>
        <span class="guest-hero__badge-text">Room ${ROOM}</span>
        <span class="guest-hero__live" aria-hidden="true"></span>
      </p>
      <div class="guest-hero__foot">
        <p class="guest-hero__greeting">${greeting()}, welcome to ${HOTEL}</p>
      </div>
    </section>

    <section class="guest-card" aria-label="Reception contact">
      <div class="guest-wa-wrapper">${waBlock}</div>
      <button type="button" class="guest-btn guest-btn--block" data-act="call">
        ${icon("phone", 17, 2)} Call Reception
      </button>
      <p class="guest-card__note">Calls are recorded for quality and security.</p>
    </section>

    <section class="guest-section">
      <h2 class="guest-section__title">Hotel Services</h2>
      <div class="guest-grid">
        ${SERVICES.map(s => `
          <button type="button" class="guest-service" data-act="opensheet" data-arg="${s.value}">
            <span class="guest-service__icon" style="color:${s.color}">${icon(s.icon, 20, 2)}</span>
            <span class="guest-service__label">${s.label}</span>
          </button>`).join("")}
      </div>
    </section>`;
}

function renderGuestMenu() {
  const count = cartCount();
  const total = cartTotal();
  const switcher = `
    <div class="guest-menu-topbar">
      <h1 class="guest-pagehead__title">Dining</h1>
      <div class="guest-menu-switch">
        ${btn("menuview", "Menu", `guest-menu-switch__btn ${ui.menuView !== "orders" ? "guest-menu-switch__btn--active" : ""}`, "menu")}
        ${btn("menuview", `Orders${S.orders.length ? ` (${S.orders.length})` : ""}`, `guest-menu-switch__btn ${ui.menuView === "orders" ? "guest-menu-switch__btn--active" : ""}`, "orders")}
      </div>
    </div>`;

  if (ui.menuView === "orders") {
    const list = S.orders.length
      ? `<ul class="guest-list">${S.orders.map(o => `
          <li class="guest-row">
            <div class="guest-row__top">
              <span class="guest-row__category">${esc(o.code)} · ${money(o.total)}</span>
              <span class="guest-pill guest-pill--${o.status === "new" ? "open" : o.status === "preparing" ? "in_progress" : o.status === "delivered" ? "done" : "cancelled"}">${FOOD_LABELS[o.status]}</span>
            </div>
            <p class="guest-row__note">${o.items.map(l => `${l.qty} × ${esc(l.name)}`).join(", ")}</p>
            ${o.note ? `<p class="guest-row__note">Note: ${esc(o.note)}</p>` : ""}
            <p class="guest-row__when">${esc(o.at)}</p>
            ${o.status === "new" ? `<div class="guest-row__cancel">${btn("ordercancel", "Cancel order", "guest-link-btn guest-link-btn--danger", o.code)}</div>` : ""}
          </li>`).join("")}</ul>`
      : `<div class="guest-empty"><p class="guest-empty__title">No orders yet</p><p class="guest-empty__body">Browse the menu to order food to Room ${ROOM}.</p></div>`;
    return `${switcher}${list}`;
  }

  if (ui.menuView === "checkout") {
    const lines = Object.entries(ui.cart).filter(([i, q]) => MENU[i] && q > 0);
    if (!lines.length) { ui.menuView = "menu"; }
    else {
      return `
        <div class="guest-pagehead">
          ${btn("menuview", icon("back", 22, 2.4), "guest-icon-btn", "menu", `aria-label="Back to menu"`)}
          <h1 class="guest-pagehead__title">Review order</h1>
        </div>
        <ul class="guest-list">
          ${lines.map(([i, q]) => {
            const m = MENU[i];
            return `<li class="guest-menu-item">
              <img class="guest-menu-item__img" src="food/${m.img}.svg" alt="${esc(m.name)}" style="width:54px;height:54px">
              <div class="guest-menu-item__text">
                <p class="guest-menu-item__name">${esc(m.name)}</p>
                <span class="guest-menu-item__price">${money(m.price * q)}</span>
              </div>
              <div class="guest-menu-qty" style="position:static;transform:none">
                ${btn("less", "−", "", i)}${q}${btn("more", "+", "", i)}
              </div>
            </li>`;
          }).join("")}
        </ul>
        <div style="padding:12px 14px 0">
          <input class="guest-menu-note" id="in-orderNote" data-bind="orderNote" value="${esc(ui.orderNote)}" placeholder="Special instructions for the kitchen (optional)" maxlength="200">
          <div style="display:flex;justify-content:space-between;padding:12px 4px;font-size:15px;font-weight:700;color:var(--g-label)">
            <span>Total</span><span>${money(total)}</span>
          </div>
          ${btn("order", `Place order · ${money(total)}`, "guest-btn guest-btn--block")}
        </div>`;
    }
  }

  return `
    ${switcher}
    <ul class="guest-menu-items">
      ${MENU.map((m, i) => {
        const q = ui.cart[i] || 0;
        return `
        <li class="guest-menu-item">
          <div class="guest-menu-item__text">
            <p class="guest-menu-item__name"><span class="guest-menu-veg" aria-label="Vegetarian"></span>${esc(m.name)}</p>
            <p class="guest-menu-item__desc">${esc(m.desc)}</p>
            <span class="guest-menu-item__price">${money(m.price)}</span>
          </div>
          <div class="guest-menu-item__media">
            <img class="guest-menu-item__img" src="food/${m.img}.svg" alt="${esc(m.name)}">
            ${q
              ? `<div class="guest-menu-qty">${btn("less", "−", "", i)}<span>${q}</span>${btn("more", "+", "", i)}</div>`
              : btn("more", "Add", "guest-menu-qty guest-menu-qty--add", i)}
          </div>
        </li>`;
      }).join("")}
    </ul>
    ${count ? `<div class="guest-menu-dock">${btn("menuview", `<span>${count} item${count > 1 ? "s" : ""} · ${money(total)}</span><span>View order ›</span>`, "guest-menu-cartbar", "checkout")}</div>` : ""}`;
}

function renderGuestChat() {
  const rows = S.chat.length
    ? S.chat.map(m => `
        <div class="guest-chat-row guest-chat-row--${m.from === "guest" ? "guest" : "staff"}">
          <div class="guest-chat-bubble guest-chat-bubble--${m.from === "guest" ? "guest" : "staff"}">
            ${m.from === "desk" ? `<div class="guest-chat-bubble__sender">Reception</div>` : ""}
            <div>${esc(m.text)}</div>
            <div class="guest-chat-bubble__meta">${esc(m.at || "")}</div>
          </div>
        </div>`).join("")
    : `<div class="guest-chat-empty">No messages yet.<br>Say hello to Reception.</div>`;

  return `
    <div class="guest-chat-view">
      <header class="guest-chat-header">
        <div>
          <span class="guest-chat-header__title">Reception</span>
          <span class="guest-chat-header__sub">Room ${ROOM} · ${HOTEL}</span>
        </div>
        <span class="guest-chat-conn">Live</span>
      </header>
      <div class="guest-chat-scroll" id="guestChatScroll">${rows}</div>
      <form class="guest-chat-composer" data-form="guest-chat">
        <input id="in-dg" class="guest-chat-input" data-bind="dg" value="${esc(ui.dg)}" placeholder="Message reception…" maxlength="500" autocomplete="off">
        <button type="submit" class="guest-chat-send" aria-label="Send">${icon("send", 17, 2)}</button>
      </form>
    </div>`;
}

function renderGuestRequests() {
  return `
    <div class="guest-pagehead">
      <h1 class="guest-pagehead__title">Your requests</h1>
      ${S.req.length ? `<span class="guest-pagehead__count">${S.req.length}</span>` : ""}
    </div>
    ${S.req.length
      ? `<ul class="guest-list">
          ${S.req.map(r => {
            const svc = SERVICES.find(s => s.value === r.category) || SERVICES[3];
            return `
            <li class="guest-row">
              <div class="guest-row__top">
                <span class="guest-row__category">${svc.label}</span>
                <span class="guest-pill guest-pill--${r.status}">${REQ_LABELS[r.status] || r.status}</span>
              </div>
              ${r.note ? `<p class="guest-row__note">${esc(r.note)}</p>` : ""}
              <p class="guest-row__when">${esc(r.at)}</p>
              ${r.status === "open" ? `<div class="guest-row__cancel">${btn("reqcancel", "Cancel request", "guest-link-btn guest-link-btn--danger", r.id)}</div>` : ""}
            </li>`;
          }).join("")}
         </ul>`
      : `<div class="guest-empty">
           <p class="guest-empty__title">No requests yet</p>
           <p class="guest-empty__body">Tap any service on Home to reach the front desk.</p>
         </div>`}`;
}

function renderGuestDevices() {
  return `
    <div class="guest-pagehead">
      <h1 class="guest-pagehead__title">Devices</h1>
    </div>
    <section class="guest-card" aria-label="Your stay">
      <div class="guest-stay__top">
        <span class="guest-stay__room">
          <span class="guest-stay__room-icon">${icon("building", 20, 2.3)}</span>
          Room ${ROOM}
        </span>
        <span class="guest-pill guest-pill--done">Checked in</span>
      </div>
      <p class="guest-stay__name">${GUEST}</p>
      <dl class="guest-stay__facts">
        <div><dt>Check-in</dt><dd>${dateLabel(0)}</dd></div>
        <div><dt>Nights</dt><dd>2</dd></div>
        <div class="guest-stay__wide"><dt>Checkout</dt><dd>${dateLabel(2)}, 11:00 AM</dd></div>
      </dl>
    </section>
    <div class="guest-section">
      <h2 class="guest-section__title">Connected devices (1 / 5)</h2>
    </div>
    <ul class="guest-list">
      <li class="guest-row">
        <div class="guest-row__top">
          <span class="guest-row__category">${isPhone ? "Guest phone" : "Preview phone"}</span>
          <span class="guest-pill guest-pill--done">This device</span>
        </div>
        <p class="guest-row__when">Connected to Room ${ROOM} stay</p>
      </li>
    </ul>
    <div style="padding:14px">
      ${btn("askout", "Ask reception for checkout", "guest-btn guest-btn--muted guest-btn--block")}
    </div>`;
}

function renderGuestSheet() {
  if (!ui.sheetCat) return "";
  const svc = SERVICES.find(s => s.value === ui.sheetCat) || SERVICES[3];
  return `
    <button type="button" class="guest-scrim" data-act="closesheet" aria-label="Close"></button>
    <div class="guest-sheet" role="dialog" aria-label="${svc.label} request">
      <div class="guest-sheet__grip"><span></span></div>
      <form class="guest-sheet__body" data-form="request">
        <div class="guest-sheet__head">
          <span class="guest-sheet__icon" style="color:${svc.color}">${icon(svc.icon, 20, 2)}</span>
          <div>
            <h2 class="guest-sheet__title">${svc.label}</h2>
            <p class="guest-sheet__hint">${svc.hint}</p>
          </div>
        </div>
        <textarea id="in-reqNote" class="guest-textarea" data-bind="reqNote" maxlength="300" placeholder="Add a note for the staff (optional)…">${esc(ui.reqNote)}</textarea>
        <div class="guest-sheet__actions">
          <button type="submit" class="guest-btn guest-btn--block">Send request</button>
          ${btn("closesheet", "Cancel", "guest-btn guest-btn--muted guest-btn--block")}
        </div>
      </form>
    </div>`;
}

function renderGuest() {
  const solo = (title, body, ok = false) => `
    <div class="guest-app">
      <header class="guest-nav"><div class="guest-nav__inner">
        <span class="guest-nav__logo">${icon("building", 17, 2.3)}</span>
        <span class="guest-nav__brand">${HOTEL}</span>
      </div></header>
      <div class="guest-standalone">
        <div class="guest-modal">
          <div class="guest-modal__icon ${ok ? "guest-modal__icon--ok" : ""}">${icon(ok ? "check" : "building", 28, 2.2)}</div>
          <h1 class="guest-modal__title">${title}</h1>
          <p class="guest-modal__body">${body}</p>
        </div>
      </div>
    </div>`;

  if (ended) return solo("Session ended", "Reception restarted the demo. Scan the new QR code to start again.");
  if (isPhone && link !== "ready") return solo(
    link === "failed" ? "Couldn't connect" : "Connecting to reception…",
    link === "failed" ? "Refresh this page to try again." : "Keep the reception screen open on the laptop. If it was restarted, scan its new QR code."
  );
  if (S.out) return solo("Thank you for staying with us", "Your stay has ended and this device can no longer contact reception.", true);
  if (S.call) return renderGuestCall();

  let body = "";
  if (ui.tab === "home") body = renderGuestHome();
  else if (ui.tab === "menu") body = renderGuestMenu();
  else if (ui.tab === "chat") body = renderGuestChat();
  else if (ui.tab === "requests") body = renderGuestRequests();
  else if (ui.tab === "devices") body = renderGuestDevices();

  const tabs = [
    ["home", "Home", "home", 0],
    ["menu", "Menu", "menu", cartCount()],
    ["chat", "Chat", "chat", S.unreadG],
    ["requests", "Requests", "requests", 0],
    ["devices", "Devices", "smartphone", 0]
  ];

  return `
    <div class="guest-app">
      <header class="guest-nav">
        <div class="guest-nav__inner">
          <span class="guest-nav__logo">${icon("building", 17, 2.3)}</span>
          <span class="guest-nav__brand">${HOTEL}</span>
        </div>
      </header>
      <div class="${ui.tab === "chat" ? "guest-view--chat" : "guest-scroll"}" data-tab="${ui.tab}">
        ${ui.tab === "chat" ? body : `<div class="guest-view">${body}</div>`}
      </div>
      <nav class="guest-tabs" aria-label="Guest sections">
        ${tabs.map(([key, label, ic, badge]) => `
          <button type="button" class="guest-tab ${ui.tab === key ? "guest-tab--active" : ""}" data-act="tab" data-arg="${key}" aria-current="${ui.tab === key ? "page" : "false"}">
            ${icon(ic, 20, ui.tab === key ? 2.2 : 1.8)}
            <span class="guest-tab__label">${label}</span>
            ${badge ? `<span class="guest-tab__badge">${badge}</span>` : ""}
          </button>`).join("")}
      </nav>
      ${renderGuestSheet()}
    </div>`;
}

/* ============================================================================
   STEP 1: QR PAIRING SCREEN
   ============================================================================ */
function renderStart() {
  const url = location.origin + location.pathname + "?s=" + hostId;
  let code = `<span style="font-size:13px;color:#59657a">${link === "failed" ? "Connection service unreachable. Use the option below." : "Preparing QR code…"}</span>`;
  if (link === "ready" && window.qrcode) {
    const q = qrcode(0, "M");
    q.addData(url);
    q.make();
    code = q.createSvgTag({ scalable: true, margin: 1 });
  }
  const local = ["localhost", "127.0.0.1"].includes(location.hostname);

  return `
  <div class="start">
    <div class="start-box">
      <div style="display:flex;flex-direction:column">
        <a class="start-back" href="/qr-connect/">← Back to QR Hotel Connect</a>
        <div class="start-brand">
          <img class="brand-app-mark" src="assets/qr-connect-icon.svg" width="40" height="40" alt="">
          <span class="start-brand-text">
            <strong>QR Connect</strong>
            <span class="app-brand-role">Live Preview</span>
          </span>
        </div>
        <h1 class="start-title">Try the real UI with your phone</h1>
        <p class="start-lede">Your phone opens the real guest webpage. This screen runs the real reception dashboard software.</p>
        <ol class="steps">
          <li><b class="n">1</b><div><strong>Scan the room QR code</strong><span>Use your phone camera — no app to install.</span></div></li>
          <li><b class="n">2</b><div><strong>Guest webpage opens on your phone</strong><span>Call, chat, order food, request services or view your stay.</span></div></li>
          <li><b class="n">3</b><div><strong>Watch it arrive at Reception</strong><span>Synced live over PeerJS using sample data only.</span></div></li>
        </ol>
        <p class="start-note">Sample data only. Voice calls are simulated with no microphone audio.</p>
      </div>
      <div class="qr-card">
        <div class="qr-code">${code}</div>
        <div class="qr-meta">
          <strong>Room ${ROOM} · ${HOTEL}</strong>
          <span>Scan with your phone camera</span>
        </div>
        ${local ? `<p class="qr-local-warn">Phones cannot open localhost. Publish the site to test scanning.</p>` : ""}
        ${btn("local", "No phone? Preview side-by-side", "start-btn")}
      </div>
    </div>
  </div>`;
}

/* ============================================================================
   RECEPTION DESKTOP APP RENDERER (exact QRHCV2 Desktop UI)
   ============================================================================ */
function renderCallCard() {
  const c = S.call;
  if (!c) {
    return `
      <div class="incoming-empty">
        ${icon("phone", 30, 1.5)}
        <h2>No incoming calls</h2>
        <p>Incoming calls from Room ${ROOM} will appear here.</p>
      </div>`;
  }
  if (c.state === "ringing") {
    const out = c.from === "desk";
    return `
      <div class="incoming-banner ${out ? "incoming-banner--outbound" : ""}">
        <div class="incoming-info">
          <span class="incoming-title"><span class="incoming-pulse"></span>${out ? "Calling room" : "Incoming call"}</span>
          <span class="incoming-room">Room ${ROOM}</span>
          <div class="incoming-tags">
            <span class="incoming-tag--muted incoming-tag">${GUEST}</span>
            <span class="incoming-tag--muted incoming-tag">${esc(c.code)}</span>
            ${S.whatsapp ? `<span class="incoming-tag">WhatsApp ${esc(S.whatsapp)}</span>` : ""}
          </div>
        </div>
        <div class="incoming-actions">
          ${out ? "" : btn("answer", "Accept", "desk-btn desk-btn--accept")}
          ${btn("hangup", out ? "Cancel" : "Decline", "desk-btn desk-btn--ghost")}
        </div>
      </div>`;
  }
  return `
    <div class="active-call">
      <div class="active-head">
        <div>
          <h2>Room ${ROOM} · ${GUEST}</h2>
          <div class="active-meta">
            <span class="call-status"><span class="call-status-dot"></span>Connected</span>
            <span class="quality"><span class="quality-bars"><i></i><i></i><i></i></span>Excellent</span>
            <span class="status-label status-label--neutral">${esc(c.code)}</span>
          </div>
        </div>
        <div class="active-head-side">
          <span class="active-clock timer">${clock()}</span>
          <span class="active-media">WebRTC preview</span>
        </div>
      </div>
      <p class="active-recording">Recording simulated for this preview call</p>
      <div class="active-actions">
        ${btn("deskmute", deskMuted ? "Unmute" : "Mute", "desk-btn desk-btn--ghost")}
        ${btn("hangup", "End call", "desk-btn desk-btn--end")}
      </div>
    </div>`;
}

function renderHistoryTable(compact = false) {
  const rows = compact ? S.history.slice(0, 5) : S.history;
  if (!rows.length) {
    return `<p class="history-empty">No calls yet. Start a call from the guest phone or Guest Stays.</p>`;
  }
  return `
    <div class="history-scroll">
      <table class="history-table">
        <thead><tr><th>Room</th><th>Call</th><th>Guest</th><th>Status</th><th>Duration</th><th>Recording</th>${compact ? "" : "<th>Callback</th>"}</tr></thead>
        <tbody>
          ${rows.map(h => {
            const tone = h.outcome === "Answered" ? "success" : h.outcome === "Missed" ? "danger" : "neutral";
            return `<tr>
              <td><strong>${ROOM}</strong></td>
              <td><span class="fo-code">${esc(h.code)}</span></td>
              <td>${GUEST}</td>
              <td><span class="status-label status-label--${tone}">${esc(h.outcome)}</span></td>
              <td>${esc(h.duration)}</td>
              <td>${h.recorded ? `<span class="status-label status-label--info">Preview</span>` : `<span style="color:var(--muted)">—</span>`}</td>
              ${compact ? "" : `<td>${S.whatsapp ? btn("waopen", "WhatsApp", "btn-whatsapp-callback") : `<span style="color:var(--muted);font-size:12px">No number</span>`}</td>`}
            </tr>`;
          }).join("")}
        </tbody>
      </table>
    </div>`;
}

function renderDashboard() {
  const openReqs = S.req.filter(r => r.status === "open" || r.status === "in_progress");
  const openOrders = S.orders.filter(o => o.status === "new" || o.status === "preparing");
  const occ = S.out ? 0 : 1;

  return `
    <div class="dashboard">
      <div class="dashboard-bar">
        <div class="dashboard-sys">
          <span class="sys-chip sys-chip--ok"><span class="sys-chip-dot"></span>Control plane · Preview</span>
          <span class="sys-chip ${guests.length || localPhone ? "sys-chip--ok" : "sys-chip--warn"}"><span class="sys-chip-dot"></span>${guests.length ? "Guest phone paired" : localPhone ? "Side-by-side phone" : "Waiting for phone"}</span>
        </div>
        <p class="shortcuts-hint">Press <kbd>?</kbd> for shortcuts</p>
      </div>

      <div class="dashboard-calls">${renderCallCard()}</div>

      <div class="dashboard-overview">
        ${btn("page", `<span class="dash-tile-label">Occupied rooms</span><span class="dash-tile-value">${occ}</span><span class="dash-tile-hint">of ${VACANT_ROOMS.length + 1} rooms</span>`, `dash-tile ${occ ? "dash-tile--live" : ""}`, "stays")}
        ${btn("page", `<span class="dash-tile-label">Open requests</span><span class="dash-tile-value">${openReqs.length}</span><span class="dash-tile-hint">View board</span>`, `dash-tile ${openReqs.length ? "dash-tile--attention" : ""}`, "service-requests")}
        ${btn("page", `<span class="dash-tile-label">Food orders</span><span class="dash-tile-value">${openOrders.length}</span><span class="dash-tile-hint">Kitchen queue</span>`, `dash-tile ${openOrders.length ? "dash-tile--attention" : ""}`, "food-orders")}
        ${btn("page", `<span class="dash-tile-label">Unread chat</span><span class="dash-tile-value">${S.unreadD}</span><span class="dash-tile-hint">Messages</span>`, `dash-tile ${S.unreadD ? "dash-tile--info" : ""}`, "messages")}
      </div>

      <div class="dashboard-history">
        <div class="history history--compact">
          <div class="history-head">
            <h2>Recent calls</h2>
            ${btn("page", "View all →", "dash-link", "history")}
          </div>
          ${renderHistoryTable(true)}
        </div>
      </div>

      <aside class="dashboard-side">
        <section class="dash-card">
          <div class="dash-card-head">
            <h2>Open service requests</h2>
            ${btn("page", "Queue →", "dash-link", "service-requests")}
          </div>
          ${openReqs.length
            ? `<ul class="sr-summary-list">${openReqs.slice(0, 4).map(r => {
                const svc = SERVICES.find(s => s.value === r.category) || SERVICES[3];
                return `<li class="sr-summary-row">
                  <div class="sr-summary-main">
                    <span class="sr-summary-category">Room ${ROOM} · ${svc.label}</span>
                    <span class="sr-summary-meta">${esc(r.note || r.at)}</span>
                  </div>
                  <span class="status-label status-label--${REQ_TONE[r.status]}">${REQ_LABELS[r.status]}</span>
                </li>`;
              }).join("")}</ul>`
            : `<p class="dash-card-note">All caught up. No open requests.</p>`}
        </section>

        <section class="dash-card">
          <div class="dash-card-head">
            <h2>Kitchen queue</h2>
            ${btn("page", "Orders →", "dash-link", "food-orders")}
          </div>
          ${openOrders.length
            ? `<ul class="sr-summary-list">${openOrders.slice(0, 4).map(o => `
                <li class="sr-summary-row">
                  <div class="sr-summary-main">
                    <span class="sr-summary-category">Room ${ROOM} · ${money(o.total)}</span>
                    <span class="sr-summary-meta">${o.items.map(l => `${l.qty}× ${esc(l.name)}`).join(", ")}</span>
                  </div>
                  <span class="status-label status-label--${FOOD_TONE[o.status]}">${FOOD_LABELS[o.status]}</span>
                </li>`).join("")}</ul>`
            : `<p class="dash-card-note">No active food orders.</p>`}
        </section>
      </aside>
    </div>`;
}

function renderRooms() {
  const all = [
    { room: ROOM, occupied: !S.out, qr: true },
    ...VACANT_ROOMS.map(r => ({ room: r, occupied: false, qr: true }))
  ];
  const filtered = all.filter(r =>
    (roomFilter === "all" || (roomFilter === "occupied" ? r.occupied : !r.occupied)) &&
    (!roomSearch.trim() || r.room.includes(roomSearch.trim()))
  );
  return `
    <div class="rooms-page">
      <div class="rooms-head">
        <div><h2>Rooms</h2><p class="page-sub">Live room status and QR readiness across ${HOTEL}.</p></div>
      </div>
      <div class="rooms-toolbar">
        <div class="rooms-search"><input id="in-roomSearch" data-local="roomSearch" value="${esc(roomSearch)}" placeholder="Search room number…"></div>
        <div class="rooms-filters">
          ${[["all", "All"], ["occupied", "Occupied"], ["vacant", "Vacant"]].map(([k, l]) =>
            btn("roomfilter", l, `rooms-filter ${roomFilter === k ? "rooms-filter--on" : ""}`, k)).join("")}
        </div>
      </div>
      <ul class="rooms-grid">
        ${filtered.map(r => `
          <li class="rooms-card">
            <div>
              <h3 class="rooms-card-title">Room ${r.room}</h3>
              <div class="rooms-card-chips">
                <span class="status-label status-label--${r.occupied ? "success" : "neutral"}">${r.occupied ? "Occupied" : "Vacant"}</span>
                <span class="status-label status-label--info">QR Active</span>
              </div>
            </div>
            <div class="rooms-card-actions">
              ${r.occupied ? btn("deskcall", "Call room", "desk-btn desk-btn--sm") : `<span class="page-muted" style="font-size:12px">Ready for check-in</span>`}
            </div>
          </li>`).join("")}
      </ul>
    </div>`;
}

function renderStays() {
  const cards = [];
  if (!S.out) {
    cards.push(`
      <li class="stay-tile stay-tile--success">
        <span class="stay-tile__room">${ROOM}</span>
        <span class="status-label status-label--success">Active</span>
        <span class="stay-tile__guest">${GUEST}</span>
        <span class="stay-tile__meta">2 nights · Checkout 11:00 AM</span>
        ${S.whatsapp ? `<span class="stay-tile__meta">WhatsApp: ${esc(S.whatsapp)}</span>` : ""}
        <div class="stay-tile__actions">
          ${btn("deskcall", "Call room", "desk-btn desk-btn--sm")}
          ${btn("checkout", "Check out", "desk-btn desk-btn--sm desk-btn--end")}
        </div>
      </li>`);
  }
  if (stayFilter === "all") {
    VACANT_ROOMS.forEach(r => cards.push(`
      <li class="stay-tile stay-tile--vacant">
        <span class="stay-tile__room">${r}</span>
        <span class="status-label status-label--neutral">Vacant</span>
        <span class="stay-tile__meta">No active stay</span>
      </li>`));
  }
  return `
    <div class="stays-page">
      <div class="stays-head">
        <div><h2>Guest Stays</h2><p class="page-sub">Manage check-ins, connected devices and checkout.</p></div>
        <div class="stays-filters">
          ${btn("stayfilter", "Active", `stays-filter ${stayFilter === "active" ? "stays-filter--on" : ""}`, "active")}
          ${btn("stayfilter", "All rooms", `stays-filter ${stayFilter === "all" ? "stays-filter--on" : ""}`, "all")}
        </div>
      </div>
      ${cards.length
        ? `<ul class="stays-grid">${cards.join("")}</ul>`
        : `<div class="page-empty"><p class="page-empty-title">No active stays</p><p class="page-muted">Room ${ROOM} has checked out. Click Restart in the header to begin again.</p></div>`}
    </div>`;
}

function renderMessages() {
  const last = S.chat[S.chat.length - 1];
  const rows = S.chat.length
    ? S.chat.map(m => `
        <div class="chat-msg-row chat-msg-row--${m.from === "desk" ? "staff" : "guest"}">
          <div class="chat-msg-bubble chat-msg-bubble--${m.from === "desk" ? "staff" : "guest"}">
            <div class="chat-msg-sender">${m.from === "desk" ? "Reception" : `${GUEST} · Room ${ROOM}`}</div>
            <div class="chat-msg-body">${esc(m.text)}</div>
            <div class="chat-msg-footer">${esc(m.at || "")}</div>
          </div>
        </div>`).join("")
    : `<div class="chat-empty-thread">No messages yet. Replies appear instantly on the guest phone.</div>`;

  return `
    <div class="reception-chat">
      <aside class="chat-sidebar">
        <div class="chat-sidebar-header"><h2>Conversations</h2></div>
        <ul class="chat-conv-list">
          <li>
            <div class="chat-conv-item">
              <div class="chat-conv-top">
                <span class="chat-conv-room">Room ${ROOM}</span>
                <span class="chat-conv-time">${last ? esc(last.at || "") : ""}</span>
              </div>
              <div class="chat-conv-bottom">
                <span class="chat-conv-guest">${last ? esc(last.text) : GUEST}</span>
                ${S.unreadD ? `<span class="chat-badge-unread">${S.unreadD}</span>` : ""}
              </div>
            </div>
          </li>
        </ul>
      </aside>
      <section class="chat-thread-container">
        <div class="chat-thread-header">
          <div class="chat-thread-info">
            <h3>Room ${ROOM} · ${GUEST}</h3>
            <span>${S.out ? "Checked out — conversation closed" : "Active stay · Live WebSocket preview"}</span>
          </div>
          ${!S.out ? btn("deskcall", `${icon("phone", 15, 2)} Call`, "desk-btn desk-btn--ghost desk-btn--sm") : ""}
        </div>
        <div class="chat-messages-scroll" id="deskChatScroll">${rows}</div>
        ${S.out
          ? `<div class="chat-closed-notice">This stay has ended. Messaging is closed.</div>`
          : `<form class="chat-composer" data-form="desk-chat">
               <input id="in-dd" class="chat-composer-input" data-bind="dd" value="${esc(ui.dd)}" placeholder="Write a reply to Room ${ROOM}…" maxlength="500" autocomplete="off">
               <button type="submit" class="desk-btn">Send</button>
             </form>`}
      </section>
    </div>`;
}

function renderServiceRequests() {
  const cols = [
    ["open", "Open"],
    ["in_progress", "In progress"],
    ["done", "Done"],
    ["cancelled", "Cancelled"]
  ];
  const toggle = `
    <div class="sr-view-toggle">
      ${btn("srview", "Board", srView === "board" ? "is-active" : "", "board")}
      ${btn("srview", "List", srView === "list" ? "is-active" : "", "list")}
    </div>`;

  const actions = r => {
    if (r.status === "open") return `${btn("reqnext", "Start", "sr-action sr-action--start", `${r.id}:in_progress`)}${btn("reqnext", "Cancel", "sr-action sr-action--cancel", `${r.id}:cancelled`)}`;
    if (r.status === "in_progress") return `${btn("reqnext", "Mark done", "sr-action sr-action--done", `${r.id}:done`)}${btn("reqnext", "Cancel", "sr-action sr-action--cancel", `${r.id}:cancelled`)}`;
    return "";
  };

  if (srView === "list") {
    return `
      <div class="sr-queue">
        <div class="sr-queue-head"><div><h2>Service Requests</h2><p class="page-sub">Track housekeeping, laundry, maintenance and general requests.</p></div>${toggle}</div>
        <div class="history">
          ${S.req.length
            ? `<div class="history-scroll"><table class="history-table">
                <thead><tr><th>Room</th><th>Category</th><th>Note</th><th>Status</th><th>Time</th><th>Actions</th></tr></thead>
                <tbody>${S.req.map(r => {
                  const svc = SERVICES.find(s => s.value === r.category) || SERVICES[3];
                  return `<tr>
                    <td><strong>${ROOM}</strong></td>
                    <td><span class="sr-cat sr-cat--${r.category}">${svc.label}</span></td>
                    <td>${r.note ? esc(r.note) : `<span style="color:var(--muted)">—</span>`}</td>
                    <td><span class="status-label status-label--${REQ_TONE[r.status]}">${REQ_LABELS[r.status]}</span></td>
                    <td>${esc(r.at)}</td>
                    <td><div class="sr-actions">${actions(r)}</div></td>
                  </tr>`;
                }).join("")}</tbody>
              </table></div>`
            : `<p class="history-empty">No service requests yet. Tap a service tile on the guest phone.</p>`}
        </div>
      </div>`;
  }

  return `
    <div class="sr-queue">
      <div class="sr-queue-head"><div><h2>Service Requests</h2><p class="page-sub">Live status board synced with the guest phone.</p></div>${toggle}</div>
      <div class="sr-board">
        ${cols.map(([status, label]) => {
          const items = S.req.filter(r => r.status === status);
          return `
            <section class="sr-col sr-col--${status}">
              <div class="sr-col-head">
                <span class="sr-col-dot"></span>
                <h3>${label}</h3>
                <span class="sr-col-count">${items.length}</span>
              </div>
              <div class="sr-col-body">
                ${items.length
                  ? items.map(r => {
                      const svc = SERVICES.find(s => s.value === r.category) || SERVICES[3];
                      return `<article class="sr-card">
                        <div class="sr-card-head">
                          <span class="sr-card-room">Room ${ROOM}</span>
                          <span class="sr-cat sr-cat--${r.category}">${svc.label}</span>
                        </div>
                        ${r.note ? `<p class="sr-card-note">${esc(r.note)}</p>` : ""}
                        <p class="sr-card-who">${GUEST}</p>
                        <div class="sr-card-foot">
                          <span class="sr-card-age">${esc(r.at)}</span>
                          <div class="sr-actions">${actions(r)}</div>
                        </div>
                      </article>`;
                    }).join("")
                  : `<p class="sr-col-empty">No ${label.toLowerCase()} requests</p>`}
              </div>
            </section>`;
        }).join("")}
      </div>
    </div>`;
}

function renderFoodOrders() {
  const cols = [
    ["new", "Received"],
    ["preparing", "Preparing"],
    ["delivered", "Delivered"],
    ["cancelled", "Cancelled"]
  ];
  const actions = o => {
    if (o.status === "new") return `${btn("foodnext", "Start preparing", "sr-action sr-action--start", `${o.code}:preparing`)}${btn("foodnext", "Cancel", "sr-action sr-action--cancel", `${o.code}:cancelled`)}`;
    if (o.status === "preparing") return `${btn("foodnext", "Mark delivered", "sr-action sr-action--done", `${o.code}:delivered`)}${btn("foodnext", "Cancel", "sr-action sr-action--cancel", `${o.code}:cancelled`)}`;
    return "";
  };
  return `
    <div class="sr-queue">
      <div class="sr-queue-head"><div><h2>Food Orders</h2><p class="page-sub">In-room dining queue from the guest menu.</p></div></div>
      <div class="sr-board">
        ${cols.map(([status, label]) => {
          const items = S.orders.filter(o => o.status === status);
          return `
            <section class="sr-col fo-col--${status}">
              <div class="sr-col-head">
                <span class="sr-col-dot"></span>
                <h3>${label}</h3>
                <span class="sr-col-count">${items.length}</span>
              </div>
              <div class="sr-col-body">
                ${items.length
                  ? items.map(o => `
                    <article class="sr-card fo-card--${o.status}">
                      <div class="sr-card-head">
                        <span class="sr-card-room">Room ${ROOM}</span>
                        <span class="fo-code">${esc(o.code)}</span>
                      </div>
                      <ul class="fo-lines">${o.items.map(l => `<li><span class="fo-qty">${l.qty}×</span><span>${esc(l.name)}</span></li>`).join("")}</ul>
                      ${o.note ? `<p class="fo-note">${esc(o.note)}</p>` : ""}
                      <div class="sr-card-foot">
                        <span class="fo-total">${money(o.total)}</span>
                        <span class="sr-card-age">${esc(o.at)}</span>
                      </div>
                      ${actions(o) ? `<div class="sr-actions">${actions(o)}</div>` : ""}
                    </article>`).join("")
                  : `<p class="sr-col-empty">No ${label.toLowerCase()} orders</p>`}
              </div>
            </section>`;
        }).join("")}
      </div>
    </div>`;
}

function renderRecordings() {
  const recs = S.history.filter(h => h.recorded);
  return `
    <div class="page">
      <div class="page-head"><div><h2>Recordings</h2><p class="page-sub">Audio call recordings are archived locally on the hotel machine (simulated in preview).</p></div></div>
      ${recs.length
        ? `<ul class="rec-list">${recs.map(r => `
            <li class="rec-row">
              <div><span class="rec-room">Room ${ROOM} · ${GUEST}</span><span class="rec-meta">${esc(r.code)}</span></div>
              <span class="rec-time">${esc(r.at)}</span>
              <span class="rec-duration">${esc(r.duration)}</span>
              <span class="status-label status-label--info">Archived (demo)</span>
            </li>`).join("")}</ul>`
        : `<div class="page-empty"><p class="page-empty-title">No recordings yet</p><p class="page-muted">Answer a call from Room ${ROOM} to see its recording entry here.</p></div>`}
    </div>`;
}

function renderNotifications() {
  return `
    <div class="page">
      <div class="page-head">
        <div><h2>Notifications</h2><p class="page-sub">Real-time activity feed for calls, messages, requests and orders.</p></div>
        ${S.notifs.some(n => n.unread) ? btn("markread", "Mark all read", "desk-btn desk-btn--panel desk-btn--sm") : ""}
      </div>
      ${S.notifs.length
        ? `<ul class="notif-list">${S.notifs.map(n => `
            <li class="notif-row notif-row--${n.kind} ${n.unread ? "notif-row--unread" : ""}">
              <span class="notif-icon">${icon(n.kind === "food" ? "dining" : n.kind === "request" ? "service-requests" : n.kind === "message" ? "messages" : "phone", 16, 2)}</span>
              <div class="notif-body">
                <p class="notif-title">${esc(n.title)}</p>
                <p class="notif-detail">${esc(n.detail)}</p>
              </div>
              <div class="notif-side">
                <span class="notif-time">${esc(n.at)}</span>
                ${n.unread ? `<span class="notif-unread-dot" aria-label="Unread"></span>` : ""}
              </div>
            </li>`).join("")}</ul>`
        : `<div class="page-empty"><p class="page-empty-title">All quiet</p><p class="page-muted">Activity from the guest phone will appear here in real time.</p></div>`}
    </div>`;
}

function renderSupport() {
  return `
    <div class="page">
      <div class="page-head"><div><h2>Support</h2><p class="page-sub">Quick reference for the QR Connect Reception preview.</p></div></div>
      <div class="support-grid">
        <div class="support-card">
          <h3>${icon("qr", 18, 2)} Live phone pairing</h3>
          <p>Click the QR icon in the header anytime to display the room QR code and pair a real phone on any network.</p>
        </div>
        <div class="support-card">
          <h3>${icon("keyboard", 18, 2)} Keyboard shortcuts</h3>
          <ol>
            <li>Press <kbd>?</kbd> to open the shortcuts dialog.</li>
            <li>Press <kbd>Esc</kbd> to close modals or sheets.</li>
          </ol>
        </div>
        <div class="support-card">
          <h3>${icon("settings", 18, 2)} Display themes</h3>
          <p>Switch between the default dark shift theme and the eye-comfort light theme using the sun/moon icon in the top bar.</p>
        </div>
      </div>
    </div>`;
}

function renderModal() {
  if (!modal) return "";
  if (modal === "settings") {
    return `
      <div class="desk-modal-backdrop" data-act="closemodal">
        <div class="desk-modal" role="dialog" aria-label="Settings" onclick="event.stopPropagation()">
          <div class="desk-modal-head"><h2>Settings</h2>${btn("closemodal", icon("close", 18, 2), "app-header-icon-btn")}</div>
          <div>
            <div class="desk-modal-row">
              <div><strong>Appearance</strong><span>Switch between Dark and Light themes</span></div>
              ${btn("theme", theme === "dark" ? "Use Light" : "Use Dark", "desk-btn desk-btn--panel desk-btn--sm")}
            </div>
            <div class="desk-modal-row">
              <div><strong>Incoming calls</strong><span>Receive calls at this workstation</span></div>
              ${btn("avail", deskAvail ? "Available" : "Away", `desk-btn desk-btn--sm ${deskAvail ? "desk-btn--accept" : "desk-btn--ghost"}`)}
            </div>
            <div class="desk-modal-row">
              <div><strong>Environment</strong><span>QR Hotel Connect · Live Preview (sample data)</span></div>
              <span class="status-label status-label--info">v2.0</span>
            </div>
          </div>
        </div>
      </div>`;
  }
  return `
    <div class="desk-modal-backdrop" data-act="closemodal">
      <div class="desk-modal" role="dialog" aria-label="Keyboard shortcuts" onclick="event.stopPropagation()">
        <div class="desk-modal-head"><h2>Keyboard shortcuts</h2>${btn("closemodal", icon("close", 18, 2), "app-header-icon-btn")}</div>
        <div>
          <div class="kbd-row"><span>Open shortcuts</span><kbd>?</kbd></div>
          <div class="kbd-row"><span>Close dialog / sheet</span><kbd>Esc</kbd></div>
          <div class="kbd-row"><span>Dashboard</span><kbd>Alt+1</kbd></div>
          <div class="kbd-row"><span>Service Requests</span><kbd>Alt+2</kbd></div>
          <div class="kbd-row"><span>Food Orders</span><kbd>Alt+3</kbd></div>
        </div>
      </div>
    </div>`;
}

function renderDesk() {
  const newReqs = S.req.filter(r => r.status === "open").length;
  const newOrders = S.orders.filter(o => o.status === "new").length;
  const unreadNotifs = S.notifs.filter(n => n.unread).length;
  const badges = {
    dashboard: S.call ? { text: S.call.state === "active" ? "Live" : "1", tone: S.call.state === "active" ? "success" : "danger", pulse: S.call.state === "ringing" && S.call.from === "guest" } : null,
    messages: S.unreadD ? { text: String(S.unreadD), tone: "info" } : null,
    "service-requests": newReqs ? { text: String(newReqs), tone: "warning" } : null,
    "food-orders": newOrders ? { text: String(newOrders), tone: "warning" } : null,
    notifications: unreadNotifs ? { text: String(unreadNotifs), tone: "info" } : null
  };
  const pageTitle = ALL_NAV.find(x => x[0] === page)?.[1] || "Dashboard";

  let body = "";
  if (page === "dashboard") body = renderDashboard();
  else if (page === "rooms") body = renderRooms();
  else if (page === "stays") body = renderStays();
  else if (page === "messages") body = renderMessages();
  else if (page === "history") body = `<div class="history"><div class="history-head"><h2>Call History</h2></div>${renderHistoryTable(false)}</div>`;
  else if (page === "service-requests") body = renderServiceRequests();
  else if (page === "food-orders") body = renderFoodOrders();
  else if (page === "recordings") body = renderRecordings();
  else if (page === "notifications") body = renderNotifications();
  else if (page === "support") body = renderSupport();

  const callStrip = S.call
    ? btn("page", `<span class="status-pill-dot"></span>${S.call.state === "active" ? `On call · Room ${ROOM}` : S.call.from === "guest" ? `Incoming · Room ${ROOM}` : `Calling · Room ${ROOM}`}`, `status-pill ${S.call.state === "active" ? "status-pill--success" : "status-pill--danger status-pill--pulse"}`, "dashboard")
    : "";

  return `
  <div class="app-shell">
    <nav class="app-sidebar surface-dark" aria-label="Reception navigation">
      <div class="app-brand">
        <img class="brand-app-mark" src="assets/qr-connect-icon.svg" width="36" height="36" alt="">
        <span class="app-brand-text">
          <strong>QR Connect</strong>
          <span class="app-brand-role">Reception</span>
        </span>
      </div>
      ${NAV_GROUPS.map(g => `
        <div class="app-nav-group">
          <div class="app-nav-heading">${g.label}</div>
          <div class="app-nav">
            ${g.entries.map(([key, label, ic]) => {
              const b = badges[key];
              const active = page === key;
              return `
                <button type="button" class="app-nav-item ${active ? "app-nav-item--active" : ""} ${b?.pulse ? "app-nav-item--alert" : ""}" data-act="page" data-arg="${key}" aria-current="${active ? "page" : "false"}">
                  ${icon(ic, 18, 1.8)}
                  <span class="app-nav-label">${label}</span>
                  ${b ? `<span class="app-nav-badge app-nav-badge--${b.tone} ${b.pulse ? "app-nav-badge--pulse" : ""}">${b.text}</span>` : ""}
                </button>`;
            }).join("")}
          </div>
        </div>`).join("")}
      <div class="app-sidebar-spacer"></div>
      <div class="app-nav app-nav--footer">
        ${btn("openmodal", `${icon("keyboard", 18, 1.8)}<span class="app-nav-label">Shortcuts</span>`, "app-nav-item", "shortcuts")}
        ${btn("openmodal", `${icon("settings", 18, 1.8)}<span class="app-nav-label">Settings</span>`, "app-nav-item", "settings")}
      </div>
      <div class="brand-madeby">
        <span class="brand-madeby-label">A product of</span>
        <img class="brand-company-logo" src="assets/eazenet-logo.png" alt="EazeNet">
      </div>
    </nav>

    <div class="app-main-col">
      <header class="app-topbar">
        <div class="app-header-title">
          <h1>${pageTitle}</h1>
          <p>${HOTEL} · Live preview</p>
        </div>
        <div class="app-status-strip">
          ${callStrip}
          <span class="conn ${guests.length || localPhone ? "conn--online" : "conn--offline"}">
            <span class="conn-dot"></span>
            ${guests.length ? "Phone paired" : localPhone ? "Side phone" : "No phone"}
          </span>
          <button type="button" class="avail-switch ${deskAvail ? "avail-switch--on" : "avail-switch--off"}" data-act="avail" aria-pressed="${deskAvail}">
            <span class="avail-switch-track"><span class="avail-switch-knob"></span></span>
            <span>${deskAvail ? "Available" : "Away"}</span>
          </button>
        </div>
        <div class="app-header-actions">
          <span class="app-header-divider"></span>
          ${guests.length ? "" : btn("showqr", icon("qr", 18, 1.9), "app-header-icon-btn", "", `title="Show QR code" aria-label="Show QR code"`)}
          ${guests.length ? "" : btn("togglephone", icon("smartphone", 18, 1.9), "app-header-icon-btn", "", `title="${localPhone ? "Hide guest phone" : "Show guest phone"}" aria-label="${localPhone ? "Hide guest phone" : "Show guest phone"}"`)}
          ${btn("theme", icon(theme === "dark" ? "sun" : "moon", 18, 1.9), "app-header-icon-btn", "", `title="Toggle theme" aria-label="Toggle theme"`)}
          ${btn("reset", icon("refresh", 18, 1.9), "app-header-icon-btn", "", `title="Restart demo" aria-label="Restart demo"`)}
          <button type="button" class="app-header-icon-btn" data-act="page" data-arg="notifications" title="Notifications" aria-label="Notifications">
            ${icon("notifications", 18, 1.9)}
            ${unreadNotifs ? `<span class="app-header-badge">${unreadNotifs}</span>` : ""}
          </button>
          <div class="app-account-chip">
            <span class="app-avatar">FD</span>
            <span class="app-account-who">
              <span class="app-account-name">Front Desk</span>
              <span class="app-account-role">Reception</span>
            </span>
          </div>
        </div>
      </header>

      <main class="app-scroll">
        ${page !== "dashboard" && S.call ? `<div class="app-rail-top">${renderCallCard()}</div>` : ""}
        ${body}
      </main>
    </div>
  </div>
  ${localPhone ? `<aside class="side-phone" aria-label="Guest webpage preview">${renderGuest()}</aside>` : ""}
  ${renderModal()}`;
}

/* ---------- Render loop with focus & scroll preservation ---------- */
function render() {
  if (!isPhone && page === "messages") S.unreadD = 0;
  if (!isPhone && page === "notifications") S.notifs.forEach(n => n.unread = false);
  if (ui.tab === "chat" && !S.call && S.unreadG && (isPhone || localPhone)) {
    S.unreadG = 0;
    if (isPhone) host?.open && host.send({ act: "readG" });
    else sync();
  }

  const active = document.activeElement;
  const focusId = active?.id;
  const caret = typeof active?.selectionStart === "number" ? active.selectionStart : null;
  const gScroll = document.querySelector(".guest-scroll");
  const prevTab = gScroll?.dataset.tab;
  const prevGY = gScroll?.scrollTop || 0;

  document.getElementById("app").innerHTML = isPhone ? renderGuest() : started ? renderDesk() : renderStart();
  document.body.classList.toggle("has-phone", !isPhone && localPhone);

  if (focusId) {
    const f = document.getElementById(focusId);
    if (f) {
      f.focus();
      if (caret !== null && typeof f.setSelectionRange === "function") {
        try { f.setSelectionRange(caret, caret); } catch (e) {}
      }
    }
  }
  const ng = document.querySelector(".guest-scroll");
  if (ng && ng.dataset.tab === prevTab) ng.scrollTop = prevGY;
  const gc = document.getElementById("guestChatScroll");
  if (gc) gc.scrollTop = gc.scrollHeight;
  const dc = document.getElementById("deskChatScroll");
  if (dc) dc.scrollTop = dc.scrollHeight;
}

/* ---------- Events ---------- */
const LOCAL = {
  tab(a) { ui.tab = a; ui.sheetCat = null; },
  menuview(a) { ui.menuView = a; },
  more(a) { ui.cart[a] = Math.min((ui.cart[a] || 0) + 1, 20); },
  less(a) { if (ui.cart[a]) { ui.cart[a]--; if (ui.cart[a] < 1) delete ui.cart[a]; } },
  opensheet(a) { ui.sheetCat = a; ui.reqNote = ""; },
  closesheet() { ui.sheetCat = null; ui.reqNote = ""; },
  openwa() { ui.waOpen = true; },
  gmute() { ui.muted = !ui.muted; },
  deskmute() { deskMuted = !deskMuted; },
  avail() { deskAvail = !deskAvail; },
  srview(a) { srView = a; },
  roomfilter(a) { roomFilter = a; },
  stayfilter(a) { stayFilter = a; },
  page(a) { page = a; },
  openmodal(a) { modal = a; },
  closemodal() { modal = null; },
  markread() { S.notifs.forEach(n => n.unread = false); sync(); },
  theme() {
    theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("qrc-preview-theme", theme); } catch (e) {}
  },
  local() { started = true; localPhone = true; sync(); },
  togglephone() { localPhone = !localPhone; },
  showqr() { started = false; localPhone = false; sync(); },
  waopen() { toast(`WhatsApp callback: ${S.whatsapp}`); },
  reset() { restart(); }
};

document.addEventListener("click", e => {
  if (!isPhone && !audio && window.AudioContext) {
    try { audio = new AudioContext(); } catch (err) {}
  }
  const b = e.target.closest("[data-act]");
  if (!b) return;
  const act = b.dataset.act;
  const arg = b.dataset.arg;
  if (LOCAL[act]) { LOCAL[act](arg); render(); return; }
  if (act === "order") {
    const cart = { ...ui.cart };
    const note = ui.orderNote;
    ui.cart = {};
    ui.orderNote = "";
    ui.menuView = "orders";
    send("order", { cart, note });
    if (isPhone) toast("Order sent to reception");
    render();
    return;
  }
  if (act === "askout") {
    ui.tab = "chat";
    send("chat", { from: "guest", text: "I would like to check out, please." });
    render();
    return;
  }
  if (GUEST_ACTS.includes(act) && !["reqnext", "foodnext", "checkout"].includes(act)) {
    send(act, arg);
    render();
    return;
  }
  apply(act, arg);
});

document.addEventListener("input", e => {
  const k = e.target.dataset.bind;
  if (k) ui[k] = e.target.value;
  if (e.target.dataset.local === "roomSearch") { roomSearch = e.target.value; render(); }
});

document.addEventListener("submit", e => {
  e.preventDefault();
  const kind = e.target.dataset.form;
  if (kind === "guest-chat") {
    const text = ui.dg.trim();
    if (!text) return;
    ui.dg = "";
    send("chat", { from: "guest", text });
    render();
  } else if (kind === "desk-chat") {
    const text = ui.dd.trim();
    if (!text) return;
    ui.dd = "";
    apply("chat", { from: "desk", text });
  } else if (kind === "request") {
    const cat = ui.sheetCat;
    const note = ui.reqNote.trim();
    ui.sheetCat = null;
    ui.reqNote = "";
    send("request", { category: cat, note });
    if (isPhone) toast("Request sent to reception");
    render();
  } else if (kind === "wa") {
    const val = ui.waInput.trim();
    if (!val) return;
    ui.waOpen = false;
    ui.waInput = "";
    send("whatsapp", val);
    if (isPhone) toast("WhatsApp number saved");
    render();
  }
});

document.addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
  if (e.key === "Escape") { modal = null; ui.sheetCat = null; render(); }
  else if (!isPhone && started && e.key === "?") { modal = "shortcuts"; render(); }
  else if (!isPhone && started && e.altKey && e.key === "1") { page = "dashboard"; render(); }
  else if (!isPhone && started && e.altKey && e.key === "2") { page = "service-requests"; render(); }
  else if (!isPhone && started && e.altKey && e.key === "3") { page = "food-orders"; render(); }
});

document.addEventListener("visibilitychange", () => { if (isPhone && !document.hidden && !host?.open) join(); });
setInterval(() => {
  if (S.call?.state === "active") {
    document.querySelectorAll(".timer").forEach(t => { t.textContent = clock(); });
  }
}, 1000);

render();
if (isPhone) join(); else startHost();
