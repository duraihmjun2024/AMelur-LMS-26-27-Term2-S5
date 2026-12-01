/** levels-data.js — Complete Data & Runtime State for 26-27_T2_S5_E529.html (English Term-2: 6.1 to 6.8)
 * Target Sheet ID: 1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g
 * English-only E529 (no Tamil options/versions)
 */

const GAS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbw6iS9lgvP4Cr3viV7AaFVNMYHr4EOBFCLyYeJ2BA2f4GP5B7oGiBQ5WinA8IklLfYo/exec";
const TARGET_SHEET_ID = "1NS4mHUb_pouzET4ugHOEjC-gI1L8WtcEyh9RwuuZ04g";
const AUDIO_DRIVE_FOLDER_ID = "1hr9EXGweLgDhYTyDwP-MyHJcc6-Ua2Fp";

const TOTAL_LEVELS = 8;
const TRIALS_PER_LEVEL = 3;
const GAME_SHORT_CODE = "E529";
const GAME_DISPLAY_CODE = "T2_NovW3_E529";
const SKIP_LEVEL_PASSWORD = "DURAI";

const urlParams = new URLSearchParams(window.location.search);
const studentShortCode = (urlParams.get("shortCode") || urlParams.get("studentId") || localStorage.getItem("amelur_t2_active_short_code") || "5B15").trim().toUpperCase().slice(0, 4);
const dbStuId = urlParams.get("dbStuId") || studentShortCode;
const studentName = urlParams.get("name") || "Student";
const schoolName = urlParams.get("school") || "PUPS Anjalam Melur";
const sessionId = urlParams.get("sessionId") || ("SES-" + Date.now());

let currentMedium = "EN";
let currentLevel = parseInt(urlParams.get("level"), 10) || 1;
if (currentLevel < 1 || currentLevel > TOTAL_LEVELS) currentLevel = 1;
let currentTrial = parseInt(urlParams.get("trialId"), 10) || 1;
if (currentTrial < 1 || currentTrial > TRIALS_PER_LEVEL) currentTrial = 1;

let currentSetIndex = currentTrial - 1;
let totalScore = 0;
let elapsedSeconds = 0;
let timerInterval = null;

let levelCompleted = [false, false, false, false, false, false, false, false];
let trialScores = Array.from({ length: TOTAL_LEVELS }, () => [null, null, null]);
let trialUsedSeconds = Array.from({ length: TOTAL_LEVELS }, () => [0, 0, 0]);
let trialHistoryMap = {};

let selectedWordId = null;
let currentPlacements = {};
let level2Answers = {};
let level3Answers = {};
let level4Answers = {};
let level5Links = {};
let level5SelLeft = null;
let level6Answers = {};
let level7Answers = {};
let level8Answers = {};

const MONTHS_SHORT = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

function formatDateDDMMMYY(dInput) {
  if (typeof dInput === "string") {
    const clean = dInput.replace(/^'/, "").trim();
    if (/^\d{2}[A-Z]{3}\d{2}$/i.test(clean)) return clean.toUpperCase();
  }
  const d = (dInput instanceof Date && !isNaN(dInput.getTime())) ? dInput : new Date(dInput || Date.now());
  if (isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mmm = MONTHS_SHORT[d.getMonth()] || "JAN";
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}${mmm}${yy}`;
}

function formatTimeHHMMSS(raw) {
  if (!raw) return "";
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    return `${String(raw.getHours()).padStart(2, "0")}:${String(raw.getMinutes()).padStart(2, "0")}:${String(raw.getSeconds()).padStart(2, "0")}`;
  }
  const s = String(raw).replace(/^'/, "").trim();
  const m = s.match(/(\d{1,2}):(\d{2}):(\d{2})/);
  return m ? `${m[1].padStart(2, "0")}:${m[2]}:${m[3]}` : s;
}

function formatUsedTimeHHMMSS(sec) {
  const s = Math.max(0, parseInt(sec, 10) || 0);
  const hh = String(Math.floor(s / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

/* =====================================================================
   LEVEL METADATA & ENGLISH UI DICTIONARY (6.1 to 6.8)
   ===================================================================== */
const LEVEL_META = [
  { code: "6.1", headerClass: "textbook-header-l1", titleKey: "title1", howKey: "how1", badgeText: "Std-5 English • Term-2 (6.1)" },
  { code: "6.2", headerClass: "textbook-header-l2", titleKey: "title2", howKey: "how2", badgeText: "Std-5 English • Term-2 (6.2)" },
  { code: "6.3", headerClass: "textbook-header-l3", titleKey: "title3", howKey: "how3", badgeText: "Std-5 English • Term-2 (6.3)" },
  { code: "6.4", headerClass: "textbook-header-l4", titleKey: "title4", howKey: "how4", badgeText: "Std-5 English • Term-2 (6.4)" },
  { code: "6.5", headerClass: "textbook-header-l5", titleKey: "title5", howKey: "how5", badgeText: "Std-5 English • Term-2 (6.5)" },
  { code: "6.6", headerClass: "textbook-header-l6", titleKey: "title6", howKey: "how6", badgeText: "Std-5 English • Term-2 (6.6)" },
  { code: "6.7", headerClass: "textbook-header-l7", titleKey: "title7", howKey: "how7", badgeText: "Std-5 English • Term-2 (6.7)" },
  { code: "6.8", headerClass: "textbook-header-l8", titleKey: "title8", howKey: "how8", badgeText: "Std-5 English • Term-2 (6.8)" }
];

const UI_TEXT = {
  EN: {
    title1: "Read the passage and fill in the blanks.",
    how1: (t) => `How to Play (Trial ${t}/3): Priya's visit to a car festival — drag or tap a word card into each blank and score 100% to auto-advance.`,
    title2: "Complete the blanks with the correct word.",
    how2: (t) => `How to Play (Trial ${t}/3): Choose the correct word from the dropdown for every sentence.`,
    title3: "Read the passage and answer the following.",
    how3: (t) => `How to Play (Trial ${t}/3): Read about Usha's race and choose the right answer for each question.`,
    title4: "Choose the correct compound word.",
    how4: (t) => `How to Play (Trial ${t}/3): Select the meaningful compound word for each clue.`,
    title5: "Match the words with their meanings.",
    how5: (t) => `How to Play (Trial ${t}/3): Tap a word on the left, then tap its meaning on the right.`,
    title6: "Fill in the blanks with suitable prepositions.",
    how6: (t) => `How to Play (Trial ${t}/3): Choose the correct preposition for each sentence.`,
    title7: "Identify the correct rhyming word.",
    how7: (t) => `How to Play (Trial ${t}/3): Pick the word that rhymes with the given word.`,
    title8: "Read and choose the correct answer.",
    how8: (t) => `How to Play (Trial ${t}/3): Tap the best option for each question to finish Level 6.8.`,
    trialPassed: (lvl, trl) => `Great job! Level ${lvl} Trial ${trl} passed with 100%! Advancing...`,
    need100: (sc, mx) => `You scored ${sc}/${mx}. 100% is required to advance. Fix the red items and check again!`
  }
};

