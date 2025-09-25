const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
const ExcelJS = require('exceljs');

const app = express();
app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'attendance.json');

function loadData(){
  try{
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  }catch(e){
    return [];
  }
}
function saveData(records){
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf8');
}

app.get('/records', (req,res)=>{
  const data = loadData();
  res.json(data);
});

app.post('/records', (req,res)=>{
  const incoming = req.body; // expect array of records or single
  let records = loadData();
  if(Array.isArray(incoming)){
    records = records.concat(incoming);
  } else if(incoming && typeof incoming === 'object'){
    records.push(incoming);
  } else {
    return res.status(400).json({error:'Invalid payload'});
  }
  saveData(records);
  res.json({ok:true, count: records.length});
});

// Clear all records
app.delete('/records', (req,res)=>{
  saveData([]);
  res.json({ok:true, count: 0});
});

app.get('/download', async (req,res)=>{
  const records = loadData();
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Attendance');
  ws.columns = [
    {header:'Date', key:'Date', width:15},
    {header:'Day', key:'Day', width:8},
    {header:'Subject', key:'Subject', width:30},
    {header:'Status', key:'Status', width:12},
  ];
  records.forEach(r=> ws.addRow({Date:r.Date, Day:r.Day, Subject:r.Subject, Status:r.Status}));

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="attendance_${new Date().toISOString().slice(0,10)}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, ()=> console.log(`Attendance server running on http://localhost:${PORT}`));
