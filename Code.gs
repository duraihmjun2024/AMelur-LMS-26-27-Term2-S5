/**
 * AMelur-LMS-26-27T2 Google Apps Script Backend
 * Linked Spreadsheet ID: 1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g
 * Media & Screenshot Drive Folder ID: 1hr9EXGweLgDhYTyDwP-MyHJcc6-Ua2Fp
 */

const SHEET_ID = "1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g";
const DEFAULT_FOLDER_ID = "1hr9EXGweLgDhYTyDwP-MyHJcc6-Ua2Fp";
const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function getSs() {
  return SpreadsheetApp.openById(SHEET_ID);
}

function getOrCreateSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (headers && headers.length) {
      sh.appendRow(headers);
      sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    }
  } else if (sh.getLastRow() === 0 && headers && headers.length) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }
  return sh;
}

function formatDateDDMMMYY(d) {
  const dt = d || new Date();
  const tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  const dd = Utilities.formatDate(dt, tz, "dd");
  const mmIdx = Number(Utilities.formatDate(dt, tz, "MM")) - 1;
  const yy = Utilities.formatDate(dt, tz, "yy");
  return dd + MONTHS_SHORT[Math.max(0, Math.min(11, mmIdx))] + yy;
}

function formatTimeHHMMSS(d) {
  const dt = d || new Date();
  const tz = Session.getScriptTimeZone() || "Asia/Kolkata";
  return Utilities.formatDate(dt, tz, "HH:mm:ss");
}

function normalizeGameCode(raw) {
  const up = String(raw || "").trim().toUpperCase();
  if (up.indexOf("M514") === 0 || up === "M05") return "M514";
  return up;
}

function formatShort4(raw) {
  return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
}

