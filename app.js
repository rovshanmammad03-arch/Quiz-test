/**
 * app.js
 * Modul: Tətbiq koordinasiyası — event binding, axın idarəetməsi, state saxlama.
 */

// ----------------------------------------------------------------
// Global State
// ----------------------------------------------------------------
let quizState = null;

// ----------------------------------------------------------------
// DOMContentLoaded — bütün event-ləri bağla
// ----------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => {
  // İlk ekranı göstər
  renderUploadScreen();

  // 5.1 — Fayl seçim event-ini parseFile-a bağla
  const fileInput = document.getElementById("file-input");
  if (fileInput) {
    fileInput.addEventListener("change", handleFileSelected);
  }

  // 5.3 — Variant seçim: quiz-screen üzərindən event delegation (bir dəfə bind edilir)
  const quizScreen = document.getElementById("quiz-screen");
  if (quizScreen) {
    quizScreen.addEventListener("click", handleOptionClick);
  }

  // 5.4 — "Növbəti →" düyməsi
  const nextBtn = document.getElementById("next-btn");
  if (nextBtn) {
    nextBtn.addEventListener("click", handleNextClick);
  }

  // 5.5 — "← Əvvəlki" düyməsi
  const prevBtn = document.getElementById("prev-btn");
  if (prevBtn) {
    prevBtn.addEventListener("click", handlePrevClick);
  }

  // 5.6 — "Yenidən Başla" düyməsi
  const restartBtn = document.getElementById("restart-btn");
  if (restartBtn) {
    restartBtn.addEventListener("click", handleRestart);
  }

  // Səhv sualları yenidən işlə düyməsi
  const retryWrongBtn = document.getElementById("retry-wrong-btn");
  if (retryWrongBtn) {
    retryWrongBtn.addEventListener("click", handleRetryWrong);
  }
});

// ----------------------------------------------------------------
// handleFileSelected — fayl seçildi
// ----------------------------------------------------------------
async function handleFileSelected(event) {
  const file = event.target.files[0];
  if (!file) return;

  // Xəta mesajını gizlət, spinner göstər
  const errEl = document.getElementById("upload-error");
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }
  showSpinner();

  // 5.1 — parseFile çağır
  let result;
  try {
    result = await parseFile(file);
  } catch (err) {
    renderUploadScreen();
    showError("Fayl oxuna bilmədi: " + (err.message || "Naməlum xəta"));
    return;
  }

  if (!result.success) {
    // Xəta: yükləmə ekranına qayıt
    renderUploadScreen();
    showError(result.error);
    return;
  }

  // 5.2 — Parse uğurlu: shuffleQuestions → initState → renderQuestion
  const shuffled = shuffleQuestions(result.questions);
  quizState = initState(shuffled);

  // Spinner gizlət
  _hideSpinner();

  renderCurrentQuestion();
}

// ----------------------------------------------------------------
// renderCurrentQuestion
// ----------------------------------------------------------------
function renderCurrentQuestion() {
  if (!quizState) return;
  const q = quizState.questions[quizState.currentIndex];
  renderQuestion(q, quizState);
}

// ----------------------------------------------------------------
// handleOptionClick — variant seçimi (event delegation on quiz-screen)
// ----------------------------------------------------------------
function handleOptionClick(event) {
  const btn = event.target.closest(".option-btn");
  if (!btn || btn.disabled) return;
  if (!quizState) return;

  const letter = btn.dataset.letter;
  const q = quizState.questions[quizState.currentIndex];

  // Artıq cavablandırılmışsa, yenidən cavab vermə (idempotent)
  if (quizState.answers.has(q.id)) return;

  // 5.3 — submitAnswer → renderFeedback
  const answerResult = submitAnswer(quizState, q.id, letter);
  renderFeedback(q, answerResult);
}

// ----------------------------------------------------------------
// handleNextClick — "Növbəti →"
// ----------------------------------------------------------------
function handleNextClick() {
  if (!quizState) return;

  const hasNext = nextQuestion(quizState);

  if (hasNext) {
    // Növbəti sual
    renderCurrentQuestion();
  } else {
    // 5.4 — Son sualdasa nəticə ekranı göstər
    const result = getResult(quizState);
    renderResultScreen(result);
  }
}

// ----------------------------------------------------------------
// handlePrevClick — "← Əvvəlki"
// ----------------------------------------------------------------
function handlePrevClick() {
  if (!quizState) return;

  // 5.5 — prevQuestion
  const hasPrev = prevQuestion(quizState);
  if (hasPrev) {
    renderCurrentQuestion();
  }
  // İlk sualdasa düymə disabled-dır, ancaq handler burada dayanır
}

// ----------------------------------------------------------------
// handleRestart — "Yenidən Başla"
// ----------------------------------------------------------------
function handleRestart() {
  // 5.6 — Vəziyyəti tam sıfırla
  quizState = null;
  renderUploadScreen();
}

// ----------------------------------------------------------------
// handleRetryWrong — "Səhv sualları yenidən işlə"
// Səhv cavablandırılmış sualları çıxarıb yeni quiz başladır
// ----------------------------------------------------------------
function handleRetryWrong() {
  if (!quizState) return;

  // Səhv cavablandırılmış sualları tap
  const wrongQuestions = quizState.questions.filter((q) => {
    if (!quizState.answers.has(q.id)) return false; // cavabsız
    const selectedLetter = quizState.answers.get(q.id);
    const correctOpt = q.options.find((o) => o.isCorrect);
    if (!correctOpt) return false;
    return selectedLetter !== correctOpt.letter; // yanlış cavab
  });

  if (wrongQuestions.length === 0) return;

  // Sualları orijinal obyektlərin kopyası kimi götür
  // yeni id-lər ver ki yeni state-də qarışmasın
  const freshQuestions = wrongQuestions.map((q, idx) => ({
    ...q,
    id: idx,
  }));

  // Qarışdır və yeni quiz başlat
  const shuffled = shuffleQuestions(freshQuestions);
  quizState = initState(shuffled);
  renderCurrentQuestion();
}
