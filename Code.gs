const SHEET_ID = "1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g";
const DRIVE_FOLDER_ID = "1hr9EXGweLgDhYTyDwP-MyHJcc6-Ua2Fp";
const TAB_USER_DATA = "UserData";
const TAB_GAME_DATA = "GameData";
const TAB_RECORDINGS = "RecordingsLinks";
const TAB_SCREENSHOTS = "ScreenshotsLinks";
const TAB_STT_LOGS = "STTLogs";
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MIN_LEVELS_PER_GAME = 8;
const TRIALS_PER_LEVEL = 3;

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

function buildStandardDriveFilename(gameCode, shortCode, ddmmmyy, hhmmss, ext, levelId, questionId, mediaType) {
  return buildMediaDriveFilename(gameCode, shortCode, levelId || 1, questionId || "Q1", ddmmmyy, hhmmss, ext, mediaType);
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

function saveDataUrlToDriveFolder(dataUrl, fileName, fallbackBase64, fallbackMime) {
  const payload = normalizeImagePayload(dataUrl, fallbackBase64, fallbackMime);
  if (!payload || !payload.base64) return null;
  const bytes = Utilities.base64Decode(payload.base64);
  const blob = Utilities.newBlob(bytes, payload.mimeType, fileName);
  const folder = DriveApp.getFolderById(DRIVE_FOLDER_ID);
  const file = folder.createFile(blob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  const fileId = file.getId();
  return {
    fileId: fileId,
    fileName: file.getName(),
    viewUrl: file.getUrl(),
    previewUrl: `https://drive.google.com/uc?export=view&id=${fileId}`
  };
}

function saveAudioPayloadToDrive(base64Raw, mimeTypeRaw, fileName, recSh, meta) {
  const cleaned = String(base64Raw || "")
    .replace(/^data:[^;]+;base64,/, "")
    .replace(/\s+/g, "")
    .trim();
  if (!cleaned) return null;
  const cleanMime = String(mimeTypeRaw || "audio/webm").split(";")[0].trim() || "audio/webm";
  const dataUrl = "data:" + cleanMime + ";base64," + cleaned;
  const savedRec = saveDataUrlToDriveFolder(dataUrl, fileName);
  if (savedRec && recSh) {
    recSh.appendRow([
      meta.submittedDate,
      meta.submittedTime,
      meta.shortCode,
      meta.studentName,
      meta.gameCode,
      meta.levelNum,
      meta.recordingKey || "Q1",
      meta.mediaType || "AU",
      savedRec.fileName,
      savedRec.viewUrl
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
  if (up === "E529" || up === "M529") return "M529";
  return up;
}

function parseLevelNumber(rawLvl, rawTag) {
  const n = Number(rawLvl);
  if (!isNaN(n) && n >= 1) return Math.floor(n);
  const m = String(rawTag || rawLvl || "").match(/L(?:evel)?\s*(\d+)/i);
  if (m) return parseInt(m[1], 10);
  return 1;
}

function parseTrialNumber(rawTrial, rawDay) {
  const n = Number(rawTrial);
  if (!isNaN(n) && n >= 1 && n <= 3) return Math.floor(n);
  const m = String(rawDay || rawTrial || "").match(/(?:Day|T)\s*(\d+)/i);
  if (m) {
    const t = parseInt(m[1], 10);
    if (t >= 1 && t <= 3) return t;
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
        trialsPerLevel: TRIALS_PER_LEVEL
      });
    }

    const filterShortCode = String(p.shortCode || p.code || p.studentId || "")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const filterGameCode = String(p.gameCode || "").trim().toUpperCase().slice(0, 6);

    const ss = SpreadsheetApp.openById(SHEET_ID);

    if (action === "getScreenshots") {
      const scrSh = getOrCreateSheet(ss, TAB_SCREENSHOTS, [
        "Date",
        "Time",
        "ShortCode",
        "StudentName",
        "GameCode",
        "Level",
        "Trial",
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
        const rCode = String(r[2] || "").trim().toUpperCase().slice(0, 4);
        const rGame = String(r[4] || "").trim().toUpperCase().slice(0, 6);
        if (filterShortCode && rCode !== filterShortCode) continue;
        if (filterGameCode && normalizeGameKey(rGame) !== normalizeGameKey(filterGameCode) && rGame !== filterGameCode) {
          continue;
        }
        const hasMediaCol = r.length >= 12;
        const mType = hasMediaCol ? String(r[7] || "AU").trim() : "AU";
        const fName = hasMediaCol ? String(r[8] || "").trim() : String(r[7] || "").trim();
        const fId = hasMediaCol ? String(r[9] || "").trim() : String(r[8] || "").trim();
        const vUrl = hasMediaCol ? String(r[10] || "").trim() : String(r[9] || "").trim();
        const pUrl = hasMediaCol ? String(r[11] || "").trim() : String(r[10] || "").trim();
        list.push({
          date: String(r[0] || "").trim(),
          time: String(r[1] || "").trim(),
          shortCode: rCode,
          studentName: String(r[3] || "").trim(),
          gameCode: rGame,
          level: Number(r[5] || 1),
          trial: Number(r[6] || 1),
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
        gameCode: filterGameCode,
        screenshots: list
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
      "Trial",
      "Score",
      "MaxScore",
      "ElapsedSeconds",
      "UsedTime",
      "School",
      "Whatsapp",
      "DbStuId"
    ]);

    const rows = gameSh.getDataRange().getValues();
    const records = [];
    const trialHistoryByStudent = {};

    for (let i = 1; i < rows.length; i++) {
      const r = rows[i];
      const rCode = String(r[2] || "").trim().toUpperCase().slice(0, 4);
      const rGameRaw = String(r[4] || "").trim().toUpperCase();
      if (!rCode || rCode.length < 4) continue;

      if (filterShortCode && rCode !== filterShortCode) continue;
      if (filterGameCode && normalizeGameKey(rGameRaw) !== normalizeGameKey(filterGameCode) && rGameRaw !== filterGameCode) {
        continue;
      }

      const lvlNum = parseLevelNumber(r[7], r[8]);
      const trlNum = parseTrialNumber(r[10], r[9]);
      const dateStr = String(r[0] || "").trim().toUpperCase();
      const timeStr = String(r[1] || "").trim();
      const usedTimeStr = String(r[14] || "").trim();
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
        dayLabel: String(r[9] || `Day${trlNum}`).trim(),
        trial: trlNum,
        trialId: String(trlNum),
        score: `${scoreVal}/${maxScoreVal}-${pct}%`,
        rawScore: scoreVal,
        maxScore: maxScoreVal,
        elapsedSeconds: Number(r[13] || 0),
        usedTime: usedTimeStr,
        school: String(r[15] || "").trim(),
        whatsapp: String(r[16] || "").trim(),
        dbStuId: String(r[17] || "").trim()
      });

      const gNorm = normalizeGameKey(rGameRaw);
      const ltKey = `L${lvlNum}-T${trlNum}`;
      if (!trialHistoryByStudent[rCode]) trialHistoryByStudent[rCode] = {};
      if (!trialHistoryByStudent[rCode][gNorm]) trialHistoryByStudent[rCode][gNorm] = {};
      if (!trialHistoryByStudent[rCode][gNorm][ltKey]) trialHistoryByStudent[rCode][gNorm][ltKey] = [];
      if (trialHistoryByStudent[rCode][gNorm][ltKey].length < 3) {
        trialHistoryByStudent[rCode][gNorm][ltKey].push({
          subIndex: trialHistoryByStudent[rCode][gNorm][ltKey].length + 1,
          date: dateStr,
          time: timeStr,
          usedTime: usedTimeStr
        });
      }
    }

    return jsonResponse({
      ok: true,
      minLevelsPerGame: MIN_LEVELS_PER_GAME,
      trialsPerLevel: TRIALS_PER_LEVEL,
      totalRecords: records.length,
      records: records,
      trialHistoryByStudent: trialHistoryByStudent
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
      records: [],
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
      "StudentName",
      "DbStuId",
      "School",
      "Whatsapp",
      "GameCode",
      "FatherName",
      "EmisId",
      "Cell",
      "Place",
      "PinCode"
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
      "Trial",
      "Score",
      "MaxScore",
      "ElapsedSeconds",
      "UsedTime",
      "School",
      "Whatsapp",
      "DbStuId"
    ]);
    const recSh = getOrCreateSheet(ss, TAB_RECORDINGS, [
      "Date",
      "Time",
      "ShortCode",
      "StudentName",
      "GameCode",
      "Level",
      "RecordingKey",
      "MediaType",
      "FileName",
      "ViewUrl"
    ]);
    const scrSh = getOrCreateSheet(ss, TAB_SCREENSHOTS, [
      "Date",
      "Time",
      "ShortCode",
      "StudentName",
      "GameCode",
      "Level",
      "Trial",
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
      "StudentName",
      "GameCode",
      "Level",
      "QuestionId",
      "MediaType",
      "Medium",
      "Chance",
      "WordsText",
      "RawText",
      "FileName"
    ]);

    const now = new Date();
    const submittedDate = String(data.submittedDate || getTodayDDMMMYY(now)).trim().toUpperCase();
    const submittedTime = String(data.submittedTime || getNowTimeHHMMSS(now)).trim();

    const shortCode = String(data.shortCode || data.code || data.studentId || "5B15")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const studentName = String(data.studentName || data.name || "Student").trim();
    const gameCode = String(data.gameCode || "M514").trim().toUpperCase().slice(0, 6);
    const dbStuId = String(data.dbStuId || data.longStuId || "").trim();
    const school = String(data.school || data.institution || "PUPS Anjalam Melur").trim();
    const whatsapp = String(data.whatsapp || "").trim();

    const action = String(data.action || "").trim();

    if (action === "registerStudent") {
      const uRows = userSh.getDataRange().getValues();
      let updatedRow = -1;
      for (let i = 1; i < uRows.length; i++) {
        if (String(uRows[i][2] || "").trim().toUpperCase() === shortCode) {
          updatedRow = i + 1;
          break;
        }
      }
      const rowValues = [
        submittedDate,
        submittedTime,
        shortCode,
        studentName,
        dbStuId,
        school,
        whatsapp,
        gameCode,
        String(data.fatherName || "").trim(),
        String(data.emisId || "").trim(),
        String(data.cell || "").trim(),
        String(data.place || "").trim(),
        String(data.pinCode || "").trim()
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
        gameCode: gameCode
      });
    }

    const levelNum = parseLevelNumber(data.level || data.levelNumber, data.levelTag);
    const questionId = String(data.questionId || data.itemContext || "Q1").trim().toUpperCase();
    const trialNum = parseTrialNumber(data.trial || data.trialNumber, data.dayLabel || data.dayId);
    const mediaType = normalizeMediaTag(data.mediaType, "");

    if (action === "saveSTT") {
      const sttFileName =
        String(data.fileName || "").trim() ||
        buildMediaDriveFilename(gameCode, shortCode, levelNum, questionId, submittedDate, submittedTime, "txt", "ST");
      const wordsText = String(data.sttWords || "").trim();
      const rawText = String(data.sttRaw || wordsText).trim();
      const mediumStr = String(data.medium || "EN").trim();
      const chanceNum = Number(data.chance || 1);

      sttSh.appendRow([
        submittedDate,
        submittedTime,
        shortCode,
        studentName,
        gameCode,
        levelNum,
        questionId,
        "ST",
        mediumStr,
        chanceNum,
        wordsText,
        rawText,
        sttFileName
      ]);

      return jsonResponse({
        ok: true,
        action: "saveSTT",
        mediaType: "ST",
        fileName: sttFileName
      });
    }

    const audioMeta = {
      submittedDate: submittedDate,
      submittedTime: submittedTime,
      shortCode: shortCode,
      studentName: studentName,
      gameCode: gameCode,
      levelNum: levelNum,
      recordingKey: questionId,
      mediaType: mediaType === "ST" ? "AU" : mediaType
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
        data.imageMime
      );
      if (savedScreenshot) {
        scrSh.appendRow([
          submittedDate,
          submittedTime,
          shortCode,
          studentName,
          gameCode,
          levelNum,
          trialNum,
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
        audioMeta
      );
      return jsonResponse({
        ok: Boolean(savedVoice),
        action: "saveVoiceQA",
        mediaType: "AU",
        recording: savedVoice
      });
    }

    const activityCode = String(data.activityCode || data.levelCode || `${levelNum}.1`).trim();
    const medium = String(data.medium || "EN").trim();
    const levelTag = String(data.levelTag || `Level${levelNum}-${gameCode}-${activityCode}`).trim();
    const dayLabel = String(data.dayLabel || data.dayId || `Day${trialNum}`).trim();
    const score = Number(data.score || 0);
    const maxScore = Number(data.maxScore || 0);
    const elapsedSeconds = Number(data.elapsedSeconds || data.durationSec || 0);
    const usedTime = String(
      data.usedTime ||
        `${String(Math.floor(elapsedSeconds / 3600)).padStart(2, "0")}:${String(
          Math.floor((elapsedSeconds % 3600) / 60)
        ).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`
    ).trim();

    let isDuplicateToday = false;
    const gRows = gameSh.getDataRange().getValues();
    for (let i = 1; i < gRows.length; i++) {
      const r = gRows[i];
      if (
        String(r[2] || "").trim().toUpperCase() === shortCode &&
        normalizeGameKey(r[4]) === normalizeGameKey(gameCode) &&
        parseLevelNumber(r[7], r[8]) === levelNum &&
        parseTrialNumber(r[10], r[9]) === trialNum &&
        String(r[0] || "").trim().toUpperCase() === submittedDate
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
        trialNum,
        score,
        maxScore,
        elapsedSeconds,
        usedTime,
        school,
        whatsapp,
        dbStuId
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
        data.imageMime
      );
      if (savedScreenshot) {
        scrSh.appendRow([
          submittedDate,
          submittedTime,
          shortCode,
          studentName,
          gameCode,
          levelNum,
          trialNum,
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
        const savedRec = saveDataUrlToDriveFolder(val, recFileName);
        if (savedRec) {
          savedRecordings.push(savedRec);
          recSh.appendRow([
            submittedDate,
            submittedTime,
            shortCode,
            studentName,
            gameCode,
            levelNum,
            String(k || "Q1").toUpperCase(),
            "AU",
            savedRec.fileName,
            savedRec.viewUrl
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
        audioMeta
      );
      if (savedAudio) savedRecordings.push(savedAudio);
    }

    return jsonResponse({
      ok: true,
      duplicateToday: isDuplicateToday,
      screenshot: savedScreenshot,
      recordingsCount: savedRecordings.length,
      message: isDuplicateToday
        ? `L${levelNum}-T${trialNum} (${dayLabel}) for ${gameCode} already logged today; screenshot recorded.`
        : `Saved ${gameCode} L${levelNum}-T${trialNum} (${score}/${maxScore}) for ${shortCode}.`
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
