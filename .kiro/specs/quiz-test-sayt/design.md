# Dizayn Sənədi: Quiz Test Saytı

## İcmal

İstifadəçinin Word (.docx) və ya PDF formatında yüklədiyi test faylını brauzerdə oxuyan, sualları random qaydada qarışdıran, hər sualı ayrıca göstərən, cavab seçimini dərhal qiymətləndirən müasir bir web tətbiqi. Tətbiq tamamilə client-side işləyir — heç bir backend tələb etmir.

---

## Əsas İş Axını (Sequence Diaqramı)

```mermaid
sequenceDiagram
    participant U as İstifadəçi
    participant UI as UI Təbəqəsi
    participant FP as FaylParser
    participant QE as QuizEngine
    participant R as Renderer

    U->>UI: Fayl seçir (.docx / .pdf)
    UI->>FP: parseFile(file)
    FP->>FP: detectFormat(file) → "docx" | "pdf"
    alt .docx
        FP->>FP: parseDOCX(file) → rawText
    else .pdf
        FP->>FP: parsePDF(file) → rawText
    end
    FP->>FP: extractQuestions(rawText) → Question[]
    FP-->>QE: Question[]
    QE->>QE: shuffleQuestions(questions) → Question[]
    QE->>QE: initState(questions)
    QE-->>R: currentQuestion, stateInfo
    R->>UI: render(QuestionCard)
    U->>UI: Cavab seçir
    UI->>QE: submitAnswer(questionId, selectedOption)
    QE->>QE: evaluateAnswer(questionId, selectedOption) → AnswerResult
    QE-->>R: AnswerResult, updatedState
    R->>UI: render(FeedbackCard)
    U->>UI: "Növbəti" düyməsinə basır
    UI->>QE: nextQuestion()
    QE-->>R: nextQuestion, stateInfo
    R->>UI: render(QuestionCard)
```

---

## Məlumat Strukturları (Core Types)

```pascal
STRUCTURE Option
  letter : String          -- "A", "B", "C", "D", "E"
  text   : String          -- Variant mətni
  isCorrect : Boolean      -- Düzgün cavab olub-olmadığı
END STRUCTURE

STRUCTURE Question
  id             : Integer -- İçdaxili sıralama (0-indexed)
  originalIndex  : Integer -- Orijinal sənəddəki nömrə (1-indexed)
  text           : String  -- Sual mətni
  options        : Option[] -- A, B, C, D... variantları
  shuffledOrder  : Integer -- Qarışdırılmış sıra
END STRUCTURE

STRUCTURE QuizState
  questions      : Question[]  -- Bütün suallar (qarışdırılmış)
  currentIndex   : Integer     -- Aktiv sualın indeksi
  answers        : Map<Integer, String>  -- questionId → seçilmiş variant
  totalCorrect   : Integer     -- Düzgün cavablar sayı
  totalAnswered  : Integer     -- Cavablandırılmış suallar sayı
  isFinished     : Boolean     -- Test tamamlanıbmı
END STRUCTURE

STRUCTURE AnswerResult
  isCorrect      : Boolean
  correctLetter  : String      -- Düzgün cavabın hərfi
  selectedLetter : String      -- Seçilmiş cavabın hərfi
END STRUCTURE

STRUCTURE ParseResult
  success   : Boolean
  questions : Question[]       -- Uğurlu olduqda suallar
  error     : String           -- Uğursuz olduqda xəta mesajı
END STRUCTURE
```

---

## Modul Arxitekturası

```mermaid
graph TD
    A[index.html] --> B[app.js — Bootstrap & Koordinasiya]
    B --> C[fileParser.js — DOCX/PDF oxuma]
    B --> D[quizEngine.js — Vəziyyət idarəetməsi]
    B --> E[renderer.js — DOM yeniləmə]
    C --> F[mammoth.js — DOCX parsing]
    C --> G[PDF.js — PDF parsing]
    E --> H[styles.css — Görünüş]
```

---

## Funksiya İmzaları və Formal Spesifikasiyalar

### `fileParser.js` Modulu

---

#### `detectFormat(file)`

```pascal
FUNCTION detectFormat(file)
  INPUT:  file : File  -- Brauzer File obyekti
  OUTPUT: format : String  -- "docx" | "pdf" | "unknown"
```

