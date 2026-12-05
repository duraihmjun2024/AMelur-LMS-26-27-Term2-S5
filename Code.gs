const SHEET_ID = "1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g";
const DRIVE_FOLDER_ID = "1hr9EXGweLgDhYTyDwP-MyHJcc6-Ua2Fp";
const TAB_USER_DATA = "UserData";
const TAB_GAME_DATA = "GameData";
const TAB_RECORDINGS = "RecordingsLinks";
const TAB_SCREENSHOTS = "ScreenshotsLinks";
const TAB_STT_LOGS = "STTLogs";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MIN_LEVELS_PER_GAME = 8;
const DAYS_PER_LEVEL = 3;

function getTodayDDMMMYY(d) {
  const dt = d || new Date();
  return (
    String(dt.getDate()).padStart(2, "0") +
    MONTHS[dt.getMonth()] +
    String(dt.getFullYear()).slice(-2)
  );
}

function getNowTimeHHMMSS(d) {
  const dt = d || new Date();
  return (
    String(dt.getHours()).padStart(2, "0") +
    ":" +
    String(dt.getMinutes()).padStart(2, "0") +
    ":" +
    String(dt.getSeconds()).padStart(2, "0")
  );
}

function formatShortDateCell(val, fallbackDate) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    return (
      String(val.getDate()).padStart(2, "0") +
      MONTHS[val.getMonth()] +
      String(val.getFullYear()).slice(-2)
    );
  }
  const s = String(val || "").trim();
  if (/^\d{2}[A-Z]{3}\d{2}$/i.test(s)) return s.toUpperCase();
  if (s) {
    const dt = new Date(s);
    if (!isNaN(dt.getTime())) {
      return (
        String(dt.getDate()).padStart(2, "0") +
        MONTHS[dt.getMonth()] +
        String(dt.getFullYear()).slice(-2)
      );
    }
    return s.slice(0, 9);
  }
  return fallbackDate || getTodayDDMMMYY();
}

function formatShortTimeCell(val) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    return (
      String(val.getHours()).padStart(2, "0") +
      ":" +
      String(val.getMinutes()).padStart(2, "0") +
      ":" +
      String(val.getSeconds()).padStart(2, "0")
    );
  }
  const s = String(val || "").trim();
  const m = s.match(/(\d{1,2}):(\d{2}):(\d{2})/);
  if (m) {
    return `${String(m[1]).padStart(2, "0")}:${m[2]}:${m[3]}`;
  }
  return s.slice(0, 8);
}

function formatShortUsedTimeCell(val, elapsedSec) {
  if (val instanceof Date && !isNaN(val.getTime())) {
    return (
      String(val.getHours()).padStart(2, "0") +
      ":" +
      String(val.getMinutes()).padStart(2, "0") +
      ":" +
      String(val.getSeconds()).padStart(2, "0")
    );
  }
  const s = String(val || "").trim();
  const m = s.match(/(\d{1,2}):(\d{2}):(\d{2})/);
  if (m) {
    return `${String(m[1]).padStart(2, "0")}:${m[2]}:${m[3]}`;
  }
  const sec = Number(elapsedSec);
  if (!isNaN(sec) && sec >= 0) {
    const wholeSec = Math.floor(sec);
    return (
      String(Math.floor(wholeSec / 3600)).padStart(2, "0") +
      ":" +
      String(Math.floor((wholeSec % 3600) / 60)).padStart(2, "0") +
      ":" +
      String(wholeSec % 60).padStart(2, "0")
    );
  }
  return s.slice(0, 8);
}

function formatCompactHHMMSS(timeStr, d) {
  const digits = String(timeStr || "").replace(/[^0-9]/g, "");
  if (digits.length >= 6) return digits.slice(0, 6);
  const dt = d || new Date();
  return (
    String(dt.getHours()).padStart(2, "0") +
    String(dt.getMinutes()).padStart(2, "0") +
    String(dt.getSeconds()).padStart(2, "0")
  );
}

function sanitizeToken(raw, fallback) {
  const cleaned = String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
  return cleaned || String(fallback || "ID").toUpperCase();
}

function normalizeStuId15(rawStuId, fallbackShortCode) {
  const cleaned = sanitizeToken(rawStuId, "");
  if (cleaned.length >= 15) return cleaned.slice(0, 15);
  if (cleaned.length > 0) return cleaned.padEnd(15, "0");
  const sc = sanitizeToken(fallbackShortCode, "5B15").slice(0, 4).padEnd(4, "0");
  return sc.padEnd(15, "0");
}

function normalizeMediaTag(mediaType, ext) {
  const m = String(mediaType || "").trim().toUpperCase();
  if (m === "ST" || m === "STT") return "ST";
  if (m === "AU" || m === "AUDIO" || m === "SCR" || m === "SCREENSHOT") return "AU";
  const cleanExt = String(ext || "").trim().toLowerCase().replace(/^\./, "");
  if (cleanExt === "txt" || cleanExt === "stt") return "ST";
  return "AU";
}

