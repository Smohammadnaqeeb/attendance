// Subject mapping per day
const TIMETABLE = {
  1: ["DS","PP","OS LAB","DEPARTMENT ACTIVITY"],
  2: ["OS","DS","DDCO","PP LAB"],
  3: ["M3","DS","DDCO LAB","DDCO","OS","MENTORING"],
  4: ["DDCO","M3","GIT LAB","PP","M3","NSS"],
  5: ["PP","M3","DDCO","OS","DSLAB"],
  6: ["OS","M3","DS","SCN"]
};

const STORAGE_KEY = 'attendance_records_v1';
const SERVER_BASE = 'http://localhost:3000';

// Helpers
function $(id){return document.getElementById(id)}
function loadRecords(){
  const raw = localStorage.getItem(STORAGE_KEY);
  return raw ? JSON.parse(raw) : [];
}
function saveRecords(records){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

// UI wiring
const datePicker = $('datePicker');
const daySelect = $('daySelect');
const loadBtn = $('loadBtn');
const attendanceArea = $('attendanceArea');
const subjectsTable = $('subjectsTable').querySelector('tbody');
const submitBtn = $('submitBtn');
const downloadBtn = $('downloadBtn');
const message = $('message');
const summaryArea = $('summaryArea');
const summaryDiv = $('summary');
const showBtn = $('showBtn');
const recordsArea = $('recordsArea');
const recordsTableBody = document.querySelector('#recordsTable tbody');
const refreshBtn = $('refreshBtn');
const closeRecords = $('closeRecords');

// Populate today's date by default
datePicker.valueAsDate = new Date();

loadBtn.addEventListener('click', () => {
  const day = Number(daySelect.value);
  const subjects = TIMETABLE[day] || [];
  renderSubjects(subjects);
  attendanceArea.classList.remove('hidden');
  summaryArea.classList.remove('hidden');
});

function renderSubjects(subjects){
  subjectsTable.innerHTML = '';
  subjects.forEach((sub, idx) => {
    const tr = document.createElement('tr');
    const tdName = document.createElement('td');
    tdName.textContent = sub;
    const tdStatus = document.createElement('td');
    const present = document.createElement('label');
    present.innerHTML = `<input type="radio" name="s_${idx}" value="Present" checked> Present`;
    const absent = document.createElement('label');
    absent.style.marginLeft = '12px';
    absent.innerHTML = `<input type="radio" name="s_${idx}" value="Absent"> Absent`;
    tdStatus.appendChild(present);
    tdStatus.appendChild(absent);
    tr.appendChild(tdName);
    tr.appendChild(tdStatus);
    subjectsTable.appendChild(tr);
  });
}

submitBtn.addEventListener('click', () => {
  const date = datePicker.value;
  const day = Number(daySelect.value);
  if(!date){ message.textContent = 'Please choose a date.'; return; }
  const subjects = TIMETABLE[day] || [];
  const records = loadRecords();
  subjects.forEach((sub, idx) =>{
    const radios = document.getElementsByName(`s_${idx}`);
    let status = 'Absent';
    for(const r of radios){ if(r.checked){ status = r.value; break; } }
    records.push({Date: date, Day: day, Subject: sub, Status: status});
  });
  // Try to POST to server; if it fails, save locally instead
  fetch(`${SERVER_BASE}/records`, {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(records.slice(-subjects.length))
  }).then(r=>{
    if(!r.ok) throw new Error('Server error');
    return r.json();
  }).then(data=>{
    message.textContent = 'Attendance saved to server.';
    // also keep a local copy
    saveRecords(records);
    renderSummary();
  }).catch(err=>{
    saveRecords(records);
    message.textContent = 'Server unavailable — saved locally. You can download locally or try again.';
    renderSummary();
  });
});

// Note: Clear Data UI removed. Server still exposes DELETE /records for direct use.

downloadBtn.addEventListener('click', () => {
  // Prefer server download; if unavailable, fall back to client-side export
  fetch(`${SERVER_BASE}/download`).then(r=>{
    if(!r.ok) throw new Error('Server download failed');
    return r.blob();
  }).then(blob=>{
    const fileName = `attendance_${new Date().toISOString().slice(0,10)}.xlsx`;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    message.textContent = 'Downloaded Excel from server.';
  }).catch(()=>{
    const records = loadRecords();
    if(records.length === 0){ message.textContent = 'No records to export'; return; }
    // Build worksheet data with header
    const ws_data = [["Date","Day","Subject","Status"], ...records.map(r => [r.Date, r.Day, r.Subject, r.Status])];
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(ws_data);
    XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
    const wbout = XLSX.write(wb, {bookType:'xlsx', type:'array'});
    const blob = new Blob([wbout], {type: 'application/octet-stream'});
    const fileName = `attendance_${new Date().toISOString().slice(0,10)}.xlsx`;
    if(window.navigator && window.navigator.msSaveOrOpenBlob){
      window.navigator.msSaveOrOpenBlob(blob, fileName);
    } else {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    }
    message.textContent = 'Excel file created locally and downloaded.';
  });
});

function renderSummary(){
  const records = loadRecords();
  if(records.length === 0){ summaryDiv.innerHTML = '<em>No attendance records yet.</em>'; return; }

  // Aggregate by subject
  const agg = {};
  records.forEach(r=>{
    const s = r.Subject;
    if(!agg[s]) agg[s] = {present:0, absent:0, total:0};
    agg[s].total++;
    if(r.Status === 'Present') agg[s].present++; else agg[s].absent++;
  });

  // Render grid
  const header = `<div class="summary-grid"><div class="head">Subject</div><div class="head">Present</div><div class="head">Absent</div><div class="head">Attendance %</div></div>`;
  const rows = Object.keys(agg).sort().map(s=>{
    const a = agg[s];
    const pct = a.total ? Math.round((a.present / a.total) * 100) : 0;
    return `<div class="summary-grid subject"><div>${s}</div><div>${a.present}</div><div>${a.absent}</div><div>${pct}%</div></div>`;
  }).join('');
  summaryDiv.innerHTML = header + rows;
}

// Initial summary render
renderSummary();

// Server status/health checks removed from client UI.

// Show records UI
function renderRecordsTable(records){
  recordsTableBody.innerHTML = '';
  records.forEach(r=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${r.Date}</td><td>${r.Day}</td><td>${r.Subject}</td><td>${r.Status}</td>`;
    recordsTableBody.appendChild(tr);
  });
}

function fetchRecords(){
  // try server first
  return fetch(`${SERVER_BASE}/records`).then(r=>{
    if(!r.ok) throw new Error('server');
    return r.json();
  }).catch(()=> Promise.resolve(loadRecords()));
}

function showRecords(){
  fetchRecords().then(records=>{
    renderRecordsTable(records);
    recordsArea.classList.remove('hidden');
  });
}

showBtn.addEventListener('click', showRecords);
refreshBtn.addEventListener('click', showRecords);
closeRecords.addEventListener('click', ()=> recordsArea.classList.add('hidden'));
