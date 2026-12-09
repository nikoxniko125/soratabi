# 空旅・SoraTabi ✈️🌤️

可愛日系風旅遊行程規劃網頁 App（支援手機與電腦 PWA 安裝），零依賴純前端架構，可直接部署至 Vercel 或 GitHub Pages。

## 主要功能

- **按日行程時間軸**：支援多旅程管理、拖拉排序、景點分類、預計停留與自動推算時間。
- **雙模式地圖整合**：
  - 預設免 API Key：OpenStreetMap / Esri / 衛星圖層互動路線地圖 ＋ 真實 Google Maps 嵌入預覽。
  - 支援隨時貼入 Google Maps API Key 解鎖原生 Google Maps、Places 搜尋與即時 Directions 路線。
- **點對點第三方地圖導航**：支援一鍵透過 **Apple 地圖、Google 地圖、高德地圖、百度地圖** 開啟點對點路線或景點位置，並支援地鐵、鐵路、巴士、渡輪、飛機、步行、駕車、單車 8 種交通方式。
- **預算記帳與匯率自動換算**：預設澳門幣（MOP），自動抓取即時匯率並顯示換算金額，內建雙向匯率換算器。
- **行前清單、旅程筆記與備份**：本地自動儲存、一鍵複製文字行程表、列印 PDF 與 JSON 備份還原。
- **日系晴空淺色／星空深色模式** + **PWA 支援**（手機可直接「加入主畫面」當獨立 App 使用）。

## 部署到 Vercel

1. 將此倉庫推送至 GitHub。
2. 登入 [Vercel](https://vercel.com/new) 並匯入此 GitHub 倉庫。
3. Framework Preset 保持 `Other`（純靜態網站，無需建置指令），按 **Deploy** 即可上線！