function buildMediaDriveFilename(gameCode, shortCode, levelId, questionId, ddmmmyy, hhmmss, ext, mediaType) {
  const gCode = sanitizeToken(gameCode, "M514").slice(0, 6);
  const sCode = sanitizeToken(shortCode, "0000").slice(0, 4);
  const lNum = parseLevelNumber(levelId, levelId);
  const lToken = "L" + String(lNum);
  const qRaw = String(questionId || "Q1").trim().toUpperCase().replace(/[^A-Z0-9_-]/g, "");
  const qToken = qRaw ? (qRaw.charAt(0) === "Q" ? qRaw : "Q" + qRaw) : "Q1";
  const cleanExt = String(ext || "png").trim().toLowerCase().replace(/^\./, "");
  const mToken = normalizeMediaTag(mediaType, cleanExt);
  const dStr = String(ddmmmyy || getTodayDDMMMYY()).trim().toUpperCase();
  const tStr = formatCompactHHMMSS(hhmmss);
  return `${gCode}_${sCode}_${lToken}_${qToken}_${mToken}_${dStr}-${tStr}.${cleanExt}`;
}

function normalizeImagePayload(dataUrl, imageBase64, imageMime) {
  const rawUrl = String(dataUrl || "").trim();
  if (rawUrl) {
    const match = rawUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (match) {
      return { mimeType: match[1], base64: match[2] };
    }
  }
  const rawB64 = String(imageBase64 || "").trim();
  if (rawB64) {
    const cleaned = rawB64.replace(/^data:[^;]+;base64,/, "");
    const mime = String(imageMime || "image/png").trim() || "image/png";
    return { mimeType: mime, base64: cleaned };
  }
  return null;
}

function saveDataUrlToDriveFolder(dataUrl, fileName, fallbackBase64, fallbackMime, folderId) {
  const payload = normalizeImagePayload(dataUrl, fallbackBase64, fallbackMime);
  if (!payload || !payload.base64) return null;
  const bytes = Utilities.base64Decode(payload.base64);
  const blob = Utilities.newBlob(bytes, payload.mimeType, fileName);
  const targetFolderId = String(folderId || DRIVE_FOLDER_ID).trim() || DRIVE_FOLDER_ID;
  const folder = DriveApp.getFolderById(targetFolderId);
  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  const fileId = file.getId();
  return {
    fileId: fileId,
    fileName: file.getName(),
    viewUrl: file.getUrl(),
    previewUrl: `https://drive.google.com/uc?export=view&id=${fileId}`
  };
}

function saveTextFileToDriveFolder(textContent, fileName, folderId) {
  const targetFolderId = String(folderId || DRIVE_FOLDER_ID).trim() || DRIVE_FOLDER_ID;
  const folder = DriveApp.getFolderById(targetFolderId);
  const blob = Utilities.newBlob(String(textContent || ""), "text/plain;charset=utf-8", fileName);
  const file = folder.createFile(blob);
  try {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  } catch (e) {}
  const fileId = file.getId();
  return {
    fileId: fileId,
    fileName: file.getName(),
    viewUrl: file.getUrl(),
    previewUrl: `https://drive.google.com/uc?export=view&id=${fileId}`
  };
}

function saveAudioPayloadToDrive(base64Raw, mimeTypeRaw, fileName, recSh, meta, folderId) {
  const cleaned = String(base64Raw || "")
    .replace(/^data:[^;]+;base64,/, "")
    .replace(/\s+/g, "")
    .trim();
  if (!cleaned) return null;
  const cleanMime = String(mimeTypeRaw || "audio/webm").split(";")[0].trim() || "audio/webm";
  const dataUrl = "data:" + cleanMime + ";base64," + cleaned;
  const savedRec = saveDataUrlToDriveFolder(dataUrl, fileName, null, null, folderId);
  if (savedRec && recSh) {
    recSh.appendRow([
      meta.submittedDate,
      meta.submittedTime,
      meta.shortCode,
      meta.stuId15,
      meta.studentName,
      meta.gameCode,
      meta.levelNum,
      meta.recordingKey || "Q1",
      meta.mediaType || "AU",
      savedRec.fileName,
      savedRec.viewUrl,
      savedRec.fileId,
      meta.medium || "EN",
      meta.chance || 1
    ]);
  }
  return savedRec;
}

function getOrCreateSheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
  }
  if (sh.getLastRow() === 0 && headers && headers.length > 0) {
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight("bold");
  }
  return sh;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function normalizeGameKey(raw) {
  const up = String(raw || "").trim().toUpperCase();
  if (up.indexOf("M514") === 0 || up === "M05") return "M514";
  return up;
}