function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    const action = String(params.action || "getDashboard").trim();
    const filterShort = formatShort4(params.shortCode || params.code || "");
    const filterGame = normalizeGameCode(params.gameCode || params.game || "");

    const ss = getSs();

    if (action === "getScreenshots") {
      const scSh = ss.getSheetByName("ScreenshotsLinks");
      const screenshots = [];
      if (scSh && scSh.getLastRow() > 1) {
        const rows = scSh.getDataRange().getValues();
        const hdr = rows[0].map(h => String(h).trim());
        const idxOf = (col) => hdr.indexOf(col);
        for (let i = rows.length - 1; i >= 1; i--) {
          const r = rows[i];
          const sCode = formatShort4(r[idxOf("ShortCode")] || r[idxOf("Stu_ID")]);
          const gCode = normalizeGameCode(r[idxOf("GameCode")]);
          if (filterShort && sCode !== filterShort) continue;
          if (filterGame && gCode !== filterGame) continue;
          const fileId = String(r[idxOf("FileId")] || "").trim();
          const viewUrl = String(r[idxOf("DriveUrl")] || "").trim();
          screenshots.push({
            date: String(r[idxOf("Date")] || "").trim(),
            time: String(r[idxOf("Time")] || "").trim(),
            shortCode: sCode,
            stuId: String(r[idxOf("Stu_ID")] || "").trim(),
            studentName: String(r[idxOf("StudentName")] || "").trim(),
            gameCode: gCode,
            level: Number(r[idxOf("Level")] || 1),
            trial: Number(r[idxOf("Trial")] || 1),
            fileName: String(r[idxOf("FileName")] || "").trim(),
            fileId: fileId,
            viewUrl: viewUrl,
            previewUrl: fileId ? ("https://drive.google.com/thumbnail?id=" + fileId + "&sz=w1000") : viewUrl
          });
        }
      }
      return jsonResponse({ ok: true, screenshots: screenshots });
    }

    const gdSh = ss.getSheetByName("GameData");
    const records = [];
    const trialHistoryByStudent = {};

    if (gdSh && gdSh.getLastRow() > 1) {
      const rows = gdSh.getDataRange().getValues();
      const hdr = rows[0].map(h => String(h).trim());
      const col = (name, fallbackIdx) => {
        const idx = hdr.indexOf(name);
        return idx >= 0 ? idx : fallbackIdx;
      };

      const iDate = col("Date", 0);
      const iTime = col("Time", 1);
      const iShort = col("ShortCode", 2);
      const iStuId = col("Stu_ID", 3);
      const iName = col("StudentName", 4);
      const iGame = col("GameCode", 5);
      const iLevel = col("Level", 6);
      const iTrial = col("Trial", 7);
      const iScore = col("Score", 8);
      const iRaw = col("RawScore", 9);
      const iMax = col("MaxScore", 10);
      const iUsed = col("UsedTime", 11);

      for (let i = 1; i < rows.length; i++) {
        const r = rows[i];
        const rawShort = String(r[iShort] || r[iStuId] || "").trim();
        const sCode = formatShort4(rawShort);
        const gCode = normalizeGameCode(r[iGame]);
        if (!sCode || !gCode) continue;
        if (filterShort && sCode !== filterShort) continue;
        if (filterGame && gCode !== filterGame) continue;

        const lvl = Number(r[iLevel] || 1) || 1;
        const trl = Number(r[iTrial] || 1) || 1;
        const dateStr = String(r[iDate] || "").trim();
        const timeStr = String(r[iTime] || "").trim();
        const usedStr = String(r[iUsed] || "00:00:00").trim();
        const rawScore = Number(r[iRaw] || 0) || 0;
        const maxScore = Number(r[iMax] || 8) || 8;
        const scoreDisp = String(r[iScore] || (rawScore + "/" + maxScore)).trim();
        const stuName = String(r[iName] || "").trim();
        const dbStuId = String(r[iStuId] || sCode).trim();

        records.push({
          date: dateStr,
          time: timeStr,
          shortCode: sCode,
          dbStuId: dbStuId,
          studentName: stuName,
          gameCode: gCode,
          level: lvl,
          trial: trl,
          dayLabel: "Day" + trl,
          score: scoreDisp,
          rawScore: rawScore,
          maxScore: maxScore,
          usedTime: usedStr
        });

        if (!trialHistoryByStudent[sCode]) trialHistoryByStudent[sCode] = {};
        if (!trialHistoryByStudent[sCode][gCode]) trialHistoryByStudent[sCode][gCode] = {};
        const ltKey = "L" + lvl + "-T" + trl;
        if (!trialHistoryByStudent[sCode][gCode][ltKey]) trialHistoryByStudent[sCode][gCode][ltKey] = [];
        trialHistoryByStudent[sCode][gCode][ltKey].push({
          date: dateStr,
          time: timeStr,
          usedTime: usedStr,
          score: scoreDisp
        });
      }
    }

    return jsonResponse({
      ok: true,
      records: records,
      trialHistoryByStudent: trialHistoryByStudent
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

function saveBase64FileToDrive(folderId, fileName, mimeType, base64Data) {
  if (!base64Data) return { fileId: "", url: "" };
  const targetFolderId = String(folderId || DEFAULT_FOLDER_ID).trim() || DEFAULT_FOLDER_ID;
  const folder = DriveApp.getFolderById(targetFolderId);
  const bytes = Utilities.base64Decode(base64Data);
  const blob = Utilities.newBlob(bytes, mimeType || "application/octet-stream", fileName);
  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  return {
    fileId: file.getId(),
    url: file.getUrl()
  };
}

function doPost(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || "").trim();
    const ss = getSs();
    const now = new Date();
    const dateStr = String(p.submittedDate || formatDateDDMMMYY(now)).trim();
    const timeStr = formatTimeHHMMSS(now);

    const shortCode = formatShort4(p.shortCode || p.code || p.stuId);
    const stuId = String(p.stuId || p.dbStuId || p.studentId || shortCode).trim();
    const studentName = String(p.studentName || p.name || "").trim();
    const gameCode = normalizeGameCode(p.gameCode || p.game || "M514");

    if (action === "registerStudent") {
      const udSh = getOrCreateSheet(ss, "UserData", [
        "Date", "Time", "UserType", "ShortCode", "Stu_ID", "Std", "Gender", "GenderSerial",
        "StudentName", "FirstName", "LastName", "DOB", "EMIS", "Cell", "Whatsapp",
        "Institution", "Place", "State", "Country", "GameCode"
      ]);
      udSh.appendRow([
        dateStr,
        timeStr,
        String(p.userType || "Student").trim(),
        shortCode,
        stuId,
        String(p.std || "").trim(),
        String(p.gender || "").trim(),
        String(p.genderSerial || "").trim(),
        studentName,
        String(p.firstName || "").trim(),
        String(p.lastName || p.fatherName || "").trim(),
        String(p.dob || "").trim(),
        String(p.emisId || p.emis || "").trim(),
        String(p.cell || "").trim(),
        String(p.whatsapp || "").trim(),
        String(p.institution || p.school || "").trim(),
        String(p.place || "").trim(),
        String(p.state || "").trim(),
        String(p.country || "").trim(),
        gameCode
      ]);
      return jsonResponse({ ok: true, action: action, shortCode: shortCode });
    }

    if (action === "saveGameData") {
      const gdSh = getOrCreateSheet(ss, "GameData", [
        "Date", "Time", "ShortCode", "Stu_ID", "StudentName", "GameCode",
        "Level", "Trial", "Score", "RawScore", "MaxScore", "UsedTime",
        "Medium", "UserType", "Std", "Institution", "Place", "State", "Country", "AudioDriveUrl"
      ]);
      const lvl = Number(p.level || 1) || 1;
      const trl = Number(p.trial || p.trialNumber || 1) || 1;
      const rawScore = Number(p.score || 0) || 0;
      const maxScore = Number(p.maxScore || 8) || 8;
      const scoreLabel = rawScore + "/" + maxScore;
      const usedTime = String(p.usedTime || "00:00:00").trim();

      let audioDriveUrl = "";
      if (p.audioBase64) {
        const audioRes = saveBase64FileToDrive(
          p.folderId,
          String(p.fileName || (gameCode + "_" + shortCode + "_L" + lvl + "_AU.webm")).trim(),
          String(p.audioMime || "audio/webm"),
          p.audioBase64
        );
        audioDriveUrl = audioRes.url;
      }

      gdSh.appendRow([
        dateStr,
        timeStr,
        shortCode,
        stuId,
        studentName,
        gameCode,
        lvl,
        trl,
        scoreLabel,
        rawScore,
        maxScore,
        usedTime,
        String(p.medium || "EN").trim(),
        String(p.userType || "Student").trim(),
        String(p.std || "").trim(),
        String(p.institution || p.school || "").trim(),
        String(p.place || "").trim(),
        String(p.state || "").trim(),
        String(p.country || "").trim(),
        audioDriveUrl
      ]);
      return jsonResponse({ ok: true, action: action, shortCode: shortCode, level: lvl, trial: trl });
    }

    if (action === "saveScreenshot") {
      const scSh = getOrCreateSheet(ss, "ScreenshotsLinks", [
        "Date", "Time", "ShortCode", "Stu_ID", "StudentName", "GameCode",
        "Level", "Trial", "QuestionId", "FileName", "FileId", "DriveUrl"
      ]);
      const fileName = String(p.fileName || (gameCode + "_" + shortCode + "_L1_Q1_AU.png")).trim();
      const saved = saveBase64FileToDrive(
        p.folderId,
        fileName,
        String(p.imageMime || "image/png"),
        p.imageBase64
      );
      scSh.appendRow([
        dateStr,
        timeStr,
        shortCode,
        stuId,
        studentName,
        gameCode,
        Number(p.level || 1) || 1,
        Number(p.trial || 1) || 1,
        String(p.questionId || "Q1").trim(),
        fileName,
        saved.fileId,
        saved.url
      ]);
      return jsonResponse({ ok: true, action: action, fileId: saved.fileId, url: saved.url });
    }

    if (action === "saveVoiceQA") {
      const recSh = getOrCreateSheet(ss, "RecordingsLinks", [
        "Date", "Time", "ShortCode", "Stu_ID", "StudentName", "GameCode",
        "Level", "QuestionId", "DayId", "FileName", "FileId", "DriveUrl"
      ]);
      const fileName = String(p.fileName || (gameCode + "_" + shortCode + "_L1_Q1_AU.webm")).trim();
      const saved = saveBase64FileToDrive(
        p.folderId,
        fileName,
        String(p.audioMime || "audio/webm"),
        p.audioBase64
      );
      recSh.appendRow([
        dateStr,
        timeStr,
        shortCode,
        stuId,
        studentName,
        gameCode,
        Number(p.level || p.levelNumber || 1) || 1,
        String(p.questionId || p.itemContext || "Q1").trim(),
        String(p.dayId || "L1-D1").trim(),
        fileName,
        saved.fileId,
        saved.url
      ]);
      return jsonResponse({ ok: true, action: action, fileId: saved.fileId, url: saved.url });
    }

    if (action === "saveSTT") {
      const sttSh = getOrCreateSheet(ss, "STTLogs", [
        "Date", "Time", "ShortCode", "Stu_ID", "StudentName", "GameCode",
        "Level", "QuestionId", "Medium", "Chance", "STTWords", "STTRaw", "FileName", "DriveUrl"
      ]);
      const fileName = String(p.fileName || (gameCode + "_" + shortCode + "_L1_Q1_ST.txt")).trim();
      const sttWords = String(p.sttWords || "").trim();
      const sttRaw = String(p.sttRaw || "").trim();
      let driveUrl = "";
      try {
        const targetFolderId = String(p.folderId || DEFAULT_FOLDER_ID).trim() || DEFAULT_FOLDER_ID;
        const folder = DriveApp.getFolderById(targetFolderId);
        const txtContent = "ShortCode: " + shortCode + "\nStu_ID: " + stuId + "\nName: " + studentName +
          "\nGame: " + gameCode + "\nQuestion: " + (p.questionId || "Q1") +
          "\nMedium: " + (p.medium || "EN") + "\nWords: " + sttWords + "\nRaw: " + sttRaw;
        const file = folder.createFile(fileName, txtContent, MimeType.PLAIN_TEXT);
        driveUrl = file.getUrl();
      } catch (e) {}

      sttSh.appendRow([
        dateStr,
        timeStr,
        shortCode,
        stuId,
        studentName,
        gameCode,
        Number(p.level || 1) || 1,
        String(p.questionId || "Q1").trim(),
        String(p.medium || "EN").trim(),
        Number(p.chance || 1) || 1,
        sttWords,
        sttRaw,
        fileName,
        driveUrl
      ]);
      return jsonResponse({ ok: true, action: action, url: driveUrl });
    }

    return jsonResponse({ ok: false, error: "Unknown action: " + action });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