**Ön şərtlər:**
- `file` null deyil
- `file.name` ən azı bir nöqtə ehtiva edir

**Son şərtlər:**
- Qaytarılan dəyər yalnız `"docx"`, `"pdf"` və ya `"unknown"` ola bilər
- `file.name` `.docx` ilə bitərsə → `"docx"`
- `file.name` `.pdf` ilə bitərsə → `"pdf"`
- Başqa hallarda → `"unknown"`

---

#### `parseDOCX(file)`

```pascal
ASYNC FUNCTION parseDOCX(file)
  INPUT:  file : File
  OUTPUT: Promise<String>  -- Xam mətn
```

**Ön şərtlər:**
- `file` etibarlı `.docx` faylıdır
- mammoth.js yüklənib

**Son şərtlər:**
- Qaytarılan `String` faylın tam mətnini ehtiva edir
- Uğursuz olduqda `Promise` rədd edilir (error mesajı ilə)

---

#### `parsePDF(file)`

```pascal
ASYNC FUNCTION parsePDF(file)
  INPUT:  file : File
  OUTPUT: Promise<String>  -- Xam mətn (bütün səhifələr birləşdirilmiş)
```

**Ön şərtlər:**
- `file` etibarlı `.pdf` faylıdır
- PDF.js yüklənib

**Son şərtlər:**
- Bütün səhifələrin mətni ardıcıl birləşdirilir
- Uğursuz olduqda `Promise` rədd edilir

**Dövr invariantı (səhifə dövrü):**
- Hər iterasiyada yalnız bir səhifə emal edilir
- Əvvəlki səhifələrin mətni `allText` dəyişəninə artıq əlavə olunub

---

#### `extractQuestions(rawText)`

```pascal
FUNCTION extractQuestions(rawText)
  INPUT:  rawText : String
  OUTPUT: Question[]
```

**Ön şərtlər:**
- `rawText` boş deyil
- Mətn ən azı bir sual nömrəsi nümunəsinə uyğun gəlir (`1.`, `1)`, `Sual 1:` və s.)

**Son şərtlər:**
- Hər `Question.originalIndex` orijinal sənəddəki nömrəyə bərabərdir
- Hər `Question.options` ən azı 2 element ehtiva edir
- Boş suallar nəticəyə daxil edilmir
- Qaytarılan massiv orijinal sıranı qoruyur (hələ qarışdırılmır)

**Alqoritm:**

```pascal
ALGORITHM extractQuestions(rawText)

BEGIN
  lines       ← rawText.splitByNewline()
  questions   ← []
  currentQ    ← NULL
  questionNum ← 0

  FOR each line IN lines DO
    -- Dövr invariantı: questions[] bu ana qədər tam emal olunmuş sualları ehtiva edir

    IF line MATCHES questionPattern THEN
      IF currentQ IS NOT NULL THEN
        questions.push(currentQ)
      END IF
      questionNum ← questionNum + 1
      currentQ ← NEW Question(
        id            = questionNum - 1,
        originalIndex = questionNum,
        text          = extractQuestionText(line),
        options       = []
      )

    ELSE IF line MATCHES optionPattern AND currentQ IS NOT NULL THEN
      option ← NEW Option(
        letter    = extractLetter(line),   -- "A", "B", ...
        text      = extractOptionText(line),
        isCorrect = FALSE  -- parse mərhələsində bilinmir
      )
      currentQ.options.push(option)

    ELSE IF line MATCHES correctAnswerPattern AND currentQ IS NOT NULL THEN
      correctLetter ← extractCorrectAnswer(line)
      FOR each opt IN currentQ.options DO
        opt.isCorrect ← (opt.letter EQUALS correctLetter)
      END FOR

    END IF
  END FOR

  IF currentQ IS NOT NULL THEN
    questions.push(currentQ)
  END IF

  ASSERT questions.length >= 0
  RETURN questions
END
```

---

#### `parseFile(file)`

```pascal
ASYNC FUNCTION parseFile(file)
  INPUT:  file : File
  OUTPUT: Promise<ParseResult>
```

**Alqoritm:**

