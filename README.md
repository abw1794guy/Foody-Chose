# 🍽️ 美食選擇器 - 拉霸選餐廳

一個有趣的餐廳選擇網站，使用拉霸特效隨機選擇附近的高評分餐廳！

## ✨ 功能特色

- 🎰 **拉霸特效**: 互動式拉霸機，讓選擇餐廳變得有趣
- 📍 **地理位置**: 自動獲取您的位置，搜尋附近餐廳
- 🍜 **多種類型**: 支援 20+ 種餐廳類型 (中式、日式、韓式等)
- ⭐ **高評分篩選**: 只顯示評分 4.0 以上的優質餐廳
- 📱 **響應式設計**: 完美支援手機和桌面瀏覽器
- 🎨 **現代化 UI**: 美觀的漸層背景和動畫效果

## 🚀 快速開始

### 前置需求

- Node.js (版本 14 或以上)
- Google Places API 金鑰

### 安裝步驟

1. **克隆專案**
   ```bash
   git clone <repository-url>
   cd chose-foodie
   ```

2. **安裝依賴**
   ```bash
   npm install
   ```

3. **設定環境變數**
   ```bash
   cp env.example .env
   ```
   
   編輯 `.env` 檔案，填入您的 Google Places API 金鑰：
   ```
   GOOGLE_API_KEY=your_actual_api_key_here
   ```

4. **啟動伺服器**
   ```bash
   npm start
   ```

5. **開啟瀏覽器**
   前往 `http://localhost:3000`

## 🔑 取得 Google Places API 金鑰

1. 前往 [Google Cloud Console](https://console.cloud.google.com/)
2. 建立新專案或選擇現有專案
3. 啟用 **Places API**
4. 前往「憑證」頁面建立 API 金鑰
5. 將金鑰複製到 `.env` 檔案中

## 🎮 使用方式

1. **開始使用**: 點擊「開始選擇」按鈕
2. **選擇類型**: 從 20+ 種餐廳類型中選擇
3. **拉下拉霸**: 點擊拉霸把手或按空白鍵開始
4. **查看結果**: 系統會隨機選擇一家高評分餐廳
5. **重新開始**: 可以選擇相同類型或換其他類型

## 🛠️ 技術架構

### 後端
- **Node.js** + **Express**: 伺服器框架
- **Google Places API**: 餐廳資料來源
- **CORS**: 跨域請求支援

### 前端
- **Vanilla JavaScript**: 純 JavaScript 實作
- **CSS3**: 現代化樣式和動畫
- **HTML5**: 語義化標籤

### 主要功能模組
- `RestaurantSelector`: 主要應用程式類別
- 地理位置獲取
- Google Places API 整合
- 拉霸動畫效果
- 響應式頁面導航

## 📱 支援的餐廳類型

- 🍜 中式餐廳
- 🍣 日式餐廳
- 🥘 韓式餐廳
- 🍛 泰式餐廳
- 🍕 義式餐廳
- 🍔 美式餐廳
- 🥖 法式餐廳
- 🍛 印度餐廳
- 🍜 越南餐廳
- 🌮 墨西哥餐廳
- 🔥 燒烤餐廳
- 🍲 火鍋餐廳
- 🥗 素食餐廳
- 🦐 海鮮餐廳
- 🍰 甜點店
- ☕ 咖啡廳
- 🍟 速食餐廳
- 🍺 酒吧
- 🍕 披薩店
- 🍣 壽司店

## 🎨 自訂設定

### 修改搜尋範圍
在 `server.js` 中修改搜尋半徑：
```javascript
const url = `https://maps.googleapis.com/maps/api/place/nearbysearch/json?location=${lat},${lng}&radius=2000&type=${googleType}&key=${GOOGLE_API_KEY}&language=zh-TW`;
```

### 調整評分篩選
修改最低評分要求：
```javascript
const highRatedRestaurants = data.results
  .filter(place => place.rating >= 4.0) // 修改這裡的數值
```

### 自訂拉霸動畫
在 `styles.css` 中調整動畫時間：
```css
.slot-reel {
    transition: transform 3s cubic-bezier(0.25, 0.46, 0.45, 0.94);
}
```

## 🐛 故障排除

### 無法獲取位置
- 確保瀏覽器允許地理位置權限
- 檢查 HTTPS 連線 (地理位置需要安全連線)

### API 錯誤
- 確認 Google Places API 已啟用
- 檢查 API 金鑰是否正確
- 確認 API 配額是否足夠

### 找不到餐廳
- 嘗試選擇其他餐廳類型
- 擴大搜尋範圍
- 檢查位置是否正確

## 📄 授權

MIT License - 詳見 [LICENSE](LICENSE) 檔案

## 🤝 貢獻

歡迎提交 Issue 和 Pull Request！

## 📞 聯絡資訊

如有問題或建議，請透過以下方式聯絡：
- 建立 GitHub Issue
- 發送 Email

---

**享受您的美食之旅！** 🍽️✨ 