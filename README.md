# Baseball 9 個人球隊數據追蹤儀表板 (Front Office Statcast)

專為 **Baseball 9** 玩家打造的暗黑運動數據（Statcast / 球團總管）前端純靜態 Web App。

## 核心模組
1. **球隊總覽與賽季趨勢**：可自訂隊名、聯賽層級（Rookie III ～ Royal I）、多賽季戰績與跨賽季趨勢折線圖，右側附有板凳／重點養成進度看板。
2. **野手名冊與球探報告**：管理先發／板凳、守位、品階、OVR 與 7 項能力值，繪製 7 軸雷達圖並自動計算 AVG / OBP / SLG / OPS / ISO。
3. **投手名冊與球種配置診斷**：支援 Baseball 9 全部 16 種球路（速球系、變化球系、變速／下墜系），自動計算 ERA / WHIP / K9 / BB9 並產出速差結構與控球／球威平衡建議。
4. **雙人球員對比**：支援野手 7 軸重疊雷達圖與投手關鍵數據並排 PK。
5. **資料備份與 PWA**：自動保存於 `localStorage`，提供一鍵 JSON 匯出／匯入與離線 PWA 支援。

## 本機開發
```bash
npm install
npm run dev
```

## 部署到 GitHub Pages
專案已預先設定好 `vite.config.js`（`base: './'`）與 `.github/workflows/deploy.yml`：
1. 在 GitHub 建立新 Repository 並將本專案推送至 `main` 分支。
2. 前往 Repository 的 **Settings → Pages → Build and deployment**，將 Source 設為 **GitHub Actions**。
3. 每次推送到 `main` 即自動建置並發布至 GitHub Pages。


