// TalkNote：畫面與操作（hash 路由，單一頁面）
(function () {
  const $app = document.getElementById('app');
  const V = window.TALKNOTE_VERSION, BUILD = window.TALKNOTE_BUILD;
  const S = window.Store;
  const state = { view: 'time', query: '', src: 'live', file: null, unlocked: sessionStorage.getItem('tn.unlocked') === '1', loginMode: 'face', lock: { face: false, pass: false }, busy: false };

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  function fmt(iso) {
    const d = new Date(iso);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${p(d.getDate())} (${WEEK[d.getDay()]}) ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function toast(msg) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 2200);
  }
  const go = (h) => { location.hash = h; };

  const ICON = {
    logoSm: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--ac)" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    logo: '<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--ac)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/></svg>',
    face: '<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="var(--ac)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M9 9.5v1M15 9.5v1M12 9.5v4h-1"/><path d="M9 16c1.6 1.2 4.4 1.2 6 0"/></svg>',
    gear: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1"/></svg>',
    search: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--mu)" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    plus: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--ac-tx)" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    up: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M5 14v5h14v-5"/></svg>',
    music: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--ac)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    cam: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>'
  };

  // 左上角 TalkNote 標誌：每個內頁都有，點了回到會議首頁
  function brand(right) {
    return `<div class="brandbar"><button class="brand" data-act="home" aria-label="回到首頁">
      <span class="brand-ic">${ICON.logoSm}</span><span>TalkNote</span></button>${right || ''}</div>`;
  }

  // ---------- 第一層：登入 ----------
  function viewLogin() {
    const dev = S.settings().device;
    return `<section class="screen login">
      <div>
        <div class="logo">${ICON.logo}</div>
        <h1 style="font-size:26px">TalkNote</h1>
        <p class="muted" style="margin:8px 0 0;font-size:14px">商務餐會・會議摘要・產業分析</p>
      </div>
      <div style="width:100%">
        <p class="label" style="text-align:center;margin-bottom:8px">使用裝置</p>
        <div class="seg" role="group" aria-label="使用裝置">
          <button data-act="device" data-v="phone" class="${dev === 'phone' ? 'on' : ''}"><span>手機模式</span><small>低調錄音</small></button>
          <button data-act="device" data-v="laptop" class="${dev === 'laptop' ? 'on' : ''}"><span>筆電模式</span><small>可用直譯</small></button>
        </div>
        ${state.loginMode === 'pass' ? passForm() : `
        <button class="faceid" data-act="unlock" aria-label="使用 Face ID 登入">${ICON.face}</button>
        <p style="margin:0;font-size:15px;font-weight:500">${state.lock.face ? '以 Face ID 登入' : '設定並使用 Face ID'}</p>
        <button class="link-btn" data-act="passmode" style="font-size:13px">改用密碼登入</button>`}
      </div>
      <p class="version">資料加密存在這台裝置・音檔轉譯後立即刪除<br>TalkNote ${V}</p>
    </section>`;
  }

  function passForm() {
    const first = !state.lock.pass;
    return `<form class="passform" data-form="pass" style="display:flex;flex-direction:column;gap:10px;margin-top:20px">
      <p style="margin:0;font-size:15px;font-weight:500">${first ? '設定 App 密碼（至少 6 碼）' : '輸入 App 密碼'}</p>
      <input type="password" id="pass1" class="passin" inputmode="numeric" autocomplete="${first ? 'new-password' : 'current-password'}" placeholder="密碼" aria-label="密碼">
      ${first ? '<input type="password" id="pass2" class="passin" inputmode="numeric" autocomplete="new-password" placeholder="再輸入一次" aria-label="再輸入一次密碼">' : ''}
      <button class="btn" type="submit">${first ? '設定並進入' : '進入'}</button>
      ${window.Lock.faceIdSupported() ? '<button class="link-btn" type="button" data-act="facemode" style="font-size:13px">改用 Face ID</button>' : ''}
    </form>`;
  }

  // ---------- 第一層：設定 ----------
  const THEMES = [
    { id: 'wave', name: '金浪夜海', sw: ['#0A0E18', '#1F3E70', '#D1B06A'] },
    { id: 'forest', name: '森林夜光', sw: ['#0D1E26', '#1E5A54', '#C8D84B'] },
    { id: 'lotus', name: '藍蓮白鶴', sw: ['#0A1846', '#7DB4FF', '#F4F7FC'] }
  ];
  function viewSettings() {
    const st = S.settings();
    const themes = THEMES.map((t) => `<button class="theme ${st.theme === t.id ? 'on' : ''}" data-act="theme" data-v="${t.id}" role="radio" aria-checked="${st.theme === t.id}">
      <span class="sw">${t.sw.map((c) => `<span style="background:${c}"></span>`).join('')}</span>
      <b>${t.name}</b><small>${st.theme === t.id ? '使用中' : ''}</small></button>`).join('');
    return `<section class="screen">
      ${brand()}
      <h1>設定</h1>
      <p class="label">外觀・配色</p>
      <div class="card themes" role="radiogroup" aria-label="配色">${themes}</div>
      <p class="label">錄音與分析</p>
      <div class="card">
        <div class="row"><span>使用裝置</span><span class="val">${st.device === 'phone' ? '手機模式' : '筆電模式'}</span></div>
        <div class="row"><span>即時提示點（公司、人物）</span><button class="toggle ${st.hints ? 'on' : ''}" data-act="hints" aria-label="即時提示點" aria-pressed="${st.hints}"><span></span></button></div>
        <div class="row"><span>轉譯語言</span><span class="val">${esc(st.lang)}</span></div>
        <div class="row"><span>產業分析背景</span><span class="val">GIS 產品線</span></div>
      </div>
      <p class="label">資料與隱私</p>
      <div class="card">
        <div class="row"><span>音檔</span><span class="val">轉譯後立即刪除</span></div>
        <div class="row"><span>資料儲存</span><span class="val">這台裝置・加密</span></div>
        <div class="row"><span>備份</span><span class="val">會議頁「複製到 OneNote」</span></div>
      </div>
      <p class="label">App 鎖</p>
      <div class="card">
        <div class="row"><span>Face ID</span>${window.Lock.faceIdSupported()
          ? `<button class="btn sm" data-act="faceset">${state.lock.face ? '重新設定' : '啟用'}</button>`
          : '<span class="val">這台裝置不支援</span>'}</div>
        <div class="row"><span>App 密碼</span><button class="btn sm" data-act="passset">${state.lock.pass ? '變更' : '設定'}</button></div>
        <div class="row"><span>立即上鎖</span><button class="btn sm" data-act="lock">上鎖</button></div>
      </div>
      <p class="label">其他</p>
      <div class="card">
        <div class="row"><span>重設示範資料</span><button class="btn sm" data-act="reset">重設</button></div>
      </div>
      <p class="para muted" style="font-size:12px;padding:0 4px">資料只存在這台裝置。清除瀏覽器資料或刪除 App 會一併刪除，重要會議請複製到 OneNote 備份。</p>
      <p class="version" style="margin-top:12px">TalkNote ${V}・build ${BUILD}</p>
    </section>`;
  }

  // ---------- 第二層：會議列表 ----------
  function statusLabel(m) {
    if (m.status === 'done') return '<span class="st-done">摘要完成</span>';
    if (m.status === 'busy') return '<span class="st-busy">分析中</span>';
    return '<span>即將到來</span>';
  }
  function itemHtml(m) {
    return `<div class="item" data-act="open" data-id="${m.id}" role="link" tabindex="0">
      <div class="meta"><span>${fmt(m.date)}・${esc(m.city)}</span>${statusLabel(m)}</div>
      <span class="name">${esc(m.title)}</span></div>`;
  }
  function viewList() {
    const all = S.meetings();
    const q = state.query.trim().toLowerCase();
    const match = (m) => !q || [m.title, m.customer, m.company, m.product, ...(m.people || [])].join(' ').toLowerCase().includes(q);
    const upcoming = all.filter((m) => m.status === 'upcoming' && match(m)).slice(-1)[0];
    const history = all.filter((m) => m.status !== 'upcoming' && match(m));

    let body;
    const groupBy = { company: 'company', product: 'product', person: 'people' }[state.view];
    if (!groupBy) {
      body = history.map(itemHtml).join('');
    } else {
      const groups = {};
      history.forEach((m) => {
        const keys = groupBy === 'people' ? (m.people.length ? m.people : ['（未標註人員）']) : [m[groupBy]];
        keys.forEach((k) => { (groups[k] = groups[k] || []).push(m); });
      });
      body = Object.keys(groups).map((k) => `<div class="group-h">${esc(k)}</div>${groups[k].map(itemHtml).join('')}`).join('');
    }
    const tabs = [['time', '時間'], ['company', '公司'], ['product', '產品'], ['person', '人員']]
      .map(([v, t]) => `<button data-act="viewby" data-v="${v}" class="${state.view === v ? 'on' : ''}">${t}</button>`).join('');

    return `<section class="screen">
      ${brand(`<button class="icon-btn" data-act="settings" aria-label="設定">${ICON.gear}</button>`)}
      <h1>會議</h1>
      <label class="search">${ICON.search}<input type="search" id="q" placeholder="搜尋客戶、公司、產品、人員" value="${esc(state.query)}"></label>
      <div class="seg tabs" style="--n:4" role="group" aria-label="檢視方式">${tabs}</div>
      ${upcoming ? `<p class="label">即將到來</p>
      <div class="hero">
        <div class="meta"><span>${fmt(upcoming.date)}・${esc(upcoming.place)}</span><span>${esc(upcoming.type)}</span></div>
        <p style="font-size:17px;font-weight:600">${esc(upcoming.title)}</p>
        <p style="font-size:13px;color:var(--hero-mu)">上次待辦 ${upcoming.brief ? upcoming.brief.pending : 0} 項未完成・對方近期有新消息</p>
        <button class="cta" data-act="brief" data-id="${upcoming.id}">查看會前簡報</button>
      </div>` : ''}
      <p class="label">歷史會議</p>
      <div class="card">${body || '<div class="item muted">沒有符合的會議</div>'}</div>
      <input type="file" id="importFile" accept="audio/*,.m4a,.mp3,.wav" hidden>
    </section>
    <div class="fab-bar"><div class="fab-inner">
      <span class="version">${V}</span>
      <button class="pill" data-act="import">${ICON.up}匯入錄音</button>
      <button class="fab" data-act="new" aria-label="新增會議">${ICON.plus}</button>
    </div></div>`;
  }

  // ---------- 第二層：新增會議 ----------
  function nowLocal() {
    const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  }
  function viewNew(prefill) {
    const isImport = state.src === 'import';
    const b = prefill && prefill.brief;
    return `<section class="screen">
      ${brand(`<button class="link-btn" data-act="back">取消</button>`)}
      <h1 class="small">新增會議</h1>
      <div class="card">
        <label class="row"><span>日期時間</span><input type="datetime-local" id="f-date" value="${prefill ? prefill.date : nowLocal()}" style="color:var(--ac)"></label>
        <label class="row"><span>地點</span><input id="f-place" placeholder="輸入或用 GPS 帶入" value="${prefill ? esc(prefill.place) : ''}"></label>
        <label class="row"><span>客戶</span><input id="f-customer" placeholder="輸入或從名片選取" value="${prefill ? esc(prefill.customer) : ''}"></label>
        <label class="row"><span>會議名稱</span><input id="f-title" placeholder="例如：年末餐敘" value="${prefill ? esc(prefill.title) : ''}"></label>
      </div>
      <p class="label">錄音來源</p>
      <div class="card" role="radiogroup" aria-label="錄音來源">
        <button class="radio ${isImport ? '' : 'on'}" data-act="src" data-v="live" role="radio" aria-checked="${!isImport}">
          <span class="t"><span>現場錄音</span><small>${S.settings().device === 'phone' ? '手機模式・低調錄音' : '筆電模式・可開直譯'}</small></span><span class="dot"></span></button>
        <button class="radio ${isImport ? 'on' : ''}" data-act="src" data-v="import" role="radio" aria-checked="${isImport}">
          <span class="t"><span>匯入錄音檔</span><small>語音備忘錄、檔案 App・m4a / mp3 / wav</small></span><span class="dot"></span></button>
        ${isImport ? `<div class="filecard">${ICON.music}
          <span style="display:flex;flex-direction:column;gap:2px;flex:1;min-width:0"><span style="font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${state.file ? esc(state.file.name) : '尚未選擇檔案'}</span>
          <small class="muted" style="font-size:12px">${state.file ? (state.file.size / 1048576).toFixed(1) + ' MB' : '點右邊選擇'}</small></span>
          <button class="link-btn" data-act="pick" style="font-size:13px">${state.file ? '更換' : '選擇'}</button></div>` : ''}
      </div>
      ${b ? `<div class="brief"><b>會前簡報・${esc(prefill.customer)}</b><br>上次待辦：${b.pending} 項未完成<br>客戶喜好：${esc(b.prefs)}<br>公司動態：${esc(b.news)}</div>` : ''}
      <input type="file" id="pickFile" accept="audio/*,.m4a,.mp3,.wav" hidden>
      <button class="btn bottom-cta" data-act="start">${isImport ? '上傳並分析' : '開始會議'}</button>
    </section>`;
  }

  // ---------- 第三層：會議首頁 ----------
  function viewMeeting(m) {
    const st = S.settings();
    const todos = (m.todos || []).map((t, i) => `<label class="todo"><input type="checkbox" data-act="todo" data-i="${i}" ${t.done ? 'checked' : ''}>
      <span class="t"><span>${esc(t.text)}</span><small>負責：${esc(t.owner)}・期限：${esc(t.due)}</small></span></label>`).join('') || '<p class="para muted">會後由錄音自動整理</p>';
    const chips = (arr, cls) => (arr || []).map((x) => `<span class="chip ${cls || ''}">${esc(x)}</span>`).join('');
    const hints = (m.hints || []).map((h) => `<div class="hint"><span style="font-size:14px;font-weight:600">${esc(h.name)}</span><small>${esc(h.note)}</small></div>`).join('') || '<p class="para muted">討論中提到的公司與人物會出現在這裡</p>';
    const rec = m.status === 'upcoming' ? `${st.device === 'phone' ? '手機模式' : '筆電模式'}・待開始` : (m.status === 'busy' ? '分析中' : '摘要完成');
    return `<section class="screen">
      ${brand(`<span class="status"><i></i>${rec}</span>`)}
      <h1 class="small">${esc(m.title)}</h1>
      <div class="card pad"><h2 class="sec-title">A・日期與地點</h2>
        <div class="kv"><span>日期</span><span>${fmt(m.date)}</span></div>
        <div class="kv"><span>地點</span><span>${esc(m.place)}・${esc(m.city)}</span></div>
        <div class="kv" style="align-items:center"><span>花費</span><button class="btn sm" data-act="soon" style="display:flex;align-items:center;gap:6px">${ICON.cam}拍收據</button></div>
      </div>
      <div class="card pad"><h2 class="sec-title">B・公司與參與者</h2>
        <div class="kv"><span>公司</span><span>${esc(m.company)}</span></div>
        <small class="muted" style="font-size:12px">客戶</small>
        <div class="chips">${chips(m.people, 'tint')}<button class="chip add" data-act="soon">＋ 掃描名片</button></div>
        <small class="muted" style="font-size:12px">GIS</small>
        <div class="chips">${chips(m.gis)}<button class="chip add" data-act="soon">＋ 新增</button></div>
      </div>
      <div class="card pad"><label class="sec-title" for="goal">C・會議目標</label>
        <textarea id="goal" class="note" placeholder="會議中或會後填寫">${esc(m.goal)}</textarea></div>
      <div class="card pad"><div class="sec-head"><h2 class="sec-title">C1・客戶需求與待辦（必須帶回）</h2><span class="badge">AI 整理</span></div>
        ${todos}
        <div style="display:flex;gap:8px"><button class="btn sm" data-act="soon">＋ 手動新增</button><button class="btn sm" data-act="soon">＋ 照片</button></div></div>
      <div class="card pad"><div class="sec-head"><h2 class="sec-title">C2・觀察與回饋</h2><span class="badge">AI 整理</span></div>
        <p class="para">${esc(m.feedback) || '<span class="muted">會後由錄音自動整理</span>'}</p></div>
      <div class="card pad"><h2 class="sec-title">D・客戶喜好（非業務但重要）</h2>
        <div class="chips">${chips(m.prefs)}<button class="chip add" data-act="soon">＋ 新增</button></div></div>
      <div class="card pad"><h2 class="sec-title">E・逐字稿與講者</h2>
        <p class="para">${st.device === 'phone' ? '手機模式：散會後產生逐字稿。需要即時逐字稿時請用筆電模式。' : '筆電模式：可開啟直譯，即時顯示逐字稿。'}</p>
        <button class="btn sm" data-act="soon" style="align-self:flex-start">會後標註講者</button></div>
      <div class="card pad"><h2 class="sec-title">F・公司與人物提示</h2>${hints}</div>
      <div class="card pad"><div class="sec-head"><h2 class="sec-title">G・產業分析（GIS 觀點）</h2><span class="badge">AI 整理</span></div>
        <p class="para">${esc(m.industry) || '<span class="muted">會後由 AI 依討論內容整理</span>'}</p></div>
      <div class="btn-row"><button class="btn ghost" data-act="onenote">複製到 OneNote</button><button class="btn ghost" data-act="share">分享</button></div>
      <div class="btn-row"><button class="btn ghost" data-act="email">產生 Email</button><button class="btn" data-act="soon">結束並分析</button></div>
    </section>`;
  }

  // ---------- 路由 ----------
  function render() {
    document.body.dataset.theme = S.settings().theme;
    const [, page, id] = (location.hash || '#/').split('/');
    if (!state.unlocked) { $app.innerHTML = viewLogin(); return; }
    if (page === 'settings') $app.innerHTML = viewSettings();
    else if (page === 'new') $app.innerHTML = viewNew(id ? S.get(id) : null);
    else if (page === 'meeting' && S.get(id)) $app.innerHTML = viewMeeting(S.get(id));
    else $app.innerHTML = viewList();
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', render);

  function currentMeeting() { const p = location.hash.split('/'); return p[1] === 'meeting' ? S.get(p[2]) : null; }

  function buildEmail(m) {
    const lines = (m.todos || []).filter((t) => !t.done).map((t, i) => `${i + 1}. ${t.text}（負責：${t.owner}，期限：${t.due}）`);
    const subject = `[待辦追蹤] ${m.title}`;
    const body = `各位好，\n\n感謝 ${fmt(m.date)} 的會面，以下是待辦事項：\n\n${lines.join('\n') || '（無）'}\n\nAlbert`;
    return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  // ---------- 匯出（OneNote）----------
  function exportMeeting(m) {
    const L = (arr) => (arr || []).filter(Boolean);
    const todosOpen = L(m.todos);
    const sections = [
      ['基本資訊', [`日期：${fmt(m.date)}`, `地點：${m.place}・${m.city}`, `公司：${m.company}`,
        `客戶：${L(m.people).join('、') || '—'}`, `GIS：${L(m.gis).join('、') || '—'}`]],
      ['會議目標', [m.goal || '—']],
      ['客戶需求與待辦', todosOpen.length ? todosOpen.map((t) => `${t.done ? '☑' : '☐'} ${t.text}（負責：${t.owner}，期限：${t.due}）`) : ['—']],
      ['觀察與回饋', [m.feedback || '—']],
      ['客戶喜好', [L(m.prefs).join('、') || '—']],
      ['公司與人物', L(m.hints).length ? m.hints.map((h) => `${h.name}：${h.note}`) : ['—']],
      ['產業分析（GIS 觀點）', [m.industry || '—']]
    ];
    const text = `${m.title}\n\n` + sections.map(([h, items]) => `【${h}】\n` + items.map((x) => `・${x}`).join('\n')).join('\n\n') + `\n\n— TalkNote ${V}`;
    const html = `<h1>${esc(m.title)}</h1>` + sections.map(([h, items]) =>
      `<h2>${esc(h)}</h2><ul>${items.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`).join('') + `<p style="color:#888">TalkNote ${esc(V)}</p>`;
    return { text, html };
  }
  async function copyToOneNote(m) {
    const { text, html } = exportMeeting(m);
    try {
      if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([text], { type: 'text/plain' })
        })]);
      } else {
        await navigator.clipboard.writeText(text);
      }
      toast('已複製，打開 OneNote 貼上即可');
    } catch (e) {
      toast('複製失敗，請改用「分享」');
    }
  }
  async function shareMeeting(m) {
    const { text } = exportMeeting(m);
    if (navigator.share) {
      try { await navigator.share({ title: m.title, text }); } catch (e) { /* 使用者取消 */ }
    } else { copyToOneNote(m); }
  }

  // ---------- App 鎖 ----------
  function unlockNow() { state.unlocked = true; sessionStorage.setItem('tn.unlocked', '1'); go('#/'); render(); }
  async function faceUnlock() {
    if (!window.Lock.faceIdSupported()) { toast('這台裝置不支援 Face ID，請改用密碼'); state.loginMode = 'pass'; render(); return; }
    try {
      if (state.lock.face) { if (await window.Lock.verifyFaceId()) unlockNow(); }
      else { await window.Lock.enrollFaceId(); state.lock.face = true; toast('Face ID 已啟用'); unlockNow(); }
    } catch (e) {
      toast('Face ID 未完成，可改用密碼');
    }
  }
  async function submitPass() {
    const p1 = (document.getElementById('pass1') || {}).value || '';
    const p2El = document.getElementById('pass2');
    if (!state.lock.pass) {
      if (p1.length < 6) { toast('密碼至少 6 碼'); return; }
      if (p1 !== p2El.value) { toast('兩次輸入不一致'); return; }
      await window.Lock.setPass(p1); state.lock.pass = true; toast('App 密碼已設定'); unlockNow();
    } else if (await window.Lock.checkPass(p1)) unlockNow();
    else toast('密碼不正確');
  }

  // ---------- 操作 ----------
  $app.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, v = el.dataset.v;
    if (act === 'device') { S.setSetting('device', v); render(); }
    else if (act === 'unlock') faceUnlock();
    else if (act === 'passmode') { state.loginMode = 'pass'; render(); }
    else if (act === 'facemode') { state.loginMode = 'face'; render(); }
    else if (act === 'faceset') { window.Lock.enrollFaceId().then(() => { state.lock.face = true; toast('Face ID 已設定'); render(); }).catch(() => toast('Face ID 未完成')); }
    else if (act === 'passset') { state.lock.pass = false; state.unlocked = false; sessionStorage.removeItem('tn.unlocked'); state.loginMode = 'pass'; render(); }
    else if (act === 'lock') { state.unlocked = false; sessionStorage.removeItem('tn.unlocked'); state.loginMode = 'face'; render(); }
    else if (act === 'onenote') { const m = currentMeeting(); if (m) copyToOneNote(m); }
    else if (act === 'share') { const m = currentMeeting(); if (m) shareMeeting(m); }
    else if (act === 'settings') go('#/settings');
    else if (act === 'home') { state.query = ''; state.view = 'time'; if (location.hash === '#/' || location.hash === '') render(); else go('#/'); }
    else if (act === 'back') history.length > 1 ? history.back() : go('#/');
    else if (act === 'theme') { S.setSetting('theme', v); render(); }
    else if (act === 'hints') { S.setSetting('hints', !S.settings().hints); render(); }
    else if (act === 'reset') { S.reset().then(() => toast('已重設示範資料')); }
    else if (act === 'viewby') { state.view = v; render(); }
    else if (act === 'open') go('#/meeting/' + el.dataset.id);
    else if (act === 'brief') go('#/new/' + el.dataset.id);
    else if (act === 'new') { state.src = 'live'; state.file = null; go('#/new'); }
    else if (act === 'import') document.getElementById('importFile').click();
    else if (act === 'src') { state.src = v; render(); }
    else if (act === 'pick') document.getElementById('pickFile').click();
    else if (act === 'start') startMeeting();
    else if (act === 'email') { const m = currentMeeting(); if (m) location.href = buildEmail(m); }
    else if (act === 'soon') toast('這個功能在下一版加入');
  });

  $app.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'importFile' && t.files[0]) { state.file = t.files[0]; state.src = 'import'; go('#/new'); }
    if (t.id === 'pickFile' && t.files[0]) { state.file = t.files[0]; render(); }
    if (t.dataset.act === 'todo') {
      const m = currentMeeting(); m.todos[+t.dataset.i].done = t.checked; S.update(m.id, { todos: m.todos });
    }
    if (t.id === 'goal') { const m = currentMeeting(); S.update(m.id, { goal: t.value }); }
  });

  $app.addEventListener('input', (e) => {
    if (e.target.id === 'q') {
      state.query = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const q = document.getElementById('q'); q.focus(); q.setSelectionRange(pos, pos);
    }
  });

  function startMeeting() {
    const val = (id) => (document.getElementById(id).value || '').trim();
    if (state.src === 'import' && !state.file) { toast('請先選擇錄音檔'); return; }
    const p = location.hash.split('/');
    const existing = p[1] === 'new' && p[2] ? S.get(p[2]) : null;
    const data = {
      date: val('f-date') || nowLocal(), place: val('f-place') || '[地點]', customer: val('f-customer') || '[客戶]',
      title: val('f-title') || `${val('f-customer') || '[客戶]'} 會議`
    };
    let m;
    if (existing) m = S.update(existing.id, Object.assign(data, { status: state.src === 'import' ? 'busy' : 'upcoming' }));
    else m = S.add(Object.assign({
      id: 'm' + Date.now(), city: data.place, type: '餐會', company: data.customer, product: '', status: state.src === 'import' ? 'busy' : 'upcoming',
      mode: S.settings().device, people: [], gis: ['Albert'], goal: '', todos: [], feedback: '', prefs: [], hints: [], spending: null
    }, data));
    // v0.1 只記錄檔名；v0.2 起上傳到 NAS 處理，轉譯後音檔立即刪除
    if (state.src === 'import') toast(`已記錄「${state.file.name}」，接上 NAS 後會自動分析`);
    state.file = null;
    go('#/meeting/' + m.id);
  }

  $app.addEventListener('submit', (e) => {
    if (e.target.dataset.form === 'pass') { e.preventDefault(); submitPass(); }
  });

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  $app.innerHTML = '<section class="screen"><p class="muted" style="margin:auto">載入中…</p></section>';
  Promise.all([S.init(), window.Lock.hasFaceId(), window.Lock.hasPass()])
    .then(([, face, pass]) => { state.lock = { face, pass }; if (!face && pass) state.loginMode = 'pass'; render(); })
    .catch((e) => { $app.innerHTML = `<section class="screen"><p>無法開啟本機資料：${esc(e.message)}</p></section>`; });
})();
