# TypeCraft — Desktop Typing Tutor

A desktop-only typing tutor built with plain HTML, CSS, and vanilla JavaScript. No build step, no backend — just open `index.html` and start typing. Includes five guided lessons, live WPM and accuracy metrics, error highlighting, and an optional "Word Drop" mini-game.

\---

## Table of Contents

* [Run Locally](#run-locally)
* [Deploy to a Static Host](#deploy-to-a-static-host)
* [WPM Formula](#wpm-formula)
* [Accuracy Formulas](#accuracy-formulas)
* [Project Structure](#project-structure)
* [How to Add or Edit Lessons](#how-to-add-or-edit-lessons)
* [Known Limitations](#known-limitations)

\---

## Run Locally

No dependencies, no build step required.

1. Download or clone this repository.
2. Double-click `index.html` to open it in a modern browser (Chrome, Edge, Firefox, or Safari).
3. Optionally, serve it through any static server (recommended to avoid some browsers' local-file restrictions):

```bash
   # If you have Python
   python -m http.server 8080
   # Then visit http://localhost:8080
   ```

```bash
   # If you have Node.js
   npx serve .
   ```

4. The typing area auto-focuses on load — just start typing.

> This app is designed for a \\\\\\\*\\\\\\\*physical desktop or laptop keyboard\\\\\\\*\\\\\\\*. Below 900px width, a notice appears instead of the practice UI.

\---

## Deploy to a Static Host

This project is pure static assets and can be deployed anywhere. Steps for three common platforms:

### GitHub Pages

1. Push the project files to a GitHub repository (e.g., the `main` branch).
2. Go to the repo's **Settings → Pages**.
3. Under **Source**, choose `Deploy from a branch`, select `main` and `/ (root)`.
4. Wait 1–2 minutes, then visit `https://<your-username>.github.io/<repo-name>/`.

### Netlify

1. Log in to Netlify and go to the **Sites** page.
2. Drag and drop the project folder onto the **Drag and drop your site output folder here** area.
3. Or connect a Git repo: leave the build command empty and set the publish directory to `.`.
4. Netlify will provide a `\\\\\\\*.netlify.app` URL.

### Vercel

1. Log in to Vercel and click **Add New… → Project**.
2. Import your Git repository.
3. Set Framework Preset to **Other**, leave the Build Command empty, and leave the Output Directory empty or set it to `.`.
4. Click Deploy to get a `\\\\\\\*.vercel.app` URL.

> None of these require a backend, database, or environment variables.

\---

## WPM Formula

The app uses the standard English typing test formula:

```
WPM = (correct characters ÷ 5) ÷ elapsed minutes
```

* **5** is the average length of a standard English word.
* **Correct characters** are the characters that remain in the text and match the target, counted character-by-character (spaces and punctuation included).
* The timer starts on the **first keystroke** and stops when the lesson is completed or the user clicks **Stop**.

### Example: 150 characters in 60 seconds = 30 WPM

If you correctly type 150 characters in 60 seconds:

```
WPM = (150 ÷ 5) ÷ (60 ÷ 60)
    = 30 ÷ 1
    = 30 WPM
```

### Verify in the console

The formula is exposed as a global function at the top of `script.js`. Open DevTools (`F12`) and run:

```js
computeWPM(150, 60)   // → 30
computeWPM(100, 30)   // → 40
computeWPM(250, 120)  // → 25
computeWPM(0, 60)     // → 0
```

\---

## Accuracy Formulas

The app displays **two distinct accuracy metrics** side by side, each with a clear label so they can't be confused.

### 1\. Official Accuracy

```
Official Accuracy = final correct characters ÷ total target characters × 100%
```

* Measures the **final result**: no matter how many times you mistyped or pressed Backspace during the run, only the correct characters left at the end count.
* Example: target text has 70 characters, and you finish with 63 correct:

```
  63 ÷ 70 × 100% = 90.0%
  ```

* Verify in the console:

```js
  computeAccuracy(63, 70)   // → 90
  ```

### 2\. Keystroke Accuracy

```
Keystroke Accuracy = correct keystrokes ÷ total keystrokes × 100%
```

* Measures the **typing process**: how often each key you pressed was the right one. Backspaces and corrections all count toward total keystrokes.
* Example: you pressed 80 keys total, 63 of which were correct:

```
  63 ÷ 80 × 100% = 78.75%
  ```

* Verify in the console:

```js
  computeKeystrokeAccuracy(63, 80)   // → 78.75
  ```

### Difference Between the Two

|Metric|What it measures|Effect of Backspace|Use case|
|-|-|-|-|
|Official Accuracy|Quality of the final text|Does not change the final character count|Judge lesson completion quality|
|Keystroke Accuracy|Finger accuracy during typing|Increases total keystrokes, lowers the metric|Judge consistency of your typing feel|

\---

## Project Structure

```
.
├── index.html      # Page structure: nav, stat bar, typing area, summary panel, game panel
├── style.css       # All styles: dark theme, character highlighting, small-screen notice, game animations
├── script.js       # All logic: lesson data, state machine, stats formulas, key handling, game loop
└── README.md       # This file
```

* `index.html` references no external libraries or CDNs — fully offline-capable.
* `style.css` defines its theme through CSS variables; change the values in `:root` to re-skin.
* `script.js` is wrapped in an IIFE to avoid polluting the global scope. Only the three formula functions are exposed on `window` for verification.

\---

## How to Add or Edit Lessons

All lesson content lives in the `LESSONS` array near the top of `script.js`. Each lesson is an object:

```javascript
const LESSONS = \\\\\\\[
  {
    id: 'home',                 // Unique identifier (not enforced, but recommended)
    name: '1 · Home Row',       // Label shown on the nav button
    hint: 'Rest your fingers…', // One-line instruction above the typing area
    text: 'asdf jkl; fdsa …'    // Target text the user must type character by character
  },
  // …more lessons
];
```

### Add a New Lesson

Append an object to the end of `LESSONS` — a nav button is generated automatically:

```javascript
{
  id: 'custom',
  name: '6 · Custom Practice',
  hint: 'A custom lesson — take your time.',
  text: 'hello world this is my custom lesson text.'
}
```

Save and refresh — the sixth button appears.

### Edit an Existing Lesson

Modify the `name`, `hint`, or `text` field directly. Notes on `text`:

* Spaces, punctuation, and digits are all treated as target characters and must be typed exactly.
* Case sensitivity: uppercase letters in `text` (such as `I`) must be typed with `Shift`; lowercase letters ignore Caps Lock.

### Adjust the Game Word Pool

The word list used by the game mode is in the `GAME\\\\\\\_WORDS` array — add or remove strings as you like.

### Adjust Game Difficulty

At the top of `script.js`:

```javascript
const GAME\\\\\\\_DURATION = 60;   // Total game length in seconds
const GAME\\\\\\\_LIVES    = 3;    // Lives lost per missed word
```

Word falling speed is controlled by the `speed` formula inside `spawnWord()`; tune the coefficients as needed.

\---

## Known Limitations

* **English only** — Target text, the WPM formula, and character comparison are all based on English ASCII. Non-Latin scripts (Chinese, Japanese, etc.) will not be counted correctly.
* **Physical desktop keyboard only** — The app relies on `keydown` / `input` events and physical keyboard layout; on-screen virtual keyboards give an incomplete experience.
* **No backend, no persistent scores** — All statistics live in page memory and are lost on refresh or close. There is no leaderboard, user account, or history.
* **Browser keyboard event differences** — Browsers handle `keydown`, `key`, `input`, and `beforeinput` slightly differently. IME composition, browser extensions, or OS-level shortcuts can interfere with character capture. Tested on major browsers, but edge cases may require adjusting the event handling.
* **Not suitable for mobile** — Below 900px width, a "please use a desktop device" notice appears; there is no mobile layout.
* **Pasting is disabled** — `Ctrl/Cmd+V` and text drag-and-drop are blocked to keep practice honest. Modify the handlers if you need paste.
* **Timer precision** — The timer uses `Date.now()` with a 100ms `setInterval` refresh; WPM is shown to one decimal place. Fine for daily practice, not for millisecond-level racing.

\---

## License

Free to use for personal study, teaching, or further modification.

