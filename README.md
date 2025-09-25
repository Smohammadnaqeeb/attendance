# Attendance Register (simple web app)

This small web page lets you record attendance per subject for a day and export the records to Excel.

Features
- On load you can choose a Date and Day (1-6). Click "Load Subjects" to show subjects for that day.
- Mark each subject as Present or Absent and click "Submit Attendance" to save records locally.
- Click "Download Excel" to export all saved records into an Excel (.xlsx) file.
- Attendance summary shows total present/absent and percentage per subject.

How it stores data
- Records are saved in your browser's localStorage under key `attendance_records_v1`. They remain until you clear them or use browser storage controls.
- The Excel export uses SheetJS (loaded from CDN) to generate a .xlsx file and triggers a download.

Files
- `index.html` – main page
- `styles.css` – simple styling
- `script.js` – app logic, persistence, export

Notes and limitations
- This implementation stores data locally in the browser. The requirement "until then it shod be saved in drive" is interpreted as saving locally until the user downloads the Excel file. If you want automatic saving to a cloud drive (Google Drive / OneDrive), that requires authentication and server-side code; ask if you want that next.

Running locally
- Open `index.html` in a browser. No server required.

Server (optional - for permanent storage)
1. Install Node.js (if not installed).
2. In the project folder open a terminal and run:

```powershell
npm install
npm start
```

3. The server will run on http://localhost:3000 and provides endpoints:
 - `GET /records` — returns JSON array of saved records
 - `POST /records` — accepts a single record or an array of records (JSON) and appends to storage
 - `GET /download` — returns an Excel (.xlsx) file containing all saved records

When the server is running, the web page will try to POST attendance to the server and download the Excel from the server. If the server is unreachable the page falls back to localStorage and client-side export.