function getUiText() {
  currentMedium = "EN";
  return UI_TEXT.EN;
}

/* =====================================================================
   LEVEL 6.1 TO 6.8 DATA SETS (3 SETS EACH FOR 3 TRIALS)
   ===================================================================== */
const LEVEL1_SETS = [
  {
    title: "This is the travel diary of Priya's visit to a car festival.",
    fullReadText: "This is the travel diary of Priya's visit to a car festival. I saw a large crowd of people on the street. An archer held a bow and an arrow in his hands. A man was selling oil in a shop. He poured it into the gourd. The gourd is pear shaped and strong. I saw an old man. He held a walking stick in his hands.",
    wordBank: [
      { id: "w1", text: "gourd", isDistractor: false },
      { id: "w2", text: "crowd", isDistractor: false },
      { id: "w3", text: "oil", isDistractor: false },
      { id: "w4", text: "a bow and an arrow", isDistractor: false },
      { id: "w5", text: "walking stick", isDistractor: false }
    ],
    sentences: [
      { id: "s1", pre: "I saw a large", ans: "crowd", clue: "crowd", post: "of people on the street." },
      { id: "s2", pre: "An archer held", ans: "a bow and an arrow", clue: "bow", post: "in his hands." },
      { id: "s3", pre: "A man was selling", ans: "oil", clue: "oil", post: "in a shop. He poured it" },
      { id: "s4", pre: "into the", ans: "gourd", clue: "gourd", post: ". The gourd is pear shaped and strong." },
      { id: "s5", pre: "I saw an old man. He held a", ans: "walking stick", clue: "stick", post: "in his hands." }
    ]
  },
  {
    title: "Priya's Car Festival Diary — Trial 2",
    fullReadText: "Priya wrote more about the car festival. She noticed a large crowd near the temple car. The skilled archer held a bow and an arrow carefully. A shopkeeper sold fresh oil. He poured oil into the gourd. An old man walked with a walking stick.",
    wordBank: [
      { id: "w1", text: "crowd", isDistractor: false },
      { id: "w2", text: "a bow and an arrow", isDistractor: false },
      { id: "w3", text: "oil", isDistractor: false },
      { id: "w4", text: "gourd", isDistractor: false },
      { id: "w5", text: "walking stick", isDistractor: false }
    ],
    sentences: [
      { id: "s1", pre: "There was a large", ans: "crowd", clue: "crowd", post: "near the temple car." },
      { id: "s2", pre: "The skilled archer held", ans: "a bow and an arrow", clue: "bow", post: "ready for the show." },
      { id: "s3", pre: "The vendor was selling", ans: "oil", clue: "oil", post: "at the festival stall." },
      { id: "s4", pre: "He poured oil into the", ans: "gourd", clue: "gourd", post: "which was pear shaped and strong." },
      { id: "s5", pre: "The old man used a", ans: "walking stick", clue: "stick", post: "to walk along the street." }
    ]
  },
  {
    title: "Priya's Car Festival Diary — Trial 3",
    fullReadText: "At the car festival, Priya saw a large crowd. An archer held a bow and an arrow. A man sold oil and poured it into the gourd. An old man held a walking stick.",
    wordBank: [
      { id: "w1", text: "walking stick", isDistractor: false },
      { id: "w2", text: "gourd", isDistractor: false },
      { id: "w3", text: "oil", isDistractor: false },
      { id: "w4", text: "a bow and an arrow", isDistractor: false },
      { id: "w5", text: "crowd", isDistractor: false }
    ],
    sentences: [
      { id: "s1", pre: "Priya saw a large", ans: "crowd", clue: "crowd", post: "gathered for the car festival." },
      { id: "s2", pre: "An archer held", ans: "a bow and an arrow", clue: "bow", post: "in his hands." },
      { id: "s3", pre: "A man sold", ans: "oil", clue: "oil", post: "and poured it carefully." },
      { id: "s4", pre: "He poured it into the", ans: "gourd", clue: "gourd", post: "that looked pear shaped and strong." },
      { id: "s5", pre: "An old man held a", ans: "walking stick", clue: "stick", post: "in his hands." }
    ]
  }
];

