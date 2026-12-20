/* Admin extras: Colours tab. Type or pick colour codes for the whole website.
   Saved to Firestore site/theme; js/theme.js applies them on every page. */
const V = "https://www.gstatic.com/firebasejs/10.12.2/";
const cfg = window.FIREBASE_CONFIG, T = window.PA_THEME, root = document.querySelector("#colours-root");
if (!cfg?.projectId || !root || !T) throw new Error("Colours tool unavailable");

const [{ initializeApp, getApps }, { getAuth }, F] = await Promise.all([
  import(V + "firebase-app.js"), import(V + "firebase-auth.js"), import(V + "firebase-firestore.js")
]);
const app = getApps().find(a => a.name === "[DEFAULT]") || initializeApp(cfg);
getAuth(app);
const db = F.getFirestore(app), ref = F.doc(db, "site", "theme");
const el = (t, p = {}, ...c) => { const e = Object.assign(document.createElement(t), p); e.append(...c); return e; };

/* ---------- Tab wiring (works alongside admin.js and admin-tools.js) ---------- */
document.querySelectorAll(".tabs button").forEach(btn => btn.addEventListener("click", () => {
  const mine = btn.dataset.t === "colours";
  document.querySelector("#t-colours").hidden = !mine;
  if (mine) {
    document.querySelectorAll('[id^="t-"]').forEach(s => { if (s.id !== "t-colours") s.hidden = true; });
    const site = document.querySelector("#site"); if (site) site.hidden = true;
  }
}));

/* ---------- Colour state ---------- */
const DEFS = T.DEFS, def = Object.fromEntries(DEFS.map(d => [d[0], d[3]])), cur = {}, rows = {};
const norm = v => { // "#F0A", "f0a", "#ff00aa" -> "#ff00aa" ; anything else -> ""
  v = String(v || "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(v)) v = v.replace(/./g, "$&$&");
  return /^[0-9a-f]{6}$/i.test(v) ? "#" + v.toLowerCase() : "";
};
const shown = k => norm(getComputedStyle(document.documentElement).getPropertyValue("--" + k)) || def[k];
DEFS.forEach(d => { cur[d[0]] = shown(d[0]); });
const overrides = () => Object.fromEntries(DEFS.filter(d => cur[d[0]] !== d[3]).map(d => [d[0], cur[d[0]]]));
let touched = false;
const status = el("p", { role: "status" });
const say = (t, bad) => { status.textContent = t; status.className = bad ? "bad" : "ok"; };

function setVal(k, v) {
  cur[k] = v; rows[k].pick.value = v; rows[k].hex.value = v; rows[k].row.classList.remove("bad");
  T.apply(overrides());              // live preview on this page and in the sample below
}

/* ---------- UI ---------- */
const groups = [...new Set(DEFS.map(d => d[2]))];
const boxes = groups.map(g => el("section", { className: "cgrp" }, el("h3", { textContent: g }),
  ...DEFS.filter(d => d[2] === g).map(([k, label, , , hint]) => {
    const pick = el("input", { type: "color", value: cur[k], ariaLabel: "Pick colour: " + label });
    const hex = el("input", { type: "text", className: "hex", value: cur[k], maxLength: 7, placeholder: "#RRGGBB", spellcheck: false, autocomplete: "off" });
    const reset = el("button", { type: "button", textContent: "Default", title: "Back to " + def[k] });
    const row = el("div", { className: "crow" }, pick,
      el("label", {}, label, el("small", { textContent: hint }), hex), reset);
    rows[k] = { pick, hex, row };
    pick.oninput = () => { touched = true; setVal(k, pick.value); };
    hex.oninput = () => { const v = norm(hex.value); if (v) { touched = true; cur[k] = v; pick.value = v; row.classList.remove("bad"); T.apply(overrides()); } };
    hex.onchange = () => { const v = norm(hex.value); if (v) setVal(k, v); else { row.classList.add("bad"); hex.value = cur[k]; say("Use a colour code like #ff00aa (3 or 6 letters/numbers after #).", 1); } };
    hex.onfocus = () => row.classList.remove("bad");
    reset.onclick = () => { touched = true; setVal(k, def[k]); };
    return row;
  })));

const preview = el("div", { className: "cprev", ariaLabel: "Live preview" });
preview.innerHTML =
  '<div class="pv-head"><span class="pv-logo">Pink Archive</span><span class="pv-pill">Home</span><span class="pv-pill cur">Gallery</span></div>' +
  '<div class="pv-body"><div class="pv-cards"><div class="pv-card"><i></i><b>Card one</b></div><div class="pv-card"><i></i><b>Card two</b></div><div class="pv-card"><i></i><b>Card three</b></div></div>' +
  '<p class="pv-row"><span>Text with a <u class="pv-link">link</u> and a <u class="pv-vis">visited link</u></span><span class="pv-focus">Focus ring</span></p>' +
  '<p class="pv-row"><button type="button" class="go">Main button</button><button type="button">Button</button><span class="pv-chip pv-sel">Selected</span><span class="pv-chip pv-danger">Delete</span><b class="pv-ok">Saved.</b><b class="pv-bad">Error.</b></p></div>' +
  '<div class="pv-foot">Footer</div>';

const save = el("button", { className: "go", type: "button", textContent: "Save colours" });
const resetAll = el("button", { type: "button", textContent: "Reset all to default" });
save.onclick = async () => {
  save.disabled = true;
  try {
    const o = overrides();
    await F.setDoc(ref, { ...o, updated: Date.now() });   // replaces the old copy, so reset colours disappear
    T.cache(o);
    say("Colours saved. They are live on every page now.");
  } catch (e) { say("Could not save: " + (e.code === "permission-denied" ? "sign in with the admin email first." : e.message), 1); }
  save.disabled = false;
};
resetAll.onclick = () => { touched = true; DEFS.forEach(d => setVal(d[0], d[3])); say("All colours are back to default here. Press Save colours to make it live."); };

root.replaceChildren(
  el("p", { textContent: "Type a colour code (like #ff00aa) or pick a colour. The whole site changes here instantly. Press Save colours to make it live for every visitor. Fonts and logo style are not changed here." }),
  preview, ...boxes, el("p", { className: "ab" }, save, resetAll), status);

/* Load what is saved now (only if nothing was edited yet). In safe mode (?theme=default) the saved colours are skipped. */
if (T.safe) say("Safe mode: default colours are shown. Press Save colours to replace the saved colours with these.");
else F.getDoc(ref).then(d => {
  if (touched) return;
  const v = d.exists() ? d.data() : {};
  DEFS.forEach(([k]) => setVal(k, norm(v[k]) || def[k]));
}).catch(() => {});
