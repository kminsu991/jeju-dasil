/* 가입·로그인과 내 추천 기록. 가입자와 기록은 Supabase(데이터베이스 서비스)에 저장해요.
   - 처음 화면에서 '로그인 없이 쓰기' / '로그인하고 쓰기'를 골라요.
   - 가입은 아이디와 비밀번호만 받아요. Supabase Auth 에는 '아이디@jeju-dasil.invalid' 형태의 가짜 이메일로 넣어요(메일은 가지 않아요).
     비밀번호는 Supabase 가 되돌릴 수 없는 해시(bcrypt)로 저장해요.
   - 로그인하면 AI 차 추천 도우미의 코스 카드만 records 표에 남겨요(오늘의 추천은 남기지 않아요)(날짜·시간, 조건, 찻집과 이유).
     '내 추천 기록'에서 목록을 보고, 하나를 열어 자세히 보고, 지울 수 있어요. 로그인 없이 쓰면 아무것도 보내지 않아요.
   - 여기에는 공개용 키(publishable)만 있어요. 이 키로는 접근 규칙(RLS) 때문에 자기 기록만 읽고 쓸 수 있어요.
     관리자용 키(secret / service_role)는 절대 이 파일이나 저장소에 넣지 마세요. 표와 규칙은 supabase.sql 에 있어요.
   - 브라우저에는 로그인 정보(localStorage 'jd_auth')와, 이번 창에서 '로그인 없이 쓰기'를 골랐다는 표시만 남아요. */
