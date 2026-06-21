# Tələblər: Quiz Test Saytı

## Giriş

Bu sənəd `design.md`-dən türədilmiş funksional və qeyri-funksional tələbləri əhatə edir. Tətbiq tam client-side işləyən, fayl yükləmə, sual parseri, qarışdırma alqoritmi, vəziyyət idarəetməsi və cavab doğrulama mexanizmindən ibarət bir quiz sistemidir.

---

## Tələblər

### Tələb 1: Fayl Yükləmə

**İstifadəçi hekayəsi:** İstifadəçi kimi mən `.docx` və ya `.pdf` formatında test faylı yükləmək istəyirəm ki, tətbiq sualları çıxartsın.

#### Qəbul Meyarları

1. GIVEN istifadəçi fayl seçmə düyməsinə basır WHEN `.docx` faylı seçilir THEN tətbiq faylı uğurla emal edir
2. GIVEN istifadəçi fayl seçmə düyməsinə basır WHEN `.pdf` faylı seçilir THEN tətbiq faylı uğurla emal edir
3. GIVEN istifadəçi fayl seçmə düyməsinə basır WHEN dəstəklənməyən format (`.txt`, `.xlsx` və s.) seçilir THEN tətbiq "Dəstəklənməyən fayl formatı" xəta mesajı göstərir
4. GIVEN fayl yükləmə ekranı göstərilirsə WHEN heç bir fayl seçilməyib THEN quiz ekranı görünmür
5. GIVEN fayl seçilir WHEN fayl boşdur (mətn yoxdur) THEN tətbiq "Fayl boşdur" xəta mesajı göstərir

---

### Tələb 2: Sual Parseri

**İstifadəçi hekayəsi:** İstifadəçi kimi mən faylımı yükləyirəm ki, tətbiq sualları və cavab variantlarını avtomatik çıxartsın.

#### Qəbul Meyarları

1. GIVEN etibarlı test faylı yüklənir WHEN sual nömrələri `1.`, `1)` formatındadır THEN tətbiq həmin sualları tanıyır
2. GIVEN etibarlı test faylı yüklənir WHEN sual nömrələri `Sual 1:` formatındadır THEN tətbiq həmin sualları tanıyır
3. GIVEN sual tapılır WHEN cavab variantları `A)`, `A.`, `A -` formatındadır THEN tətbiq variantları çıxarır
4. GIVEN sual tapılır WHEN `Cavab: A` və ya `Düzgün cavab: A` sətri mövcuddur THEN tətbiq həmin variantı `isCorrect=true` kimi işarələyir
5. GIVEN fayl emal edilir WHEN hər sual üçün `originalIndex` saxlanılır THEN bu dəyər orijinal sənəddəki 1-indexed nömrəyə bərabərdir
6. GIVEN fayl emal edilir WHEN heç bir tanınan sual nümunəsi tapılmır THEN tətbiq "Heç bir sual tapılmadı" xəta mesajı göstərir
7. GIVEN `.docx` faylı emal edilir WHEN fayl pozulmuş və ya oxunmaz vəziyyətdədir THEN tətbiq "Fayl oxuna bilmədi" xəta mesajı göstərir
8. GIVEN `.pdf` faylı emal edilir WHEN fayl şifrəli və ya pozulmuşdur THEN tətbiq "Fayl oxuna bilmədi" xəta mesajı göstərir

---

### Tələb 3: Sualların Qarışdırılması

**İstifadəçi hekayəsi:** İstifadəçi kimi mən hər dəfə quizi başlatdığımda sualların fərqli sırada çıxmasını istəyirəm ki, yadda saxlamaq çətin olsun.

#### Qəbul Meyarları