const LEVEL2_SETS = [
  [
    { id: "w2_1", pre: "1. Kamal is a skilled", opts: ["baker", "archer"], post: ". He shoots the arrow on the target correctly.", ans: "archer" },
    { id: "w2_2", pre: "2. There is a big", opts: ["crowd", "child"], post: "of people in the market. They have come to buy vegetables and fruits.", ans: "crowd" },
    { id: "w2_3", pre: "3. Varun is a sportsman. He spends a lot of his time to", opts: ["shop", "practise"], post: "sports.", ans: "practise" },
    { id: "w2_4", pre: "4. The parents", opts: ["cheered", "cried"], post: "their son during the game.", ans: "cheered" },
    { id: "w2_5", pre: "5. The little bird lives in a", opts: ["pit", "hole"], post: "in the tree.", ans: "hole" }
  ],
  [
    { id: "w2_1", pre: "1. The", opts: ["archer", "baker"], post: "aimed the arrow at the target.", ans: "archer" },
    { id: "w2_2", pre: "2. A big", opts: ["child", "crowd"], post: "gathered to watch the race.", ans: "crowd" },
    { id: "w2_3", pre: "3. Usha runs every day to", opts: ["practise", "shop"], post: "for the race.", ans: "practise" },
    { id: "w2_4", pre: "4. Everyone", opts: ["cried", "cheered"], post: "when she came first.", ans: "cheered" },
    { id: "w2_5", pre: "5. A squirrel hid nuts inside a", opts: ["hole", "pit"], post: "in the tree trunk.", ans: "hole" }
  ],
  [
    { id: "w2_1", pre: "1. Kamal is a skilled", opts: ["archer", "baker"], post: "who hits the target.", ans: "archer" },
    { id: "w2_2", pre: "2. There is a big", opts: ["crowd", "child"], post: "of people in the market.", ans: "crowd" },
    { id: "w2_3", pre: "3. He spends time to", opts: ["practise", "shop"], post: "sports every day.", ans: "practise" },
    { id: "w2_4", pre: "4. The parents", opts: ["cheered", "cried"], post: "loudly during the game.", ans: "cheered" },
    { id: "w2_5", pre: "5. The bird lives in a", opts: ["hole", "pit"], post: "in the tree.", ans: "hole" }
  ]
];

const LEVEL3_SETS = [
  [
    {
      id: "u3_1",
      passage: "Usha wants to be an athlete. She practises running every day. She runs nearly 10 kilometres in a day. She participates in a race. She comes first and wins the gold medal in the race.",
      q: "1. What does Usha want to become?",
      opts: ["doctor", "teacher", "sportswoman", "singer"],
      ans: "sportswoman"
    },
    {
      id: "u3_2",
      passage: "Usha wants to be an athlete. She practises running every day. She runs nearly 10 kilometres in a day. She participates in a race. She comes first and wins the gold medal in the race.",
      q: "2. Which statement is NOT correct about Usha?",
      opts: [
        "Usha participates in the race.",
        "Usha runs 3 kilometres in a day.",
        "Usha comes first.",
        "Usha wins the race."
      ],
      ans: "Usha runs 3 kilometres in a day."
    },
    {
      id: "u3_3",
      passage: "Correct the sentence: 'Usha wins the silver medal in the race.'",
      q: "3. Rewrite the sentence correctly:",
      opts: [
        "Usha wins the gold medal in the race.",
        "Usha wins the silver medal in the race.",
        "Usha loses the bronze medal in the race."
      ],
      ans: "Usha wins the gold medal in the race."
    },
    {
      id: "u3_4",
      passage: "She practises running every day. She participates in a race. She comes first and wins the gold medal in the race.",
      q: "4. How does Usha win the gold medal?",
      opts: [
        "By practising running every day and coming first in the race",
        "By singing a song on stage",
        "By painting a picture"
      ],
      ans: "By practising running every day and coming first in the race"
    },
    {
      id: "u3_5",
      passage: "Usha wants to be an athlete.",
      q: "5. Who is an athlete?",
      opts: [
        "a person who treats the sick people",
        "a person who is very good at sports",
        "a person who protects the country",
        "a person who teaches the student"
      ],
      ans: "a person who is very good at sports"
    }
  ],
  [
    {
      id: "u3_1",
      passage: "Usha wants to be an athlete. She practises running every day. She runs nearly 10 kilometres in a day.",
      q: "1. What does Usha want to become?",
      opts: ["doctor", "sportswoman", "teacher", "singer"],
      ans: "sportswoman"
    },
    {
      id: "u3_2",
      passage: "She runs nearly 10 kilometres in a day. She participates in a race. She comes first.",
      q: "2. Which statement is NOT correct?",
      opts: [
        "Usha runs 3 kilometres in a day.",
        "Usha participates in the race.",
        "Usha comes first.",
        "Usha wins the race."
      ],
      ans: "Usha runs 3 kilometres in a day."
    },
    {
      id: "u3_3",
      passage: "Correct 'Usha wins the silver medal in the race.'",
      q: "3. Correct sentence:",
      opts: [
        "Usha wins the gold medal in the race.",
        "Usha wins the silver medal in the race."
      ],
      ans: "Usha wins the gold medal in the race."
    },
    {
      id: "u3_4",
      passage: "She practises running every day and comes first in the race.",
      q: "4. How does Usha win the gold medal?",
      opts: [
        "By practising running every day and coming first in the race",
        "By sleeping all day"
      ],
      ans: "By practising running every day and coming first in the race"
    },
    {
      id: "u3_5",
      passage: "An athlete is very good at sports.",
      q: "5. Who is an athlete?",
      opts: [
        "a person who is very good at sports",
        "a person who treats the sick people",
        "a person who teaches the student"
      ],
      ans: "a person who is very good at sports"
    }
  ],
  [
    {
      id: "u3_1",
      passage: "Usha wants to be an athlete.",
      q: "1. Usha wants to become a:",
      opts: ["singer", "teacher", "sportswoman", "doctor"],
      ans: "sportswoman"
    },
    {
      id: "u3_2",
      passage: "Usha runs nearly 10 kilometres in a day.",
      q: "2. Which statement is NOT true?",
      opts: [
        "Usha comes first.",
        "Usha runs 3 kilometres in a day.",
        "Usha wins the race."
      ],
      ans: "Usha runs 3 kilometres in a day."
    },
    {
      id: "u3_3",
      passage: "Usha wins the gold medal in the race.",
      q: "3. Correct statement:",
      opts: [
        "Usha wins the gold medal in the race.",
        "Usha wins the silver medal in the race."
      ],
      ans: "Usha wins the gold medal in the race."
    },
    {
      id: "u3_4",
      passage: "She practises running every day and wins the gold medal.",
      q: "4. How does Usha win the gold medal?",
      opts: [
        "By practising running every day and coming first in the race",
        "By riding a bicycle"
      ],
      ans: "By practising running every day and coming first in the race"
    },
    {
      id: "u3_5",
      passage: "Who is an athlete?",
      q: "5. An athlete is:",
      opts: [
        "a person who protects the country",
        "a person who is very good at sports",
        "a person who treats the sick people"
      ],
      ans: "a person who is very good at sports"
    }
  ]
];

