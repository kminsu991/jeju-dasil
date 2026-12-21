{
const $ = id => document.getElementById(id);
let lang = "ko";
/* ---------- 언어 ----------
   한국어(ko), 영어(en), 중국어 간체(zh), 일본어(ja).
   L(한국어, 영어, 중국어, 일본어): 중국어·일본어를 따로 주지 않으면 영어 글을 zh.js·ja.js의 T 사전에서 찾아 바꿔요.
   사전에 없으면 영어로 보여요. zh.js, ja.js는 그 언어를 고를 때만 불러와요. */
const LANGS = { ko: ["한국어", "ko"], en: ["English", "en"], zh: ["中文(简体)", "zh-Hans"], ja: ["日本語", "ja"] };
const PACKS = { en: EN }; // 언어별 글 묶음 (zh, ja는 불러온 뒤에 생겨요)
const P = () => PACKS[lang] || EN;
const tr = s => typeof s === "string" ? (P().T?.[s] ?? s) : s;
const L = (ko, en, zh, ja) => lang === "ko" ? ko : lang === "en" ? en : lang === "zh" ? (zh ?? tr(en)) : (ja ?? tr(en)); // 지금 언어에 맞는 글 고르기
const REGION = { city:"제주시내", west:"애월·한림·한경", jocheon:"조천", seogwipo:"서귀포·중문", namwon:"남원", east:"표선·성산", andeok:"안덕" };
const MOOD = { field:"차밭", hanok:"한옥·전통", garden:"정원", view:"전망", exotic:"이국적", neat:"단정한 실내" };
const TEA = { green:["녹차·말차","#6f8f45"], black:["홍차·밀크티","#c2512b"], dark:["보이차·우롱차","#3c2a24"], herb:["꽃차·블렌딩","#dca52c"], hanbang:["쌍화차·대추차","#8c2f3c"] };
const QUIET = { quiet:"조용한 편", mid:"보통", busy:"붐비는 편", none:"정보 부족" };
const PARK = { yes:"주차 가능", near:"주변에 주차", none:"주차 확인 필요" };
const DAY = "일월화수목금토";
const colorOf = h => TEA[h.tea[0]]?.[1] || "#66757a";

/* ---------- 영업 상태 (한국 시각) ---------- */
function now() {
  const d = new Date(Date.now() + 9 * 3600e3);
  return { day: d.getUTCDay(), date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
}
const toMin = t => +t.slice(0, 2) * 60 + +t.slice(3);
const hoursOn = (h, day) => h.closed.includes(day) ? null : h.except?.[day] || h.hours;
function status(h) {
  const { day, min, date } = now(), t = hoursOn(h, day);
  if (h.until && date > h.until) return ["shut", L("이전 준비 중", "Relocating")];
  if (!t) return ["shut", L("오늘 휴무", "Closed today")];
  if (h.ask?.includes(day) && min < toMin(t[1])) return ["ask", L("영업 확인 필요", "Call to confirm")];
  if (min < toMin(t[0])) return ["open", L(`오늘 ${t[0]}에 열어요`, `Opens today at ${t[0]}`, `今天 ${t[0]} 开门`, `本日 ${t[0]} 開店`)];
  if (min < toMin(t[1])) return ["open", L(`${t[1]}까지 열어요`, `Open until ${t[1]}`, `营业至 ${t[1]}`, `${t[1]} まで営業`)];
  return ["shut", L("오늘 영업 끝", "Closed for today")];
}
const order = { open: 0, ask: 1, shut: 2 }, openFirst = (a, b) => order[status(a)[0]] - order[status(b)[0]];
const dayName = d => L(DAY[d] + "요일", P().DAY[d]);
const closedText = h => h.closed.length ? L("매주 ", "Every ") + h.closed.map(dayName).join(L(", ", " and ")) : L("정기 휴무 없음", "No regular days off");

/* ---------- 먹색 그림 ---------- */
function picture(h, wide) {
  if (h.photo) return `<div class="pic"><img src="${h.photo}" alt="${h.name}" loading="lazy"></div>`;
  const draw = ART[h.id] || ART[ART_BY_SCENE[h.scene]] || ART.houseoon;
  return `<div class="pic"><svg viewBox="${wide ? "-160 0 520 200" : "0 0 200 200"}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${draw(colorOf(h))}</svg></div>`;
}

/* 찻잔 모양 표시. 가운데가 (0,0), 너비 24 */
const cupShape = (c, line, w) => `<path d="M-12-7H12C12 3 7 8 0 8S-12 3-12-7Z" fill="${c}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/><path d="M-5 8.5H5" stroke="${line}" stroke-width="${w + .8}" stroke-linecap="round"/>`;

/* ---------- 내 찻집 (찜, 다녀왔어요) ----------
   로그인 없이 이 기기의 브라우저(localStorage "mine")에만 저장해요. { fav:[id…], been:{id:"2026-12-18"} } */
const MINE = { fav: [], been: {} };
try { Object.assign(MINE, JSON.parse(localStorage.getItem("mine")) || {}); } catch {}
const known = id => HOUSES.some(h => h.id === id);
if (!Array.isArray(MINE.fav)) MINE.fav = [];
if (!MINE.been || typeof MINE.been !== "object") MINE.been = {};
MINE.fav = MINE.fav.filter(known); for (const id in MINE.been) if (!known(id)) delete MINE.been[id];
const saveMine = () => { try { localStorage.setItem("mine", JSON.stringify(MINE)); return true; } catch { return false; } };
const isFav = id => MINE.fav.includes(id), isBeen = id => id in MINE.been;
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const localDate = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toLocaleDateString(L("ko", "en-GB", "zh-CN", "ja-JP"), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const dateText = s => { const [y, m, d] = s.split("-").map(Number); return L(`${y}년 ${m}월 ${d}일`, localDate(y, m, d), localDate(y, m, d), localDate(y, m, d)); };
function toggleMine(kind, id) {
  if (kind === "fav") MINE.fav = isFav(id) ? MINE.fav.filter(x => x !== id) : [id, ...MINE.fav];
  else isBeen(id) ? delete MINE.been[id] : MINE.been[id] = today();
  if (!saveMine()) alert(L("이 브라우저에서는 저장할 수 없어요. 개인정보 보호 모드라면 일반 모드로 열어 주세요.", "This browser can't save your list. If you're in private mode, open the page normally."));
  refreshMine(id);
  pushMine(id);
}
/* 로그인하면 내 찻집을 Supabase(my_places 표)에도 저장해서 다른 기기에서도 같은 목록을 봐요.
   account.js 가 window.jdCloud 를 만들어 줘요. 로그인하지 않으면 지금처럼 이 기기에만 남아요. */
const cloud = () => window.jdCloud?.on() ? window.jdCloud : null;
const rowOf = id => ({ house_id: id, fav: isFav(id), been_on: MINE.been[id] || null });
function pushMine(id) { const c = cloud(); if (c) isFav(id) || isBeen(id) ? c.put([rowOf(id)]) : c.del([id]); }
/* 서버 목록과 이 기기 목록을 합쳐요: 찜은 어느 한쪽에만 있어도 남기고, 다녀온 날은 더 이른 날을 남겨요.
   그다음 서버와 다른 것만 서버에 보내요 (저장에 실패했던 것도 이때 다시 보내져요). */
let syncing = false;
async function syncMine() {
  const c = cloud(); if (!c || syncing) return;
  syncing = true;
  try {
    const rows = await c.list(); if (!rows || !cloud()) return;
    const server = {};
    for (const r of rows) {
      if (!known(r.house_id)) continue;
      server[r.house_id] = r;
      if (r.fav && !isFav(r.house_id)) MINE.fav.push(r.house_id);
      if (r.been_on && (!isBeen(r.house_id) || r.been_on < MINE.been[r.house_id])) MINE.been[r.house_id] = r.been_on;
    }
    saveMine();
    const ids = new Set([...MINE.fav, ...Object.keys(MINE.been)]);
    const send = [...ids].filter(id => { const s = server[id]; return !s || s.fav !== isFav(id) || (s.been_on || null) !== (MINE.been[id] || null); }).map(rowOf);
    if (send.length) await c.put(send);
    refreshMine();
  } finally { syncing = false; }
}
/* 로그인하면 합치고, 로그아웃하면 이 기기의 목록을 지워요 (서버에는 남아 있어서 다시 로그인하면 돌아와요) */
addEventListener("jd-auth", e => {
  const { id, why } = e.detail || {};
  if (id) syncMine();
  else if (why === "logout") { MINE.fav = []; MINE.been = {}; saveMine(); try { localStorage.removeItem("mineShot"); } catch {} refreshMine(); }
});

/* ---------- 필터 ---------- */
const CHIPS = [
  ["open", "오늘 여는 곳", h => status(h)[0] === "open"],
  ["quiet", "조용한 곳", h => h.quiet === "quiet"],
  ["solo", "혼자 좋은 곳", h => h.solo],
  ["park", "주차 가능", h => h.park === "yes"],
  ["cls", "다도 체험·모임", h => h.cls],
  ["fav", "찜한 곳", h => isFav(h.id)]
];
const on = new Set();
const fill = (el, obj) => { const v = el.value; el.innerHTML = `<option value="">${L("전체", "All")}</option>` + Object.entries(obj).map(([k, v]) => `<option value="${k}">${Array.isArray(v) ? v[0] : v}</option>`).join(""); el.value = v; };
const cupIcon = c => `<svg class="ico" viewBox="-15 -13 30 25" aria-hidden="true">${cupShape(c, "#fff", 2.4)}</svg>`;


let shown = HOUSES;
function filter() {
  const q = $("q").value.trim().toLowerCase().replace(/\s/g, ""), r = $("fRegion").value, m = $("fMood").value, t = $("fTea").value;
  return HOUSES.filter(h =>
    (!r || h.region === r) && (!m || h.mood.includes(m)) && (!t || h.tea.includes(t)) &&
    CHIPS.every(c => !on.has(c[0]) || c[2](h)) &&
    (!q || words[h.id].toLowerCase().replace(/\s/g, "").includes(q)));
}
/* 중국어·일본어 화면에서는 찻집 이름이 영어라서, 현지에서 간판·지도로 찾기 쉽게 한국어 이름을 함께 보여 줘요 */
const koName = h => lang === "zh" || lang === "ja" ? `<small class="koname" lang="ko">${h.ko.name}</small>` : "";
function card(h, s = status(h), why = "", wide = false, num = 0) {
  return `<button class="card${wide ? " wide" : ""}" data-id="${h.id}">${picture(h, wide)}<div><h2>${num ? `<span class="num">${num}</span>` : ""}${h.name}${koName(h)}</h2><p class="where">${REGION[h.region]}${h.tea.length ? " · " + h.tea.map(t => TEA[t][0]).join(", ") : ""}</p><p class="desc">${h.desc}</p><p class="facts"><span class="${s[0]}">${s[1]}</span><span>${h.quiet === "none" ? L("한적함 정보 부족", "Quietness unknown") : QUIET[h.quiet]}</span><span>${PARK[h.park]}</span>${h.book ? "<span>" + L("예약제", "Booking only") + "</span>" : ""}${isFav(h.id) ? `<span class="mk">♥ ${L("찜", "Saved")}</span>` : ""}${isBeen(h.id) ? `<span class="mk">✓ ${L("다녀옴", "Visited")}</span>` : ""}</p>${why ? `<p class="why">${why}</p>` : ""}</div></button>`;
}
function render(fit) {
  shown = filter().sort(openFirst); // 오늘 여는 곳부터
  const any = $("q").value || $("fRegion").value || $("fMood").value || $("fTea").value || on.size;
  $("count").textContent = any ? L(`조건에 맞는 찻집 ${shown.length}곳`, `${shown.length} ${shown.length === 1 ? "teahouse matches" : "teahouses match"}`, `符合条件的茶馆 ${shown.length} 家`, `条件に合う茶房 ${shown.length} 軒`) : L(`찻집 ${shown.length}곳`, `${shown.length} teahouses`, `茶馆 ${shown.length} 家`, `茶房 ${shown.length} 軒`);
  $("reset").hidden = !any;
  $("list").innerHTML = shown.length ? shown.map(h => `<li>${card(h)}</li>`).join("")
    : `<li class="empty"><h2>${L("맞는 찻집이 없어요", "No teahouses match")}</h2><p>${L("조건을 하나 빼거나 지역을 넓혀 보세요.", "Try removing a filter or choosing a wider area.")}</p></li>`;
  if (fit) any && shown.length ? fitTo(shown) : view = { ...FULL };
  drawPins();
}
$("filters").addEventListener("submit", e => e.preventDefault());
$("filters").addEventListener("input", () => render(true));
$("chips").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  const k = b.dataset.k; on.has(k) ? on.delete(k) : on.add(k);
  b.setAttribute("aria-pressed", on.has(k)); render(true);
});
function clearAll() {
  $("filters").reset(); on.clear();
  document.querySelectorAll("#chips button").forEach(b => b.setAttribute("aria-pressed", false));
}
$("reset").addEventListener("click", () => { clearAll(); render(true); });

/* ---------- 지도 ---------- */
const K = .835, px = lng => (lng - 126) * 1e4 * K, py = lat => 6000 - (lat - 33) * 1e4;
const FULL = { x: 1130, y: 130, w: 7120, h: 4200 };
let view = { ...FULL }, hot = null;
const map = $("map");
const path = s => "M" + s.split(" ").map(p => { const [a, b] = p.split(","); return (a * K).toFixed(0) + " " + (6000 - b); }).join("L") + "Z";
const land = path(COAST), both = land + path(UDO);
const hx = px(126.5292), hy = py(33.3617);
const mound = ([name, lat, lng, size, kind]) => {
  const x = px(lng), y = py(lat), a = size;
  if (kind === "crown") return `<path d="M${x - a} ${y + a * .4}L${x - a * .62} ${y - a * .3}L${x - a * .36} ${y - a * .12}L${x - a * .1} ${y - a * .38}L${x + a * .16} ${y - a * .14}L${x + a * .42} ${y - a * .36}L${x + a * .66} ${y - a * .2}L${x + a} ${y + a * .4}Z" fill="#65776f"/>`;
  if (kind === "dome") return `<path d="M${x - a} ${y + a * .4}C${x - a * .8} ${y - a * .7} ${x - a * .3} ${y - a} ${x} ${y - a}S${x + a * .8} ${y - a * .7} ${x + a} ${y + a * .4}Z" fill="#65776f"/><path d="M${x + a * .2} ${y - a * .96}C${x + a * .75} ${y - a * .7} ${x + a * .85} ${y - a * .3} ${x + a} ${y + a * .4}H${x + a * .3}C${x + a * .6} ${y - a * .1} ${x + a * .4} ${y - a * .6} ${x + a * .2} ${y - a * .96}Z" fill="#4f615a"/>`;
  return `<path d="M${x - a} ${y + a * .35}C${x - a * .55} ${y + a * .2} ${x - a * .4} ${y - a * .38} ${x - a * .24} ${y - a * .42}Q${x} ${y - a * .2} ${x + a * .24} ${y - a * .42}C${x + a * .4} ${y - a * .38} ${x + a * .55} ${y + a * .2} ${x + a} ${y + a * .35}Z" fill="#8a9b91"/><path d="M${x + a * .24} ${y - a * .42}C${x + a * .4} ${y - a * .38} ${x + a * .55} ${y + a * .2} ${x + a} ${y + a * .35}H${x + a * .2}C${x + a * .42} ${y + a * .05} ${x + a * .2} ${y - a * .15} ${x + a * .24} ${y - a * .42}Z" fill="#6f8278"/>`;
};
const wave = (x, y, s) => `<path d="M${x} ${y}q${45 * s}-${38 * s} ${90 * s} 0t${90 * s} 0t${90 * s} 0" fill="none" stroke="#7d9aa0" stroke-width="13" stroke-linecap="round" opacity=".55"/>`;
map.innerHTML = `<defs><radialGradient id="wash"><stop offset="0" stop-color="#74857d"/><stop offset=".4" stop-color="#a9b7ac"/><stop offset=".75" stop-color="#d3dbd0"/><stop offset="1" stop-color="#e9ece4" stop-opacity="0"/></radialGradient><clipPath id="isl"><path d="${both}"/></clipPath></defs>
<path d="${both}" fill="none" stroke="#3a5761" stroke-width="420" stroke-linejoin="round" opacity=".5"/><path d="${both}" fill="none" stroke="#45646d" stroke-width="230" stroke-linejoin="round" opacity=".7"/><path d="${both}" fill="none" stroke="#5f8088" stroke-width="80" stroke-linejoin="round" opacity=".8"/>
${[[1500, 1100, 1.1], [2250, 700, .9], [4300, 430, 1], [6900, 480, .8], [7350, 3000, 1.1], [6300, 3550, 1], [4700, 3950, 1.1], [3300, 3800, .9], [1300, 3700, 1]].map(w => wave(...w)).join("")}
<path d="${both}" fill="#1c2f37" opacity=".35" transform="translate(22 40)"/><path id="land" d="${both}" fill="#e9ece4"/><g clip-path="url(#isl)"><ellipse cx="${hx}" cy="${hy}" rx="2500" ry="1150" fill="url(#wash)"/>
<path d="M${hx - 980} ${hy + 250}C${hx - 620} ${hy + 190} ${hx - 440} ${hy + 30} ${hx - 300} ${hy - 20}S${hx + 120} ${hy + 60} ${hx + 420} ${hy - 10}S${hx + 700} ${hy + 200} ${hx + 980} ${hy + 250}Z" fill="#82938a" opacity=".75"/>
<path d="M${hx - 640} ${hy + 190}C${hx - 330} ${hy + 130} ${hx - 210} ${hy - 170} ${hx - 90} ${hy - 215}Q${hx} ${hy - 165} ${hx + 90} ${hy - 215}C${hx + 220} ${hy - 150} ${hx + 340} ${hy + 130} ${hx + 640} ${hy + 190}Z" fill="#4f5f5d"/><path d="M${hx + 90} ${hy - 215}C${hx + 220} ${hy - 150} ${hx + 340} ${hy + 130} ${hx + 640} ${hy + 190}H${hx + 60}C${hx + 190} ${hy + 60} ${hx + 60} ${hy - 80} ${hx + 90} ${hy - 215}Z" fill="#384644"/><path d="M${hx - 90} ${hy - 215}Q${hx} ${hy - 165} ${hx + 90} ${hy - 215}L${hx + 130} ${hy - 150}L${hx + 70} ${hy - 120}L${hx + 20} ${hy - 145}L${hx - 50} ${hy - 105}L${hx - 130} ${hy - 150}Z" fill="#f3f4ef"/></g>
${OREUM.map(mound).join("")}<g id="names"></g><g id="pins"></g>`;

function scale() { // 화면 1px이 지도 좌표로 얼마인지
  const b = map.getBoundingClientRect();
  return b.width ? Math.max(view.w / b.width, view.h / b.height) : 8;
}
const esc = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const landPath = $("land"), isLand = (x, y) => landPath.isPointInFill(new DOMPoint(x, y)); // 지명이 바다로 나가지 않게

const wide = s => L(1, .56, 1, 1) * s.length; // 한글 한 글자 너비를 1로 본 글 길이
const placeName = s => L(s, P().PLACES?.[s] || EN.PLACES[s] || s);
function drawPins() {
  map.setAttribute("viewBox", `${view.x} ${view.y} ${view.w} ${view.h}`);
  const u = scale(), groups = [], close = view.w < 4200;
  for (const h of shown) {
    const x = px(h.lng), y = py(h.lat);
    const g = groups.find(g => Math.hypot(g.x - x, g.y - y) < 29 * u);
    if (g && view.w > 260) { g.list.push(h); g.x = g.list.reduce((a, i) => a + px(i.lng), 0) / g.list.length; g.y = g.list.reduce((a, i) => a + py(i.lat), 0) / g.list.length; }
    else groups.push({ x, y, list: [h] });
  }

  /* 글자 자리 잡기: 이미 놓인 찻잔이나 글자와 겹치지 않는 곳만 사용 */
  const taken = groups.map(g => { const r = (g.list.length > 1 ? 20 : 14) * u; return [g.x - r, g.y - r * 1.2, g.x + r, g.y + r]; });
  const hit = b => taken.some(t => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);

  const labels = groups.map(g => { // 찻집 이름은 오른쪽, 왼쪽, 아래, 위 순서로
    const h = g.list[0], isHot = h.id === hot;
    if (g.list.length > 1 || !(close || isHot)) return "";
    const w = wide(h.name) * 15 * u;
    const box = s => [s[0] + s[3], s[1] - 13 * u, s[0] + s[3] + w, s[1] + 4 * u];
    const spots = [[g.x + 18 * u, g.y + 5 * u, "start", 0], [g.x - 18 * u, g.y + 5 * u, "end", -w], [g.x, g.y + 30 * u, "middle", -w / 2], [g.x, g.y - 23 * u, "middle", -w / 2]];
    const inside = s => box(s)[0] > view.x && box(s)[2] < view.x + view.w;
    const s = spots.find(s => inside(s) && !hit(box(s))) || (isHot && (spots.find(inside) || spots[0]));
    if (!s) return "";
    taken.push(box(s));
    return `<text x="${s[0]}" y="${s[1]}" text-anchor="${s[2]}" font-size="${15 * u}" font-weight="600" fill="#1c2527" stroke="#f3f4ef" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round" pointer-events="none">${esc(h.name)}</text>`;
  }).join("");

  const place = (text, x, y0, size, color, shifts = [0], onLand = false) => {
    const w = wide(text) * size * .52 * u, box = y => [x - w, y - size * .9 * u, x + w, y + size * .3 * u];
    const d = shifts.find(d => { const b = box(y0 + d * u); return !hit(b) && (!onLand || (isLand(b[0], b[1]) && isLand(b[2], b[1]) && isLand(b[0], b[3]) && isLand(b[2], b[3]))); });
    if (d === undefined) return "";
    taken.push(box(y0 + d * u));
    return `<text x="${x}" y="${y0 + d * u}" text-anchor="middle" font-size="${size * u}" fill="${color}" font-family="Gowun Batang,Batang,serif"${color === "#566860" ? ` stroke="#e9ece4" stroke-width="${4 * u}" stroke-linejoin="round" paint-order="stroke"` : ""}>${text}</text>`;
  };
  $("names").innerHTML = place(placeName("한라산"), hx, hy + 250 + 13 * u, 15, "#26312f")
    + TOWNS.map(t => place(placeName(t[0]), px(t[2]), py(t[1]), 14, "#43514e", [0, 32, -26], true)).join("")
    + (view.w < 5200 ? OREUM.map(o => place(placeName(o[0]), px(o[2]), py(o[1]) + o[3] * .4 + 14 * u, 13, o[0] === "성산일출봉" ? "#dfe8e4" : "#566860")).join("") : "");

  $("pins").innerHTML = groups.map((g, i) => {
    const many = g.list.length > 1, h = g.list[0], isHot = g.list.some(a => a.id === hot);
    const z = (many ? 1.45 : 1) * (isHot ? 1.25 : 1) * u, line = isHot ? "#e0ab35" : "#fff";
    const name = g.list.map(a => a.name).join(", ");
    return `<g class="pin" data-i="${i}" tabindex="0" role="button" aria-label="${esc(name)}${many ? L(` ${g.list.length}곳, 확대`, `. ${g.list.length} teahouses, zoom in`, `，${g.list.length} 家茶馆，放大`, `、茶房 ${g.list.length} 軒、拡大`) : ""}"><title>${esc(name)}</title>
      <circle cx="${g.x}" cy="${g.y}" r="${22 * u}" fill="transparent"/>
      <ellipse cx="${g.x}" cy="${g.y + 11 * z}" rx="${11 * z}" ry="${3 * z}" fill="#16242a" opacity=".3"/>
      <g class="ring" transform="translate(${g.x} ${g.y}) scale(${z})">${cupShape(many ? "#22363e" : colorOf(h), line, 2.6)}${many ? "" : `<path d="M-3-12q-3-3 0-6M3-12q-3-3 0-6" fill="none" stroke="#53645f" stroke-width="1.5" stroke-linecap="round"/>`}</g>
      ${many ? `<text x="${g.x}" y="${g.y + 5 * u}" text-anchor="middle" font-size="${14 * u}" font-weight="600" fill="#fff">${g.list.length}</text>` : ""}</g>`;
  }).join("") + labels;
  pins = groups;
}
let pins = [];
function setView(cx, cy, w) {
  w = Math.min(FULL.w, Math.max(220, w));
  const h = w * FULL.h / FULL.w;
  view = { w, h, x: Math.min(FULL.x + FULL.w - w, Math.max(FULL.x, cx - w / 2)), y: Math.min(FULL.y + FULL.h - h, Math.max(FULL.y, cy - h / 2)) };
}
function fitTo(list) {
  const xs = list.map(h => px(h.lng)), ys = list.map(h => py(h.lat));
  const a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
  setView((a + b) / 2, (c + d) / 2, Math.max((b - a) * 1.5, (d - c) * 1.5 * FULL.w / FULL.h, 1300));
}
function zoom(f, cx = view.x + view.w / 2, cy = view.y + view.h / 2) { setView(cx, cy, view.w * f); drawPins(); }
$("zoomIn").onclick = () => zoom(.6);
$("zoomOut").onclick = () => zoom(1 / .6);
$("zoomAll").onclick = () => { view = { ...FULL }; drawPins(); };

function tapPin(g) {
  if (g.list.length === 1) return openDetail(g.list[0].id);
  const xs = g.list.map(h => px(h.lng)), ys = g.list.map(h => py(h.lat));
  const span = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * FULL.w / FULL.h);
  setView((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.min(view.w * .6, span * 1.8));
  drawPins();
}
let drag = null, moved = false;
map.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; moved = false; });
addEventListener("pointermove", e => {
  if (!drag) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) < 6) return;
  moved = true; map.classList.add("drag");
  const u = scale();
  setView(drag.vx - dx * u + view.w / 2, drag.vy - dy * u + view.h / 2, view.w); drawPins();
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { drag = null; map.classList.remove("drag"); });
map.addEventListener("click", e => { const p = e.target.closest(".pin"); if (p && !moved) tapPin(pins[p.dataset.i]); });
map.addEventListener("keydown", e => { const p = e.target.closest(".pin"); if (p && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); tapPin(pins[p.dataset.i]); } });
map.addEventListener("dblclick", e => { if (!e.target.closest(".pin")) zoom(.6); });
const sizeWatch = new ResizeObserver(drawPins); sizeWatch.observe(map);