```pascal
ASYNC ALGORITHM parseFile(file)

BEGIN
  format ← detectFormat(file)

  IF format EQUALS "unknown" THEN
    RETURN ParseResult(success=FALSE, error="Dəstəklənməyən fayl formatı")
  END IF

  TRY
    rawText ← AWAIT (format EQUALS "docx" ? parseDOCX(file) : parsePDF(file))
    questions ← extractQuestions(rawText)

    IF questions.length EQUALS 0 THEN
      RETURN ParseResult(success=FALSE, error="Heç bir sual tapılmadı")
    END IF

    RETURN ParseResult(success=TRUE, questions=questions)

  CATCH error
    RETURN ParseResult(success=FALSE, error=error.message)
  END TRY
END
```

---

### `quizEngine.js` Modulu

---

#### `shuffleQuestions(questions)`

```pascal
FUNCTION shuffleQuestions(questions)
  INPUT:  questions : Question[]
  OUTPUT: Question[]  -- Eyni suallar, random sırada (Fisher-Yates)
```

**Ön şərtlər:**
- `questions` boş olmayan massivdir

**Son şərtlər:**
- Qaytarılan massiv eyni elementləri ehtiva edir (`length` dəyişmir)
- Orijinal massiv dəyişdirilmir (immutable)
- `shuffledOrder` sahəsi hər sualın yeni sırasını əks etdirir

**Alqoritm (Fisher-Yates):**

```pascal
ALGORITHM shuffleQuestions(questions)

BEGIN
  arr ← questions.slice()  -- Kopyala, orijinalı qoru
  n   ← arr.length

  FOR i FROM n-1 DOWNTO 1 DO
    -- Dövr invariantı: arr[i+1..n-1] artıq öz final mövqeyindədir
    j ← randomInt(0, i)  -- 0 ≤ j ≤ i
    swap(arr[i], arr[j])
    arr[i].shuffledOrder ← i
  END FOR

  ASSERT arr.length EQUALS questions.length
  RETURN arr
END
```

---

#### `initState(questions)`

```pascal
FUNCTION initState(questions)
  INPUT:  questions : Question[]  -- Qarışdırılmış suallar
  OUTPUT: QuizState
```

**Son şərtlər:**
- `currentIndex = 0`
- `answers` boş map
- `totalCorrect = 0`, `totalAnswered = 0`
- `isFinished = false`

---

#### `submitAnswer(state, questionId, selectedLetter)`

```pascal
FUNCTION submitAnswer(state, questionId, selectedLetter)
  INPUT:  state          : QuizState
          questionId     : Integer
          selectedLetter : String
  OUTPUT: AnswerResult
```

**Ön şərtlər:**
- `state.answers` artıq `questionId` açarını ehtiva etmir (hər suala yalnız bir cavab)
- `selectedLetter` etibarlı variant hərfidir

**Son şərtlər:**
- `state.answers[questionId]` ← `selectedLetter` (state mutasiya olunur)
- `state.totalAnswered` bir artır
- Düzgün cavabdırsa `state.totalCorrect` bir artır
- Qaytarılan `AnswerResult.isCorrect` düzgünlüyü əks etdirir

**Alqoritm:**

```pascal
ALGORITHM submitAnswer(state, questionId, selectedLetter)

BEGIN
  question ← state.questions.find(q => q.id EQUALS questionId)

  ASSERT question IS NOT NULL

  correctOpt ← question.options.find(o => o.isCorrect EQUALS TRUE)
  isCorrect  ← (selectedLetter EQUALS correctOpt.letter)

  state.answers[questionId] ← selectedLetter
  state.totalAnswered        ← state.totalAnswered + 1

  IF isCorrect THEN
    state.totalCorrect ← state.totalCorrect + 1
  END IF

  RETURN AnswerResult(
    isCorrect      = isCorrect,
    correctLetter  = correctOpt.letter,
    selectedLetter = selectedLetter
  )
END
```

---

#### `nextQuestion(state)` / `prevQuestion(state)`

```pascal
FUNCTION nextQuestion(state)
  INPUT:  state : QuizState
  OUTPUT: Boolean  -- Növbəti sual varsa TRUE, son sualdasa FALSE

FUNCTION prevQuestion(state)
  INPUT:  state : QuizState
  OUTPUT: Boolean  -- Əvvəlki sual varsa TRUE, ilk sualdasa FALSE
```

**Son şərtlər (nextQuestion):**
- `state.currentIndex < state.questions.length - 1` olduqda: `currentIndex++`, `TRUE` qaytarır
- Son sualdasa: `state.isFinished = true`, `FALSE` qaytarır

