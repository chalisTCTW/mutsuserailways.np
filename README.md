# 北商課程查詢選課系統

國立臺北商業大學課程查詢與選課網站（課程作業）。課程資料取自學校公開開課資訊，範圍為 113-1～115-1，目前開放資訊管理、應用外語、企業管理三系所有學制，其餘系所標示「準備中」。

## 功能

- 課程查詢：學期、系所群組、學制、系所、必選修、星期、關鍵字
- 課程詳情
- 學號登入：帳號與密碼皆為學號，系統依學號判定入學年度、系所與年級，登入後自動帶出本班課程
- 加選／退選：自動檢查衝堂、重複科目、人數額滿、學分上限（25），選課結果存入資料庫
- 我的課表：週課表與已選課程清單

## 學號規則

學號 8 碼＝入學學年（3）＋系所代碼（3）＋座號（2），例如 `11356053`＝113 學年入學、資管（560）、53 號。
目前開放代碼：550 五專企管、560 四技資管、570 五專應外。系所代碼對照存在資料庫 `dept_codes` 表，新增系所時於 `app/db.py` 的 `DEPT_CODES` 補上即可。

## 資料庫（SQLite）

`app/ntub.db`，可用 DB Browser for SQLite 開啟。

| 資料表 | 內容 |
|---|---|
| `courses` | 課程 |
| `course_slots` | 課程上課節次（星期、節） |
| `dept_codes` | 學號系所代碼對照 |
| `students` | 登入過的學生 |
| `enrollments` | 選課紀錄 |
| `depts` | 系所一覽 |

重建資料庫：`python app/db.py`

## 執行（Python）

```bash
pip install -r requirements.txt
python app/app.py
```

開啟 http://127.0.0.1:5000

## 靜態版（GitHub Pages）

`docs/` 為不需後端的靜態版本，學號規則相同，選課資料存在瀏覽器。
Settings → Pages → Branch 選 `main`、資料夾選 `/docs`。

## 更新資料

```bash
python scripts/scrape_ntub.py
python scripts/build_data.py
python scripts/build_static.py
python app/db.py
```

## 專案結構

```
app/app.py              Flask 後端與 API
app/db.py               SQLite 資料庫建立與匯入
app/ntub.db             SQLite 資料庫
app/templates/          頁面
app/static/             樣式、前端程式、courses.json
scripts/scrape_ntub.py  課程資料爬蟲
scripts/build_data.py   原始資料轉換
scripts/build_static.py 輸出靜態版
data/raw.json           原始課程資料
docs/                   GitHub Pages 靜態版
```

本網站為課程作業，非學校官方系統。
