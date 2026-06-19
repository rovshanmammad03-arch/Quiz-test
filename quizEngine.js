/**
 * quizEngine.js
 * Modul: Quiz vəziyyəti idarəetməsi.
 * Sualları qarışdırır, state saxlayır, cavabları qiymətləndirir, naviqasiya edir.
 */

// ----------------------------------------------------------------
// shuffleQuestions(questions) → Question[]
// Fisher-Yates alqoritmi — orijinal massivi dəyişdirmir
// ----------------------------------------------------------------
function shuffleQuestions(questions) {
  // Orijinalı qorumaq üçün kopyala
  const arr = questions.slice();
  const n = arr.length;

  // Fisher-Yates: n-1-dən 1-ə qədər
  for (let i = n - 1; i >= 1; i--) {
    // Dövr invariantı: arr[i+1..n-1] artıq öz final mövqeyindədir
    const j = Math.floor(Math.random() * (i + 1)); // 0 ≤ j ≤ i
    // Swap
    const temp = arr[i];
    arr[i] = arr[j];
    arr[j] = temp;
    // shuffledOrder yenilə
    arr[i].shuffledOrder = i;
  }
  // İlk element üçün shuffledOrder
  if (n > 0) arr[0].shuffledOrder = 0;

  // İddia: arr.length === questions.length
  return arr;
}

// ----------------------------------------------------------------
// initState(questions) → QuizState
// ----------------------------------------------------------------
function initState(questions) {
  return {
    questions: questions,       // Qarışdırılmış suallar
    currentIndex: 0,
    answers: new Map(),         // questionId → seçilmiş hərf
    totalCorrect: 0,
    totalAnswered: 0,
    isFinished: false,
  };
}

// ----------------------------------------------------------------
// submitAnswer(state, questionId, selectedLetter) → AnswerResult
// Idempotent: əgər artıq cavab verilib, state dəyişmir
// ----------------------------------------------------------------
function submitAnswer(state, questionId, selectedLetter) {
  // Idempotent qoruma: artıq cavab verilib
  if (state.answers.has(questionId)) {
    const existingLetter = state.answers.get(questionId);
    const question = state.questions.find((q) => q.id === questionId);
    const correctOpt = question
      ? question.options.find((o) => o.isCorrect)
      : null;
    return {
      isCorrect: correctOpt ? existingLetter === correctOpt.letter : false,
      correctLetter: correctOpt ? correctOpt.letter : "",
      selectedLetter: existingLetter,
    };
  }

  const question = state.questions.find((q) => q.id === questionId);
  if (!question) {
    throw new Error("Sual tapılmadı: id=" + questionId);
  }

  const correctOpt = question.options.find((o) => o.isCorrect);
  const isCorrect = correctOpt
    ? selectedLetter === correctOpt.letter
    : false;

  // State mutasiyası
  state.answers.set(questionId, selectedLetter);
  state.totalAnswered += 1;
  if (isCorrect) {
    state.totalCorrect += 1;
  }

  return {
    isCorrect,
    correctLetter: correctOpt ? correctOpt.letter : "",
    selectedLetter,
  };
}

// ----------------------------------------------------------------
// nextQuestion(state) → Boolean
// TRUE: növbəti suala keçdi; FALSE: son sualdayıq (isFinished = true)
// ----------------------------------------------------------------
function nextQuestion(state) {
  if (state.currentIndex < state.questions.length - 1) {
    state.currentIndex += 1;
    return true;
  } else {
    state.isFinished = true;
    return false;
  }
}

// ----------------------------------------------------------------
// prevQuestion(state) → Boolean
// TRUE: əvvəlki suala keçdi; FALSE: ilk sualdayıq (state dəyişmir)
// ----------------------------------------------------------------
function prevQuestion(state) {
  if (state.currentIndex > 0) {
    state.currentIndex -= 1;
    return true;
  }
  return false;
}

// ----------------------------------------------------------------
// getResult(state) → { total, correct, percentage }
// ----------------------------------------------------------------
function getResult(state) {
  const total = state.questions.length;
  const correct = state.totalCorrect;
  const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;

  return { total, correct, percentage };
}
