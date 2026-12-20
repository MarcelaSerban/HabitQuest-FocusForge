# Habit Quest — FocusForge

Aplicație mobilă de urmărit obiceiuri, **offline-first**, cu un strat de joc (XP, nivel, lumi care cresc, bibliotecă de cărți citite).
În interfață aplicația se numește **FocusForge**, iar mascota ei se numește **Fluffy**.

Proiect pentru cursul ASSIST — React Native (Expo) + TypeScript.

## Ce poate face acum

- **Astăzi:** arată obiceiurile scadente azi; bifare cu un singur tap, anulare în aceeași zi. Sub bara de nivel e camera lui Fluffy: goală la început,
  se umple cu lucrurile cumpărate din magazin, iar la fereastră cresc florile primite pentru cărțile terminate. Apăsarea duce în magazin.
  Fiecare bifare dă **30 XP**; XP-ul duce la nivel nou și crește statisticile STR / INT / VIT / SPI.
  Când seria unui obicei ajunge la 3, 7, 14, 30, 60 sau 100 de zile la rând, telefonul vibrează și apare un mesaj.
- **Obiceiuri:** lista obiceiurilor, adăugare, editare, ștergere cu confirmare.
  Fiecare obicei are nume, iconiță, culoare, frecvență (în fiecare zi sau anumite zile Lun–Dum) și, opțional, o oră de reamintire.
- **Detalii obicei:** istoric, serie curentă și serie maximă, calculate din bifări.
- **90 zile:** provocarea de 90 de zile, cu Biblioteca și Magazinul lui Fluffy.
  Zilele reușite aduc ștampile, medalii și accesorii pentru Fluffy. Harta pliată a celor 90 de zile arată drumul și ștampilele.
- **Magazinul lui Fluffy:** fiecare obicei bifat de la începutul provocării aduce o monedă, o sesiune de citit încă 2, iar o carte terminată încă 10; cu 10 monede Fluffy își cumpără un lucru la alegere pentru cameră sau pentru Fluffy când citește (ceai, ochelari, pătură, lampă de citit, pernă, plantă, lumânare, pălărie).
- **Progres:** cardurile cu totalul de bifări și scorul de consecvență din ultimele 30 de zile,
  cel mai bifat obicei și rata de completare pentru fiecare obicei.
- **Biblioteca:** cărțile tale. Adaugi o carte, citești cu un cronometru (15 / 25 / 45 de minute), notezi pagina la care ai ajuns
  și primești XP. Fiecare carte terminată colorează o carte în bibliotecile lui Fluffy (52 de cărți pe an, în 3 biblioteci
  care se deblochează pe rând) și îi schimbă culoarea eșarfei. Din sesiunea de citit poți tipări un semn de carte
  cu jurnalul paginilor citite pe zile.
- **Magazinul tău:** citești și câștigi monede (10 pagini = 1 monedă, o carte terminată = +20). Cu monedele „cumperi” recompensele
  pe care ți le scrii singură, de exemplu o cafea sau o carte nouă.
- **Temă zi / noapte**, comutator în ecranul Astăzi.
- Datele sunt salvate local (SQLite) și rămân după repornirea aplicației.

## Tehnologii

- Expo SDK 58, Expo Router (rute pe fișiere, 4 tab-uri: Astăzi / 90 zile / Obiceiuri / Progres)
- TypeScript
- `expo-sqlite` (bază de date locală, migrări cu `PRAGMA user_version`)
- Zustand (starea obiceiurilor)
- `expo-haptics`, `expo-notifications`, `expo-linear-gradient`

## Structură

```
app/
  _layout.tsx             Stack + inițializarea bazei de date
  (tabs)/                 index (Astăzi), lockin (90 zile), habits (Obiceiuri), stats (Progres)
  habit-form.tsx          formular adăugare / editare
  habit-detail.tsx        detalii și serii pentru un obicei
  library.tsx             Biblioteca
  rewards.tsx             Magazinul de recompense (monede din citit)
  shop.tsx                Magazinul lui Fluffy (lucruri pentru cameră)
  reading.tsx             sesiune de citit și semn de carte
src/
  database/               db.ts (schema și migrările), queries.ts, reading.ts, lockin.ts, rewards.ts, room.ts
  store/useHabitStore.ts  store Zustand (fetch / add / update / delete / toggle)
  lib/                    date, serii, regulile jocului, provocarea de 90 de zile, bibliotecile
  components/             mascota, lumile lui Fluffy, iconițe
  theme.tsx               teme zi / noapte
```

## Baza de date

- `habits` (id, name, icon, color, frequency_type, target_days, reminder_time, created_at)
- `completions` (id, habit_id, completion_date, completed_at)
- `character` (id, level, xp, hp, str, int, vit, spi)
- `books` (id, title, pages, pages_read, color, created_at, finished_at)
- `reading_log` (id, book_id, log_date, pages)
- `rewards` (id, name, price, claimed_at)
- `room_items` (item_id, bought_on)
- `lockin` (id, start_date)

Statisticile din ecranul Progres folosesc `COUNT`, `COUNT(DISTINCT ...)` și `GROUP BY` direct în SQL.

## Cum se rulează

```
npm install
npm install expo-sqlite@58.0.10
npm start
```

Apoi scanează codul QR cu aplicația Expo Go (versiunea 58) sau pornește un emulator Android / simulator iOS.
Pentru varianta web: `npm run web`.

> Notă: pentru Expo Go se folosește `expo-sqlite@58.0.10`; versiunile mai noi nu se potrivesc cu modulul nativ din Expo Go.

## De făcut

- Pierdere de HP când sunt ratate zile
- Widget
