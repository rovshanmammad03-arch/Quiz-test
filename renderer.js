/**
 * renderer.js
 * Modul: DOM yeniləmə — ekran keçidləri, sual rendering, feedback, nəticə.
 */

// ----------------------------------------------------------------
// DOM Element Referansları (lazım olduqda yenidən alınır)
// ----------------------------------------------------------------
function $(id) {
  return document.getElementById(id);
}

// ----------------------------------------------------------------
// renderUploadScreen()
// DOM-u fayl yükləmə ekranına keçirir, əvvəlki vəziyyəti təmizləyir
// ----------------------------------------------------------------
function renderUploadScreen() {
  _showScreen("upload-screen");

  // Xəta mesajını gizlət
  const errEl = $("upload-error");
  if (errEl) {
    errEl.textContent = "";
    errEl.classList.add("hidden");
  }

  // Spinner-i gizlət
  _hideSpinner();

  // Fayl input-u sıfırla
  const fileInput = $("file-input");
  if (fileInput) fileInput.value = "";
}

// ----------------------------------------------------------------
// showError(message)
// Yükləmə ekranında xəta mesajı göstərir
// ----------------------------------------------------------------
function showError(message) {
  _hideSpinner();
  const errEl = $("upload-error");
  if (errEl) {
    errEl.textContent = message;
    errEl.classList.remove("hidden");
  }
}

// ----------------------------------------------------------------
// showSpinner() / _hideSpinner()
// ----------------------------------------------------------------
function showSpinner() {
  const el = $("loading-spinner");
  if (el) el.classList.remove("hidden");
}

function _hideSpinner() {
  const el = $("loading-spinner");
  if (el) el.classList.add("hidden");
}

// ----------------------------------------------------------------
// renderQuestion(question, state)
// Sual kartını render edir
// ----------------------------------------------------------------
function renderQuestion(question, state) {
  _showScreen("quiz-screen");

  const total = state.questions.length;
  const current = state.currentIndex + 1;

  const alreadyAnswered = state.answers.has(question.id);
  const selectedLetter = alreadyAnswered ? state.answers.get(question.id) : null;

  // Original nömrə — blur ilə gizlənir, cavabdan sonra revealed olur
  const origNumEl = $("original-number");
  origNumEl.textContent = "Original nömrə: " + question.originalIndex;
  if (alreadyAnswered) {
    origNumEl.classList.add("revealed");
  } else {
    origNumEl.classList.remove("revealed");
  }

  // İrəliləyiş göstəricisi
  $("progress-indicator").textContent = current + " / " + total;

  // Sual mətni — çox sətirli mətn üçün pre-wrap saxlanılır
  const qtEl = $("question-text");
  qtEl.textContent = question.text;
  qtEl.style.whiteSpace = "pre-wrap";

  // Variantlar
  const container = $("options-container");
  container.innerHTML = "";

  for (const opt of question.options) {
    const btn = document.createElement("button");
    btn.className = "option-btn";
    btn.dataset.letter = opt.letter;

    const letterSpan = document.createElement("span");
    letterSpan.className = "option-letter";
    letterSpan.textContent = opt.letter + ".";

    const textSpan = document.createElement("span");
    textSpan.className = "option-text";
    textSpan.textContent = opt.text;

    btn.appendChild(letterSpan);
    btn.appendChild(textSpan);

    if (alreadyAnswered) {
      // Artıq cavablandırılmış: düzgün/yanlış rənglər göstər
      btn.disabled = true;
      if (opt.isCorrect) {
        btn.classList.add("correct");
      } else if (opt.letter === selectedLetter) {
        btn.classList.add("wrong");
      }
    }

    container.appendChild(btn);
  }

  // Feedback box
  const feedbackBox = $("feedback-box");
  feedbackBox.classList.add("hidden");
  feedbackBox.className = "feedback-box hidden";
  feedbackBox.textContent = "";

  if (alreadyAnswered) {
    // Əvvəlki cavabın feedback-ini yenidən göstər
    const correctOpt = question.options.find((o) => o.isCorrect);
    const isCorrect = correctOpt ? selectedLetter === correctOpt.letter : false;

    const fakeResult = {
      isCorrect,
      correctLetter: correctOpt ? correctOpt.letter : "",
      selectedLetter,
    };
    _renderFeedbackInline(question, fakeResult, feedbackBox);
  }

  // Naviqasiya düymələri
  const prevBtn = $("prev-btn");
  const nextBtn = $("next-btn");

  prevBtn.disabled = state.currentIndex === 0;

  // Son sualdasa "Növbəti" düyməsinin mətni
  if (state.currentIndex === total - 1) {
    nextBtn.textContent = "Nəticəni Gör →";
  } else {
    nextBtn.textContent = "Növbəti →";
  }
}