1. GIVEN suallar uğurla parse edilir WHEN quiz başlayır THEN suallar Fisher-Yates alqoritmi ilə qarışdırılır
2. GIVEN `N` sual var WHEN qarışdırma tamamlanır THEN qarışdırılmış massivdəki sual sayı `N`-ə bərabərdir
3. GIVEN suallar qarışdırılır WHEN orijinal massiv mövcuddur THEN orijinal massiv dəyişdirilmir (immutable)
4. GIVEN hər sual WHEN qarışdırılmış sırada yerləşdirilir THEN `shuffledOrder` sahəsi yeni sıra indeksini əks etdirir

---

### Tələb 4: Sual Göstərilməsi

**İstifadəçi hekayəsi:** İstifadəçi kimi mən hər sualı aydın şəkildə görmək istəyirəm, orijinal sənəddəki nömrəsini, sual mətnini və seçim variantlarını görmək istəyirəm.

#### Qəbul Meyarları

1. GIVEN quiz aktiv vəziyyətdədir WHEN sual göstərilir THEN sualın mətni görünür
2. GIVEN sual göstərilir WHEN `originalIndex` saxlanılıb THEN "Original nömrə: X" kiçik mətn kimi sualın üstündə göstərilir
3. GIVEN sual göstərilir WHEN cavab variantları mövcuddur THEN bütün variantlar (A, B, C, D, E) düymə kimi göstərilir
4. GIVEN sual göstərilir WHEN cari sıra `currentIndex` və ümumi say `total` məlumdur THEN "X / N" irəliləyiş göstəricisi görünür
5. GIVEN sual göstərilir WHEN artıq cavablandırılıb THEN seçilmiş variant vizual olaraq işarələnir
6. GIVEN sualın variantları azdırsa (< 2) THEN sual ekranda göstərilmir (keçilir)

---

### Tələb 5: Cavab Seçimi və Dərhal Geri Bildirim

**İstifadəçi hekayəsi:** İstifadəçi kimi mən cavab seçdikdən sonra dərhal düzgün olub-olmadığını bilmək istəyirəm.

#### Qəbul Meyarları

1. GIVEN sual göstərilirsə WHEN istifadəçi bir variant seçir THEN cavab dərhal qiymətləndirilir
2. GIVEN cavab qiymətləndirilir WHEN seçilmiş cavab düzgündür THEN seçilmiş variant yaşıl rənglə vurğulanır və "✓ Düzgün cavab!" mesajı göstərilir
3. GIVEN cavab qiymətləndirilir WHEN seçilmiş cavab yanlışdır THEN seçilmiş variant qırmızı rənglə vurğulanır, düzgün variant yaşıl göstərilir, "✗ Yanlış cavab. Düzgün cavab: [hərf]. [mətn]" mesajı göstərilir
4. GIVEN cavab seçilir WHEN geri bildirim göstərilir THEN bütün digər variantlar deaktiv edilir (yenidən seçim mümkün deyil)
5. GIVEN hər suala WHEN cavab verilir THEN `state.answers` xəritəsinə `questionId → seçilmiş hərf` olaraq qeyd edilir
6. GIVEN hər suala WHEN yalnız bir cavab verilə bilər THEN `submitAnswer` ikinci dəfə çağrıla bilmir (idempotent qoruma)

---

### Tələb 6: Naviqasiya

**İstifadəçi hekayəsi:** İstifadəçi kimi mən suallar arasında irəli-geri hərəkət etmək istəyirəm.

#### Qəbul Meyarları

1. GIVEN quiz aktiv vəziyyətdədir WHEN "Növbəti →" düyməsinə basılır THEN növbəti sual göstərilir
2. GIVEN quiz aktiv vəziyyətdədir WHEN "← Əvvəlki" düyməsinə basılır THEN əvvəlki sual göstərilir
3. GIVEN ilk sual göstərilirsə WHEN "← Əvvəlki" düyməsi görünür THEN düymə deaktiv (disabled) vəziyyətdədir
4. GIVEN son suala cavab verilib WHEN "Növbəti →" düyməsinə basılır THEN nəticə ekranı göstərilir
5. GIVEN əvvəlki suala qayıdılır WHEN o sual artıq cavablandırılıb THEN seçilmiş cavab göstərilir, geri bildirim yenidən aktiv şəkildə göstərilir

