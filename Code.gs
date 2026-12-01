/** AMelur_LMS_26-27_T2 — Google Apps Script Backend
 * - Bound to Spreadsheet ID: 1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g
 * - Saves UserData, GameData, and RecordingsLinks into dedicated sheets
 * - Supports Day1, Day2, Day3 per level with 1 submission per day enforcement
 * - Stores Date as DDMMMYY (e.g., 01DEC26), Time as HH:MM:SS, and UsedTime as hh:mm:ss
 */

const TARGET_SPREADSHEET_ID = "1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g";
const DEFAULT_DRIVE_FOLDER_ID = "1hr9EXGweLgDhYTyDwP-MyHJcc6-Ua2Fp";

const SHEET_USER_DATA = "UserData";
const SHEET_GAME_DATA = "GameData";
const SHEET_RECORDINGS_LINKS = "RecordingsLinks";
const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function formatShortDateDDMMMYY(dateInput, tz) {
  const timezone = tz || Session.getScriptTimeZone() || "Asia/Kolkata";
  if (typeof dateInput === "string") {
    const clean = dateInput.replace(/^'/, "").trim();
    if (/^\d{2}[A-Z]{3}\d{2}$/i.test(clean)) return clean.toUpperCase();
  }
  const d = (dateInput instanceof Date && !isNaN(dateInput.getTime()))
    ? dateInput
    : (dateInput ? new Date(dateInput) : new Date());
  if (isNaN(d.getTime())) return String(dateInput || "").replace(/^'/, "").trim().toUpperCase();
  const dd = Utilities.formatDate(d, timezone, "dd");
  const mIdx = parseInt(Utilities.formatDate(d, timezone, "MM"), 10) - 1;
  const mmm = MONTHS_SHORT[mIdx] || "JAN";
  const yy = Utilities.formatDate(d, timezone, "yy");
  return `${dd}${mmm}${yy}`;
}

function normalizeHMS_(rawVal, tz) {
  const timezone = tz || Session.getScriptTimeZone() || "Asia/Kolkata";
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    return Utilities.formatDate(rawVal, timezone, "HH:mm:ss");
  }
  const s = String(rawVal || "").replace(/^'/, "").trim();
  const direct = s.match(/^(\d{1,2}):(\d{2}):(\d{2})$/);
  if (direct) {
    return `${direct[1].padStart(2, "0")}:${direct[2]}:${direct[3]}`;
  }
  const embedded = s.match(/(\d{2}:\d{2}:\d{2})/);
  if (embedded) return embedded[1];
  return "";
}

function formatTimeHHMMSS(dateInput, tz) {
  const timezone = tz || Session.getScriptTimeZone() || "Asia/Kolkata";
  const extracted = normalizeHMS_(dateInput, timezone);
  if (extracted) return extracted;
  return Utilities.formatDate(new Date(), timezone, "HH:mm:ss");
}

function formatUsedTimeHHMMSS(elapsedSec, fallbackStr, tz) {
  const extracted = normalizeHMS_(fallbackStr, tz);
  if (extracted) return extracted;
  const total = Math.max(0, parseInt(elapsedSec, 10) || 0);
  const hh = String(Math.floor(total / 3600)).padStart(2, "0");
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

function normalizeDayLabel_(rawDay) {
  const s = String(rawDay || "").trim().toUpperCase();
  if (s === "DAY2" || s === "2" || s === "T2" || s === "TRIAL 2") return "Day2";
  if (s === "DAY3" || s === "3" || s === "T3" || s === "TRIAL 3") return "Day3";
  return "Day1";
}

function getOrCreateSpreadsheet_() {
  const ss = SpreadsheetApp.openById(TARGET_SPREADSHEET_ID);

  let userSheet = ss.getSheetByName(SHEET_USER_DATA);
  if (!userSheet) {
    userSheet = ss.insertSheet(SHEET_USER_DATA);
    userSheet.appendRow([
      "RegisteredDate", "RegisteredTime", "ShortCode", "DbStuId",
      "Std", "Gender", "Serial", "StudentName", "FatherName",
      "BirthDate", "BirthMonth", "EmisId", "Cell", "Whatsapp",
      "Institution", "Place", "PinCode"
    ]);
  }

  let gameSheet = ss.getSheetByName(SHEET_GAME_DATA);
  if (!gameSheet) {
    gameSheet = ss.insertSheet(SHEET_GAME_DATA);
    gameSheet.appendRow([
      "Timestamp", "Date", "Time", "UsedTime", "ShortCode", "DbStuId",
      "StudentName", "GameCode", "LevelTag", "Level", "DayTrial",
      "Score", "MaxScore", "ScreenshotUrl", "AudioCount", "ActivityCode", "Medium"
    ]);
  }

  let recLinksSheet = ss.getSheetByName(SHEET_RECORDINGS_LINKS);
  if (!recLinksSheet) {
    recLinksSheet = ss.insertSheet(SHEET_RECORDINGS_LINKS);
    recLinksSheet.appendRow([
      "Timestamp", "Date", "Time", "ShortCode", "DbStuId",
      "StudentName", "GameCode", "Level", "DayTrial", "ItemKey",
      "PromptText", "FileName", "RecordingDriveUrl"
    ]);
  }

  return { ss, userSheet, gameSheet, recLinksSheet };
}

function saveBase64FileToDrive_(base64Data, fileName, mimeType, folderId) {
  if (!base64Data) return "";
  const cleanB64 = String(base64Data).includes(",")
    ? String(base64Data).split(",")[1]
    : String(base64Data);
  const bytes = Utilities.base64Decode(cleanB64);
  const blob = Utilities.newBlob(bytes, mimeType || "application/octet-stream", fileName || ("file_" + Date.now()));
  let targetFolder;
  try {
    targetFolder = DriveApp.getFolderById(folderId || DEFAULT_DRIVE_FOLDER_ID);
  } catch (e) {
    targetFolder = DriveApp.getRootFolder();
  }
  const file = targetFolder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return file.getUrl();
}

function hasSubmittedToday_(gameSheet, shortCode, gameCode, lvlNum, dayLabel, todayDDMMMYY, tz) {
  const lastRow = gameSheet.getLastRow();
  if (lastRow <= 1) return false;
  const rows = gameSheet.getRange(2, 1, lastRow - 1, Math.max(11, gameSheet.getLastColumn())).getValues();
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const rDate = formatShortDateDDMMMYY(r[1], tz);
    const rCode = String(r[4] || "").trim().toUpperCase();
    const rGame = String(r[7] || "").trim().toUpperCase();
    const rLvl = Number(r[9]) || 1;
    const rDay = normalizeDayLabel_(r[10]);
    if (
      rDate === todayDDMMMYY &&
      rCode === shortCode &&
      rGame === String(gameCode || "").trim().toUpperCase() &&
      rLvl === lvlNum &&
      rDay === dayLabel
    ) {
      return true;
    }
  }
  return false;
}

function buildTrialHistoryFromRecords_(records) {
  const history = {};
  const tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  records.forEach((rec) => {
    const sc = String(rec.shortCode || "").trim().toUpperCase().slice(0, 4);
    if (!sc) return;
    const gKey = String(rec.gameCode || "E529").trim().toUpperCase();
    const lvl = parseInt(rec.level, 10) || 1;
    const dayLabel = normalizeDayLabel_(rec.dayLabel || rec.trial);
    const dayNum = dayLabel === "Day3" ? 3 : (dayLabel === "Day2" ? 2 : 1);
    const ltKey = `L${lvl}-${dayLabel}`;
    const legacyKey = `L${lvl}-T${dayNum}`;

    if (!history[sc]) history[sc] = {};
    if (!history[sc][gKey]) history[sc][gKey] = {};

    const entry = {
      subIndex: (history[sc][gKey][ltKey] ? history[sc][gKey][ltKey].length : 0) + 1,
      dayLabel: dayLabel,
      gameCode: gKey,
      activityCode: rec.activityCode || `6.${lvl}`,
      date: formatShortDateDDMMMYY(rec.submittedDate || rec.date, tz),
      time: formatTimeHHMMSS(rec.submittedTime || rec.time, tz),
      usedTime: formatUsedTimeHHMMSS(rec.elapsedSeconds, rec.usedTime, tz)
    };

    [ltKey, legacyKey].forEach((k) => {
      if (!history[sc][gKey][k]) history[sc][gKey][k] = [];
      if (history[sc][gKey][k].length < 3) history[sc][gKey][k].push(entry);
      if (!history[sc][k]) history[sc][k] = [];
      if (history[sc][k].length < 3) history[sc][k].push(entry);
    });
  });
  return history;
}

function getAllDashboardPayload_(filterShortCode, filterGameCode) {
  const { ss, gameSheet } = getOrCreateSpreadsheet_();
  const lastRow = gameSheet.getLastRow();
  const records = [];
  const tz = Session.getScriptTimeZone() || "Asia/Kolkata";

  if (lastRow > 1) {
    const numCols = Math.max(17, gameSheet.getLastColumn());
    const values = gameSheet.getRange(2, 1, lastRow - 1, numCols).getValues();
    values.forEach((row) => {
      const shortCode = String(row[4] || "").trim().toUpperCase();
      if (!shortCode) return;
      if (filterShortCode && shortCode !== String(filterShortCode).trim().toUpperCase()) {
        return;
      }
      const gCode = String(row[7] || "").trim();
      if (filterGameCode && gCode.toUpperCase() !== String(filterGameCode).trim().toUpperCase()) {
        return;
      }

      const lvlNum = Number(row[9]) || 1;
      const dayLabel = normalizeDayLabel_(row[10]);
      const dayNum = dayLabel === "Day3" ? 3 : (dayLabel === "Day2" ? 2 : 1);
      const scoreNum = Number(row[11]) || 0;
      const maxNum = Number(row[12]) || 1;
      const pct = maxNum > 0 ? Math.round((scoreNum / maxNum) * 100) : 0;
      const dateStr = formatShortDateDDMMMYY(row[1], tz);
      const timeStr = formatTimeHHMMSS(row[2], tz);
      const usedTimeStr = formatUsedTimeHHMMSS(0, row[3], tz);
      const activityCode = String(row[15] || `6.${lvlNum}`);
      const medium = String(row[16] || "EN");

      records.push({
        timestamp: String(row[0] || ""),
        date: dateStr,
        submittedDate: dateStr,
        time: timeStr,
        submittedTime: timeStr,
        usedTime: usedTimeStr,
        levelTime: usedTimeStr,
        shortCode: shortCode,
        studentId: shortCode,
        dbStuId: String(row[5] || ""),
        studentName: String(row[6] || ""),
        gameCode: gCode,
        levelTag: String(row[8] || `Level${lvlNum}-${gCode}-${activityCode}`),
        level: lvlNum,
        dayLabel: dayLabel,
        trial: dayNum,
        trialId: dayLabel,
        activityCode: activityCode,
        medium: medium,
        score: `${scoreNum}/${maxNum}-${pct}%`,
        levelScore: `${scoreNum}/${maxNum}-${pct}%`,
        screenshotUrl: String(row[13] || ""),
        audioCount: Number(row[14]) || 0
      });
    });
  }

  return {
    ok: true,
    spreadsheetId: TARGET_SPREADSHEET_ID,
    spreadsheetName: ss.getName(),
    records: records,
    trialHistoryByStudent: buildTrialHistoryFromRecords_(records)
  };
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = String(params.action || "getDashboard");
  const shortCode = params.shortCode || params.studentId || "";
  const gameCode = params.gameCode || "";
  const payload = getAllDashboardPayload_(
    action === "getTrialHistory" ? shortCode : "",
    gameCode
  );
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let body = {};
  try {
    if (e && e.postData && e.postData.contents) {
      const raw = e.postData.contents.trim();
      if (raw.startsWith("{")) {
        body = JSON.parse(raw);
      }
    }
  } catch (err) {
    body = {};
  }

  const params = Object.assign({}, (e && e.parameter) || {}, body);
  const action = String(params.action || "saveGameRecord");
  const now = new Date();
  const tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  const dateDDMMMYY = formatShortDateDDMMMYY(params.submittedDate || now, tz);
  const timeHHMMSS = formatTimeHHMMSS(params.submittedTime || now, tz);
  const usedTimeHHMMSS = formatUsedTimeHHMMSS(params.elapsedSeconds, params.usedTime, tz);

  const { userSheet, gameSheet, recLinksSheet } = getOrCreateSpreadsheet_();

  if (action === "registerStudent") {
    const shortCode = String(params.shortCode || "").trim().toUpperCase().slice(0, 4);
    userSheet.appendRow([
      "'" + dateDDMMMYY,
      "'" + timeHHMMSS,
      shortCode,
      String(params.longStuId || params.studentId || ""),
      String(params.std || ""),
      String(params.gender || ""),
      String(params.serial || ""),
      String(params.name || ""),
      String(params.fatherName || ""),
      String(params.birthDate || ""),
      String(params.birthMonth || ""),
      String(params.emisId || ""),
      String(params.cell || ""),
      String(params.whatsapp || ""),
      String(params.institution || ""),
      String(params.place || ""),
      String(params.pinCode || "")
    ]);
    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, sheet: SHEET_USER_DATA, shortCode: shortCode, date: dateDDMMMYY }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (action === "saveVoiceRecording") {
    const folderId = params.folderId || DEFAULT_DRIVE_FOLDER_ID;
    const shortCode = String(params.shortCode || "5B15").trim().toUpperCase().slice(0, 4);
    const gameCode = String(params.gameCode || "E529").trim();
    const itemKey = String(params.itemKey || params.promptKey || "item").trim();
    const promptText = String(params.promptText || itemKey).trim();
    const lvlNum = Number(params.level) || 1;
    const dayLabel = normalizeDayLabel_(params.dayLabel || params.trial);
    const fileName = params.fileName || `${shortCode}_${gameCode}_L${lvlNum}_${dayLabel}_${itemKey}_${Date.now()}.webm`;
    const fileUrl = saveBase64FileToDrive_(params.audioBase64, fileName, params.mimeType || "audio/webm", folderId);

    recLinksSheet.appendRow([
      now.toISOString(),
      "'" + dateDDMMMYY,
      "'" + timeHHMMSS,
      shortCode,
      String(params.dbStuId || ""),
      String(params.studentName || ""),
      gameCode,
      lvlNum,
      dayLabel,
      itemKey,
      promptText,
      fileName,
      fileUrl
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true, sheet: SHEET_RECORDINGS_LINKS, fileName: fileName, url: fileUrl }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  // Default: saveGameRecord -> GameData (Enforce 1 attempt per day per Day1/Day2/Day3)
  const folderId = params.folderId || DEFAULT_DRIVE_FOLDER_ID;
  const shortCode = String(params.shortCode || params.studentId || "5B15").trim().toUpperCase().slice(0, 4);
  const lvlNum = Number(params.level) || 1;
  const dayLabel = normalizeDayLabel_(params.dayLabel || params.trial);
  const gameCode = String(params.gameCode || "E529").trim();
  const activityCode = String(params.activityCode || `6.${lvlNum}`).trim();
  const medium = String(params.medium || "EN").trim().toUpperCase();

  if (hasSubmittedToday_(gameSheet, shortCode, gameCode, lvlNum, dayLabel, dateDDMMMYY, tz)) {
    return ContentService
      .createTextOutput(JSON.stringify({
        ok: false,
        duplicateToday: true,
        message: `Already submitted ${dayLabel} on ${dateDDMMMYY}. Only 1 attempt per day is allowed.`
      }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  let screenshotUrl = "";
  if (params.screenshotBase64) {
    const shotName = params.screenshotFileName || `${shortCode}_${gameCode}_L${lvlNum}_${dayLabel}_${Date.now()}.png`;
    screenshotUrl = saveBase64FileToDrive_(params.screenshotBase64, shotName, "image/png", folderId);
  }

  const audioClips = params.recordedAudioClips && typeof params.recordedAudioClips === "object"
    ? Object.keys(params.recordedAudioClips).length
    : 0;

  gameSheet.appendRow([
    now.toISOString(),
    "'" + dateDDMMMYY,
    "'" + timeHHMMSS,
    "'" + usedTimeHHMMSS,
    shortCode,
    String(params.dbStuId || ""),
    String(params.studentName || ""),
    gameCode,
    String(params.levelTag || `Level${lvlNum}-${gameCode}-${activityCode}`),
    lvlNum,
    dayLabel,
    Number(params.score) || 0,
    Number(params.maxScore) || 0,
    screenshotUrl,
    audioClips,
    "'" + activityCode,
    medium
  ]);

  return ContentService
    .createTextOutput(JSON.stringify({
      ok: true,
      sheet: SHEET_GAME_DATA,
      spreadsheetId: TARGET_SPREADSHEET_ID,
      shortCode: shortCode,
      gameCode: gameCode,
      dayLabel: dayLabel,
      activityCode: activityCode,
      date: dateDDMMMYY,
      time: timeHHMMSS,
      usedTime: usedTimeHHMMSS,
      screenshotUrl: screenshotUrl
    }))
    .setMimeType(ContentService.MimeType.JSON);
}