**Son şərtlər (prevQuestion):**
- `state.currentIndex > 0` olduqda: `currentIndex--`, `TRUE` qaytarır
- İlk sualdasa: state dəyişmir, `FALSE` qaytarır

---

#### `getResult(state)`

```pascal
FUNCTION getResult(state)
  INPUT:  state : QuizState
  OUTPUT: { total: Integer, correct: Integer, percentage: Float }
```

**Son şərtlər:**
- `percentage = (correct / total) * 100`, `total > 0` şərtilə
- `total = 0` olduqda `percentage = 0`

---

### `renderer.js` Modulu

---

#### `renderUploadScreen()`

```pascal
FUNCTION renderUploadScreen()
  INPUT:  (yoxdur)
  OUTPUT: void  -- DOM-u upload ekranına keçirir
```

---

#### `renderQuestion(question, state)`

```pascal
FUNCTION renderQuestion(question, state)
  INPUT:  question : Question
          state    : QuizState
  OUTPUT: void
```

**DOM çıxışı:**
```
┌─────────────────────────────────────────────────┐
│  Original nömrə: X          [X / N]  ●●●○○○     │
│                                                  │
│  [Sual mətni]                                    │
│                                                  │
│  ○ A. [Variant mətni]                            │
│  ○ B. [Variant mətni]                            │
│  ○ C. [Variant mətni]                            │
│  ○ D. [Variant mətni]                            │
│                                                  │
│        [Əvvəlki]        [Növbəti]                │
└─────────────────────────────────────────────────┘
```

**Ön şərtlər:**
- `question.options.length >= 2`

**Son şərtlər:**
- Artıq cavablandırılmış sual göstərilirsə, seçilmiş variant işarələnir
- Cavablandırılmamış sualda bütün variantlar seçilə bilən vəziyyətdədir

---

#### `renderFeedback(question, answerResult)`

```pascal
FUNCTION renderFeedback(question, answerResult)
  INPUT:  question     : Question
          answerResult : AnswerResult
  OUTPUT: void
```

**DOM çıxışı (düzgün cavab):**
```
✓ Düzgün cavab!
```

**DOM çıxışı (yanlış cavab):**
```
✗ Yanlış cavab. Düzgün cavab: [düzgün variant hərfi]. [düzgün variant mətni]
```

**Son şərtlər:**
- Düzgün variant yaşıl rənglə, yanlış variant qırmızı rənglə vurğulanır
- Bütün digər variantlar deaktiv edilir (click event qəbul etmir)

---

#### `renderResultScreen(result)`

```pascal
FUNCTION renderResultScreen(result)
  INPUT:  result : { total: Integer, correct: Integer, percentage: Float }
  OUTPUT: void
```

**DOM çıxışı:**
```
┌─────────────────────────────┐
│       Test Tamamlandı!      │
│                             │
│   Düzgün: X / N  (YY%)      │
│                             │
│        [Yenidən Başla]      │
└─────────────────────────────┘
```

---

## Parse Nümunəsi: Fayl Formatı Dəstəyi

Test sənədlərinin aşağıdakı formatlarını tanımaq gözlənilir:

```
1. Azərbaycanın paytaxtı hansıdır?
A) Bakı
B) Gəncə
C) Sumqayıt
D) Lənkəran
Cavab: A

2) Aşağıdakılardan hansı rəng deyil?
A. Mavi
B. Kvadrat
C. Sarı
D. Yaşıl
Düzgün cavab: B
```

**Tanınan nümunələr (Regex):**

```pascal
CONSTANT QUESTION_PATTERNS = [
  /^\d+[.)]\s+/,           -- "1. " və ya "1) "
  /^Sual\s*\d+[:.)]\s*/i,  -- "Sual 1: " və ya "sual 1."
]

CONSTANT OPTION_PATTERNS = [
  /^[A-Eabc][.)]\s+/,      -- "A) " və ya "A. "
  /^[A-Eabc]\s*-\s+/,      -- "A - "
]

CONSTANT ANSWER_PATTERNS = [
  /^Cavab\s*[:=]\s*/i,           -- "Cavab: A"
  /^Düzgün\s+cavab\s*[:=]\s*/i,  -- "Düzgün cavab: A"
  /^Answer\s*[:=]\s*/i,          -- "Answer: A"
]
```

---

## Düzgünlük Xüsusiyyətləri

