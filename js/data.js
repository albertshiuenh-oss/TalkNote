// 資料層（v0.1）：先存在本機 localStorage，示範資料用方括號標示。
// v0.2 起改為 PouchDB，並與 NAS 上的 CouchDB 加密同步，介面呼叫方式不變。
(function () {
  const KEY = 'talknote.data.v1';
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

  const defaults = { theme: 'wave', device: 'phone', hints: true, lang: '中文＋英文', keepDays: 7 };

  function load(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v || fallback; } catch (e) { return fallback; }
  }
  function save(key, v) {
    try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { /* 私密瀏覽時可能無法寫入 */ }
  }

  let db = load(KEY, null) || JSON.parse(JSON.stringify(sample));
  let settings = Object.assign({}, defaults, load(SET_KEY, {}));

  window.Store = {
    meetings() { return db.meetings.slice().sort((a, b) => b.date.localeCompare(a.date)); },
    get(id) { return db.meetings.find((m) => m.id === id); },
    add(m) { db.meetings.push(m); save(KEY, db); return m; },
    update(id, patch) { const m = this.get(id); Object.assign(m, patch); save(KEY, db); return m; },
    settings() { return settings; },
    setSetting(k, v) { settings[k] = v; save(SET_KEY, settings); },
    reset() { db = JSON.parse(JSON.stringify(sample)); save(KEY, db); }
  };
})();