const LEVEL4_SETS = [
  [
    { id: "cw1", clue: "rain + bow =", opts: ["rainbow", "raincoat", "raindrop"], ans: "rainbow" },
    { id: "cw2", clue: "sun + flower =", opts: ["sunlight", "sunflower", "sunset"], ans: "sunflower" },
    { id: "cw3", clue: "foot + ball =", opts: ["football", "footpath", "footprint"], ans: "football" },
    { id: "cw4", clue: "butter + fly =", opts: ["buttermilk", "butterfly", "buttercup"], ans: "butterfly" }
  ],
  [
    { id: "cw1", clue: "book + shelf =", opts: ["bookmark", "bookshelf", "bookshop"], ans: "bookshelf" },
    { id: "cw2", clue: "star + fish =", opts: ["starlight", "starfish", "stardust"], ans: "starfish" },
    { id: "cw3", clue: "honey + bee =", opts: ["honeycomb", "honeybee", "honeymoon"], ans: "honeybee" },
    { id: "cw4", clue: "class + room =", opts: ["classmate", "classroom", "classwork"], ans: "classroom" }
  ],
  [
    { id: "cw1", clue: "moon + light =", opts: ["moonlight", "moonwalk", "moonbeam"], ans: "moonlight" },
    { id: "cw2", clue: "water + melon =", opts: ["waterfall", "watermelon", "waterproof"], ans: "watermelon" },
    { id: "cw3", clue: "black + board =", opts: ["blackboard", "blackberry", "blackbird"], ans: "blackboard" },
    { id: "cw4", clue: "tooth + brush =", opts: ["toothpaste", "toothbrush", "toothache"], ans: "toothbrush" }
  ]
];

const LEVEL5_SETS = [
  [
    { id: "m1", left: "Courage", right: "Bravery", key: "k1" },
    { id: "m2", left: "Harvest", right: "Gathering crops", key: "k2" },
    { id: "m3", left: "Voyage", right: "Long sea journey", key: "k3" },
    { id: "m4", left: "Ancient", right: "Very old", key: "k4" }
  ],
  [
    { id: "m1", left: "Generous", right: "Kind and giving", key: "k1" },
    { id: "m2", left: "Whisper", right: "Speak very softly", key: "k2" },
    { id: "m3", left: "Glimmer", right: "Shine faintly", key: "k3" },
    { id: "m4", left: "Triumph", right: "Great victory", key: "k4" }
  ],
  [
    { id: "m1", left: "Curious", right: "Eager to know", key: "k1" },
    { id: "m2", left: "Shelter", right: "Safe place to stay", key: "k2" },
    { id: "m3", left: "Swift", right: "Moving very fast", key: "k3" },
    { id: "m4", left: "Gratitude", right: "Thankfulness", key: "k4" }
  ]
];