function parseLevelNumber(rawLvl, rawTag) {
  const n = Number(rawLvl);
  if (!isNaN(n) && n >= 1) return Math.floor(n);
  const m = String(rawTag || rawLvl || "").match(/L(?:evel)?\s*(\d+)/i);
  if (m) return parseInt(m[1], 10);
  return 1;
}

function parseDayNumber(rawDayVal, rawLabel) {
  const n = Number(rawDayVal);
  if (!isNaN(n) && n >= 1 && n <= 3) return Math.floor(n);
  const m = String(rawLabel || rawDayVal || "").match(/(?:Day|D|T)\s*(\d+)/i);
  if (m) {
    const d = parseInt(m[1], 10);
    if (d >= 1 && d <= 3) return d;
  }
  return 1;
}







function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    const action = String(p.action || "getDashboard").trim();

    if (action === "ping") {
      return jsonResponse({
        ok: true,
        status: "online",
        sheetId: SHEET_ID,
        driveFolderId: DRIVE_FOLDER_ID,
        minLevelsPerGame: MIN_LEVELS_PER_GAME,
        daysPerLevel: DAYS_PER_LEVEL
      });
    }

    const filterShortCode = String(p.shortCode || p.code || "")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const filterStuId = String(p.stuId || p.studentId || "")
      .trim()
      .toUpperCase()
      .slice(0, 15);
    const filterGameCode = String(p.gameCode || p.game || "").trim().toUpperCase().slice(0, 6);
    const filterLevel = p.level ? parseLevelNumber(p.level, "") : 0;

    const ss = SpreadsheetApp.openById(SHEET_ID);

    if (action === "getScreenshots") {
      const scrSh = getOrCreateSheet(ss, TAB_SCREENSHOTS, [
        "Date",
        "Time",
        "ShortCode",
        "Stu_ID",
        "StudentName",
        "GameCode",
        "Level",
        "Day",
        "MediaType",
        "FileName",
        "FileId",
        "ViewUrl",
        "PreviewUrl"
      ]);
      const sRows = scrSh.getDataRange().getValues();
      const list = [];
      for (let i = 1; i < sRows.length; i++) {
        const r = sRows[i];
        const hasNewCols = r.length >= 13;
        const rCode = String(r[2] || "").trim().toUpperCase().slice(0, 4);
        const rStuId = hasNewCols ? String(r[3] || "").trim().toUpperCase() : rCode;
        const rName = hasNewCols ? String(r[4] || "").trim() : String(r[3] || "").trim();
        const rGame = hasNewCols ? String(r[5] || "").trim().toUpperCase().slice(0, 6) : String(r[4] || "").trim().toUpperCase().slice(0, 6);

        if (filterShortCode && rCode !== filterShortCode) continue;
        if (filterStuId && rStuId !== filterStuId) continue;
        if (filterGameCode && normalizeGameKey(rGame) !== normalizeGameKey(filterGameCode) && rGame !== filterGameCode) {
          continue;
        }

        const lvlVal = hasNewCols ? Number(r[6] || 1) : Number(r[5] || 1);
        const dayVal = hasNewCols ? Number(r[7] || 1) : Number(r[6] || 1);
        const mType = hasNewCols ? String(r[8] || "AU").trim() : "AU";
        const fName = hasNewCols ? String(r[9] || "").trim() : String(r[7] || "").trim();
        const fId = hasNewCols ? String(r[10] || "").trim() : String(r[8] || "").trim();
        const vUrl = hasNewCols ? String(r[11] || "").trim() : String(r[9] || "").trim();
        const pUrl = hasNewCols ? String(r[12] || "").trim() : String(r[10] || "").trim();

        list.push({
          date: formatShortDateCell(r[0], ""),
          time: formatShortTimeCell(r[1]),
          shortCode: rCode,
          stuId: rStuId,
          studentName: rName,
          gameCode: rGame,
          level: lvlVal,
          day: dayVal,
          trial: dayVal,
          mediaType: mType,
          fileName: fName,
          fileId: fId,
          viewUrl: vUrl,
          previewUrl: pUrl
        });
      }
      list.reverse();
      return jsonResponse({
        ok: true,
        shortCode: filterShortCode,
        stuId: filterStuId,
        gameCode: filterGameCode,
        screenshots: list
      });
    }

    if (action === "getRecordings") {
      const recSh = getOrCreateSheet(ss, TAB_RECORDINGS, [
        "Date",
        "Time",
        "ShortCode",
        "Stu_ID",
        "StudentName",
        "GameCode",
        "Level",
        "RecordingKey",
        "MediaType",
        "FileName",
        "ViewUrl",
        "FileId",
        "Medium",
        "Chance"
      ]);
      const rRows = recSh.getDataRange().getValues();
      const recordings = [];
      for (let i = 1; i < rRows.length; i++) {
        const r = rRows[i];
        const rCode = String(r[2] || "").trim().toUpperCase().slice(0, 4);
        const rStuId = String(r[3] || "").trim().toUpperCase();
        const rGame = String(r[5] || "").trim().toUpperCase().slice(0, 6);
        const rLvl = Number(r[6] || 1);

        if (filterShortCode && rCode !== filterShortCode) continue;
        if (filterStuId && rStuId !== filterStuId) continue;
        if (filterGameCode && normalizeGameKey(rGame) !== normalizeGameKey(filterGameCode) && rGame !== filterGameCode) {
          continue;
        }
        if (filterLevel > 0 && rLvl !== filterLevel) continue;

        const qKey = String(r[7] || "Q1").trim().toUpperCase();
        const fId = String(r[11] || "").trim();
        const vUrl = String(r[10] || "").trim();

        recordings.push({
          date: formatShortDateCell(r[0], ""),
          time: formatShortTimeCell(r[1]),
          shortCode: rCode,
          stuId: rStuId,
          studentName: String(r[4] || "").trim(),
          gameCode: rGame,
          level: rLvl,
          questionId: qKey,
          mediaType: String(r[8] || "AU").trim(),
          fileName: String(r[9] || "").trim(),
          viewUrl: vUrl,
          fileId: fId,
          playUrl: fId ? `https://drive.google.com/uc?export=download&id=${fId}` : vUrl,
          medium: String(r[12] || "EN").trim().toUpperCase(),
          chance: Number(r[13] || 1)
        });
      }
      recordings.reverse();
      return jsonResponse({
        ok: true,
        shortCode: filterShortCode,
        gameCode: filterGameCode,
        recordings: recordings
      });
    }

    if (action === "getSTTLogs") {
      const sttSh = getOrCreateSheet(ss, TAB_STT_LOGS, [
        "Date",
        "Time",
        "ShortCode",
        "Stu_ID",
        "StudentName",
        "GameCode",
        "Level",
        "QuestionId",
        "MediaType",
        "Medium",
        "Chance",
        "WordsText",
        "RawText",
        "FileName",
        "FileId",
        "ViewUrl"
      ]);
      const stRows = sttSh.getDataRange().getValues();
      const sttLogs = [];
      for (let i = 1; i < stRows.length; i++) {
        const r = stRows[i];
        const rCode = String(r[2] || "").trim().toUpperCase().slice(0, 4);
        const rStuId = String(r[3] || "").trim().toUpperCase();
        const rGame = String(r[5] || "").trim().toUpperCase().slice(0, 6);
        const rLvl = Number(r[6] || 1);

        if (filterShortCode && rCode !== filterShortCode) continue;
        if (filterStuId && rStuId !== filterStuId) continue;
        if (filterGameCode && normalizeGameKey(rGame) !== normalizeGameKey(filterGameCode) && rGame !== filterGameCode) {
          continue;
        }
        if (filterLevel > 0 && rLvl !== filterLevel) continue;

        sttLogs.push({
          date: formatShortDateCell(r[0], ""),
          time: formatShortTimeCell(r[1]),
          shortCode: rCode,
          stuId: rStuId,
          studentName: String(r[4] || "").trim(),
          gameCode: rGame,
          level: rLvl,
          questionId: String(r[7] || "Q1").trim().toUpperCase(),
          mediaType: String(r[8] || "ST").trim(),
          medium: String(r[9] || "EN").trim().toUpperCase(),
          chance: Number(r[10] || 1),
          wordsText: String(r[11] || "").trim(),
          rawText: String(r[12] || "").trim(),
          fileName: String(r[13] || "").trim(),
          fileId: String(r[14] || "").trim(),
          viewUrl: String(r[15] || "").trim()
        });
      }
      sttLogs.reverse();
      return jsonResponse({
        ok: true,
        shortCode: filterShortCode,
        gameCode: filterGameCode,
        sttLogs: sttLogs
      });
    }

    const gameSh = getOrCreateSheet(ss, TAB_GAME_DATA, [
      "Date",
      "Time",
      "ShortCode",
      "StudentName",
      "GameCode",
      "ActivityCode",
      "Medium",
      "Level",
      "LevelTag",
      "DayLabel",
      "Day",
      "Score",
      "MaxScore",
      "ElapsedSeconds",
      "UsedTime",
      "Institution",
      "Whatsapp",
      "Stu_ID",
      "UserType",
      "Std",
      "Place",
      "State",
      "Country",
      "PinCode"
    ]);

    const rows = gameSh.getDataRange().getValues();
    const records = [];
    const dayHistoryByStudent = {};

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const rCode = String(r[2] || "").trim().toUpperCase().slice(0, 4);
      const rGameRaw = String(r[4] || "").trim().toUpperCase();
      const rDbStuId = String(r[17] || "").trim().toUpperCase();
      if (!rCode || rCode.length < 4) continue;

      if (filterShortCode && rCode !== filterShortCode) continue;
      if (filterStuId && rDbStuId !== filterStuId) continue;
      if (filterGameCode && normalizeGameKey(rGameRaw) !== normalizeGameKey(filterGameCode) && rGameRaw !== filterGameCode) {
        continue;
      }

      const lvlNum = parseLevelNumber(r[7], r[8]);
      const dayNum = parseDayNumber(r[10], r[9]);
      const elapsedSec = Number(r[13] || 0);
      const dateStr = formatShortDateCell(r[0], "");
      const timeStr = formatShortTimeCell(r[1]);
      const usedTimeStr = formatShortUsedTimeCell(r[14], elapsedSec);
      const scoreVal = Number(r[11] || 0);
      const maxScoreVal = Number(r[12] || 0);
      const pct = maxScoreVal > 0 ? Math.round((scoreVal / maxScoreVal) * 100) : 0;

      records.push({
        date: dateStr,
        time: timeStr,
        shortCode: rCode,
        studentName: String(r[3] || "").trim(),
        gameCode: rGameRaw,
        activityCode: String(r[5] || "").trim(),
        medium: String(r[6] || "EN").trim(),
        level: lvlNum,
        levelTag: String(r[8] || "").trim(),
        dayLabel: String(r[9] || `Day${dayNum}`).trim(),
        day: dayNum,
        trial: dayNum,
        score: `${scoreVal}/${maxScoreVal}-${pct}%`,
        rawScore: scoreVal,
        maxScore: maxScoreVal,
        elapsedSeconds: elapsedSec,
        usedTime: usedTimeStr,
        institution: String(r[15] || "").trim(),
        school: String(r[15] || "").trim(),
        whatsapp: String(r[16] || "").trim(),
        dbStuId: rDbStuId,
        stuId: rDbStuId,
        userType: String(r[18] || "Student").trim(),
        std: String(r[19] || "").trim(),
        place: String(r[20] || "").trim(),
        state: String(r[21] || "").trim(),
        country: String(r[22] || "").trim(),
        pinCode: String(r[23] || "").trim()
      });

      const gNorm = normalizeGameKey(rGameRaw);
      const ldKey = `L${lvlNum}-D${dayNum}`;
      if (!dayHistoryByStudent[rCode]) dayHistoryByStudent[rCode] = {};
      if (!dayHistoryByStudent[rCode][gNorm]) dayHistoryByStudent[rCode][gNorm] = {};
      if (!dayHistoryByStudent[rCode][gNorm][ldKey]) dayHistoryByStudent[rCode][gNorm][ldKey] = [];
      if (dayHistoryByStudent[rCode][gNorm][ldKey].length < 3) {
        dayHistoryByStudent[rCode][gNorm][ldKey].push({
          subIndex: dayHistoryByStudent[rCode][gNorm][ldKey].length + 1,
          date: dateStr,
          time: timeStr,
          usedTime: usedTimeStr
        });
      }
    }

    return jsonResponse({
      ok: true,
      minLevelsPerGame: MIN_LEVELS_PER_GAME,
      daysPerLevel: DAYS_PER_LEVEL,
      totalRecords: records.length,
      records: records,
      dayHistoryByStudent: dayHistoryByStudent,
      trialHistoryByStudent: dayHistoryByStudent
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
      records: [],
      dayHistoryByStudent: {},
      trialHistoryByStudent: {}
    });
  }
}