// ----------------------------------------------------------------
// renderFeedback(question, answerResult)
// Düzgün/yanlış cavabı vurğulayır, feedback mesajı göstərir
// ----------------------------------------------------------------
function renderFeedback(question, answerResult) {
  const container = $("options-container");
  const buttons = container.querySelectorAll(".option-btn");

  // Bütün düymələri deaktiv et
  buttons.forEach((btn) => {
    btn.disabled = true;
    const letter = btn.dataset.letter;

    if (answerResult.isCorrect) {
      // Düzgün cavab seçildi: yalnız seçilmiş (= düzgün) düyməni yaşıl göstər
      if (letter === answerResult.selectedLetter) {
        btn.classList.add("correct");
      }
    } else {
      // Yanlış cavab seçildi
      if (letter === answerResult.selectedLetter) {
        btn.classList.add("wrong");
      } else if (letter === answerResult.correctLetter) {
        btn.classList.add("correct");
      }
    }
  });

  // Feedback qutusu
  const feedbackBox = $("feedback-box");
  _renderFeedbackInline(question, answerResult, feedbackBox);

  // Cavab verildikdən sonra orijinal nömrəni aydınlaşdır
  const origNumEl = $("original-number");
  if (origNumEl) origNumEl.classList.add("revealed");
}

// ----------------------------------------------------------------
// _renderFeedbackInline(question, answerResult, feedbackBox)
// Feedback məzmununu doldurur (daxili köməkçi)
// ----------------------------------------------------------------
function _renderFeedbackInline(question, answerResult, feedbackBox) {
  feedbackBox.classList.remove("hidden", "feedback-correct", "feedback-wrong");

  if (answerResult.isCorrect) {
    feedbackBox.classList.add("feedback-correct");
    feedbackBox.textContent = "✓ Düzgün cavab!";
  } else {
    feedbackBox.classList.add("feedback-wrong");
    const correctOpt = question.options.find(
      (o) => o.letter === answerResult.correctLetter
    );
    const correctText = correctOpt ? correctOpt.text : "";
    feedbackBox.textContent =
      "✗ Yanlış cavab. Düzgün cavab: " +
      answerResult.correctLetter +
      ". " +
      correctText;
  }
}

// ----------------------------------------------------------------
// renderResultScreen(result)
// Nəticə ekranını göstərir
// ----------------------------------------------------------------
function renderResultScreen(result) {
  _showScreen("result-screen");

  $("result-score").textContent =
    "Düzgün: " + result.correct + " / " + result.total;

  $("result-percentage").textContent = result.percentage + "%";

  // Səhv sual varsa "Yenidən işlə" düyməsini göstər
  const retryBtn = $("retry-wrong-btn");
  const wrongCount = result.total - result.correct;
  if (retryBtn) {
    if (wrongCount > 0) {
      retryBtn.textContent = "❌ Səhv sualları yenidən işlə (" + wrongCount + ")";
      retryBtn.classList.remove("hidden");
    } else {
      retryBtn.classList.add("hidden");
    }
  }
}

// ----------------------------------------------------------------
// _showScreen(screenId)
// Bütün ekranları gizlədib yalnız göstərilən ekranı açır
// ----------------------------------------------------------------
function _showScreen(screenId) {
  const screens = document.querySelectorAll(".screen");
  screens.forEach((s) => {
    s.classList.add("hidden");
    s.classList.remove("active");
  });
  const target = $(screenId);
  if (target) {
    target.classList.remove("hidden");
    target.classList.add("active");
  }
}