/* 목록에 올리면 지도에 표시 */
function setHot(id) { if (hot !== id) { hot = id; drawPins(); } }
$("list").addEventListener("pointerover", e => setHot(e.target.closest(".card")?.dataset.id || null));
$("list").addEventListener("pointerleave", () => setHot(null));
$("list").addEventListener("focusin", e => setHot(e.target.closest(".card")?.dataset.id || null));

/* ---------- 상세 ---------- */
const dlg = $("detail");
function openDetail(id) {
  const h = HOUSES.find(x => x.id === id), s = status(h), q = encodeURIComponent("제주 " + h.ko.name);
  const row = (a, b, c) => `<div><dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ""}</dd></div>`;
  const ex = h.except ? Object.entries(h.except).map(([d, t]) => L(`${DAY[d]}요일은 ${t[0]}~${t[1]}`, `${EN.DAY[d]}s ${t[0]}–${t[1]}`, `${P().DAY[d]} ${t[0]}–${t[1]}`, `${P().DAY[d]}は ${t[0]}–${t[1]}`)).join(", ") + ". " : "";
  dlg.innerHTML = `<div class="shutbar"><button class="close" id="dClose">${L("닫기", "Close")}</button></div><div class="hero">${picture(h, true)}</div><div class="body">
    <h2 id="dName">${h.name}${L("", `<small lang="ko">${h.ko.name}</small>`)}</h2><p class="where">${REGION[h.region]} · ${h.mood.map(m => MOOD[m]).join(", ")}</p><p class="lead">${h.desc}</p>
    <div class="marks">${markBtns(h.id)}</div>
    <dl>${row(L("오늘", "Today"), `<span class="${s[0]}">${s[1]}</span>`, s[0] === "ask" ? L("오늘 여는지 자료마다 달라요. 전화로 확인하고 가세요.", "Sources disagree about today. Please call before you go.") : L("등록된 영업시간 기준", "Based on listed hours"))}
    ${row(L("영업시간", "Hours"), h.hours.join(L("~", "–")), ex + (h.hoursNote || ""))}
    ${row(L("쉬는 날", "Days off"), closedText(h))}
    ${row(L("주차", "Parking"), PARK[h.park], h.parkNote)}
    ${row(L("한적한 정도", "How quiet"), QUIET[h.quiet], h.quietNote)}
    ${h.solo ? row(L("혼자 가기", "Going solo"), L("좋아요", "Good choice"), h.solo) : ""}
    ${h.cls ? row(L("체험·모임", "Classes"), L("있어요", "Available"), h.cls) : ""}
    ${row(L("차와 다식", "Menu"), h.menu.join("<br>"))}
    ${h.book ? row(L("예약", "Booking"), L("미리 예약하세요", "Please book ahead")) : ""}
    ${row(L("주소", "Address"), h.addr, L("", `<span lang="ko">${h.ko.addr}</span>`) + (h.approx ? L("", "<br>") + L("지도 표시는 길 이름 기준의 대략적인 위치예요.", "The map marker is approximate, based on the street name.") : ""))}
    ${h.tel ? row(L("전화", "Phone"), `<a href="tel:${h.tel}">${h.tel}</a>`) : ""}</dl>
    <p class="srcs">${L("정보 출처", "Sources")}: ${h.src.map(x => `<a target="_blank" rel="noopener" href="${x[1]}">${L(x[0], P().SOURCES?.[x[0]] || EN.SOURCES[x[0]] || x[0])}</a>`).join(", ")} (${L(CHECKED + " 확인", "checked " + checkedText(), checkedText() + " 确认", checkedText() + " 確認")})</p></div>
    <div class="go dock">${h.tel ? `<a class="btn main" href="tel:${h.tel}">${L("전화하기", "Call")}</a>` : ""}<a class="btn" target="_blank" rel="noopener" href="https://map.naver.com/p/search/${q}">${L("네이버 지도", "Naver Map")}</a><a class="btn" target="_blank" rel="noopener" href="https://map.kakao.com/?q=${q}">${L("카카오맵", "KakaoMap")}</a></div>`;
  dlg.showModal(); dlg.scrollTop = 0;
  $("dClose").onclick = () => dlg.close();
}
dlg.addEventListener("click", e => { if (e.target === dlg) dlg.close(); });
function markBtns(id) {
  return `<button type="button" class="mark" data-mark="fav" data-id="${id}" aria-pressed="${isFav(id)}">${isFav(id) ? "♥ " + L("찜했어요", "Saved") : "♡ " + L("찜하기", "Save")}</button>` +
    `<button type="button" class="mark" data-mark="been" data-id="${id}" aria-pressed="${isBeen(id)}">${isBeen(id) ? "✓ " + L("다녀왔어요", "Visited") + `<small>${dateText(MINE.been[id])}</small>` : L("다녀왔어요", "I've been")}</button>`;
}
document.addEventListener("click", e => { const b = e.target.closest("[data-mark]"); if (b) { e.stopPropagation(); toggleMine(b.dataset.mark, b.dataset.id); } }, true);
/* 찜이나 다녀왔어요를 바꾸면 보이는 곳을 모두 새로 그림 */
function refreshMine(id) {
  new Set([...document.querySelectorAll(`.marks [data-id="${id}"]`)].map(b => b.parentNode)).forEach(m => m.innerHTML = markBtns(id));
  if (!$("mine").hidden) showMine(); else if (!$("finder").hidden) render();
  navMine();
}
const navMine = () => { const n = MINE.fav.length + Object.keys(MINE.been).length; $("navMine").innerHTML = L("내 찻집", "My list") + (n ? ` <span class="ncount">${n}</span>` : ""); };