function doPost(e) {
  try {
    let data = {};
    if (e && e.parameter && Object.keys(e.parameter).length > 0 && !(e.postData && e.postData.type === "application/json")) {
      data = Object.assign({}, e.parameter);
    }
    if (e && e.postData && e.postData.contents) {
      const raw = String(e.postData.contents).trim();
      if (raw.charAt(0) === "{") {
        data = Object.assign(data, JSON.parse(raw));
      }
    }

    const ss = SpreadsheetApp.openById(SHEET_ID);
    const userSh = getOrCreateSheet(ss, TAB_USER_DATA, [
      "Date",
      "Time",
      "ShortCode",
      "Stu_ID",
      "UserType",
      "Std",
      "Gender",
      "GenderSerial",
      "FirstName",
      "LastName",
      "StudentName",
      "DOB",
      "EmisId",
      "Cell",
      "Whatsapp",
      "Institution",
      "Place",
      "State",
      "Country",
      "PinCode",
      "GameCode"
    ]);
    const gameSh = getOrCreateSheet(ss, TAB_GAME_DATA, [
      "Date",
      "Time",
      "ShortCode",
      "StudentName",
      "GameCode",
      "ActivityCode",
      "Medium",
      "Level",
      "LevelTag",
      "DayLabel",
      "Day",
      "Score",
      "MaxScore",
      "ElapsedSeconds",
      "UsedTime",
      "Institution",
      "Whatsapp",
      "Stu_ID",
      "UserType",
      "Std",
      "Place",
      "State",
      "Country",
      "PinCode"
    ]);
    const recSh = getOrCreateSheet(ss, TAB_RECORDINGS, [
      "Date",
      "Time",
      "ShortCode",
      "Stu_ID",
      "StudentName",
      "GameCode",
      "Level",
      "RecordingKey",
      "MediaType",
      "FileName",
      "ViewUrl",
      "FileId",
      "Medium",
      "Chance"
    ]);
    const scrSh = getOrCreateSheet(ss, TAB_SCREENSHOTS, [
      "Date",
      "Time",
      "ShortCode",
      "Stu_ID",
      "StudentName",
      "GameCode",
      "Level",
      "Day",
      "MediaType",
      "FileName",
      "FileId",
      "ViewUrl",
      "PreviewUrl"
    ]);
    const sttSh = getOrCreateSheet(ss, TAB_STT_LOGS, [
      "Date",
      "Time",
      "ShortCode",
      "Stu_ID",
      "StudentName",
      "GameCode",
      "Level",
      "QuestionId",
      "MediaType",
      "Medium",
      "Chance",
      "WordsText",
      "RawText",
      "FileName",
      "FileId",
      "ViewUrl"
    ]);

    const now = new Date();
    const submittedDate = formatShortDateCell(data.submittedDate, getTodayDDMMMYY(now));
    const submittedTime = formatShortTimeCell(data.submittedTime) || getNowTimeHHMMSS(now);

    const shortCode = String(data.shortCode || data.code || "5B15")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const stuId15 = normalizeStuId15(data.stuId || data.dbStuId || data.longStuId || data.studentId, shortCode);
    const userType = String(data.userType || "Student").trim();
    const stdVal = String(data.std || shortCode.charAt(0) || "5").trim().toUpperCase();
    const genderVal = String(data.gender || shortCode.charAt(1) || "B").trim().toUpperCase();
    const genderSerial = String(data.genderSerial || shortCode.slice(2, 4) || "01").trim();
    const firstName = String(data.firstName || data.name || "Student").trim();
    const lastName = String(data.lastName || data.fatherName || "").trim();
    const studentName = String(data.studentName || `${firstName} ${lastName}`.trim() || "Student").trim();
    const dobVal = String(data.dob || "").trim();
    const emisId = String(data.emisId || data.emis || "").trim();
    const cellVal = String(data.cell || "").trim();
    const whatsapp = String(data.whatsapp || "").trim();
    const institution = String(data.institution || data.school || "Panchayat Union Primary School, Anjalam Melur").trim();
    const placeVal = String(data.place || "Anjalam Melur").trim();
    const stateVal = String(data.state || "Tamil Nadu").trim();
    const countryVal = String(data.country || "India").trim();
    const pinCodeVal = String(data.pinCode || data.pin || "621208").trim();
    const gameCode = String(data.gameCode || "M514").trim().toUpperCase().slice(0, 6);

    const action = String(data.action || "").trim();

    if (action === "registerStudent") {
      const uRows = userSh.getDataRange().getValues();
      let updatedRow = -1;
      for (let i = 1; i < uRows.length; i++) {
        const existingStuId = String(uRows[i][3] || "").trim().toUpperCase();
        const existingShort = String(uRows[i][2] || "").trim().toUpperCase();
        if ((stuId15 && existingStuId === stuId15) || (!existingStuId && existingShort === shortCode)) {
          updatedRow = i + 1;
          break;
        }
      }
      const rowValues = [
        submittedDate,
        submittedTime,
        shortCode,
        stuId15,
        userType,
        stdVal,
        genderVal,
        genderSerial,
        firstName,
        lastName,
        studentName,
        dobVal,
        emisId,
        cellVal,
        whatsapp,
        institution,
        placeVal,
        stateVal,
        countryVal,
        pinCodeVal,
        gameCode
      ];
      if (updatedRow > 0) {
        userSh.getRange(updatedRow, 1, 1, rowValues.length).setValues([rowValues]);
      } else {
        userSh.appendRow(rowValues);
      }
      return jsonResponse({
        ok: true,
        action: "registerStudent",
        shortCode: shortCode,
        stuId: stuId15,
        userType: userType,
        gameCode: gameCode
      });
    }

    const levelNum = parseLevelNumber(data.level || data.levelNumber, data.levelTag);
    const questionId = String(data.questionId || data.itemContext || "Q1").trim().toUpperCase();
    const dayNum = parseDayNumber(data.day || data.trial || data.trialNumber, data.dayLabel || data.dayId);
    const mediaType = normalizeMediaTag(data.mediaType, "");

    if (action === "saveSTT") {
      const sttFileName =
        String(data.fileName || "").trim() ||
        buildMediaDriveFilename(gameCode, shortCode, levelNum, questionId, submittedDate, submittedTime, "txt", "ST");
      const wordsText = String(data.sttWords || "").trim();
      const rawText = String(data.sttRaw || wordsText).trim();
      const mediumStr = String(data.medium || "EN").trim().toUpperCase();
      const chanceNum = Number(data.chance || 1);

      const fileBody =
        `Stu_ID: ${stuId15}\n` +
        `ShortCode: ${shortCode}\n` +
        `Name: ${studentName}\n` +
        `Game: ${gameCode}\n` +
        `Level: L${levelNum}\n` +
        `Day: D${dayNum}\n` +
        `Question: ${questionId}\n` +
        `Medium: ${mediumStr}\n` +
        `Chance: ${chanceNum}/3\n` +
        `Words: ${wordsText}\n` +
        `Raw: ${rawText}\n` +
        `SavedAt: ${submittedDate} ${submittedTime}\n`;

      const savedSttFile = saveTextFileToDriveFolder(fileBody, sttFileName, data.folderId);

      sttSh.appendRow([
        submittedDate,
        submittedTime,
        shortCode,
        stuId15,
        studentName,
        gameCode,
        levelNum,
        questionId,
        "ST",
        mediumStr,
        chanceNum,
        wordsText,
        rawText,
        savedSttFile ? savedSttFile.fileName : sttFileName,
        savedSttFile ? savedSttFile.fileId : "",
        savedSttFile ? savedSttFile.viewUrl : ""
      ]);

      return jsonResponse({
        ok: true,
        action: "saveSTT",
        mediaType: "ST",
        stuId: stuId15,
        fileName: savedSttFile ? savedSttFile.fileName : sttFileName,
        fileId: savedSttFile ? savedSttFile.fileId : "",
        viewUrl: savedSttFile ? savedSttFile.viewUrl : ""
      });
    }

    const audioMeta = {
      submittedDate: submittedDate,
      submittedTime: submittedTime,
      shortCode: shortCode,
      stuId15: stuId15,
      studentName: studentName,
      gameCode: gameCode,
      levelNum: levelNum,
      recordingKey: questionId,
      mediaType: mediaType === "ST" ? "AU" : mediaType,
      medium: String(data.medium || "EN").trim().toUpperCase(),
      chance: Number(data.chance || 1)
    };

    if (action === "saveScreenshot") {
      const scrExt = String(data.screenshotExt || "png").trim().toLowerCase().replace(/^\./, "");
      const scrFileName =
        String(data.fileName || "").trim() ||
        buildMediaDriveFilename(gameCode, shortCode, levelNum, questionId, submittedDate, submittedTime, scrExt, "AU");
      const savedScreenshot = saveDataUrlToDriveFolder(
        data.screenshotDataUrl,
        scrFileName,
        data.imageBase64,
        data.imageMime,
        data.folderId
      );
      if (savedScreenshot) {
        scrSh.appendRow([
          submittedDate,
          submittedTime,
          shortCode,
          stuId15,
          studentName,
          gameCode,
          levelNum,
          dayNum,
          "AU",
          savedScreenshot.fileName,
          savedScreenshot.fileId,
          savedScreenshot.viewUrl,
          savedScreenshot.previewUrl
        ]);
      }
      return jsonResponse({
        ok: Boolean(savedScreenshot),
        action: "saveScreenshot",
        mediaType: "AU",
        stuId: stuId15,
        screenshot: savedScreenshot
      });
    }

    if (action === "saveVoiceQA") {
      const mimeStr = String(data.audioMime || "audio/webm").trim();
      const extFromMime = (mimeStr.split("/")[1] || "webm")
        .split(";")[0]
        .replace("mpeg", "mp3")
        .replace("x-wav", "wav");
      const recFileName =
        String(data.fileName || "").trim() ||
        buildMediaDriveFilename(gameCode, shortCode, levelNum, questionId, submittedDate, submittedTime, extFromMime, "AU");
      const savedVoice = saveAudioPayloadToDrive(
        data.audioBase64,
        mimeStr,
        recFileName,
        recSh,
        audioMeta,
        data.folderId
      );
      return jsonResponse({
        ok: Boolean(savedVoice),
        action: "saveVoiceQA",
        mediaType: "AU",
        stuId: stuId15,
        recording: savedVoice
      });
    }

    const activityCode = String(data.activityCode || data.levelCode || `${levelNum}.1`).trim();
    const medium = String(data.medium || "EN").trim();
    const levelTag = String(data.levelTag || `Level${levelNum}-${gameCode}-${activityCode}`).trim();
    const dayLabel = String(data.dayLabel || data.dayId || `Day${dayNum}`).trim();
    const score = Number(data.score || 0);
    const maxScore = Number(data.maxScore || 0);
    const elapsedSeconds = Number(data.elapsedSeconds || data.durationSec || 0);
    const usedTime = formatShortUsedTimeCell(data.usedTime, elapsedSeconds);

    let isDuplicateToday = false;
    const gRows = gameSh.getDataRange().getValues();
    for (let i = 1; i < gRows.length; i++) {
      const r = gRows[i];
      const rowStuId = String(r[17] || "").trim().toUpperCase();
      const rowShort = String(r[2] || "").trim().toUpperCase();
      const sameUser = rowStuId ? rowStuId === stuId15 : rowShort === shortCode;
      if (
        sameUser &&
        normalizeGameKey(r[4]) === normalizeGameKey(gameCode) &&
        parseLevelNumber(r[7], r[8]) === levelNum &&
        parseDayNumber(r[10], r[9]) === dayNum &&
        formatShortDateCell(r[0], "") === submittedDate
      ) {
        isDuplicateToday = true;
        break;
      }
    }

    if (!isDuplicateToday) {
      gameSh.appendRow([
        submittedDate,
        submittedTime,
        shortCode,
        studentName,
        gameCode,
        activityCode,
        medium,
        levelNum,
        levelTag,
        dayLabel,
        dayNum,
        score,
        maxScore,
        elapsedSeconds,
        usedTime,
        institution,
        whatsapp,
        stuId15,
        userType,
        stdVal,
        placeVal,
        stateVal,
        countryVal,
        pinCodeVal
      ]);
    }

    let savedScreenshot = null;
    if (data.screenshotDataUrl || data.imageBase64) {
      const scrExt = String(data.screenshotExt || "png").trim().toLowerCase().replace(/^\./, "");
      const scrFileName =
        String(data.fileName || "").trim() ||
        buildMediaDriveFilename(gameCode, shortCode, levelNum, questionId, submittedDate, submittedTime, scrExt, "AU");
      savedScreenshot = saveDataUrlToDriveFolder(
        data.screenshotDataUrl,
        scrFileName,
        data.imageBase64,
        data.imageMime,
        data.folderId
      );
      if (savedScreenshot) {
        scrSh.appendRow([
          submittedDate,
          submittedTime,
          shortCode,
          stuId15,
          studentName,
          gameCode,
          levelNum,
          dayNum,
          "AU",
          savedScreenshot.fileName,
          savedScreenshot.fileId,
          savedScreenshot.viewUrl,
          savedScreenshot.previewUrl
        ]);
      }
    }

    const savedRecordings = [];
    if (data.recordings && typeof data.recordings === "object") {
      const keys = Object.keys(data.recordings);
      keys.forEach(function (k, idx) {
        const val = String(data.recordings[k] || "").trim();
        if (!val) return;
        const mimeMatch = val.match(/^data:audio\/([a-z0-9.+-]+);base64,/i);
        const recExt = mimeMatch
          ? mimeMatch[1].replace("mpeg", "mp3").replace("x-wav", "wav").split(";")[0]
          : "webm";
        const baseSecs = Number(formatCompactHHMMSS(submittedTime, now));
        const offsetTime = String(baseSecs + idx).padStart(6, "0");
        const recFileName = buildMediaDriveFilename(gameCode, shortCode, levelNum, k, submittedDate, offsetTime, recExt, "AU");
        const savedRec = saveDataUrlToDriveFolder(val, recFileName, null, null, data.folderId);
        if (savedRec) {
          savedRecordings.push(savedRec);
          recSh.appendRow([
            submittedDate,
            submittedTime,
            shortCode,
            stuId15,
            studentName,
            gameCode,
            levelNum,
            String(k || "Q1").toUpperCase(),
            "AU",
            savedRec.fileName,
            savedRec.viewUrl,
            savedRec.fileId,
            medium,
            1
          ]);
        }
      });
    }

    if (data.audioBase64) {
      const mimeStr = String(data.audioMime || "audio/webm").trim();
      const extFromMime = (mimeStr.split("/")[1] || "webm")
        .split(";")[0]
        .replace("mpeg", "mp3")
        .replace("x-wav", "wav");
      const recFileName =
        String(data.fileName || "").trim() ||
        buildMediaDriveFilename(gameCode, shortCode, levelNum, questionId, submittedDate, submittedTime, extFromMime, "AU");
      const savedAudio = saveAudioPayloadToDrive(
        data.audioBase64,
        mimeStr,
        recFileName,
        recSh,
        audioMeta,
        data.folderId
      );
      if (savedAudio) savedRecordings.push(savedAudio);
    }

    return jsonResponse({
      ok: true,
      duplicateToday: isDuplicateToday,
      stuId: stuId15,
      screenshot: savedScreenshot,
      recordingsCount: savedRecordings.length,
      message: isDuplicateToday
        ? `L${levelNum}-D${dayNum} (${dayLabel}) for ${gameCode} already logged today; screenshot recorded.`
        : `Saved ${gameCode} L${levelNum}-D${dayNum} (${score}/${maxScore}) for ${stuId15}.`
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
