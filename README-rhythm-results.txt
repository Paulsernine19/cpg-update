RHYTHM CHECK RESULTS: GOOGLE SHEET SETUP (one time, about 10 steps)

What it does: the first completed Rhythm Check on each device is sent to your sheet, without a name.
You get two tabs: "Summary" (hardest strips first) and "Results" (one row per strip answered).

1.  Go to sheets.google.com and create a blank spreadsheet. Name it "Rhythm Check results".
    This must be a new sheet, not the course feedback sheet.
2.  In that sheet, open Extensions > Apps Script.
3.  Delete everything in the editor and paste the whole script below. Click Save (disk icon).
4.  Click Deploy > New deployment.
5.  Click the gear next to "Select type" and choose "Web app". Then set:
       Execute as: Me
       Who has access: Anyone
6.  Click Deploy, then Authorize access, choose your Google account and allow.
    If Google shows "app isn't verified", click Advanced > Go to ... (unsafe). It is your own script.
7.  Copy the "Web app URL". It ends in /exec.
8.  Paste it between the quotes in js/results.js:
       const RES_URL="https://script.google.com/macros/s/.../exec";
9.  Test: open the course with ?instructor=1 at the end of the link and complete the Rhythm Check.
    "Results" shows 8 rows with the role "Test". Tests are not counted in "Summary".
10. Publish the updated course.

"Who has access: Anyone" lets the course send results in. It does not let anyone open or read your sheet.
Do not share the sheet itself with "Anyone with the link".

If you later change the script: Deploy > Manage deployments > Edit (pencil) > Version: New version. The URL stays the same.
The strip numbers are the numbers in rhythms.docx, in document order.
Each learner sees 8 of the 14 strips, so compare the percentages, not the totals.

---------------- SCRIPT (paste into Apps Script) ----------------

const HEAD = ['Date','Attempt','Role','Strip','Rhythm','Correct answer','Decision','Seconds','Over 5 s','P waves','QRS','Rate'];
const SUM = ['Strip','Rhythm','Correct answer','Staff who saw it','Wrong decision','Over 5 s','Average seconds','Wrong: AP','Wrong: CCP','P waves wrong*','QRS wrong*','Rate wrong*'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const d = JSON.parse(e.postData.contents);
    const role = ['AP','CCP','Test'].indexOf(d.role) >= 0 ? d.role : 'Not given';
    const id = String(d.id || '').replace(/[^a-z0-9]/g, '').slice(0, 10);
    const mark = v => v === 'Wrong' || v === 'Correct' ? v : '';
    const day = Utilities.formatDate(new Date(), 'Asia/Qatar', 'yyyy-MM-dd');
    const rows = d.strips.slice(0, 8).map(s => [day, id, role, Number(s.strip), ['VF','Pulseless VT','PEA'].indexOf(s.rhythm) >= 0 ? s.rhythm : '',
      s.shockable ? 'Shockable' : 'Non-shockable', s.wrong ? 'Wrong' : 'Correct', Number(s.seconds), s.late ? 'Yes' : 'No', mark(s.p), mark(s.qrs), mark(s.rate)]);
    const sh = tab('Results', HEAD);
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, HEAD.length).setValues(rows);
    summary(sh);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

function tab(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

function summary(results) {
  const all = results.getDataRange().getValues().slice(1).filter(r => r[2] !== 'Test' && r[3] !== '');
  const by = {};
  all.forEach(r => (by[r[3]] = by[r[3]] || []).push(r));
  const pct = (list, test) => list.length ? list.filter(test).length / list.length : '';
  const wrong = r => r[6] === 'Wrong';
  const out = Object.keys(by).map(k => {
    const l = by[k], w = l.filter(wrong);
    return [Number(k), l[0][4], l[0][5], l.length, pct(l, wrong), pct(l, r => r[8] === 'Yes'),
      Math.round(l.reduce((x, r) => x + Number(r[7]), 0) / l.length * 10) / 10,
      pct(l.filter(r => r[2] === 'AP'), wrong), pct(l.filter(r => r[2] === 'CCP'), wrong),
      pct(w, r => r[9] === 'Wrong'), pct(w, r => r[10] === 'Wrong'), pct(w, r => r[11] === 'Wrong')];
  }).sort((a, b) => b[4] - a[4] || b[6] - a[6]);
  const sh = tab('Summary', SUM);
  if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, SUM.length).clearContent();
  if (!out.length) return;
  sh.getRange(2, 1, out.length, SUM.length).setValues(out);
  sh.getRange(2, 5, out.length, 2).setNumberFormat('0%');
  sh.getRange(2, 8, out.length, 5).setNumberFormat('0%');
  sh.getRange(out.length + 3, 1).setValue('* Only asked after a wrong decision: the share of those staff who also got this question wrong.');
}

function doGet() {
  return ContentService.createTextOutput('Rhythm Check results endpoint is running.');
}