```pascal
-- Xüsusiyyət 1: Tamlıq
-- Hər parse edilmiş sual orijinal sənəddəki mövqeyini qoruyur
FORALL q IN parseFile(file).questions :
  q.originalIndex >= 1 AND q.originalIndex <= totalQuestionsInDoc

-- Xüsusiyyət 2: Qarışdırma bütövlüyü
-- Qarışdırılmış massiv orijinal elementlərin eyni çoxluğudur
FORALL q IN shuffleQuestions(questions) :
  EXISTS originalQ IN questions : originalQ.id EQUALS q.id
AND shuffleQuestions(questions).length EQUALS questions.length

-- Xüsusiyyət 3: Bir dəfəlik cavab
-- Hər suala yalnız bir cavab verilə bilər
FORALL questionId :
  submitAnswer çağrıldıqdan sonra state.answers[questionId] artıq dəyişdirilə bilməz

-- Xüsusiyyət 4: Sayğac ardıcıllığı
-- totalAnswered həmişə answers map-inin ölçüsünə bərabərdir
INVARIANT: state.totalAnswered EQUALS keys(state.answers).length

-- Xüsusiyyət 5: Düzgün cavab sayı
-- totalCorrect heç vaxt totalAnswered-i keçmir
INVARIANT: state.totalCorrect <= state.totalAnswered

-- Xüsusiyyət 6: Fayl format etibarlılığı
-- Naməlum format üçün uğurlu nəticə qaytarılmır
FORALL file WHERE detectFormat(file) EQUALS "unknown" :
  parseFile(file).success EQUALS FALSE
```

---

## Xəta Halları

| Xəta Ssenarisi | Şərt | Cavab | Bərpa |
|---|---|---|---|
| Dəstəklənməyən format | `detectFormat → "unknown"` | `ParseResult(success=false)` | İstifadəçiyə mesaj göstər, yenidən yükləməyə icazə ver |
| Boş fayl | `rawText.trim() === ""` | `ParseResult(success=false)` | "Fayl boşdur" mesajı |
| Sual tapılmadı | `questions.length === 0` | `ParseResult(success=false)` | "Format tanınmadı" mesajı, nümunə göstər |
| Cavabsız sual | `options` içdə `isCorrect=true` yoxdur | Sual keçilə bilər | Feedback göstərilmir, növbəti düyməsi aktiv qalır |
| mammoth.js xətası | Pozulmuş `.docx` faylı | `Promise.reject(error)` | "Fayl oxuna bilmədi" mesajı |
| PDF.js xətası | Şifrəli/pozulmuş `.pdf` | `Promise.reject(error)` | "Fayl oxuna bilmədi" mesajı |

---

## İstifadə Nümunəsi

```pascal
-- 1. Fayl yüklənməsi
file   ← userFileInput.files[0]
result ← AWAIT parseFile(file)

IF result.success EQUALS FALSE THEN
  showError(result.error)
  RETURN
END IF

-- 2. Quiz başlatma
shuffled ← shuffleQuestions(result.questions)
state    ← initState(shuffled)

-- 3. İlk sualın göstərilməsi
renderQuestion(state.questions[state.currentIndex], state)

-- 4. Cavab seçimi
ON optionClick(selectedLetter) DO
  answerResult ← submitAnswer(state, currentQuestion.id, selectedLetter)
  renderFeedback(currentQuestion, answerResult)
END ON

-- 5. Naviqasiya
ON nextButtonClick() DO
  hasNext ← nextQuestion(state)
  IF hasNext THEN
    renderQuestion(state.questions[state.currentIndex], state)
  ELSE
    renderResultScreen(getResult(state))
  END IF
END ON

ON prevButtonClick() DO
  hasPrev ← prevQuestion(state)
  IF hasPrev THEN
    renderQuestion(state.questions[state.currentIndex], state)
  END IF
END ON
```

---

## Asılılıqlar

| Kitabxana | Versiya | Məqsəd | Yükləmə |
|---|---|---|---|
| mammoth.js | `^1.7.0` | `.docx` → plain text çevrilməsi | CDN (jsDelivr) |
| PDF.js | `^4.x` | `.pdf` → plain text çevrilməsi | CDN (Mozilla) |

Hər iki kitabxana brauzerdə işləyir — Node.js və ya backend tələb olunmur.
