/**
 * fileParser.js
 * Modul: Fayl oxuma, format aşkarlanması, sual çıxarılması.
 *
 * Düzgün cavab işarəsi:
 *   Variant mətninin əvvəlinə "+" qoyun: "A. + Sistemin işlək nümunəsi..."
 *   Parser "+" işarəsini tapır, həmin variantı isCorrect=true edir,
 *   "+" işarəsini mətn göstərilən zaman siliir.
 *
 *   Alternativ: "Cavab: D" sətri ilə də işarələmək olar.
 */

// ----------------------------------------------------------------
// Regex Sabitləri
// ----------------------------------------------------------------

// Sual: "56. Sual mətni" və ya "56) Sual mətni"
const QUESTION_REGEX = /^(\d+)[.)]\s+(.+)/;
// "Sual 56: Sual mətni"
const QUESTION_REGEX_SUAL = /^Sual\s*(\d+)\s*[:.)]\s*(.+)/i;

// Variant: "A. mətn", "A) mətn", "A - mətn"
// Düzgün cavab işarəsi "+" variant mətninin HƏR YERİNDƏ ola bilər:
//   "A. + Mətn", "A. +Mətn", "A. Mətn +"
// Bunu parseOptionLine içində ayrıca yoxlayırıq.
const OPTION_REGEX       = /^([A-Ea-e])[.)]\s+(.+)/;
const OPTION_REGEX_DASH  = /^([A-Ea-e])\s*[-–]\s+(.+)/;
const OPTION_REGEX_SPACE = /^([A-E])\s{1,3}([A-ZƏÜÖĞŞÇIa-zəüöğşçı].+)/;

// "Cavab: A" sətri
const ANSWER_PATTERNS = [
  /^Cavab\s*[:=]\s*/i,
  /^Düzgün\s+cavab\s*[:=]\s*/i,
  /^Answer\s*[:=]\s*/i,
];

// ----------------------------------------------------------------
// detectFormat(file) → "docx" | "pdf" | "unknown"
// ----------------------------------------------------------------
function detectFormat(file) {
  if (!file || !file.name) return "unknown";
  const name = file.name.toLowerCase();
  if (name.endsWith(".docx")) return "docx";
  if (name.endsWith(".pdf")) return "pdf";
  return "unknown";
}

// ----------------------------------------------------------------
// parseDOCX(file) → Promise<string>
// mammoth ilə .docx → plain text (sətir strukturu qorunur)
// ----------------------------------------------------------------
async function parseDOCX(file) {
  if (typeof mammoth === "undefined") {
    throw new Error("mammoth.js kitabxanası yüklənməyib");
  }
  const arrayBuffer = await file.arrayBuffer();
  const htmlResult = await mammoth.convertToHtml({ arrayBuffer });
  const html = htmlResult.value;

  // Hər <p> / <li> → ayrı sətir
  const domParser = new DOMParser();
  const doc = domParser.parseFromString(html, "text/html");
  const lines = [];
  doc.querySelectorAll("p, li").forEach((el) => {
    const text = el.textContent.trim();
    if (text) lines.push(text);
  });

  return lines.join("\n");
}

// ----------------------------------------------------------------
// parsePDF(file) → Promise<string>
// ----------------------------------------------------------------
async function parsePDF(file) {
  if (typeof pdfjsLib === "undefined") {
    throw new Error("PDF.js kitabxanası yüklənməyib");
  }
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let allText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(" ");
    allText += pageText + "\n";
  }
  return allText;
}

// ----------------------------------------------------------------
// Helper: sual sətrini parse edir
// ----------------------------------------------------------------
function parseQuestionLine(line) {
  let m = line.match(QUESTION_REGEX);
  if (m) return { originalIndex: parseInt(m[1], 10), text: m[2] };
  m = line.match(QUESTION_REGEX_SUAL);
  if (m) return { originalIndex: parseInt(m[1], 10), text: m[2] };
  return null;
}

