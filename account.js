/* 가입·로그인과 내 추천 기록 (시험 중). 내 컴퓨터의 테스트 서버(http://localhost:8123)로 열 때만 켜지고, 공개된 웹에서는 아무것도 하지 않아요.
   - 처음 화면에서 '로그인 없이 쓰기' / '로그인하고 쓰기'를 골라요.
   - 가입은 아이디와 비밀번호만 받아요. 비밀번호는 서버가 되돌릴 수 없는 해시(PBKDF2-SHA256)로 바꿔 users.json 에 저장해요.
   - 로그인하면 차 도우미의 코스 카드와 오늘의 추천 결과를 서버의 records.json 에 남겨요(날짜·시간, 조건, 찻집과 이유).
     '내 추천 기록'에서 목록을 보고, 하나를 열어 자세히 보고, 지울 수 있어요. 로그인 없이 쓰면 서버로 아무것도 보내지 않아요.
   - 브라우저에는 로그인 쿠키(자바스크립트가 읽지 못하는 HttpOnly)와, 이번 창에서 '로그인 없이 쓰기'를 골랐다는 표시만 남아요. */
(() => {
  window.saveRecord = () => null; window.markChosen = () => {};
  if (location.origin !== "http://localhost:8123") return;

  const T = (ko, en) => document.documentElement.lang === "en" ? en : ko;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = (v) => { try { return v === undefined ? sessionStorage.getItem("jd_mode") : sessionStorage.setItem("jd_mode", v); } catch { return null; } };
  const api = async (path, body, method) => {
    try {
      const r = await fetch("/api/" + path, body || method ? { method: method || "POST", headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined } : {});
      return { status: r.status, ...(await r.json().catch(() => ({}))) };
    } catch { return { status: 0, error: "net" }; }
  };
  const ERR = {
    id_rule: ["아이디는 영어 소문자, 숫자, _ 로 4~20자로 써 주세요.", "Use 4–20 lowercase letters, numbers or _ for your ID."],
    pw_rule: ["비밀번호는 8~64자로 써 주세요.", "Use 8–64 characters for your password."],
    id_taken: ["이미 쓰고 있는 아이디예요. 다른 아이디를 써 주세요.", "That ID is taken. Please try another."],
    wrong: ["아이디나 비밀번호가 맞지 않아요.", "The ID or password is not correct."],
    locked: ["여러 번 틀려서 1분 동안 로그인할 수 없어요. 잠시 뒤에 다시 해 주세요.", "Too many tries. Please wait a minute."],
    same: ["두 비밀번호가 서로 달라요.", "The two passwords do not match."],
    need_login: ["로그인이 풀렸어요. 다시 로그인해 주세요.", "You were logged out. Please log in again."],
    not_found: ["이미 지워진 기록이에요.", "This record was already deleted."],
    net: ["서버에 연결하지 못했어요. 테스트 서버가 켜져 있는지 확인해 주세요.", "Could not reach the server."]
  };
  const err = code => T(...(ERR[code] || ["잠시 뒤에 다시 해 주세요.", "Please try again later."]));
  const FROM = { chat: ["차 도우미", "Tea helper"], today: ["오늘의 추천", "Today's picks"] }, BY = { ai: ["AI가 고름", "Picked by AI"], rule: ["규칙으로 고름", "Picked by rules"] };
  const when = at => { const [d, t] = at.split("T"), [, mo, da] = d.split("-"); return `${+mo}/${+da} ${t.slice(0, 5)}`; };
  const condText = c => [c.move, c.time, c.who, c.area].filter(Boolean).join(" · ") || T("조건 없음", "No conditions");

  let me = null, view = "choose", cache = [];
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "acct-btn";
  document.querySelector(".top nav")?.append(btn);
  const dlg = document.createElement("dialog"); dlg.className = "acct"; dlg.setAttribute("aria-labelledby", "acctTitle");
  document.body.append(dlg);
  const ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const label = () => { const t = me ? T("내 추천 기록", "My picks") : T("로그인", "Log in"); btn.innerHTML = ICON + `<span class="t">${t}</span>`; btn.setAttribute("aria-label", t); btn.classList.toggle("in", !!me); };

  function show(v, msg = "", one = null) {
    view = v;
    if (v === "choose") {
      dlg.innerHTML = `<div class="acct-in"><h2 id="acctTitle">${T("제주다실을 어떻게 쓸까요?", "How would you like to use Jeju Dasil?")}</h2>
        <button type="button" class="way" id="aGuest"><b>${T("로그인 없이 쓰기", "Use without logging in")}</b><span>${T("지금처럼 바로 써요. 기록은 남기지 않아요.", "Start right away. Nothing is saved.")}</span></button>
        <button type="button" class="way main" id="aLogin"><b>${T("로그인하고 쓰기", "Log in and use")}</b><span>${T("차 도우미와 오늘의 추천 결과를 내 추천 기록에 남겨요.", "Your tea helper courses and today's picks are saved.")}</span></button></div>`;
      dlg.querySelector("#aGuest").onclick = () => { store("guest"); dlg.close(); };
      dlg.querySelector("#aLogin").onclick = () => show("login");
    } else if (v === "login" || v === "signup") {
      const up = v === "signup";
      dlg.innerHTML = `<form class="acct-in" id="aForm" novalidate>
        <h2 id="acctTitle">${up ? T("가입하기", "Sign up") : T("로그인", "Log in")}</h2>
        <div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="${!up}" data-v="login">${T("로그인", "Log in")}</button><button type="button" role="tab" aria-selected="${up}" data-v="signup">${T("가입", "Sign up")}</button></div>
        <label>${T("아이디", "ID")}<input id="aId" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="20" required></label>
        ${up ? `<p class="hint">${T("영어 소문자, 숫자, _ 로 4~20자", "4–20 lowercase letters, numbers or _")}</p>` : ""}
        <label>${T("비밀번호", "Password")}<input id="aPw" type="password" autocomplete="${up ? "new-password" : "current-password"}" maxlength="64" required></label>
        ${up ? `<p class="hint">${T("8~64자", "8–64 characters")}</p><label>${T("비밀번호 확인", "Confirm password")}<input id="aPw2" type="password" autocomplete="new-password" maxlength="64" required></label>` : ""}
        <p class="miss" id="aMsg" role="alert">${esc(msg)}</p>
        <button class="btn main" id="aGo">${up ? T("가입하고 시작하기", "Sign up and start") : T("로그인", "Log in")}</button>
        <p class="note">${up ? T("이름, 전화번호, 이메일은 받지 않아요. 비밀번호는 되돌릴 수 없는 해시로 바꿔서 저장해요.", "We never ask for your name, phone or email. Your password is stored only as a one-way hash.") : ""}</p>
        <button type="button" class="btn" id="aBack">${T("뒤로", "Back")}</button></form>`;
      dlg.querySelectorAll(".tabs button").forEach(b => b.onclick = () => show(b.dataset.v));
      dlg.querySelector("#aBack").onclick = () => me ? dlg.close() : show("choose");
      dlg.querySelector("#aForm").onsubmit = async e => {
        e.preventDefault();
        const id = dlg.querySelector("#aId").value.trim().toLowerCase(), pw = dlg.querySelector("#aPw").value, say = dlg.querySelector("#aMsg"), go = dlg.querySelector("#aGo");
        if (up && !/^[a-z0-9_]{4,20}$/.test(id)) return void (say.textContent = err("id_rule"));
        if (up && (pw.length < 8 || pw.length > 64)) return void (say.textContent = err("pw_rule"));
        if (up && pw !== dlg.querySelector("#aPw2").value) return void (say.textContent = err("same"));
        if (!id || !pw) return void (say.textContent = err("wrong"));
        go.disabled = true; say.textContent = "";
        const r = await api(up ? "signup" : "login", { id, pw });
        go.disabled = false;
        if (r.id) { me = r.id; store("login"); label(); show("mine", up ? T("가입했어요. 이제부터 추천 기록이 남아요.", "Signed up. Your picks will be saved from now on.") : T("로그인했어요.", "Logged in.")); }
        else say.textContent = err(r.error);
      };
      dlg.querySelector("#aId").focus();
    } else if (v === "mine") { // 내 추천 기록: 목록 (최근 것부터)
      dlg.innerHTML = `<div class="acct-in"><h2 id="acctTitle">${T("내 추천 기록", "My picks")}</h2><p class="note">${T(`${esc(me)}님만 볼 수 있어요.`, `Only ${esc(me)} can see these.`)}</p>
        ${msg ? `<p class="ok" role="status">${esc(msg)}</p>` : ""}<div id="aList"><p class="note">${T("불러오는 중…", "Loading…")}</p></div>
        <div class="go"><button type="button" class="btn main" id="aClose">${T("닫기", "Close")}</button><button type="button" class="btn" id="aOut">${T("로그아웃", "Log out")}</button></div></div>`;
      dlg.querySelector("#aClose").onclick = () => dlg.close();
      dlg.querySelector("#aOut").onclick = async () => { await api("logout", {}); me = null; cache = []; store("guest"); label(); dlg.close(); };
      api("records").then(r => {
        const box = dlg.querySelector("#aList"); if (!box || view !== "mine") return;
        if (r.error) return void (box.innerHTML = `<p class="miss">${esc(err(r.error))}</p>`);
        cache = r.records || [];
        box.innerHTML = cache.length ? `<ul class="recs">${cache.map((x, i) => `<li><button type="button" data-i="${i}">
            <span class="when">${when(x.at)} · ${T(...FROM[x.from])}${x.chosen ? ` · <em>${T("정한 코스", "Chosen")}</em>` : ""}</span>
            <b>${esc(x.places.map(p => p.name).join(" → "))}</b><span class="cond">${esc(condText(x.conditions))}</span></button></li>`).join("")}</ul>`
          : `<p class="note">${T("아직 추천 기록이 없어요. 차 도우미에서 코스를 받거나 오늘의 추천을 받으면 여기에 남아요.", "No picks yet. Get a course from the tea helper or today's picks.")}</p>`;
        box.querySelectorAll(".recs button").forEach(b => b.onclick = () => show("one", "", cache[+b.dataset.i]));
      });
    } else if (v === "one") { // 기록 하나 자세히 + 지우기
      const x = one, c = x.conditions, none = T("말하지 않음", "Not given");
      const rows = [[T("이동수단", "Getting around"), c.move], [T("가능한 시간", "Time"), c.time], [T("동행", "With"), c.who], [T("지역", "Area"), c.area], [T("그 밖에", "Other"), (c.extra || []).join(", ")]];
      dlg.innerHTML = `<div class="acct-in"><p class="when">${x.at.replace("T", " ").slice(0, 16)} · ${T(...FROM[x.from])} · ${T(...BY[x.by])}</p>
        <h2 id="acctTitle">${esc(x.places.map(p => p.name).join(" → "))}</h2>${x.chosen ? `<p class="ok">${T("이 코스로 정했어요", "You chose this course")}</p>` : ""}
        <h3>${T("내가 말한 조건", "My conditions")}</h3><dl class="conds">${rows.map(([k, v]) => `<dt>${k}</dt><dd${v ? "" : ' class="none"'}>${esc(v || none)}</dd>`).join("")}</dl>
        <h3>${T("추천된 찻집과 이유", "Picks and reasons")}</h3><ol class="stops">${x.places.map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.reason || T("이유가 남아 있지 않아요.", "No reason saved."))}</span></li>`).join("")}</ol>
        ${x.memo ? `<p class="note">${esc(x.memo)}</p>` : ""}
        <div id="aDel" class="go"><button type="button" class="btn" id="aBack2">${T("목록으로", "Back to list")}</button><button type="button" class="btn danger" id="aDelAsk">${T("이 기록 지우기", "Delete this record")}</button></div></div>`;
      dlg.querySelector("#aBack2").onclick = () => show("mine");
      dlg.querySelector("#aDelAsk").onclick = () => {
        dlg.querySelector("#aDel").outerHTML = `<div class="confirm" role="alertdialog" aria-labelledby="aAsk"><p id="aAsk">${T("이 기록을 지울까요? 지우면 되돌릴 수 없어요.", "Delete this record? This cannot be undone.")}</p>
          <div class="go"><button type="button" class="btn" id="aNo">${T("그만두기", "Cancel")}</button><button type="button" class="btn danger" id="aYes">${T("지우기", "Delete")}</button></div><p class="miss" id="aDelMsg" role="alert"></p></div>`;
        dlg.querySelector("#aNo").onclick = () => show("one", "", x);
        dlg.querySelector("#aNo").focus();
        dlg.querySelector("#aYes").onclick = async () => {
          const r = await api("records/" + x.id, null, "DELETE");
          if (r.ok) show("mine", T("기록을 지웠어요.", "Record deleted."));
          else dlg.querySelector("#aDelMsg").textContent = err(r.error);
        };
      };
      dlg.scrollTop = 0;
    }
    if (!dlg.open) dlg.showModal();
  }

  btn.onclick = () => show(me ? "mine" : "login");
  dlg.addEventListener("cancel", e => { if (view === "choose") e.preventDefault(); }); // 처음 선택은 꼭 고르게
  document.getElementById("lang")?.addEventListener("click", () => setTimeout(() => { label(); if (dlg.open && view !== "one") show(view); }, 0));

  // 로그인한 사람만 추천 기록을 남겨요. 로그인하지 않았으면 서버로 아무것도 보내지 않아요.
  // rec: { from, by, conditions: { move, time, who, area, extra }, places: [{ order, id, name, reason }], memo } → 기록 번호(Promise) 또는 null
  window.saveRecord = rec => me ? api("records", rec).then(r => r.id || null) : null;
  window.markChosen = id => { if (me && id) api("records/" + id + "/chosen", {}); };

  label();
  api("me").then(r => { me = r.id || null; label(); if (!me && store() !== "guest") show("choose"); });
})();
