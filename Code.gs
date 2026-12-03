const SHEET_ID = "1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g";
const TAB_USER_DATA = "UserData";
const TAB_GAME_DATA = "GameData";
const TAB_RECORDINGS = "RecordingsLinks";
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
        minLevelsPerGame: MIN_LEVELS_PER_GAME,
        trialsPerLevel: TRIALS_PER_LEVEL
      });
    }

    const filterShortCode = String(p.shortCode || p.code || p.studentId || "")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const filterGameCode = String(p.gameCode || "").trim().toUpperCase();

    const ss = SpreadsheetApp.openById(SHEET_ID);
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
      "DataUrl"
    ]);

    const now = new Date();
    const submittedDate = String(data.submittedDate || getTodayDDMMMYY(now)).trim().toUpperCase();
    const submittedTime = String(data.submittedTime || getNowTimeHHMMSS(now)).trim();

    const shortCode = String(data.shortCode || data.code || data.studentId || "5B15")
      .trim()
      .toUpperCase()
      .slice(0, 4);
    const studentName = String(data.studentName || data.name || "Student").trim();
    const gameCode = String(data.gameCode || "M529").trim().toUpperCase();
    const dbStuId = String(data.dbStuId || data.longStuId || "").trim();
    const school = String(data.school || data.institution || "PUPS Anjalam Melur").trim();
    const whatsapp = String(data.whatsapp || "").trim();

    // Handle student registration from index.html Step 2 modal
    if (String(data.action || "") === "registerStudent") {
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

    // Handle Game Level Trial Submission (supports Levels 1..8+ and Trials 1..3)
    const levelNum = parseLevelNumber(data.level || data.levelNumber, data.levelTag);
    const trialNum = parseTrialNumber(data.trial || data.trialNumber, data.dayLabel);
    const activityCode = String(data.activityCode || data.levelCode || `${levelNum}.1`).trim();
    const medium = String(data.medium || "EN").trim();
    const levelTag = String(data.levelTag || `Level${levelNum}-${gameCode}-${activityCode}`).trim();
    const dayLabel = String(data.dayLabel || `Day${trialNum}`).trim();
    const score = Number(data.score || 0);
    const maxScore = Number(data.maxScore || 0);
    const elapsedSeconds = Number(data.elapsedSeconds || data.durationSec || 0);
    const usedTime = String(
      data.usedTime ||
        `${String(Math.floor(elapsedSeconds / 3600)).padStart(2, "0")}:${String(
          Math.floor((elapsedSeconds % 3600) / 60)
        ).padStart(2, "0")}:${String(elapsedSeconds % 60).padStart(2, "0")}`
    ).trim();

    // Daily duplicate check per ShortCode + GameCode + Level + Trial/Day + Date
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
        return jsonResponse({
          ok: true,
          duplicateToday: true,
          message: `L${levelNum}-T${trialNum} (${dayLabel}) for ${gameCode} is already submitted on ${submittedDate}. Retry tomorrow.`
        });
      }
    }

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

    if (data.recordings && typeof data.recordings === "object") {
      Object.keys(data.recordings).forEach(function (k) {
        recSh.appendRow([
          submittedDate,
          submittedTime,
          shortCode,
          studentName,
          gameCode,
          levelNum,
          k,
          String(data.recordings[k] || "")
        ]);
      });
    }

    return jsonResponse({
      ok: true,
      duplicateToday: false,
      message: `Saved ${gameCode} L${levelNum}-T${trialNum} (${score}/${maxScore}) for ${shortCode}.`
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err)
    });
  }
}