// ----------------------------------------------------------------
// Helper: variant sətrini parse edir
// Qaytarır: { letter, text, isCorrect } və ya null
//
// "+" işarəsi qaydası:
//   Variant mətninin hər hansı yerində "+" varsa → isCorrect = true
//   "+" işarəsi mətn göstərilərkən silinir.
//   Nümunələr:
//     "A. + Sistemin işlək nümunəsi..."   → isCorrect=true
//     "A. +Sistemin işlək nümunəsi..."    → isCorrect=true
//     "A. Sistemin işlək nümunəsi... +"   → isCorrect=true
// ----------------------------------------------------------------
function parseOptionLine(line) {
  let m, rawText, letter;

  if ((m = line.match(OPTION_REGEX))) {
    letter  = m[1].toUpperCase();
    rawText = m[2];
  } else if ((m = line.match(OPTION_REGEX_DASH))) {
    letter  = m[1].toUpperCase();
    rawText = m[2];
  } else if ((m = line.match(OPTION_REGEX_SPACE))) {
    letter  = m[1].toUpperCase();
    rawText = m[2];
  } else {
    return null;
  }

  // "+" işarəsini axtarıb sil
  // Mətn əvvəlindəki "+ " və ya "+", mətn sonundakı " +" və ya "+"
  const hasPlus = /\+/.test(rawText);
  const cleanText = rawText
    .replace(/^\+\s*/, "")   // əvvəldəki +
    .replace(/\s*\+$/, "")   // sondakı +
    .replace(/\s*\+\s*/g, " ") // ortadakı + (boşluqla əvəz)
    .trim();

  return { letter, text: cleanText, isCorrect: hasPlus };
}

// ----------------------------------------------------------------
// Helper: "Cavab: A" sətri yoxdur?
// ----------------------------------------------------------------
function matchesAnswerPattern(line) {
  return ANSWER_PATTERNS.some((p) => p.test(line));
}

// ----------------------------------------------------------------
// Helper: düzgün cavab hərfini çıxarır
// ----------------------------------------------------------------
function extractCorrectLetter(line) {
  let cleaned = line;
  for (const p of ANSWER_PATTERNS) cleaned = cleaned.replace(p, "");
  const m = cleaned.trim().match(/^([A-Ea-e])/);
  return m ? m[1].toUpperCase() : null;
}

// ----------------------------------------------------------------
// extractQuestions(rawText) → Question[]
// ----------------------------------------------------------------
function extractQuestions(rawText) {
  if (!rawText || rawText.trim() === "") return [];

  const lines = rawText.split(/\r?\n/);
  const questions = [];
  let currentQ = null;
  let internalId = 0;
  let lastQuestionNumber = 0;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // "Cavab: A" sətri
    if (matchesAnswerPattern(line) && currentQ !== null) {
      const correctLetter = extractCorrectLetter(line);
      if (correctLetter) {
        currentQ.options.forEach((o) => { o.isCorrect = o.letter === correctLetter; });
      }
      continue;
    }

    // Yeni sual?
    const qParsed = parseQuestionLine(line);
    if (qParsed !== null && qParsed.originalIndex > lastQuestionNumber) {
      if (currentQ !== null) questions.push(currentQ);
      lastQuestionNumber = qParsed.originalIndex;
      currentQ = {
        id: internalId++,
        originalIndex: qParsed.originalIndex,
        text: qParsed.text,
        options: [],
        shuffledOrder: 0,
      };
      continue;
    }

    // Variant?
    if (currentQ !== null) {
      const optParsed = parseOptionLine(line);
      if (optParsed !== null) {
        currentQ.options.push({
          letter:    optParsed.letter,
          text:      optParsed.text,
          isCorrect: optParsed.isCorrect,
        });
        continue;
      }
      // Çox sətirli sual mətni (variant hələ gəlməyib)
      if (currentQ.options.length === 0) {
        currentQ.text += "\n" + line;
      }
    }
  }

  if (currentQ !== null) questions.push(currentQ);

  return questions.filter((q) => q.options.length >= 2);
}

// ----------------------------------------------------------------
// parseFile(file) → Promise<ParseResult>
// ----------------------------------------------------------------
async function parseFile(file) {
  const format = detectFormat(file);

  if (format === "unknown") {
    return {
      success: false, questions: [],
      error: "Dəstəklənməyən fayl formatı. Zəhmət olmasa .docx və ya .pdf faylı seçin.",
    };
  }

  try {
    let rawText = "";

    if (format === "docx") {
      rawText = await parseDOCX(file);
    } else {
      rawText = await parsePDF(file);
    }

    if (!rawText || rawText.trim() === "") {
      return { success: false, questions: [], error: "Fayl boşdur." };
    }

    const questions = extractQuestions(rawText);

    if (questions.length === 0) {
      return {
        success: false, questions: [],
        error: "Heç bir sual tapılmadı. Format nümunəsi:\n1. Sual mətni\nA. Variant\nB. + Düzgün variant\nCavab: B",
      };
    }

    return { success: true, questions, error: null };

  } catch (err) {
    return {
      success: false, questions: [],
      error: "Fayl oxuna bilmədi: " + (err.message || "Naməlum xəta"),
    };
  }
}
