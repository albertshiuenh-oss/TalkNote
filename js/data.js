// 資料層（v0.1.2）：會議資料以 AES-GCM 加密後存在本機 IndexedDB。
// 金鑰由瀏覽器產生且不可匯出，只存在這台裝置上。介面在記憶體保留一份，變動時加密寫回。
// 之後接上 NAS（CouchDB）時，只要換掉 persist()／init()，畫面程式不用改。
(function () {
  const DB_NAME = 'talknote', STORE = 'kv';
  const OLD_KEY = 'talknote.data.v1';   // v0.1 存在 localStorage 的資料，啟動時搬過來
  const SET_KEY = 'talknote.settings.v1';

  const sample = {
    meetings: [
      {
        id: 'm4', date: '2026-12-21T19:00', place: '[餐廳名稱]', city: '台北', type: '餐會',
        customer: '[客戶 A]', company: '[客戶 A 公司名]', product: '車用顯示模組',
        title: '[客戶 A] 年末餐敘', status: 'upcoming', mode: 'phone',
        people: ['[姓名]・採購經理', '[姓名]・研發處長'], gis: ['Albert', '[同事姓名]'],
        goal: '', todos: [], feedback: '', prefs: [], hints: [], spending: null,
        brief: { pending: 2, prefs: '[上次紀錄]', news: '[會前自動更新]' }
      },
      {
        id: 'm3', date: '2026-12-15T12:30', place: '[餐廳名稱]', city: '台北', type: '餐會',
        customer: '[客戶 B]', company: '[客戶 B 公司名]', product: '車用顯示模組',
        title: '[客戶 B] 車用顯示模組報價討論', status: 'done', mode: 'phone',
        people: ['[姓名]・採購經理'], gis: ['Albert'],
        goal: '[會議目標]',
        todos: [
          { text: '[需求或待辦事項]', owner: '[姓名]', due: '[日期]', done: false },
          { text: '[需求或待辦事項]', owner: '[姓名]', due: '[日期]', done: true }
        ],
        feedback: '[會後由錄音整理：對方態度、關注點、價格壓力、是否同時找面板廠議價等]',
        prefs: ['[飲品偏好]', '[忌口]', '[興趣話題]'],
        hints: [
          { name: '[公司名稱]', note: '技術・主要客戶・投資揭露・與討論相關重點' },
          { name: '[人物姓名]', note: '搜尋引擎結果・確認後存入資料庫' }
        ],
        industry: '[從 GIS 角度的產業分析：會後由 AI 整理]',
        spending: null
      },
      {
        id: 'm2', date: '2026-12-11T19:00', place: '[餐廳名稱]', city: '新竹', type: '餐會',
        customer: '[客戶 C]', company: '[客戶 C 公司名]', product: '光通訊元件',
        title: '[客戶 C] 光通訊合作晚餐', status: 'busy', mode: 'phone',
        people: [], gis: ['Albert'], goal: '', todos: [], feedback: '', prefs: [], hints: [], spending: null
      },
      {
        id: 'm1', date: '2026-12-08T10:00', place: '線上', city: '線上', type: '會議',
        customer: '[客戶 D]', company: '[客戶 D 公司名]', product: '光通訊元件',
        title: '[客戶 D] 季度檢討會議', status: 'done', mode: 'laptop',
        people: [], gis: ['Albert'], goal: '', todos: [], feedback: '', prefs: [], hints: [], spending: null
      }
    ]
  };

  const defaults = { theme: 'wave', device: 'phone', hints: true, lang: '中文＋英文' };

  // ---------- IndexedDB 小工具 ----------
  function openDb() {
    return new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(STORE);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  function idb(mode, fn) {
    return openDb().then((db) => new Promise((res, rej) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => res(req && req.result);
      tx.onerror = () => rej(tx.error);
    }));
  }
  const idbGet = (k) => idb('readonly', (s) => s.get(k));
  const idbSet = (k, v) => idb('readwrite', (s) => s.put(v, k));

  // ---------- 加密 ----------
  let key = null;
  async function getKey() {
    if (key) return key;
    key = await idbGet('cryptoKey');
    if (!key) {
      key = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      await idbSet('cryptoKey', key);
    }
    return key;
  }
  async function encrypt(obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = new TextEncoder().encode(JSON.stringify(obj));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await getKey(), data);
    return { iv, ct };
  }
  async function decrypt(box) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, await getKey(), box.ct);
    return JSON.parse(new TextDecoder().decode(pt));
  }

  // ---------- 設定（不含機密，存在 localStorage） ----------
  function loadSettings() {
    try { return Object.assign({}, defaults, JSON.parse(localStorage.getItem(SET_KEY)) || {}); } catch (e) { return Object.assign({}, defaults); }
  }
  let settings = loadSettings();
  function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(settings)); } catch (e) { /* 忽略 */ } }

  let db = null;
  let saving = Promise.resolve();
  function persist() {
    const snapshot = JSON.parse(JSON.stringify(db));
    saving = saving.then(() => encrypt(snapshot)).then((box) => idbSet('meetings', box)).catch((e) => console.error('儲存失敗', e));
    return saving;
  }

  window.Store = {
    encrypted: true,
    async init() {
      try {
        const box = await idbGet('meetings');
        if (box) db = await decrypt(box);
      } catch (e) { console.error('讀取失敗', e); }
      if (!db) {
        let old = null;
        try { old = JSON.parse(localStorage.getItem(OLD_KEY)); } catch (e) { /* 忽略 */ }
        db = old || JSON.parse(JSON.stringify(sample));
        await persist();
        try { localStorage.removeItem(OLD_KEY); } catch (e) { /* 忽略 */ }
      }
    },
    meetings() { return db.meetings.slice().sort((a, b) => b.date.localeCompare(a.date)); },
    get(id) { return db.meetings.find((m) => m.id === id); },
    add(m) { db.meetings.push(m); persist(); return m; },
    update(id, patch) { const m = this.get(id); Object.assign(m, patch); persist(); return m; },
    settings() { return settings; },
    setSetting(k, v) { settings[k] = v; saveSettings(); },
    reset() { db = JSON.parse(JSON.stringify(sample)); return persist(); },
    // App 鎖用的小型資料
    getLock(k) { return idbGet('lock.' + k); },
    setLock(k, v) { return idbSet('lock.' + k, v); }
  };
})();