const LEVEL6_SETS = [
  [
    { id: "p1", pre: "The cat is sleeping", opts: ["under", "over", "into"], post: "the wooden table.", ans: "under" },
    { id: "p2", pre: "The books are kept", opts: ["on", "under", "between"], post: "the desk.", ans: "on" },
    { id: "p3", pre: "Fish live", opts: ["in", "on", "above"], post: "water.", ans: "in" },
    { id: "p4", pre: "The bird flew", opts: ["over", "under", "inside"], post: "the tall tree.", ans: "over" }
  ],
  [
    { id: "p1", pre: "Ravi sat", opts: ["beside", "under", "into"], post: "his best friend.", ans: "beside" },
    { id: "p2", pre: "The pencils are", opts: ["in", "over", "above"], post: "the pencil box.", ans: "in" },
    { id: "p3", pre: "A clock hangs", opts: ["on", "under", "into"], post: "the classroom wall.", ans: "on" },
    { id: "p4", pre: "The ball rolled", opts: ["under", "above", "over"], post: "the chair.", ans: "under" }
  ],
  [
    { id: "p1", pre: "The bridge is built", opts: ["across", "under", "into"], post: "the river.", ans: "across" },
    { id: "p2", pre: "Apples are", opts: ["in", "on", "over"], post: "the basket.", ans: "in" },
    { id: "p3", pre: "The lamp is", opts: ["on", "under", "into"], post: "the study table.", ans: "on" },
    { id: "p4", pre: "The dog hid", opts: ["behind", "over", "above"], post: "the door.", ans: "behind" }
  ]
];

const LEVEL7_SETS = [
  [
    { id: "r1", word: "Light", opts: ["Bright", "Late", "Look"], ans: "Bright" },
    { id: "r2", word: "Tree", opts: ["Free", "Try", "True"], ans: "Free" },
    { id: "r3", word: "Rain", opts: ["Train", "Run", "Ring"], ans: "Train" },
    { id: "r4", word: "Song", opts: ["Long", "Sing", "Sun"], ans: "Long" }
  ],
  [
    { id: "r1", word: "Gold", opts: ["Bold", "Good", "Glad"], ans: "Bold" },
    { id: "r2", word: "Star", opts: ["Far", "Stay", "Stir"], ans: "Far" },
    { id: "r3", word: "Play", opts: ["Day", "Plan", "Plow"], ans: "Day" },
    { id: "r4", word: "Moon", opts: ["Soon", "Man", "Main"], ans: "Soon" }
  ],
  [
    { id: "r1", word: "Blue", opts: ["True", "Blow", "Black"], ans: "True" },
    { id: "r2", word: "Hill", opts: ["Still", "Hall", "Hold"], ans: "Still" },
    { id: "r3", word: "Sweet", opts: ["Meet", "Sweat", "Seat"], ans: "Meet" },
    { id: "r4", word: "Kind", opts: ["Find", "King", "Kid"], ans: "Find" }
  ]
];

const LEVEL8_SETS = [
  [
    { id: "q1", q: "1) Which word is a compound word?", opts: ["sunflower", "quickly", "happy", "under"], ansIdx: 0 },
    { id: "q2", q: "2) Choose the correct word: Kamal is a skilled ________.", opts: ["baker", "archer", "rider", "driver"], ansIdx: 1 },
    { id: "q3", q: "3) They ________ playing chess yesterday.", opts: ["was", "is", "were", "am"], ansIdx: 2 },
    { id: "q4", q: "4) Which word rhymes with 'Bright'?", opts: ["Bring", "Boat", "Bread", "Night"], ansIdx: 3 }
  ],
  [
    { id: "q1", q: "1) Usha wants to become a ________.", opts: ["sportswoman", "singer", "doctor", "teacher"], ansIdx: 0 },
    { id: "q2", q: "2) Which word means 'Very old'?", opts: ["Modern", "Ancient", "Swift", "Curious"], ansIdx: 1 },
    { id: "q3", q: "3) The cat is hiding ________ the bed.", opts: ["over", "into", "under", "above"], ansIdx: 2 },
    { id: "q4", q: "4) rain + bow = ________", opts: ["raindrop", "raincoat", "rainfall", "rainbow"], ansIdx: 3 }
  ],
  [
    { id: "q1", q: "1) Usha wins the ________ medal in the race.", opts: ["gold", "silver", "bronze", "copper"], ansIdx: 0 },
    { id: "q2", q: "2) We ________ watching a drama on stage.", opts: ["was", "were", "is", "has"], ansIdx: 1 },
    { id: "q3", q: "3) Which word rhymes with 'Train'?", opts: ["Tree", "Try", "Rain", "Trim"], ansIdx: 2 },
    { id: "q4", q: "4) book + shelf = ________", opts: ["bookmark", "bookshop", "booklet", "bookshelf"], ansIdx: 3 }
  ]
];

/* =====================================================================
   ZOOM, FULLSCREEN, AUDIO (TTS, STT, DRIVE RECORD) & TONE CUES
   ===================================================================== */
let gameZoomLevel = 1.0;

function adjustGameZoom(delta) {
  gameZoomLevel = Math.max(0.7, Math.min(1.4, Number((gameZoomLevel + delta).toFixed(2))));
  const stage = document.getElementById("gameZoomStage");
  const lbl = document.getElementById("zoomLevelLabel");
  if (stage) {
    stage.style.transform = gameZoomLevel === 1 ? "" : `scale(${gameZoomLevel})`;
    stage.style.width = gameZoomLevel > 1 ? `${(100 / gameZoomLevel).toFixed(2)}%` : "100%";
  }
  if (lbl) lbl.textContent = `${Math.round(gameZoomLevel * 100)}%`;
}

function resetGameZoom() {
  gameZoomLevel = 1.0;
  adjustGameZoom(0);
}