(() => {
  window.saveRecord = () => null; window.markChosen = () => {};
  const SB = "https://qykmirgkbrsjrxyceuwe.supabase.co", KEY = "sb_publishable_FZO_cpYqUG2VzxtjO4Yy5A_mXEjJ9g2", MAIL = "@jeju-dasil.invalid";

  // 화면 언어(app.js가 정함)에 맞는 글. 중국어·일본어는 아래 사전에서 영어 글로 찾아요. 없으면 영어로 보여요.
  const ZH = {
    "4–20 lowercase letters, numbers or _": "4~20 位小写英文字母、数字或 _", "8–64 characters": "8~64 个字符", "Area": "地区", "Back to list": "返回列表", "Back": "返回",
    "Cancel": "取消", "Chosen": "已选定", "Close": "关闭", "Confirm password": "确认密码", "Could not reach the server. Check your connection.": "无法连接服务器，请检查网络。",
    "Delete this record": "删除这条记录", "Delete this record? This cannot be undone.": "要删除这条记录吗？删除后无法恢复。", "Delete": "删除", "Getting around": "交通方式",
    "How would you like to use Jeju Dasil?": "你想怎样使用济州茶室？", "ID": "账号", "Loading…": "正在加载…", "Log in and use": "登录后使用", "Log in": "登录", "Log out": "退出登录",
    "Logged in.": "已登录。", "My conditions": "我说的条件", "My picks": "我的推荐记录", "No conditions": "没有条件", "No picks yet. Get a course from the AI tea helper.": "还没有推荐记录。在 AI 选茶助手里获得路线后会保存在这里。",
    "No reason saved.": "没有保存推荐理由。", "Not given": "未说明", "Other": "其他", "Password": "密码", "Picked by AI": "AI 推荐", "Picked by rules": "按规则推荐", "Picks and reasons": "推荐的茶馆和理由",
    "Please try again later.": "请稍后再试。", "Record deleted.": "记录已删除。", "Sign up and start": "注册并开始", "Sign up": "注册", "Signed up. Your picks will be saved from now on.": "注册成功。从现在起会保存你的推荐记录。",
    "Start right away. Nothing is saved.": "马上开始使用，不保存任何记录。", "AI tea helper": "AI 选茶助手", "That ID is taken. Please try another.": "这个账号已被使用，请换一个。",
    "The ID or password is not correct.": "账号或密码不正确。", "The two passwords do not match.": "两次输入的密码不一致。", "This record was already deleted.": "这条记录已被删除。", "Time": "可用时间",
    "Today's picks": "今日推荐", "Too many tries. Please wait a minute.": "尝试次数过多，请稍后再试。", "Use 4–20 lowercase letters, numbers or _ for your ID.": "账号请使用 4~20 位小写英文字母、数字或 _。",
    "Use 8–64 characters for your password.": "密码请使用 8~64 个字符。", "Use without logging in": "不登录直接使用", "We never ask for your name, phone or email. Your password is stored only as a one-way hash.": "我们不会询问你的姓名、电话或邮箱。密码只以无法还原的哈希形式保存。",
    "With": "同行", "You can keep up to 100 records. Delete old ones to save more.": "最多可保存 100 条记录。删除旧记录后可以继续保存。", "You chose this course": "你选定了这条路线",
    "You were logged out. Please log in again.": "登录已失效，请重新登录。", "Your AI tea helper courses are saved.": "会保存 AI 选茶助手给出的路线。"
  };
  const JA = {
    "4–20 lowercase letters, numbers or _": "英小文字・数字・_ で4〜20文字", "8–64 characters": "8〜64文字", "Area": "エリア", "Back to list": "一覧に戻る", "Back": "戻る",
    "Cancel": "やめる", "Chosen": "決定", "Close": "閉じる", "Confirm password": "パスワード（確認）", "Could not reach the server. Check your connection.": "サーバーにつながりませんでした。接続を確認してください。",
    "Delete this record": "この記録を消す", "Delete this record? This cannot be undone.": "この記録を消しますか？消すと元に戻せません。", "Delete": "消す", "Getting around": "移動手段",
    "How would you like to use Jeju Dasil?": "済州茶室をどのように使いますか？", "ID": "ID", "Loading…": "読み込み中…", "Log in and use": "ログインして使う", "Log in": "ログイン", "Log out": "ログアウト",
    "Logged in.": "ログインしました。", "My conditions": "伝えた条件", "My picks": "おすすめ記録", "No conditions": "条件なし", "No picks yet. Get a course from the AI tea helper.": "まだ記録がありません。AIお茶案内でコースを受け取るとここに残ります。",
    "No reason saved.": "理由は残っていません。", "Not given": "伝えていない", "Other": "その他", "Password": "パスワード", "Picked by AI": "AIが選んだ", "Picked by rules": "ルールで選んだ", "Picks and reasons": "おすすめの茶房と理由",
    "Please try again later.": "しばらくしてからもう一度お試しください。", "Record deleted.": "記録を消しました。", "Sign up and start": "登録して始める", "Sign up": "新規登録", "Signed up. Your picks will be saved from now on.": "登録しました。これからはおすすめが記録されます。",
    "Start right away. Nothing is saved.": "すぐに使えます。記録は残しません。", "AI tea helper": "AIお茶案内", "That ID is taken. Please try another.": "このIDはすでに使われています。別のIDにしてください。",
    "The ID or password is not correct.": "IDまたはパスワードが違います。", "The two passwords do not match.": "2つのパスワードが一致しません。", "This record was already deleted.": "この記録はすでに消されています。", "Time": "使える時間",
    "Today's picks": "今日のおすすめ", "Too many tries. Please wait a minute.": "試した回数が多すぎます。少し待ってからもう一度お試しください。", "Use 4–20 lowercase letters, numbers or _ for your ID.": "IDは英小文字・数字・_ で4〜20文字にしてください。",
    "Use 8–64 characters for your password.": "パスワードは8〜64文字にしてください。", "Use without logging in": "ログインせずに使う", "We never ask for your name, phone or email. Your password is stored only as a one-way hash.": "名前・電話番号・メールアドレスは聞きません。パスワードは元に戻せないハッシュでのみ保存します。",
    "With": "同行者", "You can keep up to 100 records. Delete old ones to save more.": "記録は100件まで残せます。古い記録を消すとまた残せます。", "You chose this course": "このコースに決めました",
    "You were logged out. Please log in again.": "ログインが切れました。もう一度ログインしてください。", "Your AI tea helper courses are saved.": "AIお茶案内のコースを記録します。"
  };
  const T = (ko, en, zh, ja) => { const l = document.documentElement.lang; return l === "en" ? en : l === "zh-Hans" ? (zh ?? ZH[en] ?? en) : l === "ja" ? (ja ?? JA[en] ?? en) : ko; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const store = (v) => { try { return v === undefined ? sessionStorage.getItem("jd_mode") : sessionStorage.setItem("jd_mode", v); } catch { return null; } };
  const auth = (v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem("jd_auth") || "null"); v ? localStorage.setItem("jd_auth", JSON.stringify(v)) : localStorage.removeItem("jd_auth"); } catch { return null; } };
  const cut = (s, n) => s == null || s === "" ? null : String(s).slice(0, n);

  // Supabase 에 요청을 보내요. 로그인했으면 그 사람의 토큰을 함께 보내서, 접근 규칙이 그 사람 것만 열어 줘요.
  async function call(path, { method = "GET", body, token, prefer } = {}) {
    const h = { apikey: KEY };
    if (body) h["Content-Type"] = "application/json";
    if (token) h.Authorization = "Bearer " + token;
    if (prefer) h.Prefer = prefer;
    try {
      const r = await fetch(SB + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text(); let data = null; try { data = t ? JSON.parse(t) : null; } catch { }
      return { status: r.status, data };
    } catch { return { status: 0, data: null }; }
  }
  const keep = d => d?.access_token ? (auth({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at || (Date.now() / 1000 + (d.expires_in || 3600)), id: (d.user?.email || "").split("@")[0] }), auth()) : null;
  // 토큰이 곧 끝나면 새로 받아요. 받지 못하면 로그아웃 상태로 돌아가요.
  async function token() {
    const s = auth(); if (!s) return null;
    if (s.expires_at * 1000 - 60000 > Date.now()) return s.access_token;
    const r = await call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token } });
    if (r.status === 200 && keep(r.data)) return auth().access_token;
    if (r.status !== 0) auth(null);
    return null;
  }
  const code = r => {
    const d = r.data || {}, c = d.error_code || d.code || "", m = String(d.msg || d.message || d.error_description || "");
    if (r.status === 0) return "net";
    if (r.status === 429 || c === "over_request_rate_limit") return "locked";
    if (c === "user_already_exists" || /already registered/i.test(m)) return "id_taken";
    if (c === "weak_password") return "pw_rule";
    if (c === "invalid_credentials" || /invalid login/i.test(m)) return "wrong";
    if (/record_limit/.test(m)) return "full";
    if (r.status === 401 || c === "PGRST301" || /JWT/i.test(m)) return "need_login";
    return "etc";
  };
  const row = x => ({ id: x.id, at: x.created_at, from: x.source, by: x.method, conditions: { move: x.cond_move, time: x.cond_time, who: x.cond_who, area: x.cond_area, extra: x.cond_extra || [] }, places: x.places || [], memo: x.memo, chosen: x.chosen });
  // 화면에서 쓰는 요청들. 결과는 예전 테스트 서버와 같은 모양({ id } / { records } / { ok } / { error })으로 돌려줘요.
  const api = async (path, body, method) => {
    if (path === "signup" || path === "login") {
      const r = await call(path === "signup" ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password", { method: "POST", body: { email: body.id + MAIL, password: body.pw } });
      const s = r.status === 200 && keep(r.data);
      return s ? { id: s.id } : { error: code(r) };
    }
    if (path === "logout") { const t = auth()?.access_token; auth(null); if (t) await call("/auth/v1/logout", { method: "POST", token: t }); return { ok: true }; }
    if (path === "me") return { id: (await token()) ? auth().id : null };
    const t = await token(); if (!t) return { error: "need_login" };
    let r;
    if (path === "records" && !body) {
      r = await call("/rest/v1/records?select=*&source=eq.chat&order=created_at.desc&limit=100", { token: t });
      return r.status === 200 ? { records: r.data.map(row) } : { error: code(r) };
    }
    if (path === "records") {
      const c = body.conditions || {};
      r = await call("/rest/v1/records?select=id", { method: "POST", token: t, prefer: "return=representation", body: {
        source: body.from, method: body.by, cond_move: cut(c.move, 30), cond_time: cut(c.time, 30), cond_who: cut(c.who, 30), cond_area: cut(c.area, 30),
        cond_extra: (c.extra || []).filter(Boolean).slice(0, 8).map(x => cut(x, 30)),
        places: (body.places || []).slice(0, 3).map(p => ({ order: p.order, id: p.id, name: cut(p.name, 40), reason: cut(p.reason, 200) })),
        memo: cut(body.memo, 300) } });
      return r.status === 201 && r.data?.[0] ? { id: r.data[0].id } : { error: code(r) };
    }
    const [, id, chosen] = path.match(/^records\/([0-9a-f-]{36})(\/chosen)?$/) || [];
    if (!id) return { error: "etc" };
    r = await call("/rest/v1/records?id=eq." + id + "&select=id", chosen ? { method: "PATCH", token: t, prefer: "return=representation", body: { chosen: true } } : { method: method || "DELETE", token: t, prefer: "return=representation" });
    if (r.status !== 200) return { error: code(r) };
    return r.data?.length ? { ok: true } : { error: "not_found" }; // 남의 기록이나 이미 지운 기록은 규칙 때문에 0개로 돌아와요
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
    full: ["기록은 100개까지 남아요. 지난 기록을 지우면 다시 남길 수 있어요.", "You can keep up to 100 records. Delete old ones to save more."],
    net: ["서버에 연결하지 못했어요. 인터넷 연결을 확인해 주세요.", "Could not reach the server. Check your connection."]
  };
  const err = code => T(...(ERR[code] || ["잠시 뒤에 다시 해 주세요.", "Please try again later."]));
  const FROM = { chat: ["AI 차 추천 도우미", "AI tea helper"], today: ["오늘의 추천", "Today's picks"] }, BY = { ai: ["AI가 고름", "Picked by AI"], rule: ["규칙으로 고름", "Picked by rules"] };
  const two = n => String(n).padStart(2, "0"), hm = d => `${two(d.getHours())}:${two(d.getMinutes())}`;
  const when = at => { const d = new Date(at); return `${d.getMonth() + 1}/${d.getDate()} ${hm(d)}`; };
  const full = at => { const d = new Date(at); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${hm(d)}`; };
  const condText = c => [c.move, c.time, c.who, c.area].filter(Boolean).join(" · ") || T("조건 없음", "No conditions");

  let me = null, view = "choose", cache = [];
  const btn = document.createElement("button"); btn.type = "button"; btn.className = "acct-btn";
  document.querySelector(".top nav")?.append(btn);
  const dlg = document.createElement("dialog"); dlg.className = "acct"; dlg.setAttribute("aria-labelledby", "acctTitle");
  document.body.append(dlg);
  const ICON = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const label = () => { const t = me ? T("내 추천 기록", "My picks") : T("로그인", "Log in"); btn.innerHTML = ICON + `<span class="t">${t}</span>`; btn.setAttribute("aria-label", t); btn.classList.toggle("in", !!me); };

  // 첫 화면으로: 제주다실 첫 화면(index.html)에서는 맨 위 찻집 찾기 화면, 차 도우미(chat.html)에서는 그 자리에 머물러요
  function home() {
    if (/chat\.html$/.test(location.pathname)) return;
    if (location.hash) location.hash = "";
    scrollTo(0, 0);
  }
  function show(v, msg = "", one = null) {
    view = v;
    if (v === "choose") {
      dlg.innerHTML = `<div class="acct-in"><h2 id="acctTitle">${T("제주다실을 어떻게 쓸까요?", "How would you like to use Jeju Dasil?")}</h2>
        <div class="move-new"><p>${T("전국 지도가 있는 새로운 페이지가 업데이트되었습니다. 새 페이지로 넘어가시겠습니까? 아이디와 비밀번호는 그대로 넘어갑니다.", "A new page with a nationwide map is now available. Would you like to go to the new page? Your ID and password carry over.", "带有全国地图的新页面已上线。要前往新页面吗？账号和密码可以照常使用。", "全国地図のある新しいページができました。新しいページに移りますか？IDとパスワードはそのまま使えます。")}</p>
          <a href="https://kminsu991.github.io/dasil-map/">https://kminsu991.github.io/dasil-map/</a></div>
        <button type="button" class="way" id="aGuest"><b>${T("로그인 없이 쓰기", "Use without logging in")}</b><span>${T("지금처럼 바로 써요. 기록은 남기지 않아요.", "Start right away. Nothing is saved.")}</span></button>
        <button type="button" class="way main" id="aLogin"><b>${T("로그인하고 쓰기", "Log in and use")}</b><span>${T("AI 차 추천 도우미에서 받은 코스를 내 추천 기록에 남겨요.", "Your AI tea helper courses are saved.")}</span></button></div>`;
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
        // 로그인·가입하면 '내 추천 기록' 창을 띄우지 않고 바로 첫 화면으로 가요 (기록은 위 메뉴의 아이디 단추로 봐요)
        if (r.id) { me = r.id; store("login"); label(); tell("login"); dlg.close(); home(); }
        else say.textContent = err(r.error);
      };
      dlg.querySelector("#aId").focus();
    } else if (v === "mine") { // 내 추천 기록: 목록 (최근 것부터)
      dlg.innerHTML = `<div class="acct-in"><h2 id="acctTitle">${T("내 추천 기록", "My picks")}</h2><p class="note">${T(`${esc(me)}님만 볼 수 있어요.`, `Only ${esc(me)} can see these.`, `只有 ${esc(me)} 能看到。`, `${esc(me)}さんだけが見られます。`)}</p>
        ${msg ? `<p class="ok" role="status">${esc(msg)}</p>` : ""}<div id="aList"><p class="note">${T("불러오는 중…", "Loading…")}</p></div>
        <div class="go"><button type="button" class="btn main" id="aClose">${T("닫기", "Close")}</button><button type="button" class="btn" id="aOut">${T("로그아웃", "Log out")}</button></div></div>`;
      dlg.querySelector("#aClose").onclick = () => dlg.close();
      dlg.querySelector("#aOut").onclick = async () => { await api("logout", {}); me = null; cache = []; store("guest"); label(); tell("logout"); dlg.close(); };
      api("records").then(r => {
        const box = dlg.querySelector("#aList"); if (!box || view !== "mine") return;
        if (r.error) return void (box.innerHTML = `<p class="miss">${esc(err(r.error))}</p>`);
        cache = r.records || [];
        box.innerHTML = cache.length ? `<ul class="recs">${cache.map((x, i) => `<li><button type="button" data-i="${i}">
            <span class="when">${when(x.at)} · ${T(...FROM[x.from])}${x.chosen ? ` · <em>${T("정한 코스", "Chosen")}</em>` : ""}</span>
            <b>${esc(x.places.map(p => p.name).join(" → "))}</b><span class="cond">${esc(condText(x.conditions))}</span></button></li>`).join("")}</ul>`
          : `<p class="note">${T("아직 추천 기록이 없어요. AI 차 추천 도우미에서 코스를 받으면 여기에 남아요.", "No picks yet. Get a course from the AI tea helper.")}</p>`;
        box.querySelectorAll(".recs button").forEach(b => b.onclick = () => show("one", "", cache[+b.dataset.i]));
      });
    } else if (v === "one") { // 기록 하나 자세히 + 지우기
      const x = one, c = x.conditions, none = T("말하지 않음", "Not given");
      const rows = [[T("이동수단", "Getting around"), c.move], [T("가능한 시간", "Time"), c.time], [T("동행", "With"), c.who], [T("지역", "Area"), c.area], [T("그 밖에", "Other"), (c.extra || []).join(", ")]];
      dlg.innerHTML = `<div class="acct-in"><p class="when">${full(x.at)} · ${T(...FROM[x.from])} · ${T(...BY[x.by])}</p>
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
  addEventListener("jd-lang", () => setTimeout(() => { label(); if (dlg.open && view !== "one") show(view); }, 0));

  // 로그인한 사람만 추천 기록을 남겨요. 로그인하지 않았으면 서버로 아무것도 보내지 않아요.
  // rec: { from, by, conditions: { move, time, who, area, extra }, places: [{ order, id, name, reason }], memo } → 기록 번호(Promise) 또는 null
  window.saveRecord = rec => me && rec?.from === "chat" ? api("records", rec).then(r => r.id || null) : null;
  window.markChosen = id => { if (me && id) api("records/" + id + "/chosen", {}); };

  // 내 찻집(찜, 다녀왔어요)을 my_places 표에도 저장해요. app.js 가 로그인했을 때만 써요.
  // 로그인·로그아웃이 바뀌면 "jd-auth" 알림을 보내요. detail: { id, why: "start" | "login" | "logout" }
  const tell = why => dispatchEvent(new CustomEvent("jd-auth", { detail: { id: me, why } }));
  const placeIds = ids => ids.filter(x => /^[a-z0-9-]{1,40}$/.test(x)).join(",");
  window.jdCloud = {
    on: () => !!me,
    async list() {
      const t = await token(); if (!t) return null;
      const r = await call("/rest/v1/my_places?select=house_id,fav,been_on&limit=200", { token: t });
      return r.status === 200 ? r.data : null;
    },
    async put(rows) { // rows: [{ house_id, fav, been_on }] 있으면 고치고 없으면 넣어요
      const t = await token(); if (!t || !rows.length) return false;
      const r = await call("/rest/v1/my_places?on_conflict=user_id,house_id", { method: "POST", token: t, prefer: "resolution=merge-duplicates,return=minimal", body: rows });
      return r.status >= 200 && r.status < 300;
    },
    async del(ids) {
      const t = await token(), list = placeIds(ids); if (!t || !list) return false;
      const r = await call("/rest/v1/my_places?house_id=in.(" + list + ")", { method: "DELETE", token: t });
      return r.status >= 200 && r.status < 300;
    }
  };

  label();
  api("me").then(r => { me = r.id || null; label(); tell("start"); if (!me && store() !== "guest") show("choose"); });
})();
