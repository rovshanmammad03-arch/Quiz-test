# İcra Planı: Quiz Test Saytı

## Tapşırıqlar

- [ ] 1. Layihə Skeleti və Əsas HTML Quruluşu
  - [ ] 1.1 `index.html` faylını yarat: fayl yükləmə, quiz, nəticə bölmələri üçün əsas HTML quruluşu
  - [ ] 1.2 `styles.css` faylını yarat: kart əsaslı layout, yuvarlaq küncler, düymə stilləri, yaşıl/qırmızı feedback rəngləri, responsive dizayn
  - [ ] 1.3 `app.js` faylını yarat: modul koordinasiyası, fayl input event listener, ekran keçid məntiqi

- [ ] 2. Fayl Parser Modulu (`fileParser.js`)
  - [ ] 2.1 `detectFormat(file)` funksiyasını yaz: fayl adı uzantısına görə `"docx"`, `"pdf"` və ya `"unknown"` qaytarır
  - [ ] 2.2 `parseDOCX(file)` async funksiyasını yaz: mammoth.js vasitəsilə `.docx` faylını oxuyub xam mətn qaytarır
  - [ ] 2.3 `parsePDF(file)` async funksiyasını yaz: PDF.js vasitəsilə bütün səhifələri oxuyub birləşdirilmiş mətn qaytarır; dövr invariantını qoruyur
  - [ ] 2.4 `extractQuestions(rawText)` funksiyasını yaz: sual, variant və cavab regex nümunələri ilə `Question[]` çıxarır; `originalIndex` saxlanılır
  - [ ] 2.5 `parseFile(file)` async funksiyasını yaz: `detectFormat`, `parseDOCX`/`parsePDF` və `extractQuestions`-ı birləşdirir, `ParseResult` qaytarır
  - [ ] 2.6 Xəta hallarını idarə et: dəstəklənməyən format, boş fayl, sual tapılmadı, oxuma xətaları

- [ ] 3. Quiz Engine Modulu (`quizEngine.js`)
  - [ ] 3.1 `shuffleQuestions(questions)` funksiyasını yaz: Fisher-Yates alqoritmi, orijinal massivi dəyişdirmir, `shuffledOrder` sahəsini yeniləyir
  - [ ] 3.2 `initState(questions)` funksiyasını yaz: başlanğıc `QuizState` obyektini qaytarır (`currentIndex=0`, boş `answers` map, sayğaclar sıfır)
  - [ ] 3.3 `submitAnswer(state, questionId, selectedLetter)` funksiyasını yaz: cavabı qeyd edir, `totalAnswered`/`totalCorrect`-i yeniləyir, `AnswerResult` qaytarır; idempotent qoruma tətbiq et
  - [ ] 3.4 `nextQuestion(state)` funksiyasını yaz: `currentIndex`-i artırır; son sualdasa `isFinished=true` edir, `Boolean` qaytarır
  - [ ] 3.5 `prevQuestion(state)` funksiyasını yaz: `currentIndex`-i azaldır; ilk sualdasa state dəyişmir, `Boolean` qaytarır
  - [ ] 3.6 `getResult(state)` funksiyasını yaz: `{ total, correct, percentage }` qaytarır; `total=0` halını idarə edir

- [ ] 4. Renderer Modulu (`renderer.js`)
  - [ ] 4.1 `renderUploadScreen()` funksiyasını yaz: DOM-u fayl yükləmə ekranına keçirir, əvvəlki vəziyyəti təmizləyir
  - [ ] 4.2 `renderQuestion(question, state)` funksiyasını yaz: "Original nömrə: X", sual mətni, variant düymələri, "X / N" irəliləyişi, naviqasiya düymələri göstərir; artıq cavablandırılmış suallar üçün seçilmiş variantı işarələyir
  - [ ] 4.3 `renderFeedback(question, answerResult)` funksiyasını yaz: düzgün variantı yaşıl, yanlışı qırmızı rənglə vurğulayır; feedback mesajı göstərir; bütün variantları deaktiv edir
  - [ ] 4.4 `renderResultScreen(result)` funksiyasını yaz: "Test Tamamlandı!", "Düzgün: X / N (YY%)", "Yenidən Başla" düyməsi göstərir
  - [ ] 4.5 Yükləmə göstəricisi (loading spinner) əlavə et: fayl emal edilərkən görünür

- [ ] 5. Tətbiq Koordinasiyası (`app.js` tamamlanması)
  - [ ] 5.1 Fayl seçim event-ini `parseFile`-a bağla, xəta hallarını `renderUploadScreen`-ə ötür
  - [ ] 5.2 Parse uğurlu olduqda `shuffleQuestions` → `initState` → `renderQuestion` axınını qur
  - [ ] 5.3 Variant seçim event-lərini `submitAnswer` → `renderFeedback`-ə bağla
  - [ ] 5.4 "Növbəti →" düyməsini `nextQuestion`-a bağla; son sualdasa `renderResultScreen`-i çağır
  - [ ] 5.5 "← Əvvəlki" düyməsini `prevQuestion`-a bağla; ilk sualdasa düyməni deaktiv et
  - [ ] 5.6 "Yenidən Başla" düyməsini `renderUploadScreen`-ə bağla, vəziyyəti tam sıfırla

- [ ] 6. CDN İnteqrasiyası və Test
  - [ ] 6.1 `index.html`-ə mammoth.js CDN linkini (jsDelivr, `^1.7.0`) əlavə et
  - [ ] 6.2 `index.html`-ə PDF.js CDN linkini (Mozilla, `^4.x`) əlavə et; worker path-ı konfiqurasiya et
  - [ ] 6.3 Nümunə `.docx` test faylı ilə `extractQuestions`-ı yoxla: `1.`, `1)`, `Sual 1:` formatları
  - [ ] 6.4 Nümunə `.pdf` test faylı ilə PDF parse axınını yoxla
  - [ ] 6.5 Fisher-Yates alqoritmini yoxla: qarışdırılmış massiv uzunluğu orijinala bərabərdir, orijinal dəyişmir
  - [ ] 6.6 `submitAnswer` idempotent qorumasını yoxla: ikinci çağırış state-i dəyişdirmir
  - [ ] 6.7 Xəta hallarını yoxla: dəstəklənməyən format, boş fayl, pozulmuş fayl
  - [ ] 6.8 Mobil responsive dizaynı yoxla: müxtəlif ekran ölçülərində interfeys düzgün görünür