function toggleGameFullscreen() {
  const root = document.getElementById("fullGameCaptureRoot") || document.documentElement;
  if (!document.fullscreenElement && !document.webkitFullscreenElement) {
    const req = root.requestFullscreen || root.webkitRequestFullscreen || document.documentElement.requestFullscreen;
    if (req) req.call(root).catch(() => {});
  } else {
    const exit = document.exitFullscreen || document.webkitExitFullscreen;
    if (exit) exit.call(root).catch(() => {});
  }
}

function setMedium(lang) {
  currentMedium = "EN";
  if (typeof renderCurrentLevel === "function") renderCurrentLevel();
}

function playToneCue(kind) {
  try {
    if (typeof Tone === "undefined") return;
    const synth = new Tone.Synth().toDestination();
    if (kind === "ok") {
      synth.triggerAttackRelease("C5", "16n");
      setTimeout(() => synth.triggerAttackRelease("E5", "16n"), 90);
      setTimeout(() => synth.triggerAttackRelease("G5", "8n"), 180);
    } else if (kind === "pick") {
      synth.triggerAttackRelease("A4", "32n");
    } else {
      synth.triggerAttackRelease("E3", "8n");
    }
  } catch (e) {}
}

function speakText(text, key) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-IN";
  u.rate = 0.92;
  window.speechSynthesis.speak(u);
  const st = document.getElementById(`voice-status-${key}`);
  if (st) st.textContent = "Playing audio...";
  u.onend = () => { if (st) st.textContent = "Ready"; };
}

let activeStt = null;
function startSpeechToText(key, expectedText) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  const st = document.getElementById(`voice-status-${key}`);
  const btn = document.getElementById(`stt-btn-${key}`);
  if (!SpeechRec) {
    if (st) st.textContent = "STT not supported";
    return;
  }
  if (activeStt) {
    try { activeStt.stop(); } catch (e) {}
  }
  const rec = new SpeechRec();
  rec.lang = "en-IN";
  if (btn) btn.classList.add("listening");
  if (st) st.textContent = "Listening...";
  rec.onresult = (e) => {
    const said = e.results[0][0].transcript || "";
    if (st) st.textContent = `Heard: "${said}"`;
  };
  rec.onerror = () => { if (st) st.textContent = "Try again"; };
  rec.onend = () => { if (btn) btn.classList.remove("listening"); };
  activeStt = rec;
  rec.start();
}

let activeRec = null;
let activeRecKey = null;
let activeRecChunks = [];
const savedRecordingsMap = {};

async function toggleDriveRecord(key, labelText) {
  const st = document.getElementById(`voice-status-${key}`);
  const btn = document.getElementById(`rec-btn-${key}`);
  if (activeRec && activeRec.state === "recording") {
    const same = activeRecKey === key;
    activeRec.stop();
    if (same) return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    if (st) st.textContent = "Mic unavailable";
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    activeRecChunks = [];
    activeRecKey = key;
    activeRec = new MediaRecorder(stream);
    activeRec.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) activeRecChunks.push(ev.data); };
    activeRec.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(activeRecChunks, { type: activeRec.mimeType || "audio/webm" });
      if (btn) { btn.classList.remove("recording"); btn.classList.add("saved"); btn.textContent = "● Saved"; }
      const fileName = `${studentShortCode}_${GAME_SHORT_CODE}_L${currentLevel}_T${currentTrial}_${key}_${Date.now()}.webm`;
      if (st) st.textContent = `Uploading ${fileName}...`;
      const reader = new FileReader();
      reader.onloadend = () => {
        const b64 = String(reader.result || "").split(",")[1] || "";
        savedRecordingsMap[key] = { fileName, labelText };
        fetch(GAS_WEBAPP_URL, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({
            action: "saveVoiceRecording",
            folderId: AUDIO_DRIVE_FOLDER_ID,
            sheetId: TARGET_SHEET_ID,
            shortCode: studentShortCode,
            dbStuId: dbStuId,
            studentName: studentName,
            gameCode: GAME_SHORT_CODE,
            level: currentLevel,
            trial: currentTrial,
            itemKey: key,
            promptText: labelText,
            fileName: fileName,
            mimeType: blob.type || "audio/webm",
            audioBase64: b64
          })
        }).then(() => { if (st) st.textContent = `Saved: ${fileName}`; })
          .catch(() => { if (st) st.textContent = "Saved locally"; });
      };
      reader.readAsDataURL(blob);
    };
    activeRec.start();
    if (btn) { btn.classList.add("recording"); btn.textContent = "■ Stop"; }
    if (st) st.textContent = "Recording... tap Stop";
  } catch (err) {
    if (st) st.textContent = "Mic permission denied";
  }
}

/* =====================================================================
   PRE-GAME TRIAL STATUS MODAL & BACKEND SYNC
   ===================================================================== */
function getTrialKeys24() {
  const arr = [];
  for (let l = 1; l <= TOTAL_LEVELS; l++) {
    for (let t = 1; t <= TRIALS_PER_LEVEL; t++) {
      arr.push(`L${l}-T${t}`);
    }
  }
  arr.push("upto L8-T3");
  return arr;
}

