<p align="center">
  <a href="https://class.quizwink.com/?lang=zh-Hant"><img src="../.github/readme/zh-Hant/cover.svg" width="1200" alt="Lino Class · 開源互動白板"></a>
</p>

<p align="center"><a href="../README.md" lang="zh">简体中文</a> &ensp;·&ensp; <strong>繁體中文</strong> &ensp;·&ensp; <a href="README.en.md" lang="en">English</a> &ensp;·&ensp; <a href="README.ja.md" lang="ja">日本語</a></p>

<p align="center"><strong>拖曳圖形講解觀念，挑選練習題，再印出學生能帶走的練習單。</strong></p>

<p align="center"><a href="https://class.quizwink.com/?lang=zh-Hant"><strong>開啟線上白板</strong></a> &ensp;·&ensp; <a href="../docs/GUIDE.zh-Hant.md">教師使用指南</a> &ensp;·&ensp; <a href="https://quizwink.com/?lang=zh-Hant">開源工具箱</a> &ensp;·&ensp; <a href="#sponsor">贊助商</a> &ensp;·&ensp; <a href="../LICENSE">MIT 授權條款</a></p>

第一次開啟白板，就能用畢氏定理試教。拖曳三角形的頂點，三個正方形和右側的練習題會一起變化。等學生說出猜想，再揭示面積關係。下課前，把選好的題目印成練習單。

免註冊。白板、互動模型、內建題庫和列印功能都可免費使用。想根據手寫板書出題，也可以連接自己的 AI 模型。

點選頂端的地球圖示，即可切換簡體中文、繁體中文、英文和日文。瀏覽器會記住你的選擇。示範課和「本機練習」的題庫會隨介面語言切換，AI 也會使用目前的語言出題。自編內容和已核對加入的題卡會保留原文。

![在 Lino Class 拖曳圖形、挑選練習、核對題卡並開始授課](../docs/demo.zh-Hant.gif)

## 目錄

