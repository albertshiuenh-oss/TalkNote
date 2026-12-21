# TalkNote

會議紀要：商務餐會與會議的錄音摘要 PWA。

- 正式版（main）：https://albertshiuenh-oss.github.io/TalkNote/
- 開發版在 `dev` 分支，確認後再合併到 `main`

## 架構
- 介面：PWA（本 repo，GitHub Pages）
- 資料：手機或電腦本機（PouchDB），加密後與家中 Synology NAS 的 CouchDB 同步
- 處理：NAS 上的處理服務轉送音檔給雲端 AI（轉譯、Claude 分析、網路搜尋），音檔轉譯後立即刪除
- 連線：Tailscale

## 版本
版本號集中在 `js/version.js`，發版時同步更新 `manifest.json`、`index.html` 的 `apple-mobile-web-app-title`、`sw.js` 的快取名稱與 `icons/icon.svg`（再用 `rsvg-convert` 輸出 PNG）。