function renderPreGameTrialStatusModal() {
  const scEl = document.getElementById("preModalShortCode");
  const gcEl = document.getElementById("preModalGameCode");
  const badgeEl = document.getElementById("studentInfoBadge");
  if (scEl) scEl.textContent = studentShortCode;
  if (gcEl) gcEl.textContent = GAME_DISPLAY_CODE;
  if (badgeEl) badgeEl.textContent = `${studentShortCode} • ${studentName}`;

  const head = document.getElementById("preGameStatusModalHead");
  const body = document.getElementById("preGameStatusModalBody");
  if (!head || !body) return;

  const keys = getTrialKeys24();
  head.innerHTML = `<tr><th class="text-left">Level-Trial</th>${keys.map(k => `<th>${k}</th>`).join("")}</tr>`;

  const rows = [
    { label: "Score", field: "scoreText" },
    { label: "Date(DDMMMYY)", field: "dateStr" },
    { label: "Time(HH:MM:SS)", field: "timeStr" },
    { label: "UsedTime(hh:mm:ss)", field: "usedTimeStr" }
  ];

  body.innerHTML = rows.map(r => {
    const cells = keys.map(k => {
      if (k === "upto L8-T3") {
        let lastVal = "";
        for (let l = 8; l >= 1 && !lastVal; l--) {
          for (let t = 3; t >= 1 && !lastVal; t--) {
            const rec = trialHistoryMap[`L${l}-T${t}`];
            if (rec && rec[r.field]) lastVal = rec[r.field];
          }
        }
        return `<td class="font-mono font-bold text-indigo-700">${lastVal}</td>`;
      }
      const rec = trialHistoryMap[k];
      const val = rec && rec[r.field] ? rec[r.field] : "";
      return `<td class="font-mono text-emerald-700">${val}</td>`;
    }).join("");
    return `<tr><td class="pre-trial-label-col">${r.label}</td>${cells}</tr>`;
  }).join("");
}

function openPreGameTrialStatus() {
  renderPreGameTrialStatusModal();
  const m = document.getElementById("preGameTrialStatusModal");
  if (m) { m.classList.remove("hidden"); m.classList.add("flex"); }
}

function dismissPreGameTrialStatus() {
  const m = document.getElementById("preGameTrialStatusModal");
  if (m) { m.classList.add("hidden"); m.classList.remove("flex"); }
  toggleGameFullscreen();
  if (typeof startTimer === "function" && timerInterval === null) startTimer();
}

async function fetchTrialHistoryFromGAS() {
  try {
    const res = await fetch(`${GAS_WEBAPP_URL}?action=getTrialHistory&shortCode=${encodeURIComponent(studentShortCode)}&gameCode=${encodeURIComponent(GAME_SHORT_CODE)}`, { cache: "no-store" });
    const data = await res.json();
    const stuHist = (data && data.trialHistoryByStudent && data.trialHistoryByStudent[studentShortCode]) || {};
    Object.keys(stuHist).forEach(k => {
      const list = stuHist[k];
      if (Array.isArray(list) && list.length > 0) {
        const last = list[list.length - 1];
        trialHistoryMap[k] = {
          submitted: true,
          scoreText: "100%",
          dateStr: last.date || "",
          timeStr: last.time || "",
          usedTimeStr: last.usedTime || ""
        };
      }
    });
    renderPreGameTrialStatusModal();
  } catch (e) {}
}

function syncTrialResultToGAS(score, maxScore, deltaUsed) {
  const now = new Date();
  const payload = {
    action: "saveGameRecord",
    folderId: AUDIO_DRIVE_FOLDER_ID,
    sheetId: TARGET_SHEET_ID,
    gameCode: GAME_SHORT_CODE,
    activityCode: `6.${currentLevel}`,
    medium: "EN",
    levelTag: `Level${currentLevel}-${GAME_SHORT_CODE}-6.${currentLevel}`,
    level: currentLevel,
    trial: currentTrial,
    score: score,
    maxScore: maxScore,
    elapsedSeconds: deltaUsed,
    usedTime: formatUsedTimeHHMMSS(deltaUsed),
    submittedDate: formatDateDDMMMYY(now),
    submittedTime: formatTimeHHMMSS(now),
    shortCode: studentShortCode,
    dbStuId: dbStuId,
    studentName: studentName,
    school: schoolName,
    sessionId: sessionId,
    recordedAudioClips: savedRecordingsMap
  };

  fetch(GAS_WEBAPP_URL, {
    method: "POST",
    mode: "no-cors",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(payload)
  }).catch(() => {});
}

/* =====================================================================
   LEVELS 6.2 TO 6.8 RENDERERS & EVALUATORS
   ===================================================================== */
function renderLevel2_E529() {
  const set = LEVEL2_SETS[currentSetIndex % LEVEL2_SETS.length];
  const box = document.getElementById("rowsContainer");
  box.innerHTML = set.map((item) => `
    <div id="l2-row-${item.id}" class="row-card-status bg-white border-2 border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
      <span>${item.pre}</span>
      <select onchange="level2Answers['${item.id}']=this.value" class="eng-select">
        <option value="">-- select --</option>
        ${item.opts.map(o => `<option value="${o}" ${level2Answers[item.id] === o ? "selected" : ""}>${o}</option>`).join("")}
      </select>
      <span>${item.post}</span>
    </div>
  `).join("");
}