/* ---------- 내 찻집 화면 (#mine) ---------- */
function mineCard(h, sub) {
  return `<li class="mrow"><button class="card" data-id="${h.id}">${picture(h)}<div><h2>${h.name}${koName(h)}</h2><p class="where">${REGION[h.region]}</p>${sub ? `<p class="why">${sub}</p>` : ""}</div></button><div class="marks">${markBtns(h.id)}</div></li>`;
}
function showMine() {
  const by = id => HOUSES.find(h => h.id === id);
  const fav = MINE.fav.map(by), been = Object.entries(MINE.been).sort((a, b) => b[1] < a[1] ? -1 : 1).map(([id, d]) => [by(id), d]);
  const q = $("mQ").value.trim().toLowerCase().replace(/\s/g, "");
  const found = q ? HOUSES.filter(h => words[h.id].toLowerCase().replace(/\s/g, "").includes(q)).slice(0, 10) : [];
  $("mFound").innerHTML = q ? (found.length ? found.map(h => mineCard(h)).join("") : `<li class="empty"><p>${L("맞는 찻집이 없어요. 이름의 일부만 넣어 보세요.", "No teahouses match. Try part of the name.")}</p></li>`) : "";
  $("mFoundNote").textContent = q ? L(`찾은 찻집 ${found.length}곳${found.length === 10 ? " (앞의 10곳만 보여요. 더 자세히 적어 보세요)" : ""}`, `${found.length} found${found.length === 10 ? " (first 10 only; try a longer search)" : ""}`, `找到 ${found.length} 家${found.length === 10 ? "（只显示前 10 家，请输入更多文字）" : ""}`, `${found.length} 軒見つかりました${found.length === 10 ? "（最初の10軒のみ。もう少し詳しく入力してください）" : ""}`) : "";
  $("mFavH").textContent = L(`찜한 곳 ${fav.length}곳`, `Saved (${fav.length})`, `收藏（${fav.length}）`, `保存（${fav.length}）`);
  $("mBeenH").textContent = L(`다녀온 곳 ${been.length}곳`, `Visited (${been.length})`, `去过（${been.length}）`, `訪問済み（${been.length}）`);
  const none = t => `<li class="empty"><p>${t}</p></li>`;
  $("mFav").innerHTML = fav.length ? fav.map(h => mineCard(h)).join("") : none(L("아직 없어요. 위에서 찻집을 찾아 '찜하기'를 눌러 보세요.", "Nothing yet. Find a teahouse above and tap Save."));
  $("mBeen").innerHTML = been.length ? been.map(([h, d]) => mineCard(h, L(dateText(d) + "에 다녀옴", "Visited " + dateText(d), dateText(d) + " 去过", dateText(d) + " 訪問"))).join("") : none(L("아직 없어요. 다녀온 찻집에서 '다녀왔어요'를 눌러 보세요.", "Nothing yet. Tap I've been on a teahouse you visited."));
}
$("mQ").addEventListener("input", showMine);
$("mForm").addEventListener("submit", e => e.preventDefault());
/* ---------- 내 찻집을 그림(PNG)으로 저장하고 다시 보기 ----------
   - 이미지로 저장: 찜한 곳과 다녀온 곳을 그림으로 그려 내려받아요. 마지막 그림은 이 기기에도 보관해요(localStorage "mineShot").
   - 저장한 이미지 보기: 마지막으로 저장한 그림을 보여 줘요. 다른 그림 파일을 골라 볼 수도 있어요.
   그림 파일 안에는 목록(찻집 id와 날짜)이 글자로 함께 들어 있어서, 그 그림으로 목록을 되살릴 수 있어요. */