---

### Tələb 7: Vəziyyət İdarəetməsi

**İstifadəçi hekayəsi:** Tətbiq kimi mən quiz vəziyyətini ardıcıl izləmək istəyirəm ki, düzgün irəliləyiş məlumatı göstərilsin.

#### Qəbul Meyarları

1. GIVEN quiz aktiv vəziyyətdədir WHEN istənilən anda `totalAnswered` yoxlanılır THEN `state.answers` xəritəsinin ölçüsünə bərabərdir
2. GIVEN quiz aktiv vəziyyətdədir WHEN istənilən anda `totalCorrect` yoxlanılır THEN `totalAnswered`-dən böyük deyil
3. GIVEN `initState` çağrılır WHEN yeni quiz başlayır THEN `currentIndex=0`, `answers={}`, `totalCorrect=0`, `totalAnswered=0`, `isFinished=false` olur
4. GIVEN son sualdan kənara keçilərsə WHEN `nextQuestion` çağrılır THEN `state.isFinished = true` olur

---

### Tələb 8: Nəticə Ekranı

**İstifadəçi hekayəsi:** İstifadəçi kimi mən testi bitirdikdən sonra ümumi nəticəmi görmək istəyirəm.

#### Qəbul Meyarları

1. GIVEN bütün suallar keçilir WHEN nəticə ekranı göstərilir THEN "Test Tamamlandı!" başlığı görünür
2. GIVEN nəticə hesablanır WHEN `getResult` çağrılır THEN `{ total, correct, percentage }` məlumatı qaytarılır
3. GIVEN nəticə ekranı göstərilir WHEN `total > 0` THEN "Düzgün: X / N (YY%)" formatında məlumat göstərilir
4. GIVEN nəticə ekranı göstərilir WHEN "Yenidən Başla" düyməsinə basılır THEN fayl yükləmə ekranı açılır və vəziyyət sıfırlanır

---

### Tələb 9: İstifadəçi İnterfeysi

**İstifadəçi hekayəsi:** İstifadəçi kimi mən Azərbaycan dilinde təmiz, kart əsaslı interfeys görmək istəyirəm.

#### Qəbul Meyarları

1. GIVEN tətbiq açılır WHEN fayl yükləmə ekranı göstərilir THEN bütün mətn Azərbaycan dilindədir
2. GIVEN sual kartı göstərilir WHEN dizayn yüklənir THEN kart əsaslı layout, yuvarlaq küncler olan variant düymələri görünür
3. GIVEN fayl emal edilir WHEN uzun sürür THEN yükləmə göstəricisi (loading spinner) görünür
4. GIVEN xəta baş verir WHEN istifadəçiyə mesaj göstərilir THEN mesaj Azərbaycan dilindədir
5. GIVEN tətbiq istənilən anda açılır WHEN mobil cihazda görüntülənir THEN interfeys responsive şəkildə uyğunlaşır

---

### Tələb 10: Performans və Texniki Məhdudiyyətlər

**İstifadəçi hekayəsi:** Tətbiq kimi mən heç bir backend olmadan tam brauzer daxilında işləmək istəyirəm.

#### Qəbul Meyarları

1. GIVEN tətbiq işə salınır WHEN heç bir server mövcud deyil THEN tətbiq static HTML/CSS/JS olaraq işləyir
2. GIVEN mammoth.js CDN vasitəsilə yüklənir WHEN `.docx` emal edilir THEN kitabxana backend olmadan brauzerda işləyir
3. GIVEN PDF.js CDN vasitəsilə yüklənir WHEN `.pdf` emal edilir THEN kitabxana backend olmadan brauzerda işləyir
4. GIVEN fayl yüklənir WHEN fayl servera göndərilmir THEN bütün emal lokal (client-side) həyata keçirilir