- [試教一堂課](#trial)
- [準備自己的教材](#prepare)
- [贊助商 · LinoRoute](#sponsor)
- [使用自己的 API 出題](#ai)
- [儲存與分享](#share)
- [在本機執行與部署](#deploy)
- [參與開發](#contribute)
- [設計參考與授權](#credits)

<a name="trial"></a>

## 試教一堂課

1. [開啟示範課](https://class.quizwink.com/?lang=zh-Hant)，點選「隱藏結論」。拖曳藍點，把直角邊 a 從 3 拉到 6，讓 b 維持在 4。手機直向顯示時，也可以使用邊長旁的加減按鈕。
2. 問學生「橘色正方形的面積是多少？」點選「顯示結論」，驗算 36 + 16 = 52。再問「斜邊長也是整數嗎？」
3. 在右側選「挑戰」，查看答案與解析。點選「核對並加入課堂」，調整題目、親自驗算，再勾選確認並加入課堂。新題卡會排在目前頁面的下一頁。
4. 點選「開始授課」。用左右方向鍵翻頁，按空白鍵顯示答案。結束授課後會回到備課時的內容，課堂上新增的筆跡和修改會一併捨棄。

![投影梯子問題，讓學生作答後再顯示解答與計算過程](../docs/teaching.zh-Hant.png)

<a name="prepare"></a>

## 準備自己的教材

| 教學需求 | 操作方式 |
| --- | --- |
| 講解自備例題 | 點選教材名稱，建立新教材。在空白板書輸入文字，貼上或上傳 PNG、JPEG、WebP，再用畫筆或螢光筆註記 |
| 先猜想再驗證 | 點選「新增頁面」，再選「互動探究 · 畢氏定理」。兩條直角邊都可以取 2 到 8 的整數，題庫分為基礎、變式、挑戰，共 15 種題型 |
| 安排教學順序 | 點選「課堂流程」縮圖旁的「…」，即可複製、移動、編輯或刪除頁面 |
| 為其他科目出題 | 選「自己寫一道題」，或讓 AI 根據文字或框選的圖片產生可編輯的題卡 |

互動模型和內建題庫目前以畢氏定理為主。其他科目也能用白板、圖片和自編題卡備課。完整的課堂範例請見[教師使用指南](../docs/GUIDE.zh-Hant.md)。

<a name="sponsor"></a>

## 贊助商 · LinoRoute

以下兩項服務由 Lino Class 作者經營。點選「課堂流程」底部的 LinoRoute，也能找到這兩個入口。

<p align="center">
  <a href="https://linoroute.com/"><img src="../.github/readme/zh-Hant/linoroute-api.svg" width="49%" alt="LinoRoute · AI API 中轉站"></a>
  <a href="https://shop.linoroute.com/"><img src="../.github/readme/zh-Hant/linoroute-shop.svg" width="49%" alt="LinoRoute · AI 會員代儲"></a>
</p>

- **[AI API 中轉站](https://linoroute.com/)**　用一把金鑰切換多個模型。在白板的 API 設定中選擇「LinoRoute」，輸入金鑰及帳號可用的模型 ID，即可用 AI 出題。
- **[AI 會員代儲](https://shop.linoroute.com/)**　可開通或續訂 ChatGPT、Claude、Gemini 等會員。會員訂閱與 API 用量分開計費。

也可以串接其他服務商。使用白板、內建題庫和列印功能完全免費。

<a name="ai"></a>

## 使用自己的 API 出題

點選頂端的鑰匙圖示，選擇服務商，輸入該平台的 API Key 和可用的模型 ID。「本頁使用」只會在目前頁面啟用設定。**在預覽畫面點選「傳送並出題」後，瀏覽器才會送出請求。**

- 內建 DeepSeek、OpenAI、Gemini、阿里雲百煉、矽基流動和 OpenRouter 等服務商的連線設定。模型 ID 可自行修改，實際可用的模型視平台、帳號權限及額度而定。
- 自訂服務請填 HTTPS 基礎網址。系統會在網址後加上 `/chat/completions`，使用 Bearer 金鑰和 JSON 物件格式。服務商須允許瀏覽器跨來源請求。使用圖片出題時，請選擇支援圖片輸入的模型。

沒有框選時，畢氏定理頁會提供主題和邊長，其他頁面會提供標題與內文。框選後，課堂素材只包含選取範圍的 PNG 圖片。每次請求都會附上難度和出題要求。**傳送前請檢查是否包含學生姓名、成績或已揭示的答案。** 模型可能出錯，加入課堂前請逐題核對。

瀏覽器直接向你選擇的服務商發出請求，由該平台依用量計費。金鑰只留在目前頁面的記憶體中，重新整理就會清除，教材檔案也不會儲存金鑰。請在信任的網站上使用專用金鑰。

<a name="share"></a>

## 儲存與分享

目前瀏覽器會在這個網站的 IndexedDB 中自動儲存一份教材。換裝置、改用其他網址或清除瀏覽資料前，請先點選「匯出」，下載教材原始檔。

| 匯出項目 | 適用情況 |
| --- | --- |
| 學生練習單 | 列出題目並預留作答區，可從列印視窗另存為 PDF |
| 教師解析單 | 包含參考答案及解題步驟，方便批改 |
| 目前板書圖片 | PNG 會保留畫面上可見的答案和註記 |
| 教材原始檔 | 可重新匯入並編輯的 JSON，內含教師解答，請勿直接發給學生 |

練習單只收錄練習頁的文字。插圖和手寫筆跡可另存為 PNG。每份教材最多 150 頁，匯入的 JSON 上限為 64 MB，單張圖片上限為 12 MB。

<a name="deploy"></a>

## 在本機執行與部署

建議使用 Node.js 24 和 npm。無需後端伺服器或環境變數。

```sh
git clone https://github.com/taorobotics/lino-class.git
cd lino-class
npm ci
npm run dev -- --port 5196
```

開啟 [http://127.0.0.1:5196/](http://127.0.0.1:5196/)。執行 `npm run build` 後，把 `dist/` 部署到支援 HTTPS 的靜態網站。若使用 GitHub Pages，請在儲存庫的 Pages 設定中選擇 GitHub Actions。每次更新 main 分支時，[發布工作流程](../.github/workflows/pages.yml) 會執行測試、建置並部署網站。

<a name="contribute"></a>

## 參與開發

```sh
npm test
npm run build
```

測試 API 互動前，請先啟動本機網站並準備 Python 和 Chrome，再執行下列指令。Playwright 會在瀏覽器中攔截並模擬模型請求，檢查框選範圍、教師核對流程、重新整理後的教材還原與金鑰清除。測試無需真實金鑰。

```sh
python -m pip install "playwright>=1.51"
python tests/browser.py http://127.0.0.1:5196/
```

- [畢氏定理互動模型](../src/Proof.tsx)和[白板](../src/Board.tsx)都使用 SVG 繪製。畫筆、擦除和框選功能見 [Ink.tsx](../src/Ink.tsx)。
- [內建題庫與模型請求](../src/questions.ts)共用題卡格式。新增題型時，請補上[獨立驗算測試](../tests/questions.test.mjs)。
- [教材存取](../src/lesson.ts)和[練習單排版](../src/handout.ts)分開處理。請維持學生練習單不讀取教師解答的設計。

歡迎透過 [Issues](https://github.com/taorobotics/lino-class/issues) 提供課堂情境和重現問題的步驟。請先移除個人資料和金鑰。

<a name="credits"></a>

## 設計參考與授權

感謝 [WeduBoard 官網](https://weduboard.com/)和[開源專案](https://github.com/wy51ai/weduboard)展示框選板書、出題和教師審核流程。Lino Class 獨立設計與開發，著重可拖曳的數學模型、分步授課和內建題庫，未使用參考專案的程式碼或素材。

本專案依 [MIT 授權條款](../LICENSE)開放原始碼。隨網站發布的相依套件授權見[第三方授權說明](../public/third-party-notices.txt)。

封面和介面採用 Manrope 與 Noto Sans 字型。LinoRoute 贊助卡片沿用 [Quizwink 開源工具箱](https://github.com/taorobotics/quizwink-home)的插畫，商標歸各自權利人所有。