const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = u8 => { let c = 0xFFFFFFFF; for (const b of u8) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
/* PNG 안에 tEXt 칸("jeju-dasil")으로 목록을 넣고, 꺼내기 (다실 지도에서 저장한 "dasil-map" 그림도 읽어요) */
function pngPut(buf, text) {
  const u8 = new Uint8Array(buf), body = new TextEncoder().encode("jeju-dasil\0" + text);
  const chunk = new Uint8Array(12 + body.length), dv = new DataView(chunk.buffer);
  dv.setUint32(0, body.length); chunk.set([116, 69, 88, 116], 4); chunk.set(body, 8);
  dv.setUint32(8 + body.length, crc32(chunk.subarray(4, 8 + body.length)));
  const at = 33; // PNG 표시 8바이트 + IHDR 칸 25바이트 뒤
  const out = new Uint8Array(u8.length + chunk.length); out.set(u8.subarray(0, at)); out.set(chunk, at); out.set(u8.subarray(at), at + chunk.length);
  return out;
}
function pngGet(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer);
  if (u8.length < 8 || u8[1] !== 80 || u8[2] !== 78 || u8[3] !== 71) return null;
  for (let i = 8; i + 12 <= u8.length;) {
    const len = dv.getUint32(i), type = String.fromCharCode(...u8.subarray(i + 4, i + 8));
    if (type === "tEXt") { const t = new TextDecoder("latin1").decode(u8.subarray(i + 8, i + 8 + len)); const k = ["jeju-dasil\0", "dasil-map\0"].find(k => t.startsWith(k)); if (k) return t.slice(k.length); }
    if (type === "IEND") break;
    i += 12 + len;
  }
  return null;
}
function drawShot() {
  const css = getComputedStyle(document.documentElement), v = n => css.getPropertyValue(n).trim();
  const by = id => HOUSES.find(h => h.id === id);
  const fav = MINE.fav.map(by), been = Object.entries(MINE.been).sort((a, b) => b[1] < a[1] ? -1 : 1).map(([id, d]) => [by(id), d]);
  const W = 1080, pad = 72, row = 84, sans = v("--sans"), serif = v("--serif");
  const H = 320 + 110 + Math.max(fav.length, 1) * row + 110 + Math.max(been.length, 1) * row + 120;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d");
  const cut = (t, w) => { if (g.measureText(t).width <= w) return t; while (t && g.measureText(t + "…").width > w) t = t.slice(0, -1); return t + "…"; };
  g.fillStyle = v("--paper"); g.fillRect(0, 0, W, H);
  g.fillStyle = v("--deep"); g.fillRect(0, 0, W, 240);
  g.fillStyle = v("--gold"); g.font = `600 28px ${sans}`; g.fillText(L("제주다실", "Jeju Dasil", "济州茶室", "済州茶室"), pad, 90);
  g.fillStyle = "#f3f4ef"; g.font = `700 64px ${serif}`; g.fillText(L("내 찻집", "My teahouses"), pad, 170);
  g.fillStyle = "#c9d6d6"; g.font = `400 26px ${sans}`; g.fillText(L(`${dateText(today())}에 저장`, `Saved ${dateText(today())}`, `${dateText(today())} 保存`, `${dateText(today())} 保存`), pad, 214);
  let y = 320;
  const section = (title, items, sub, none) => {
    g.fillStyle = v("--sea"); g.font = `700 38px ${serif}`; g.fillText(title, pad, y); y += 30;
    g.fillStyle = v("--line"); g.fillRect(pad, y, W - pad * 2, 2); y += 20;
    if (!items.length) { g.fillStyle = v("--soft"); g.font = `400 28px ${sans}`; g.fillText(none, pad, y + 44); y += row; }
    items.forEach((it, i) => {
      const h = Array.isArray(it) ? it[0] : it;
      g.fillStyle = v("--ink"); g.font = `600 32px ${sans}`; g.fillText(cut(`${i + 1}. ${h.name}`, 600), pad, y + 40);
      g.fillStyle = v("--soft"); g.font = `400 24px ${sans}`;
      const right = sub(it); g.fillText(cut(right, 300), W - pad - Math.min(g.measureText(right).width, 300), y + 40);
      g.fillText(cut(REGION[h.region], 600), pad + 34, y + 72);
      y += row;
    });
    y += 90;
  };
  section(L(`찜한 곳 ${fav.length}곳`, `Saved (${fav.length})`, `收藏（${fav.length}）`, `保存（${fav.length}）`), fav, () => "", L("아직 찜한 곳이 없어요.", "No saved teahouses yet."));
  section(L(`다녀온 곳 ${been.length}곳`, `Visited (${been.length})`, `去过（${been.length}）`, `訪問済み（${been.length}）`), been, it => dateText(it[1]), L("아직 다녀온 곳이 없어요.", "No visits yet."));
  g.fillStyle = v("--soft"); g.font = `400 22px ${sans}`; g.fillText("jeju-dasil.vercel.app", pad, H - 50);
  return c;
}
const keepShot = (url, date) => { try { localStorage.setItem("mineShot", JSON.stringify({ url, date })); return true; } catch { return false; } };
$("mSave").onclick = () => {
  const c = drawShot();
  c.toBlob(async blob => {
    const data = JSON.stringify({ saved: today(), fav: MINE.fav, been: MINE.been });
    const png = new Blob([pngPut(await blob.arrayBuffer(), data)], { type: "image/png" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(png); a.download = `jeju-dasil-my-list-${today()}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(png); });
    $("mMsg").textContent = keepShot(url, today())
      ? L("이미지로 저장했어요. '저장한 이미지 보기'로 언제든 다시 볼 수 있어요.", "Saved as an image. Tap View saved image to see it again.")
      : L("이미지로 내려받았어요. 그림이 커서 이 기기에는 보관하지 못했어요.", "Downloaded the image. It was too large to keep on this device.");
  }, "image/png");
};
/* 저장한 그림 보여 주기 */
const shotDlg = $("mshot");
shotDlg.addEventListener("click", e => { if (e.target === shotDlg || e.target.closest("[data-close]")) shotDlg.close(); });
let shotData = null;
function showShot(url, date, data) {
  shotData = data;
  $("shotBody").innerHTML = url
    ? `<p class="mnote">${date ? L(`${dateText(date)}에 저장한 이미지예요.`, `Image saved ${dateText(date)}.`, `${dateText(date)} 保存的图片。`, `${dateText(date)} に保存した画像です。`) : ""}</p><img src="${url}" alt="${L("저장한 내 찻집 목록 그림", "Saved image of my teahouse list")}">`
    : `<p>${L("아직 저장한 이미지가 없어요. 먼저 '이미지로 저장'을 눌러 주세요.", "No saved image yet. Tap Save as an image first.")}</p>`;
  $("shotAdd").hidden = !data;
  if (!shotDlg.open) shotDlg.showModal();
}
const listIn = buf => { let d = null; try { d = JSON.parse(pngGet(buf)); } catch {} return d && Array.isArray(d.fav) && d.been && typeof d.been === "object" ? d : null; };
$("mOpen").onclick = () => {
  let s = null; try { s = JSON.parse(localStorage.getItem("mineShot")); } catch {}
  let data = null; try { data = listIn(Uint8Array.from(atob(s.url.split(",")[1]), c => c.charCodeAt(0)).buffer); } catch {}
  showShot(s?.url, s?.date, data);
};
$("shotFile").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  if (!/^image\//.test(f.type)) return showShot(null);
  const buf = await f.arrayBuffer();
  const data = listIn(buf);
  showShot(URL.createObjectURL(new Blob([buf], { type: f.type })), data?.saved, data);
};
/* 그림 안에 든 목록을 내 찻집에 더하기 (이미 있는 것은 그대로) */
$("shotAdd").onclick = () => {
  if (!shotData) return;
  let n = 0;
  for (const id of shotData.fav) if (typeof id === "string" && known(id) && !isFav(id)) { MINE.fav.push(id); n++; }
  for (const [id, d] of Object.entries(shotData.been)) if (known(id) && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isBeen(id)) { MINE.been[id] = d; n++; }
  saveMine(); refreshMine(); shotDlg.close(); syncMine();
  $("mMsg").textContent = L(`그림 속 목록에서 ${n}개를 더했어요. 이미 있던 것은 그대로 두었어요.`, `Added ${n} from the image. Items you already had were kept.`, `已从图片中添加 ${n} 项，原有的项目保持不变。`, `画像から ${n} 件を追加しました。すでにあったものはそのままです。`);
};
document.addEventListener("click", e => { const c = e.target.closest(".card"); if (c) openDetail(c.dataset.id); });

/* ---------- 나의 차 유형 ---------- */
const TYPES = {
  green: ["고요한 녹차형", "혼자만의 시간에서 힘을 얻는 사람이에요. 화려한 것보다 맑고 담백한 것을 오래 좋아합니다.", "세작이나 말차처럼 쌉싸름하고 맑은 차가 어울려요."],
  black: ["다정한 홍차형", "좋은 자리에 사람을 부르고 싶어 하는 사람이에요. 작은 달콤함으로 하루를 밝게 바꿉니다.", "실론 홍차나 밀크티에 스콘을 곁들여 보세요."],
  dark: ["깊은 보이차형", "천천히 알아 갈수록 매력이 드러나는 사람이에요. 오래된 것과 긴 이야기를 좋아합니다.", "여러 번 우릴수록 맛이 달라지는 보이차나 우롱차가 어울려요."],
  herb: ["산뜻한 꽃차형", "계절의 변화를 먼저 알아채는 사람이에요. 새로운 향과 이야기에 마음이 잘 열립니다.", "꽃차나 제주 재료를 섞은 블렌딩 티를 골라 보세요."],
  hanbang: ["든든한 쌍화차형", "곁에 있으면 마음이 놓이는 사람이에요. 말보다 따뜻한 한 그릇으로 마음을 전합니다.", "진하게 달인 쌍화차나 대추차로 몸을 데워 보세요."]
};
const ASK = [
  ["찻집 문을 열면 가장 먼저 눈이 가는 것은?", [["창밖의 초록", "green", "herb"], ["선반 위의 예쁜 찻잔", "black", "herb"], ["손때 묻은 다구", "dark", "hanbang"], ["마당에 핀 꽃", "herb", "green"]]],
  ["가장 좋아하는 제주의 계절은?", [["유채가 피는 봄", "herb", "black"], ["비 갠 뒤의 여름 숲", "green", "dark"], ["억새가 흔들리는 가을", "dark", "black"], ["눈 덮인 한라산의 겨울", "hanbang", "dark"]]],
  ["지금 입에 맞는 맛은?", [["맑고 쌉싸름한 맛", "green", "dark"], ["부드럽고 달콤한 맛", "black", "herb"], ["흙 내음처럼 깊은 맛", "dark", "hanbang"], ["대추와 계피의 진한 맛", "hanbang", "black"]]],
  ["오늘 찻자리에 함께하고 싶은 사람은?", [["혼자, 책 한 권과", "green", "dark", "solo"], ["수다가 잘 통하는 친구", "black", "herb"], ["부모님", "hanbang", "green", "park"], ["차를 좋아하는 새로운 사람들", "herb", "dark", "cls"]]],
  ["쉬는 날 아침, 먼저 하는 일은?", [["동네 한 바퀴 걷기", "herb", "green"], ["느긋한 늦은 아침 먹기", "black", "hanbang"], ["따끈한 국물로 속 풀기", "hanbang", "black"], ["가만히 앉아 있기", "dark", "green", "quiet"]]],
  ["오늘 나에게 가장 필요한 것은?", [["맑은 머리", "green", "dark"], ["작은 기분 전환", "herb", "black"], ["달콤한 위로", "black", "hanbang"], ["따뜻한 몸", "hanbang", "dark"]]]
];
/* 결과 보내기와 그림으로 저장 */
const SITE = "https://kminsu991.github.io/jeju-dasil/";
async function send(title, text, hash, box) {
  const url = SITE + L("", "?lang=en") + hash;
  if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); box.textContent = L("내용과 링크를 복사했어요. 대화창에 붙여 넣어 보내세요.", "Text and link copied. Paste them into a chat to send."); }
  catch { box.textContent = L("이 주소를 보내 주세요. ", "Please send this link: ") + url; }
}
const share = t => send(L("제주다실 나의 차 유형", "Jeju Dasil: My Tea Type", "济州茶室：我的茶类型", "済州茶室：わたしのお茶タイプ"), L(`나는 ${t[0]}! 당신은 어떤 차일까요?`, `I got "${t[0]}". Which tea are you?`, `我是「${t[0]}」！你是哪种茶？`, `私は「${t[0]}」！あなたはどのお茶？`), "#quiz", $("told"));
/* 찻집 그림을 사진에 넣을 수 있게 바꾸기 */
async function pictureImage(h) {
  const box = document.createElement("div"), img = new Image(); box.innerHTML = picture(h);
  const svg = box.querySelector("svg");
  if (svg) { svg.setAttribute("width", 320); svg.setAttribute("height", 320); img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(svg)); }
  else img.src = h.photo;
  try { await img.decode(); return img; } catch { return null; }
}
/* 결과 화면과 같은 모양의 사진 만들기 */
async function resultPhoto(best, t, places) {
  const W = 1080, X = 72, c = Object.assign(document.createElement("canvas"), { width: W, height: 2400 }), g = c.getContext("2d");
  const serif = '"Gowun Batang",Batang,serif', sans = '"IBM Plex Sans KR","Malgun Gothic",sans-serif';
  const you = L("당신은", "You are"), head = L("이런 찻집은 어때요", "Teahouses for you"), site = L("제주다실", "Jeju Dasil", "济州茶室", "済州茶室");
  const lines = places.map(h => [h.name, REGION[h.region] + " · " + h.tea.map(k => TEA[k][0]).join(", ")]);
  const all = [...t, you, head, site, ...lines.flat()].join("");
  await Promise.all([`700 80px ${serif}`, `400 38px ${sans}`].map(f => document.fonts.load(f, all))).catch(() => {});
  const pics = await Promise.all(places.map(pictureImage));
  const write = (text, x, y, font, color, gap, max = W - X * 2) => { // 낱말 단위로 줄 바꾸기
    g.font = font; g.fillStyle = color; let line = "";
    for (const w of text.split(" ")) { const next = line ? line + " " + w : w; if (g.measureText(next).width > max && line) { g.fillText(line, x, y); y += gap; line = w; } else line = next; }
    g.fillText(line, x, y); return y + gap;
  };
  const shape = (d, f) => { g.fillStyle = f; g.fill(new Path2D(d)); };
  g.fillStyle = "#f3f4ef"; g.fillRect(0, 0, W, 2400);
  g.fillStyle = "#2c4650"; g.fillRect(0, 0, W, 560);
  g.save(); g.translate(W / 2 - 290, 40); g.scale(1.45, 1.45);
  g.fillStyle = "#0003"; g.beginPath(); g.ellipse(200, 318, 150, 16, 0, 0, 7); g.fill();
  g.strokeStyle = "#f3f4ef80"; g.lineWidth = 5; g.lineCap = "round"; g.stroke(new Path2D("M170 88c-16-20 14-30 0-54M214 92c-16-24 16-36 0-66"));
  shape("M60 112H340C338 228 280 288 200 288S62 228 60 112Z", "#e9ebe3"); shape("M260 112H340C338 228 280 288 200 288C250 262 268 190 260 112Z", "#c9cec2");
  shape("M73 140H327C320 226 270 276 200 276S80 226 73 140Z", TEA[best][1]); shape("M152 284h96l8 28H144Z", "#d5d9cd"); g.restore();
  let y = write(you, X, 650, `400 38px ${sans}`, "#5a6463", 96);
  y = write(t[0], X, y, `700 80px ${serif}`, "#22282a", 96);
  y = write(t[1], X, y - 4, `400 40px ${sans}`, "#22282a", 60);
  y = write(t[2], X, y + 18, `400 40px ${sans}`, "#22282a", 60);
  y = places.length ? write(head, X, y + 54, `700 50px ${serif}`, "#22282a", 34) : y + 10;
  lines.forEach(([name, where], i) => {
    g.fillStyle = "#d3d8d0"; g.fillRect(X, y, W - X * 2, 2);
    if (pics[i]) g.drawImage(pics[i], X, y + 26, 160, 160);
    const end = write(name, X + 196, y + 88, `700 46px ${serif}`, "#22282a", 54, W - X * 2 - 196);
    const low = write(where, X + 196, end + 2, `400 34px ${sans}`, "#5a6463", 46, W - X * 2 - 196);
    y = Math.max(y + 212, low - 10);
  });
  g.fillStyle = "#213740"; g.fillRect(0, y + 20, W, 120);
  g.font = `700 42px ${serif}`; g.fillStyle = "#f3f4ef"; g.fillText(site, X, y + 95);
  g.font = `400 30px ${sans}`; g.textAlign = "right"; g.fillStyle = "#cfdbd8"; g.fillText(SITE.slice(8, -1), W - X, y + 93);
  const out = Object.assign(document.createElement("canvas"), { width: W, height: Math.round(y + 140) });
  out.getContext("2d").drawImage(c, 0, 0);
  return out;
}
/* 컴퓨터는 바로 내려받고, 휴대폰은 사진을 먼저 보여 준 뒤 저장 */
const shot = $("shot"), onPhone = () => matchMedia("(pointer:coarse)").matches;
const onApple = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/* 카카오톡 안에서 저장하기
   안드로이드 카카오톡은 웹에 올려 둔 파일만 내려받을 수 있어 cards 폴더의 사진을 씁니다(추천 찻집은 빠짐).
   차 유형의 글(TYPES)을 고치면 cards의 사진도 다시 만들어야 합니다.
   '브라우저로 열기'는 고른 답을 주소에 담아 휴대폰 브라우저로 넘깁니다. 예) #quiz-010030-save */
const inKakao = /KAKAOTALK/i.test(navigator.userAgent);
function openOutside() {
  const url = location.origin + location.pathname + "?lang=" + lang + "#quiz-" + picks.join("") + "-save";
  location.href = "kakaotalk://web/openExternal?url=" + encodeURIComponent(url);
  setTimeout(() => { if (!document.hidden && shot.open) { $("sTold").textContent = L("브라우저가 열리지 않으면 카카오톡 화면의 메뉴(⋮ 또는 공유 단추)에서 ‘다른 브라우저로 열기’를 눌러 주세요.", "If your browser did not open, use the KakaoTalk menu (⋮ or share button) and choose to open in another browser."); shot.scrollTop = 0; } }, 2500);
}
async function save(best, t, places) {
  const button = $("qSave"), told = $("told"); button.disabled = true; told.textContent = L("사진을 만들고 있어요.", "Making your photo.");
  try {
    const photo = await resultPhoto(best, t, places), blob = await new Promise(r => photo.toBlob(r, "image/png"));
    const name = L("제주다실 ", "Jeju Dasil ") + t[0] + ".png", file = new File([blob], name, { type: "image/png" });
    const ready = inKakao && !onApple && `cards/${best}-${lang}.png`, data = photo.toDataURL("image/png");
    const download = () => {
      const a = Object.assign(document.createElement("a"), { href: ready || (inKakao ? data : URL.createObjectURL(blob)), download: name });
      document.body.append(a); a.click(); a.remove();
      if (a.href.startsWith("blob:")) setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    };
    told.textContent = "";
    if (!onPhone()) { download(); told.textContent = L("결과 사진을 저장했어요. 내려받은 파일에서 확인하세요.", "Result photo saved. Look in your downloads."); return; }
    const sheet = onApple && navigator.canShare?.({ files: [file] }); // 아이폰은 공유 창의 '이미지 저장'이 사진첩으로 바로 감
    shot.innerHTML = `<h2 id="sName">${L("결과 사진", "Your result photo")}</h2><p id="sTold" role="status">${sheet ? L("아래 단추를 누른 뒤 ‘이미지 저장’을 고르면 사진첩에 들어가요.", "Tap the button, then choose “Save Image” to add it to Photos.") : inKakao ? L("저장이 안 되면 사진을 길게 누르거나 ‘브라우저로 열기’를 눌러 주세요.", "If saving does not work, press and hold the photo or tap “Open in browser”.") : L("저장이 안 되면 사진을 길게 눌러 저장하세요.", "If saving does not work, press and hold the photo.")}</p>
      <img alt="${esc(t[0])}" src="${ready || data}">
      <div class="go dock"><button class="btn main" id="sSave" type="button">${L("사진 저장", "Save photo")}</button>${inKakao ? `<button class="btn" id="sOut" type="button">${L("브라우저로 열기", "Open in browser")}</button>` : ""}<button class="btn" id="sClose" type="button">${L("닫기", "Close")}</button></div>`;
    $("sClose").onclick = () => shot.close();
    if (inKakao) $("sOut").onclick = openOutside;
    $("sSave").onclick = async () => {
      if (sheet) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
      download(); $("sTold").textContent = inKakao ? L("저장을 시작했어요. 갤러리나 다운로드 폴더에 사진이 없으면 ‘브라우저로 열기’를 눌러 주세요.", "Saving started. If the photo is not in your gallery or downloads, tap “Open in browser”.") : L("사진을 내려받았어요. 갤러리나 다운로드 폴더에서 확인하세요.", "Photo downloaded. Look in your gallery or downloads."); shot.scrollTop = 0;
    };
    shot.showModal(); shot.scrollTop = 0;
  } catch { told.textContent = L("사진을 만들지 못했어요. 다시 눌러 주세요.", "Could not make the photo. Please try again."); }
  finally { button.disabled = false; }
}
shot.addEventListener("click", e => { if (e.target === shot) shot.close(); });
let picks = [];
const setCup = (part, color) => { $("liquid").setAttribute("y", 276 - 136 * part); $("liquid").style.y = 276 - 136 * part + "px"; $("liquid").setAttribute("fill", color); };
function tally() {
  const p = Object.fromEntries(Object.keys(TYPES).map(k => [k, 0])), want = new Set();
  picks.forEach((a, i) => { const o = ASK[i][1][a]; p[o[1]] += 2; p[o[2]] += 1; if (o[3]) want.add(o[3]); });
  const last = picks.length ? ASK[picks.length - 1][1][picks.at(-1)][1] : "green"; // 동점이면 마지막 답을 따름
  const best = Object.keys(p).sort((a, b) => p[b] - p[a] || (b === last) - (a === last))[0];
  return { best, want };
}
function showQuiz(focus) {
  const i = picks.length, { best, want } = tally();
  setCup(i / ASK.length, TEA[best][1]);
  if (i < ASK.length) {
    $("ask").innerHTML = `<p class="step">${L(`나의 차 유형 찾기, ${ASK.length}개 중 ${i + 1}번째 질문`, `Find your tea type, question ${i + 1} of ${ASK.length}`, `寻找我的茶类型，第 ${i + 1} 题（共 ${ASK.length} 题）`, `わたしのお茶タイプ診断、${ASK.length}問中 ${i + 1}問目`)}</p><h1 tabindex="-1">${L(ASK[i][0], P().ASK[i][0])}</h1><div class="opts">${ASK[i][1].map((o, n) => `<button data-n="${n}">${L(o[0], P().ASK[i][1][n])}</button>`).join("")}</div>${i ? `<button class="back" id="qBack">${L("이전 질문", "Previous question")}</button>` : ""}`;
  } else {
    const t = TYPES[best], rank = h => CHIPS.reduce((a, c) => a + (want.has(c[0]) && c[2](h) ? 2 : 0), 0) + (h.tea[0] === best ? 1 : 0) + (h.quiet === "busy" ? -2 : 0);
    const three = HOUSES.filter(h => h.tea.includes(best)).sort((a, b) => openFirst(a, b) || rank(b) - rank(a)).slice(0, 3);
    $("ask").innerHTML = `<p class="step">${L("당신은", "You are")}</p><h1 tabindex="-1">${t[0]}</h1><p class="say">${t[1]}</p><p class="say">${t[2]}</p><div class="go"><button class="btn main" id="qShare">${L("친구에게 보내기", "Send to a friend")}</button><button class="btn" id="qSave">${L("결과 저장", "Save result")}</button></div><p class="told" id="told" role="status"></p><h2>${L("이런 찻집은 어때요", "Teahouses for you")}</h2><div class="picks">${three.map(h => card(h)).join("")}</div><div class="go"><button class="btn" id="qAll">${L(`${TEA[best][0]} 찻집 모두 보기`, `See all: ${TEA[best][0]}`, `查看全部：${TEA[best][0]}`, `すべて見る：${TEA[best][0]}`)}</button><button class="btn" id="qAgain">${L("다시 해 보기", "Try again")}</button></div>`;
    $("qAll").onclick = () => { clearAll(); $("fTea").value = best; location.hash = ""; render(true); };
    $("qShare").onclick = () => share(t);
    $("qSave").onclick = () => save(best, t, three);
    $("qAgain").onclick = () => { picks = []; showQuiz(true); };
  }
  if ($("qBack")) $("qBack").onclick = () => { picks.pop(); showQuiz(true); };
  if (focus) { $("ask").querySelector("h1").focus({ preventScroll: true }); scrollTo(0, 0); }
}
$("ask").addEventListener("click", e => { const b = e.target.closest(".opts button"); if (b) { picks.push(+b.dataset.n); showQuiz(true); } });

/* ---------- 오늘의 찻집 추천 ----------
   [질문, 점수, 답]. 답은 [글, 맞는 찻집인지 보는 함수]이고, 함수가 없으면 어디든 괜찮다는 뜻입니다. */
const inArea = (...a) => h => a.includes(h.region), hasMood = m => h => h.mood.includes(m), hasTea = t => h => h.tea.includes(t);
const TODAY = [
  ["누구와 가나요?", 2, [["혼자", h => h.solo], ["친구", h => h.cls || h.mood.includes("exotic") || h.mood.includes("view")], ["연인", h => h.mood.includes("garden") || h.mood.includes("view")], ["가족", h => h.park === "yes" && h.quiet !== "busy"]]],
  ["어떤 풍경을 보고 싶나요?", 4, [["차밭", hasMood("field")], ["바다", h => h.sea], ["정원", hasMood("garden")], ["한옥·옛집", hasMood("hanok")], ["아늑한 실내", hasMood("neat")], ["어디든 좋아요"]]],
  ["어떤 차를 좋아하나요?", 4, [["녹차·말차", hasTea("green")], ["홍차·밀크티", hasTea("black")], ["보이차·우롱차", hasTea("dark")], ["꽃차·블렌딩", hasTea("herb")], ["쌍화차·대추차", hasTea("hanbang")], ["아무 차나 좋아요"]]],
  ["어느 쪽으로 가나요?", 6, [["제주시내", inArea("city")], ["서쪽 (애월·한림·안덕)", inArea("west", "andeok")], ["동쪽 (조천·성산)", inArea("jocheon", "east")], ["남쪽 (서귀포·남원)", inArea("seogwipo", "namwon")], ["상관없어요"]]],
  ["어떤 시간을 보내고 싶나요?", 3, [["조용히 쉬기", h => h.quiet === "quiet"], ["차 배우고 체험하기", h => h.cls], ["예약 없이 편하게 들르기", h => !h.book]]],
  ["어디서 출발하나요?", 0, [["제주시내·공항", null, 33.5, 126.515], ["애월·한림", null, 33.43, 126.3], ["대정·안덕", null, 33.24, 126.3], ["서귀포·중문", null, 33.253, 126.5], ["남원", null, 33.285, 126.71], ["성산·표선", null, 33.39, 126.865], ["조천·구좌", null, 33.525, 126.745], ["아직 몰라요"]]]
];
/* 출발하는 동네의 가운데에서 찻집까지 직선으로 잰 거리(km). 출발지를 모르면 0 */
const START = 5, kmFrom = h => {
  const [, , lat, lng] = TODAY[START][2][answers[START]] || []; if (!lat) return 0;
  return Math.max(1, Math.round(Math.hypot((h.lat - lat) * 111, (h.lng - lng) * 111 * K)));
};
const todayText = (i, n) => n === undefined ? L(TODAY[i][0], P().TODAY[i][0]) : L(TODAY[i][2][n][0], P().TODAY[i][1][n]);
let answers = [], advised = false, todayRun = 0, todaySaved = 0; // todayRun: 추천 받기를 누른 횟수 (같은 결과를 두 번 기록하지 않게)

/* 오늘 갈 수 있는 곳만 고르고, 남은 곳이 적은 밤에는 내일 여는 곳에서 고름 */
function openPlaces() {
  const { day, date, min } = now();
  const today = HOUSES.filter(h => status(h)[0] === "open" && min < toMin(hoursOn(h, day)[1]) - 60);
  if (today.length >= 3) return { list: today, date, state: h => status(h) };
  const next = (day + 1) % 7, nextDate = new Date(Date.parse(date) + 864e5).toISOString().slice(0, 10);
  return {
    late: true, date: nextDate, list: HOUSES.filter(h => hoursOn(h, next) && !h.ask?.includes(next) && !(h.until && nextDate > h.until)),
    state: h => ["open", L("내일 ", "Tomorrow ") + hoursOn(h, next).join(L("~", "–"))]
  };
}
/* 점수가 같은 찻집은 날마다 다른 순서로 */
const luck = (id, date) => { let n = 7; for (const c of date + id) n = (n * 31 + c.charCodeAt(0)) % 9973; return n / 9974; };
function advise() {
  const from = openPlaces(), test = i => TODAY[i][2][answers[i]][1];
  const hit = (h, i) => !!test(i)?.(h), wish = [1, 2, 3].filter(test); // 풍경, 차, 지역 가운데 정해서 고른 것
  if (answers[4] === 2) from.list = from.list.filter(h => !h.book); // 예약 없이 간다면 예약제는 빼기
  const score = h => TODAY.reduce((a, q, i) => a + (hit(h, i) ? q[1] : 0), 0) - (h.book ? 1 : 0) - kmFrom(h) * .12 + luck(h.id, from.date);
  const best = from.list.map(h => [score(h), h]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(x => x[1])
    .filter((h, i) => !i || !wish.length || (!test(3) || hit(h, 3)) && (hit(h, 1) || hit(h, 2) || !test(1) && !test(2))); // 안 맞는 곳으로 세 곳을 채우지 않기
  const why = h => [1, 2, 3, 4].filter(i => hit(h, i)).map(i => i === 3 ? REGION[h.region] : todayText(i, answers[i])).concat(answers[0] === 0 && h.solo ? L("혼자 가기 좋음", "Good for going alone") : []).join(", ");
  const lack = (list, byAI) => { // 고른 것 가운데 어느 추천에도 없는 것
    const no = wish.filter(i => !list.some(h => hit(h, i))).map(i => todayText(i, answers[i]));
    return no.length ? L(`고르신 것 가운데 찾지 못한 것: ${no.join(", ")}`, `Not found in these picks: ${no.join(", ")}`, `这些推荐中没有找到：${no.join("、")}`, `今回の候補に見つからなかったもの：${no.join("、")}`)
      : byAI || list.some(h => wish.every(i => hit(h, i))) ? "" : L("풍경, 차, 지역이 한 번에 다 맞는 곳은 없어서 가까운 곳으로 골랐어요.", "No open teahouse matches your view, tea and area all together, so these are the closest.");
  };
  return { ...from, best, why, lack };
}
/* 추천한 세 곳의 위치. 번호는 목록의 번호와 같음 */
let mini = [];
function drawMini() {
  const box = $("tMap"), b = box.getBoundingClientRect(); if (!mini.length || !b.width) return;
  const pts = mini.map(h => ({ h, x: px(h.lng), y: py(h.lat) }));
  const u = Math.max(FULL.w / b.width, FULL.h / b.height), w = b.width * u, h = b.height * u, vx = FULL.x + (FULL.w - w) / 2, vy = FULL.y + (FULL.h - h) / 2;
  for (let n = 0; n < 20; n++) for (const a of pts) for (const c of pts) { // 겹친 번호는 조금씩 떼어 놓기
    if (a === c) continue;
    const dx = a.x - c.x || 1, dy = a.y - c.y || 1, d = Math.hypot(dx, dy), gap = 32 * u - d;
    if (gap > 0) { a.x += dx / d * gap / 2; a.y += dy / d * gap / 2; c.x -= dx / d * gap / 2; c.y -= dy / d * gap / 2; }
  }
  const taken = pts.map(p => [p.x - 15 * u, p.y - 15 * u, p.x + 15 * u, p.y + 15 * u]);
  const free = t => t[0] > vx && t[2] < vx + w && t[1] > vy && t[3] < vy + h && !taken.some(o => t[0] < o[2] && t[2] > o[0] && t[1] < o[3] && t[3] > o[1]);
  const label = p => { // 이름은 번호나 다른 이름과 겹치지 않는 곳에
    const f = wide(p.h.name) * 7.5 * u + 2 * u;
    for (const [dx, dy] of [[f + 18 * u, 5 * u], [-f - 18 * u, 5 * u], [0, 33 * u], [0, -21 * u], [f, 31 * u], [-f, 31 * u], [f, -19 * u], [-f, -19 * u]]) {
      const cx = p.x + dx, cy = p.y + dy, t = [cx - f, cy - 15 * u, cx + f, cy + 4 * u];
      if (free(t)) { taken.push(t); return `<text x="${cx}" y="${cy}" text-anchor="middle" font-size="${15 * u}" font-weight="600" fill="#1c2527" stroke="#f3f4ef" stroke-width="${4 * u}" paint-order="stroke" stroke-linejoin="round">${esc(p.h.name)}</text>`; }
    }
    return "";
  };
  box.innerHTML = `<svg viewBox="${vx} ${vy} ${w} ${h}" role="group" aria-label="${L("추천 찻집 위치", "Where the picks are")}"><path d="${both}" fill="none" stroke="#45646d" stroke-width="180" stroke-linejoin="round" opacity=".7"/><path d="${both}" fill="#e9ece4"/><path d="M${hx - 640} ${hy + 190}C${hx - 330} ${hy + 130} ${hx - 210} ${hy - 170} ${hx - 90} ${hy - 215}Q${hx} ${hy - 165} ${hx + 90} ${hy - 215}C${hx + 220} ${hy - 150} ${hx + 340} ${hy + 130} ${hx + 640} ${hy + 190}Z" fill="#b4c0b5"/>${pts.map(label).join("")}${pts.map((p, i) => `<g class="spot" data-id="${p.h.id}" tabindex="0" role="button" aria-label="${i + 1}. ${esc(p.h.name)}"><circle cx="${p.x}" cy="${p.y}" r="${22 * u}" fill="transparent"/><circle class="dot" cx="${p.x}" cy="${p.y}" r="${14 * u}" fill="${i ? "#22363e" : "#e0ab35"}" stroke="#fff" stroke-width="${2.5 * u}"/><text x="${p.x}" y="${p.y + 5 * u}" text-anchor="middle" font-size="${15 * u}" font-weight="600" fill="${i ? "#fff" : "#22282a"}">${i + 1}</text></g>`).reverse().join("")}</svg>`;
}
new ResizeObserver(drawMini).observe($("tMap"));
const openSpot = e => { const s = e.target.closest(".spot"); if (s) { e.preventDefault(); openDetail(s.dataset.id); } };
$("tMap").addEventListener("click", openSpot);
$("tMap").addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") openSpot(e); });
/* 친구가 보낸 링크에는 찻집 세 곳이 들어 있음. 예) #today-yawon-heul-tp */
const sentPicks = () => location.hash.split("-").slice(1, 4).map(id => HOUSES.find(h => h.id === id)).filter(Boolean);

/* AI 추천 (시험 중). 내 컴퓨터의 테스트 서버로 열 때만 켜지고, 공개된 웹에서는 위의 점수 방식 그대로입니다.
   보내는 것: 고른 답, 더 바라는 점, 지금 갈 수 있는 찻집 id. 받는 것: { message, picks: [{ id, reason }] } */
const AI = location.origin === "http://localhost:8123" && "/api/";
document.body.insertAdjacentHTML("beforeend", '<a class="chat-fab" href="chat.html" data-en="AI tea helper (Korean)">AI 차 추천 도우미</a>'); // 대화창 단추. AI가 없는 공개된 웹에서는 규칙 대화로 동작해요
let ai = null, aiNote = "", aiTurn = 0; // ai : null 안 씀 / "wait" 기다리는 중 / "fail" 실패 / { message, best, reason } 받음
async function askAI() {
  const turn = ++aiTurn, from = advise(), started = Date.now(), sleep = t => new Promise(r => setTimeout(r, t)); ai = "wait";
  let got = "fail";
  try {
    const res = await fetch(AI + "recommend", { method: "POST", body: JSON.stringify({
      lang, date: from.date, time: from.late ? "tomorrow" : Math.floor(now().min / 60) + ":" + String(now().min % 60).padStart(2, "0"),
      answers: TODAY.map((q, i) => [q[0], q[2][answers[i]][0]]), note: aiNote.trim(), open: from.list.map(h => h.id), km: kmFrom(from.list[0]) ? Object.fromEntries(from.list.map(h => [h.id, kmFrom(h)])) : null }) });
    if (!res.ok) throw 0;
    const { id } = await res.json();
    while (turn === aiTurn && Date.now() - started < 60000) {
      await sleep(700);
      const r = await fetch(AI + "result/" + id); if (r.status === 202) continue; if (!r.ok) throw 0;
      const a = await r.json(), picks = a.picks.filter((p, i, all) => from.list.some(h => h.id === p.id) && all.findIndex(x => x.id === p.id) === i).slice(0, 3);
      if (picks.length) got = { message: String(a.message || ""), best: picks.map(p => HOUSES.find(h => h.id === p.id)), reason: Object.fromEntries(picks.map(p => [p.id, String(p.reason || "")]).filter(([id, t]) => backed(HOUSES.find(h => h.id === id), t))) };
      break;
    }
  } catch {}
  if (turn !== aiTurn) return; // 그사이 그만두었음
  ai = got; showToday(location.hash === "#today");
}
/* 추천 카드와 그 아래의 전화 단추, 거리 */
const pick = (h, s, why, i, km = 0) => `<div class="pick-row">${card(h, s, why, !i, i + 1)}<div class="reach">${h.tel ? `<a class="btn" href="tel:${h.tel}" aria-label="${h.name} ${L("전화", "phone")} ${h.tel}">${L("전화", "Call")} ${h.tel}</a>` : `<span>${L("확인된 전화번호가 없어요", "No confirmed phone number")}</span>`}${km ? `<span>${L(`직선거리 약 ${km}km`, `About ${km} km in a straight line`, `直线距离约 ${km} 公里`, `直線距離で約 ${km} km`)}</span>` : ""}</div></div>`;
/* AI가 쓴 글의 숫자(가격, 시간, 전화번호)가 찻집 자료에 있는지 보기 */
const backed = (h, text) => { const facts = JSON.stringify(h) + " " + kmFrom(h) + "km"; return (text.match(/\d[\d,.:-]*\d/g) || []).every(n => facts.includes(n)); };
function showToday(focus) {
  const { date, late } = openPlaces();
  $("tDate").textContent = new Date(date).toLocaleDateString(L("ko-KR", "en-GB"), { timeZone: "UTC", month: "long", day: "numeric", weekday: "long" });
  $("tTitle").textContent = late ? L("내일의 찻집 추천", "Teahouse picks for tomorrow") : L("오늘의 찻집 추천", "Today's teahouse picks");
  $("tSay").textContent = late ? L("오늘은 들를 시간이 남은 찻집이 거의 없어요. 내일 여는 곳에서 골라 드려요.", "Few teahouses are open late enough to visit now, so we pick from those open tomorrow.", "现在还营业的茶馆不多，所以从明天营业的茶馆中挑选。", "今から行ける遅くまで営業の茶房が少ないので、明日営業する茶房から選びます。")
    : L("질문 여섯 개에 답하면 오늘 문 여는 찻집 가운데 잘 맞는 곳을 세 곳까지 골라 드려요.", "Answer six questions and we pick up to three teahouses open today.", "回答六个问题，我们会从今天营业的茶馆中挑选最多三家。", "6つの質問に答えると、今日営業している茶房から最大3軒を選びます。");
  const sent = sentPicks();
  $("tMap").hidden = !advised && !sent.length;
  if (sent.length) {
    $("tTitle").textContent = L("친구가 보낸 찻집 추천", "Teahouse picks from a friend");
    $("tSay").textContent = L("영업 여부는 지금 기준으로 보여 드려요.", "Opening status is shown as of now.");
    $("tBody").innerHTML = `<h2 tabindex="-1" id="tHead">${L("여기 같이 가 볼까요", "Shall we go together?")}</h2><div class="picks">${sent.map((h, i) => pick(h, status(h), "", i)).join("")}</div><div class="go"><a class="btn main" href="#today">${L("나도 추천 받기", "Get my own picks")}</a></div>`;
    mini = sent; drawMini();
  } else if (advised && ai === "wait") {
    $("tMap").hidden = true;
    const tea = TEA[["green", "black", "dark", "herb", "hanbang"][answers[2]] || "green"][1];
    $("tBody").innerHTML = `<div class="brew" aria-hidden="true"><svg viewBox="40 0 320 336"><defs><clipPath id="brewBowl"><path d="M72 120H328C326 220 272 276 200 276S74 220 72 120Z"/></clipPath></defs><ellipse cx="200" cy="318" rx="150" ry="14" fill="#22282a1f"/>
        <g class="mist" fill="none" stroke="#8d9894" stroke-width="5" stroke-linecap="round"><path d="M170 92c-16-20 14-30 0-54"/><path d="M214 96c-16-24 16-36 0-66"/></g>
        <path d="M60 112H340C338 228 280 288 200 288S62 228 60 112Z" fill="#fff" stroke="#c3cac0" stroke-width="3"/><g clip-path="url(#brewBowl)"><g class="fill"><path d="M-80 0Q-45-9-10 0T60 0T130 0T200 0T270 0T340 0T410 0V180H-80Z" fill="${tea}"/></g></g><path d="M152 286h96l8 26H144Z" fill="#d5d9cd"/></svg></div>
      <h2 tabindex="-1" id="tHead">${L("AI가 찻집을 고르고 있어요", "AI is choosing teahouses")}</h2><p class="say" role="status">${L("30초쯤 걸릴 수 있어요. 60초가 지나면 기본 추천을 보여 드려요.", "This can take about 30 seconds. After 60 seconds you will see the standard picks.")}</p>
      <div class="go"><button class="btn" id="tSkip" type="button">${L("기다리지 않고 기본 추천 보기", "Skip and see standard picks")}</button></div>`;
    $("tSkip").onclick = () => { aiTurn++; ai = null; showToday(true); };
  } else if (advised) {
    if (!late) $("tSay").textContent = L("오늘 문 여는 찻집 가운데 고른 답과 가장 잘 맞는 곳이에요.", "These match your answers best among the teahouses open today.", "这些是今天营业的茶馆中，最符合你回答的地方。", "今日営業している茶房のうち、回答にいちばん合うお店です。");
    const byAI = ai?.best, r = advise(), lack = r.lack(byAI || r.best, byAI), said = h => byAI && ai.reason[h.id]; if (byAI) r.best = byAI;
    const line = h => said(h) ? L("AI가 고른 까닭: ", "Why AI picked it: ") + esc(said(h)) : r.why(h) && L("고른 답과 맞는 점: ", "Matches: ") + r.why(h);
    if (byAI) $("tSay").textContent = L("AI가 고른 답과 바라는 점을 읽고 고른 곳이에요.", "AI read your answers and wishes and picked these.");
    $("tBody").innerHTML = `<h2 tabindex="-1" id="tHead">${late ? L("내일은 여기 어때요", "How about here tomorrow?") : L("오늘은 여기 어때요", "How about here today?")}</h2>
      ${byAI && ai.message ? `<p class="say">${esc(ai.message)}</p>` : ai === "fail" ? `<p class="say">${L("AI가 답하지 못해서 기본 추천을 보여 드려요.", "AI did not answer, so here are the standard picks.")}</p>` : ""}
      ${lack && `<p class="say">${lack}</p>`}
      <div class="picks">${r.best.map((h, i) => pick(h, r.state(h), line(h), i, kmFrom(h))).join("")}</div>
      <div class="go"><button class="btn main" id="tSend" type="button">${L("친구에게 보내기", "Send to a friend")}</button><button class="btn" id="tHome" type="button">${L("첫 화면으로 가기", "Go to home")}</button><button class="btn" id="tClear" type="button">${L("처음부터 다시", "Start over")}</button></div><p class="told" id="tTold" role="status"></p>`;
    mini = r.best; drawMini();
    if (todaySaved !== todayRun) { // 로그인했을 때만 서버에 남아요 (account.js). 언어를 바꿔 다시 그려도 한 번만
      todaySaved = todayRun;
      const ans = i => answers[i] == null ? null : TODAY[i][2][answers[i]]?.[0] ?? null;
      window.saveRecord?.({ from: "today", by: byAI ? "ai" : "rule",
        conditions: { move: null, time: null, who: ans(0), area: ans(3), extra: [ans(1), ans(2), ans(4), ans(5) && "출발: " + ans(5)].filter(Boolean) },
        places: r.best.map((h, i) => ({ order: i + 1, id: h.id, name: h.ko.name, reason: said(h) || (r.why(h) ? "고른 답과 맞는 점: " + r.why(h) : null) })),
        memo: lack ? lack.replace(/<[^>]*>/g, "") : null });
    }
    $("tSend").onclick = () => send($("tTitle").textContent, `${$("tDate").textContent} ${$("tTitle").textContent}\n` + r.best.map((h, i) => `${i + 1}. ${h.name} (${REGION[h.region]})`).join("\n"), "#today-" + r.best.map(h => h.id).join("-"), $("tTold"));
    $("tHome").onclick = () => { advised = false; answers = []; aiNote = ""; location.hash = ""; };
    $("tClear").onclick = () => { advised = false; answers = []; aiNote = ""; showToday(true); };
  } else {
    $("tBody").innerHTML = `<form id="tForm">${TODAY.map((q, i) => `<fieldset id="tQ${i}"><legend>${i + 1}. ${todayText(i)}</legend><div class="pills">${q[2].map((o, n) => `<label><input type="radio" name="t${i}" value="${n}"${answers[i] === n ? " checked" : ""}><span>${todayText(i, n)}</span></label>`).join("")}</div></fieldset>`).join("")}
      ${AI ? `<fieldset><legend>${L("더 바라는 점 (안 적어도 돼요)", "Anything else? (optional)")}</legend><textarea id="tNote" maxlength="200" rows="2" placeholder="${L("예) 부모님이 계단을 힘들어하세요", "e.g. My parents find stairs hard")}">${esc(aiNote)}</textarea></fieldset>` : ""}
      <p class="miss" id="tMiss" role="alert"></p><button class="btn main" id="tGo">${L("추천 받기", "Get my picks")}</button></form>`;
    if (AI) $("tNote").oninput = e => { aiNote = e.target.value; };
    $("tForm").onchange = e => { if (e.target.type !== "radio") return; answers[+e.target.name.slice(1)] = +e.target.value; $("tMiss").textContent = ""; };
    $("tForm").onsubmit = e => {
      e.preventDefault();
      const left = TODAY.map((q, i) => i).filter(i => answers[i] === undefined);
      if (left.length) {
        $("tMiss").textContent = L(`아직 답하지 않은 질문이 있어요: ${left.map(i => i + 1 + "번").join(", ")}`, `Please answer question ${left.map(i => i + 1).join(", ")}.`, `还有问题没有回答：第 ${left.map(i => i + 1).join("、")} 题`, `まだ答えていない質問があります：${left.map(i => i + 1 + "問目").join("、")}`);
        $("tQ" + left[0]).querySelector("input").focus(); return;
      }
      advised = true; ai = null; todayRun++; if (AI) askAI(); showToday(true);
    };
  }
  if (focus) { scrollTo(0, 0); (advised ? $("tHead") : $("tTitle")).focus({ preventScroll: true }); }
}

/* ---------- 휴대폰에서 지도와 목록 오가기 ---------- */
const glide = el => el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
$("toList").onclick = () => glide($("count"));
$("toMap").onclick = () => glide($("finder"));
new IntersectionObserver(([e]) => $("toMap").classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(document.querySelector(".sea"));

/* ---------- 언어 바꾸기 (한국어, English, 中文, 日本語) ----------
   새로 고치지 않고 모든 글을 바꿉니다. 고른 조건, 지도 위치, 테스트 답, 내 찻집은 그대로 둡니다. */
const copy = x => JSON.parse(JSON.stringify(x));
const KO = copy({ REGION, MOOD, QUIET, PARK, TYPES });
const teaKo = Object.fromEntries(Object.entries(TEA).map(([k, v]) => [k, v[0]])), chipKo = CHIPS.map(c => c[1]);
const [cy, cm, cd] = CHECKED.match(/\d+/g).map(Number);
const checkedText = () => localDate(cy, cm, cd);
const words = {}; // 검색은 어느 언어로 해도 찾게 여러 언어를 함께 담음
for (const h of HOUSES) {
  const e = EN.HOUSES[h.id] || {};
  h.ko = { ...h };
  words[h.id] = [h.name, h.addr, REGION[h.region], h.desc, ...h.menu, ...h.tea.map(t => TEA[t][0]),
    e.name, e.addr, EN.REGION[h.region], e.desc, ...(e.menu || []), ...h.tea.map(t => EN.TEA[t])].join("");
}
/* zh.js, ja.js 불러오기: 영어 묶음(EN)을 바탕으로 그 언어 글을 덮어써요.
   찻집 글은 H 사전(영어 문장 → 번역)으로 바꾸고, 없는 문장은 영어로 둬요. 찻집 이름과 주소는 영어 그대로예요. */
const loading = {};
function loadLang(l) {
  if (l === "ko" || PACKS[l] || !LANGS[l]) return Promise.resolve();
  return loading[l] ||= new Promise((ok, no) => {
    const sc = document.createElement("script");
    sc.src = `${l}.js`;
    sc.onload = () => {
      const X = self.I18N?.[l]; if (!X) return no();
      const H = X.H || {}, t = v => Array.isArray(v) ? v.map(t) : typeof v === "string" ? (H[v] ?? v) : v;
      const pack = { ...EN, ...X, T: X.T || {}, HOUSES: {} };
      for (const id in EN.HOUSES) { const e = EN.HOUSES[id], o = {}; for (const k in e) o[k] = k === "name" || k === "addr" ? e[k] : t(e[k]); pack.HOUSES[id] = o; }
      PACKS[l] = pack;
      for (const h of HOUSES) { const e = pack.HOUSES[h.id] || {}; words[h.id] += [e.desc, ...(e.menu || []), ...h.tea.map(k => pack.TEA[k]), pack.REGION[h.region]].join(""); }
      ok();
    };
    sc.onerror = () => { delete loading[l]; no(); };
    document.head.append(sc);
  });
}
const fixed = [...document.querySelectorAll("[data-en]")].map(el => [el, el.dataset.at, el.dataset.at ? el.getAttribute(el.dataset.at) : el.innerHTML]);
function applyLang() {
  document.documentElement.lang = LANGS[lang][1];
  document.title = L("제주다실", "Jeju Dasil", "济州茶室", "済州茶室");
  for (const [el, at, ko] of fixed) at ? el.setAttribute(at, L(ko, el.dataset.en)) : el.innerHTML = L(ko, el.dataset.en);
  Object.assign(REGION, L(KO, P()).REGION); Object.assign(MOOD, L(KO, P()).MOOD); Object.assign(QUIET, L(KO, P()).QUIET);
  Object.assign(PARK, L(KO, P()).PARK); Object.assign(TYPES, L(KO, P()).TYPES);
  for (const k in TEA) TEA[k][0] = L(teaKo, P().TEA)[k];
  CHIPS.forEach((c, i) => c[1] = L(chipKo[i], P().CHIPS[c[0]]));
  for (const h of HOUSES) Object.assign(h, L(h.ko, P().HOUSES[h.id]));
  fill($("fRegion"), REGION); fill($("fMood"), MOOD); fill($("fTea"), TEA);
  $("chips").innerHTML = CHIPS.map(c => `<button type="button" id="c-${c[0]}" data-k="${c[0]}" aria-pressed="${on.has(c[0])}">${c[1]}</button>`).join("");
  $("total").textContent = HOUSES.length;
  $("checked").textContent = L(CHECKED, checkedText());
  $("legend").innerHTML = Object.values(TEA).map(t => `<span>${cupIcon(t[1])}${t[0]}</span>`).join("") + `<span>${cupIcon("#66757a")}${L("차 종류 확인 필요", "Tea type unconfirmed")}</span>`;
  $("langNow").textContent = LANGS[lang][0];
  document.querySelectorAll("#langMenu [data-lang]").forEach(b => b.setAttribute("aria-checked", b.dataset.lang === lang));
  navMine();
  dispatchEvent(new CustomEvent("jd-lang", { detail: lang })); // account.js 같은 다른 글도 바꾸게 알려요
}
const keep = v => { try { return v ? localStorage.setItem("lang", v) : localStorage.getItem("lang"); } catch { return null; } };
/* 언어 단추 하나를 누르면 네 가지 언어 중에서 고르는 작은 메뉴가 열려요 */
const langBtn = $("lang"), langMenu = $("langMenu");
const menuOpen = open => { langMenu.hidden = !open; langBtn.setAttribute("aria-expanded", open); if (open) (langMenu.querySelector('[aria-checked="true"]') || langMenu.querySelector("button")).focus(); };
langBtn.onclick = () => menuOpen(langMenu.hidden);
document.addEventListener("click", e => { if (!langMenu.hidden && !e.target.closest(".langbox")) menuOpen(false); });
langMenu.addEventListener("keydown", e => {
  const items = [...langMenu.querySelectorAll("button")], i = items.indexOf(document.activeElement);
  if (e.key === "Escape") { menuOpen(false); langBtn.focus(); }
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); items[(i + (e.key === "ArrowDown" ? 1 : items.length - 1)) % items.length].focus(); }
});
async function setLang(l) {
  if (!LANGS[l]) l = "ko";
  try { await loadLang(l); } catch { alert("Could not load this language. Please check your connection."); return; }
  lang = l; keep(l); applyLang(); render();
  if (!$("quiz").hidden) showQuiz();
  if (!$("today").hidden) showToday();
  if (!$("mine").hidden) showMine();
}
langMenu.addEventListener("click", e => { const b = e.target.closest("[data-lang]"); if (!b) return; menuOpen(false); langBtn.focus(); setLang(b.dataset.lang); });
const asked = new URLSearchParams(location.search).get("lang"); // 언어를 정해 보낸 링크는 그 언어로 열기
if (LANGS[asked]) {
  keep(asked);
  try { history.replaceState(null, "", location.pathname + location.hash); } catch {}
}
const firstLang = LANGS[asked] ? asked : LANGS[keep()] ? keep() : "ko";
lang = firstLang === "en" ? "en" : "ko"; // 중국어·일본어는 글 묶음을 불러온 뒤에 바꿔요 (맨 아래)
applyLang();

/* ---------- 화면 전환 ---------- */
function route() {
  const page = { "#quiz": "quiz", "#today": "today", "#mine": "mine" }[location.hash.split("-")[0]] || "finder";
  for (const id of ["finder", "quiz", "today", "mine"]) $(id).hidden = id !== page;
  const fab = document.querySelector(".chat-fab"); if (fab) fab.hidden = page !== "finder"; // 대화창 단추는 첫 화면에만 (질문 단추를 가리지 않게)
  for (const [nav, id] of [["navFind", "finder"], ["navQuiz", "quiz"], ["navMine", "mine"]]) id === page ? $(nav).setAttribute("aria-current", "page") : $(nav).removeAttribute("aria-current");
  scrollTo(0, 0);
  if (page === "quiz") {
    const [, given, then] = location.hash.split("-"); // 카카오톡에서 넘어온 답
    if (given?.length === ASK.length && [...given].every((n, i) => ASK[i][1][n])) {
      picks = [...given].map(Number);
      try { history.replaceState(null, "", "#quiz"); } catch {}
    }
    showQuiz();
    if (then === "save" && picks.length === ASK.length) $("qSave").click();
  } else if (page === "today") showToday();
  else if (page === "mine") { showMine(); $("mQ").value || $("mTitle").focus(); syncMine(); }
  else drawPins();
}
addEventListener("hashchange", route);
render(false);
route();
if (firstLang === "zh" || firstLang === "ja") setLang(firstLang);
}
