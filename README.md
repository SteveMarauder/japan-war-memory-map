# 和平的座標｜日本二戰歷史地景

繁體中文的日本戰爭歷史地景互動地圖，以地方政府、文化財機關、UNESCO 與設施管理者公開資料逐點整理。

網站：https://stevemarauder.github.io/japan-war-memory-map/

## 收錄與查核範圍

- 第一版：53 處、26 個都道府縣，橫跨北海道至沖繩；94 個不重複的史料連結。
- 這是第一批查核資料，**不是日本現存戰爭地景的完整普查**，也不是現地勘查或學術審定。
- 分開標示戰時遺構、戰後紀念館與紀念地，說明移築、復原、模型及實物的差異。
- 資料檢視日期：2026-12-05（Asia/Taipei）。參訪開放情形會變動，請查管理單位公告。
- 地圖座標用於辨識地點，部分是概略定位；不作為入口、步道或安全通行指引。

## 功能

- 日本地形圖、可切換 OpenStreetMap 街道圖、縮放與地點群集。
- 中日文名稱及全文搜尋，依地區、歷史主題、地景類型篩選。
- 地點照片、簡介、歷史時段、現存型態、參訪提醒、史料連結。
- 瀏覽器本機收藏、地點深層連結、CSV 匯出。
- 手機地圖及清單切換；鍵盤操作與減少動態效果支援。

## 照片與第三方資料

52 張可再利用照片：44 張現地照片、5 張歷史照片、2 張相關地景照片、1 張改裝前館舍照片。每張保留作者、授權與 Commons 原始檔案頁。

茂原掩體壕尚未取得可轉載的實景照片，網站明示為「官方照片連結」，提供管理單位原頁，不以其他掩體照片代替。根室與花岡使用相關地景，青森、直江津、靜岡、高松與萬世使用歷史照片，均明確標示，不冒充現址外觀。

- 完整影像資料：[data/photo-credits.json](data/photo-credits.json)。影像保留原檔內容，顯示時由 CSS 依比例裁切。
- Leaflet 1.9.4：BSD-2-Clause，授權全文在 [vendor/LEAFLET-LICENSE.txt](vendor/LEAFLET-LICENSE.txt)。
- 地形資料：Natural Earth（50m），公共領域。擷取東亞國家地理資料以供地圖背景；高倍縮放可切換街道圖。
- 街道圖：© OpenStreetMap contributors，ODbL；圖磚需連網。
- 字型：Google Fonts 的 Noto Sans TC／Noto Serif TC（SIL Open Font License）；無法連網時使用系統字型。

## 資料檔案

- [data/sites.json](data/sites.json)：地點、史料與影像中繼資料。
- [data/verification.json](data/verification.json)：收錄統計與來源網址檢查結果。7 個網址因 TLS、逾時或防機器人限制而無法由檢查程式讀取，不把這些情形誤寫成連結失效；它們另經搜尋索引或管理機關資料核對。
- [data/photo-credits.json](data/photo-credits.json)：照片來源與個別授權。

## 本機預覽

需要 Node.js；不需安裝任何套件。

```powershell
node serve.mjs
```

瀏覽 http://127.0.0.1:4173/ 。請使用 HTTP 伺服器，直接以 `file://` 開啟 HTML 會受到瀏覽器讀取 JSON 的限制。

## GitHub Pages

純靜態 HTML/CSS/JavaScript，可由 `main` 分支的根目錄 `/` 發布。`.nojekyll` 避免不必要的 Jekyll 處理。不需 API 金鑰、後端、登入或建置程序。

## 更新與勘誤

新增地點時，須核對二戰關聯、現存型態、位置、官方來源及照片授權；未查核項目不可混入已查核點。館舍搬遷、崩落休壕、臨時施工等變動須同時更新簡介與參訪提醒。

可在 Issues 提供地點名稱、待修正內容與可供核對的原始資料。收藏只存在使用者自己的瀏覽器；網站不收集個人資料。