function renderLevel3_E529() {
  const set = LEVEL3_SETS[currentSetIndex % LEVEL3_SETS.length];
  const box = document.getElementById("rowsContainer");
  const passageBox = `<div class="bg-purple-50 border-2 border-purple-200 rounded-xl p-3 text-xs sm:text-sm font-bold text-slate-900 leading-relaxed">
    <strong>Passage:</strong> Usha wants to be an athlete. She practises running every day. She runs nearly 10 kilometres in a day. She participates in a race. She comes first and wins the gold medal in the race.
  </div>`;
  box.innerHTML = passageBox + set.map((item) => `
    <div id="l3-row-${item.id}" class="row-card-status bg-white border-2 border-slate-200 rounded-xl p-3 space-y-2 text-xs sm:text-sm font-extrabold text-slate-900">
      <div>${item.q}</div>
      <div class="flex flex-wrap items-center gap-2">
        <select onchange="level3Answers['${item.id}']=this.value" class="eng-select">
          <option value="">-- choose answer --</option>
          ${item.opts.map(o => `<option value="${o}" ${level3Answers[item.id] === o ? "selected" : ""}>${o}</option>`).join("")}
        </select>
      </div>
    </div>
  `).join("");
}

function renderLevel4_E529() {
  const set = LEVEL4_SETS[currentSetIndex % LEVEL4_SETS.length];
  const box = document.getElementById("rowsContainer");
  box.innerHTML = set.map((item, idx) => `
    <div id="l4-row-${item.id}" class="row-card-status bg-white border-2 border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
      <span><span class="text-amber-600 mr-1.5">${idx + 1}.</span> ${item.clue}</span>
      <select onchange="level4Answers['${item.id}']=this.value" class="eng-select">
        <option value="">-- choose compound word --</option>
        ${item.opts.map(o => `<option value="${o}" ${level4Answers[item.id] === o ? "selected" : ""}>${o}</option>`).join("")}
      </select>
    </div>
  `).join("");
}

function renderLevel5_E529() {
  const set = LEVEL5_SETS[currentSetIndex % LEVEL5_SETS.length];
  const box = document.getElementById("rowsContainer");
  const rightShuffled = [...set].reverse();
  box.innerHTML = `
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-2">
        ${set.map(item => {
          const linked = level5Links[item.id];
          const isSel = level5SelLeft === item.id;
          return `
            <div id="l5-left-${item.id}" onclick="level5SelLeft='${item.id}'; renderLevel5_E529();"
              class="match-node text-xs sm:text-sm flex items-center justify-between ${isSel ? "selected" : ""} ${linked ? "linked" : ""}">
              <span>${item.left}</span>
              ${linked ? `<span class="text-[11px] text-sky-700 font-bold">→ ${linked}</span>` : ""}
            </div>
          `;
        }).join("")}
      </div>
      <div class="space-y-2">
        ${rightShuffled.map(item => `
          <div onclick="if(level5SelLeft){ level5Links[level5SelLeft]='${item.right}'; level5SelLeft=null; renderLevel5_E529(); }"
            class="match-node text-xs sm:text-sm">
            ${item.right}
          </div>
        `).join("")}
      </div>
    </div>
  `;
}

function renderLevel6_E529() {
  const set = LEVEL6_SETS[currentSetIndex % LEVEL6_SETS.length];
  const box = document.getElementById("rowsContainer");
  box.innerHTML = set.map((item, idx) => `
    <div id="l6-row-${item.id}" class="row-card-status bg-white border-2 border-slate-200 rounded-xl p-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
      <span class="text-emerald-700">${idx + 1}.</span>
      <span>${item.pre}</span>
      <select onchange="level6Answers['${item.id}']=this.value" class="eng-select">
        <option value="">-- preposition --</option>
        ${item.opts.map(o => `<option value="${o}" ${level6Answers[item.id] === o ? "selected" : ""}>${o}</option>`).join("")}
      </select>
      <span>${item.post}</span>
    </div>
  `).join("");
}

function renderLevel7_E529() {
  const set = LEVEL7_SETS[currentSetIndex % LEVEL7_SETS.length];
  const box = document.getElementById("rowsContainer");
  box.innerHTML = set.map((item, idx) => `
    <div id="l7-row-${item.id}" class="row-card-status bg-white border-2 border-slate-200 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-extrabold text-slate-900">
      <span><span class="text-orange-600 mr-1.5">${idx + 1}.</span> Rhyming word for <span class="px-2 py-0.5 bg-orange-100 text-orange-900 rounded-lg">${item.word}</span></span>
      <select onchange="level7Answers['${item.id}']=this.value" class="eng-select">
        <option value="">-- select rhyme --</option>
        ${item.opts.map(o => `<option value="${o}" ${level7Answers[item.id] === o ? "selected" : ""}>${o}</option>`).join("")}
      </select>
    </div>
  `).join("");
}

function renderLevel8_E529() {
  const set = LEVEL8_SETS[currentSetIndex % LEVEL8_SETS.length];
  const box = document.getElementById("rowsContainer");
  box.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">` + set.map(q => `
    <div id="l8-row-${q.id}" class="row-card-status bg-white border-2 border-slate-200 rounded-xl p-3 space-y-2">
      <div class="font-extrabold text-xs sm:text-sm text-slate-900">${q.q}</div>
      <div class="grid grid-cols-2 gap-1.5">
        ${q.opts.map((opt, i) => `
          <button type="button" onclick="level8Answers['${q.id}']=${i}; renderLevel8_E529();"
            class="mcq-opt-btn text-xs sm:text-sm ${level8Answers[q.id] === i ? "selected" : ""}">
            (${String.fromCharCode(97 + i)}) ${opt}
          </button>
        `).join("")}
      </div>
    </div>
  `).join("") + `</div>`;
}

window.addEventListener("DOMContentLoaded", () => {
  fetchTrialHistoryFromGAS();
});



