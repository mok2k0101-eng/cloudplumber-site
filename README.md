# 雲抓漏 CloudPlumber：M365 授權健檢

上傳 Microsoft 365 系統管理中心匯出的 CSV，在瀏覽器裡算出每月浪費多少授權費。

- **資料不離開你的電腦**：沒有後端，分析全在瀏覽器裡進行；正式環境以 CSP `connect-src 'none'` 禁止網頁對外連線，`src/privacy.test.ts` 確保程式碼沒有任何網路或儲存 API。
- **偵測項目**：已購買未指派、已封鎖登入仍掛授權、重複授權、超過 N 天未使用、掛了授權卻從未使用、疑似授權等級過高（只提示，不計入金額）。租戶若有可做訴訟保留的方案，移除授權的金額先不計入，需確認保留狀態。
- **語言**：繁體中文、英文，依瀏覽器自動選擇，可用 `?lang=` 指定。

## 需要的匯出檔

| 檔案 | 必要 | 位置 |
|---|---|---|
| 使用中的使用者（使用量報表） | 是 | 報表 › 使用量 › Microsoft 365 › 使用中的使用者 › 匯出 |
| 使用者清單 | 否 | 使用者 › 使用中的使用者 › 匯出使用者 |
| Microsoft 365 應用程式使用量 | 否 | 報表 › 使用量 › Microsoft 365 應用程式 › 匯出 |

## 開發

```sh
npm install
npm run dev      # http://localhost:5174 ，加 ?sample=1 看範例報告
npm test
npm run build    # 輸出 dist/
```

## 部署

推到 main 後，`.github/workflows/pages.yml` 會測試、建置並發布到 GitHub Pages（子路徑由 `SITE_BASE` 設定）。

## 上線前待辦

- 條款、隱私、退款頁目前是草稿（`src/site.ts` 的 `legalDraft`），需本人或律師確認後改為 false。
- 付款（Paddle）尚未串接，購買按鈕停用（`paymentOpen`）。
- 欄位與產品名稱依 Microsoft 文件撰寫，尚未以真實匯出檔驗證（`src/lib/config.ts`）。
