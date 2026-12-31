/* ==========================================================================
   TypeCraft — script.js
   Vanilla JavaScript. No dependencies, no build step.
   ========================================================================== */
function computeWPM(correctChars, seconds) {
  if (!seconds || seconds <= 0) return 0;
  return (correctChars / 5) / (seconds / 60);
}

(function () {
  'use strict';

  /* ======================================================================
     1. LESSON CONTENT
     Edit / add lessons here. Each lesson needs:
       name  → label shown on the navigation button
       hint  → one-line instruction shown above the text
       text  → the exact target text the user must type
     ====================================================================== */
  const LESSONS = [
    {
      id: 'home',
      name: '1 · Home Row',
      hint: 'Rest your fingers on A S D F and J K L ; — keep them anchored there.',
      text: 'asdf jkl; fdsa ;lkj sad lad dad add ask all fall fad lass flask salad dash half glass'
    },
    {
      id: 'top',
      name: '2 · Top Row',
      hint: 'Reach up from the home row to Q W E R T Y U I O P, then return.',
      text: 'type your quiet power write pretty tower trip out put our toy top pottery require property'
    },
    {
      id: 'bottom',
      name: '3 · Bottom Row',
      hint: 'Reach down from the home row to Z X C V B N M.',
      text: 'zxcvbnm zxcvbnm cab can man ban van box zoo bun mix vex zap'
    },
    {
      id: 'numbers',
      name: '4 · Numbers & Punctuation',
      hint: 'Use the number row and the common punctuation keys. Shift for capitals.',
      text: "I have 3 cats, 2 dogs, and 1 bird. Is it 50% off? Yes! (Maybe.) It's 4:30 p.m. - no; wait."
    },
    {
      id: 'sentences',
      name: '5 · Sentences',
      hint: 'Type real sentences at a steady rhythm. Aim for zero errors.',
      text: 'The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs. A journey of a thousand miles begins with a single step.'
    }
  ];

  /* Word pool for the optional "Word Drop" game mode. */
  const GAME_WORDS = [
    'cat', 'dog', 'run', 'sun', 'map', 'tree', 'code', 'fast', 'key', 'type',
    'word', 'line', 'home', 'jump', 'lamp', 'note', 'page', 'quick', 'river',
    'stone', 'green', 'light', 'music', 'paper', 'cloud', 'water', 'brain',
    'smile', 'frame', 'shift', 'space'
  ];

  const GAME_DURATION = 60;   // seconds
  const GAME_LIVES    = 3;

  /* ======================================================================
     2. DOM REFERENCES
     ====================================================================== */
  const el = function (id) { return document.getElementById(id); };

  const lessonNav      = el('lessonNav');
  const typingPanel    = el('typingPanel');
  const textDisplay    = el('textDisplay');
  const hiddenInput    = el('hiddenInput');
  const lessonHint     = el('lessonHint');

  const statWpm        = el('statWpm');
  const statAccuracy   = el('statAccuracy');
  const statKeyAcc     = el('statKeyAccuracy');
  const statErrors     = el('statErrors');
  const statTime       = el('statTime');

  const btnRestart     = el('btnRestart');
  const btnStop        = el('btnStop');

  const summaryPanel   = el('summaryPanel');
  const summaryTitle   = el('summaryTitle');
  const summaryNote    = el('summaryNote');
  const sumWpm         = el('sumWpm');
  const sumAccuracy    = el('sumAccuracy');
  const sumKeyAcc      = el('sumKeyAccuracy');
  const sumErrors      = el('sumErrors');
  const sumTime        = el('sumTime');
  const btnSummaryRestart = el('btnSummaryRestart');
  const btnSummaryNext    = el('btnSummaryNext');

  const gamePanel      = el('gamePanel');
  const gameField      = el('gameField');
  const gameScoreEl    = el('gameScore');
  const gameLivesEl    = el('gameLives');
  const gameTimeEl     = el('gameTime');
  const gameBufferEl   = el('gameBuffer');
  const gameResult     = el('gameResult');
  const gameResultTitle= el('gameResultTitle');
  const gameResultText = el('gameResultText');
  const btnGameClose   = el('btnGameClose');

  /* ======================================================================
     3. STATE
     ====================================================================== */
  const state = {
    lessonIndex: 0,
    target: '',
    typed: '',
    started: false,
    finished: false,
    startTime: 0,
    endTime: 0,
    tickId: null,
    totalKeystrokes: 0,
    correctKeystrokes: 0
  };

  const game = {
    running: false,
    words: [],
    score: 0,
    lives: GAME_LIVES,
    timeLeft: GAME_DURATION,
    buffer: '',
    spawnTimer: 0,
    lastTs: 0,
    rafId: null,
    countdownId: null
  };

  /* ======================================================================
     4. HELPERS
     ====================================================================== */

  /**
   * Compare a typed character against a target character.
   * - If the target is an UPPERCASE letter, the user MUST type uppercase.
   * - If the target is a lowercase letter, Caps Lock is ignored.
   * - Everything else (digits, punctuation, spaces) must match exactly.
   */
  function charMatches(typedChar, targetChar) {
    if (targetChar >= 'A' && targetChar <= 'Z') return typedChar === targetChar;
    if (targetChar >= 'a' && targetChar <= 'z') return typedChar.toLowerCase() === targetChar;
    return typedChar === targetChar;
  }

  function formatTime(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  function setCaretToEnd() {
    const len = hiddenInput.value.length;
    try { hiddenInput.setSelectionRange(len, len); } catch (_) { /* ignore */ }
  }

  function focusInput() {
    try { hiddenInput.focus({ preventScroll: true }); } catch (_) { hiddenInput.focus(); }
    setCaretToEnd();
  }

  /* ======================================================================
     5. STATISTICS
     ====================================================================== */

  /**
   * Returns all derived metrics for the current lesson state.
   *
   * WPM  = (correctly typed characters ÷ 5) ÷ elapsed minutes
   * Accuracy (official) = final correct characters ÷ total target characters × 100
   * Keystroke accuracy  = correct keystrokes ÷ total keystrokes × 100
   */
  function computeStats() {
    const target = state.target;
    const typed  = state.typed;

    let correct = 0;
    let wrong   = 0;

    const comparable = Math.min(typed.length, target.length);
    for (let i = 0; i < comparable; i++) {
      if (charMatches(typed[i], target[i])) correct++;
      else wrong++;
    }
    if (typed.length > target.length) {
      wrong += typed.length - target.length;
    }

    let elapsedMs = 0;
    if (state.started) {
      const now = state.finished ? state.endTime : Date.now();
      elapsedMs = Math.max(0, now - state.startTime);
    }

    const wpm = computeWPM(correct, elapsedMs / 1000);

    const accuracy = target.length > 0 ? (correct / target.length) * 100 : 0;

    const keyAccuracy = state.totalKeystrokes > 0
      ? (state.correctKeystrokes / state.totalKeystrokes) * 100
      : 100;

    return { correct: correct, wrong: wrong, elapsedMs: elapsedMs, wpm: wpm, accuracy: accuracy, keyAccuracy: keyAccuracy };
  }

  /* ======================================================================
     6. RENDERING
     ====================================================================== */

  function renderText() {
    const target = state.target;
    const typed  = state.typed;

    const frag = document.createDocumentFragment();

    for (let i = 0; i < target.length; i++) {
      const targetChar = target[i];
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = targetChar;
      if (targetChar === ' ') span.classList.add('space');

      if (i < typed.length) {
        span.classList.add(charMatches(typed[i], targetChar) ? 'correct' : 'incorrect');
      } else if (i === typed.length && !state.finished) {
        span.classList.add('current');
      } else {
        span.classList.add('pending');
      }

      frag.appendChild(span);
    }

    textDisplay.textContent = '';
    textDisplay.appendChild(frag);
    scrollCurrentIntoView();
  }

  function scrollCurrentIntoView() {
    const current = textDisplay.querySelector('.char.current');
    if (!current) return;
    const top = current.offsetTop;
    const bottom = top + current.offsetHeight;
    if (top < textDisplay.scrollTop ||
        bottom > textDisplay.scrollTop + textDisplay.clientHeight) {
      textDisplay.scrollTop = top - textDisplay.clientHeight / 2;
    }
  }

  function renderStats() {
    const s = computeStats();

    statWpm.textContent = state.started ? String(Math.round(s.wpm)) : '0';

    if (state.started) {
      statAccuracy.textContent = s.accuracy.toFixed(1) + '%';
      statKeyAcc.textContent   = s.keyAccuracy.toFixed(1) + '%';
      statTime.textContent     = formatTime(s.elapsedMs);
    } else {
      statAccuracy.textContent = '—';
      statKeyAcc.textContent   = '—';
      statTime.textContent     = '0:00';
    }

    statErrors.textContent = String(s.wrong);
  }

  /* ======================================================================
     7. LESSON LIFECYCLE
     ====================================================================== */

  function resetState() {
    state.typed = '';
    state.started = false;
    state.finished = false;
    state.startTime = 0;
    state.endTime = 0;
    state.totalKeystrokes = 0;
    state.correctKeystrokes = 0;
    stopTimer();
  }

  function loadLesson(index) {
    if (game.running) closeGame();

    state.lessonIndex = index;
    state.target = LESSONS[index].text;
    resetState();

    hiddenInput.value = '';

    lessonHint.textContent = LESSONS[index].hint;
    summaryPanel.classList.add('hidden');

    updateNav();
    renderText();
    renderStats();
    focusInput();
  }

  function restartLesson() {
    loadLesson(state.lessonIndex);
  }

  function updateNav() {
    const lessonButtons = lessonNav.querySelectorAll('.lesson-btn[data-lesson]');
    lessonButtons.forEach(function (btn) {
      btn.classList.toggle('active', Number(btn.dataset.lesson) === state.lessonIndex);
    });
    const gb = lessonNav.querySelector('.game-btn');
    if (gb) gb.classList.remove('active');
  }

  function startTimer() {
    if (state.started) return;
    state.started = true;
    state.startTime = Date.now();
    state.tickId = window.setInterval(renderStats, 100);
  }

  function stopTimer() {
    if (state.tickId !== null) {
      window.clearInterval(state.tickId);
      state.tickId = null;
    }
  }

  function finishLesson(stoppedByUser) {
    if (state.finished) return;
    if (!state.started) return; // nothing typed yet — nothing to finish

    state.finished = true;
    state.endTime = Date.now();
    stopTimer();

    renderText();
    renderStats();
    showSummary(stoppedByUser);
  }

  function showSummary(stoppedByUser) {
    const s = computeStats();

    summaryTitle.textContent = stoppedByUser ? 'Lesson stopped' : 'Lesson complete';

    if (stoppedByUser) {
      summaryNote.textContent =
        'You stopped the lesson. The numbers below reflect exactly what you had typed at that moment.';
    } else if (s.wrong === 0) {
      summaryNote.textContent = 'Perfect run — no mismatched characters. Outstanding!';
    } else if (s.accuracy >= 95) {
      summaryNote.textContent = 'Great job. Nearly flawless — push the speed up a little next time.';
    } else if (s.accuracy >= 85) {
      summaryNote.textContent = 'Solid work. Slow down slightly and aim for a cleaner run.';
    } else {
      summaryNote.textContent = 'Keep practising — accuracy matters more than raw speed right now.';
    }

    sumWpm.textContent       = s.wpm.toFixed(1);
    sumAccuracy.textContent  = s.accuracy.toFixed(1) + '%';
    sumKeyAcc.textContent    = s.keyAccuracy.toFixed(1) + '%';
    sumErrors.textContent    = String(s.wrong);
    sumTime.textContent      = formatTime(s.elapsedMs);

    summaryPanel.classList.remove('hidden');
  }

  /* ======================================================================
     8. KEYBOARD HANDLING (lesson mode)
     ====================================================================== */

  const BLOCKED_NAV_KEYS = [
    'Home', 'End', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
    'PageUp', 'PageDown'
  ];

  function onKeyDown(event) {
    if (game.running) return;

    // Never let the browser leave the field via Tab.
    if (event.key === 'Tab') {
      event.preventDefault();
      return;
    }

    // Block paste shortcut.
    if ((event.ctrlKey || event.metaKey) && (event.key === 'v' || event.key === 'V')) {
      event.preventDefault();
      return;
    }

    // Keep the caret pinned to the end of the input.
    if (BLOCKED_NAV_KEYS.indexOf(event.key) !== -1) {
      event.preventDefault();
      setCaretToEnd();
      return;
    }

    if (state.finished) {
      if (event.key === 'Enter') {
        event.preventDefault();
        restartLesson();
      }
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (!state.started) startTimer();

      const position = state.typed.length;
      const expected = state.target[position];

      state.totalKeystrokes += 1;
      if (expected !== undefined && charMatches(event.key, expected)) {
        state.correctKeystrokes += 1;
      }
    }
  }

  function onInput() {
    if (game.running) return;

    if (state.finished) {
      hiddenInput.value = state.typed;
      setCaretToEnd();
      return;
    }

    let value = hiddenInput.value.replace(/[\r\n]/g, '');
    if (value.length > state.target.length) {
      value = value.slice(0, state.target.length);
    }

    state.typed = value;
    if (hiddenInput.value !== value) hiddenInput.value = value;
    setCaretToEnd();

    // Fallback: if the timer somehow hasn't started yet, start it now.
    if (!state.started && value.length > 0) startTimer();

    renderText();
    renderStats();

    if (value.length >= state.target.length && state.target.length > 0) {
      finishLesson(false);
    }
  }

  /* ======================================================================
     9. WORD DROP — optional game mode
     ====================================================================== */

  function startGame() {
    stopTimer();
    summaryPanel.classList.add('hidden');

    state.finished = true;   // freeze the lesson while the game runs
    document.body.classList.add('game-active');
    gamePanel.classList.remove('hidden');
    gameResult.classList.add('hidden');

    // Clear any leftover words.
    gameField.textContent = '';
    game.words = [];
    game.score = 0;
    game.lives = GAME_LIVES;
    game.timeLeft = GAME_DURATION;
    game.buffer = '';
    game.spawnTimer = 0;
    game.lastTs = 0;
    game.running = true;

    gameScoreEl.textContent  = '0';
    gameLivesEl.textContent  = String(GAME_LIVES);
    gameTimeEl.textContent   = String(GAME_DURATION);
    gameBufferEl.textContent = '—';

    hiddenInput.blur();

    // Spawn the first word immediately.
    spawnWord();

    game.rafId = window.requestAnimationFrame(gameLoop);

    game.countdownId = window.setInterval(function () {
      if (!game.running) return;
      game.timeLeft -= 1;
      gameTimeEl.textContent = String(Math.max(0, game.timeLeft));
      if (game.timeLeft <= 0) endGame('time');
    }, 1000);
  }

  function gameLoop(timestamp) {
    if (!game.running) return;

    if (!game.lastTs) game.lastTs = timestamp;
    const dt = Math.min(0.05, (timestamp - game.lastTs) / 1000);
    game.lastTs = timestamp;

    // Spawn new words on a timer that tightens as the game progresses.
    game.spawnTimer += dt;
    const spawnInterval = Math.max(0.6, 1.4 - (GAME_DURATION - game.timeLeft) * 0.01);
    if (game.spawnTimer >= spawnInterval) {
      game.spawnTimer = 0;
      spawnWord();
    }

    const fieldHeight = gameField.clientHeight;

    for (let i = game.words.length - 1; i >= 0; i--) {
      const word = game.words[i];
      word.y += word.speed * dt;

      if (word.y > fieldHeight) {
        removeWord(i, false);
        loseLife();
        if (!game.running) return;
      } else {
        word.el.style.transform = 'translate(' + word.x + 'px,' + word.y + 'px)';
      }
    }

    game.rafId = window.requestAnimationFrame(gameLoop);
  }

  function spawnWord() {
    const text = GAME_WORDS[Math.floor(Math.random() * GAME_WORDS.length)];

    const node = document.createElement('div');
    node.className = 'game-word';
    node.textContent = text;
    node.style.transform = 'translate(-9999px, 0)';
    gameField.appendChild(node);

    const fieldWidth = gameField.clientWidth;
    const wordWidth  = node.offsetWidth || 90;
    const x = Math.random() * Math.max(0, fieldWidth - wordWidth - 12) + 6;
    const y = -34;

    // Speed grows as the clock runs down.
    const elapsedFactor = GAME_DURATION - game.timeLeft;
    const speed = 32 + Math.random() * 24 + elapsedFactor * 0.45;

    node.style.transform = 'translate(' + x + 'px,' + y + 'px)';

    game.words.push({ text: text, el: node, x: x, y: y, speed: speed });
    highlightWords();
  }

  function removeWord(index, wasHit) {
    const word = game.words[index];
    if (!word) return;

    if (wasHit) {
      word.el.classList.add('hit');
      const node = word.el;
      window.setTimeout(function () { node.remove(); }, 260);
    } else {
      word.el.remove();
    }
    game.words.splice(index, 1);
  }

  function loseLife() {
    game.lives -= 1;
    gameLivesEl.textContent = String(Math.max(0, game.lives));
    if (game.lives <= 0) endGame('lives');
  }

  function highlightWords() {
    const buffer = game.buffer;

    for (let i = 0; i < game.words.length; i++) {
      const word = game.words[i];
      if (buffer.length > 0 && word.text.indexOf(buffer) === 0) {
        word.el.classList.add('active');
        word.el.textContent = '';
        const matched = document.createElement('span');
        matched.className = 'matched';
        matched.textContent = word.text.slice(0, buffer.length);
        word.el.appendChild(matched);
        word.el.appendChild(document.createTextNode(word.text.slice(buffer.length)));
      } else {
        word.el.classList.remove('active');
        word.el.textContent = word.text;
      }
    }

    gameBufferEl.textContent = buffer.length ? buffer : '—';
  }

  function onGameKeyDown(event) {
    if (!game.running) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      endGame('quit');
      return;
    }

    if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;

    event.preventDefault();
    game.buffer += event.key.toLowerCase();

    // Look for an exact match — prefer the lowest word on screen.
    let hitIndex = -1;
    for (let i = 0; i < game.words.length; i++) {
      if (game.words[i].text === game.buffer) {
        if (hitIndex === -1 || game.words[i].y > game.words[hitIndex].y) hitIndex = i;
      }
    }

    if (hitIndex >= 0) {
      removeWord(hitIndex, true);
      game.buffer = '';
      game.score += 10;
      gameScoreEl.textContent = String(game.score);
      highlightWords();
      return;
    }

    const stillPossible = game.words.some(function (w) {
      return w.text.indexOf(game.buffer) === 0;
    });

    if (!stillPossible) game.buffer = '';
    highlightWords();
  }

  function endGame(reason) {
    if (!game.running) return;

    game.running = false;
    window.cancelAnimationFrame(game.rafId);
    window.clearInterval(game.countdownId);

    gameResult.classList.remove('hidden');

    if (reason === 'quit') {
      gameResultTitle.textContent = 'Game ended';
      gameResultText.textContent  = 'You quit. Final score: ' + game.score + '.';
    } else if (reason === 'lives') {
      gameResultTitle.textContent = 'No lives left';
      gameResultText.textContent  = 'Final score: ' + game.score + '. Try again!';
    } else {
      gameResultTitle.textContent = "Time's up!";
      gameResultText.textContent  = 'Final score: ' + game.score + '.';
    }
  }

  function closeGame() {
    game.running = false;
    if (game.rafId) window.cancelAnimationFrame(game.rafId);
    if (game.countdownId) window.clearInterval(game.countdownId);
    game.rafId = null;
    game.countdownId = null;

    document.body.classList.remove('game-active');
    gamePanel.classList.add('hidden');
    gameResult.classList.add('hidden');
    gameField.textContent = '';
    game.words = [];
    game.buffer = '';
  }

  /* ======================================================================
     10. NAVIGATION & EVENT BINDING
     ====================================================================== */

  function buildNav() {
    LESSONS.forEach(function (lesson, i) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lesson-btn';
      btn.dataset.lesson = String(i);
      btn.textContent = lesson.name;
      btn.addEventListener('click', function () { loadLesson(i); });
      lessonNav.appendChild(btn);
    });

    const gameBtn = document.createElement('button');
    gameBtn.type = 'button';
    gameBtn.className = 'lesson-btn game-btn';
    gameBtn.textContent = '🎮 Word Drop (game)';
    gameBtn.addEventListener('click', function () {
      lessonNav.querySelectorAll('.lesson-btn').forEach(function (b) {
        b.classList.remove('active');
      });
      gameBtn.classList.add('active');
      startGame();
    });
    lessonNav.appendChild(gameBtn);
  }

  function bindEvents() {
    /* --- lesson input --- */
    hiddenInput.addEventListener('keydown', onKeyDown);
    hiddenInput.addEventListener('input', onInput);

    hiddenInput.addEventListener('paste', function (e) { e.preventDefault(); });
    hiddenInput.addEventListener('drop',  function (e) { e.preventDefault(); });

    hiddenInput.addEventListener('focus', function () {
      typingPanel.classList.add('focused');
    });
    hiddenInput.addEventListener('blur', function () {
      typingPanel.classList.remove('focused');
    });

    /* Clicking anywhere on the typing panel re-focuses the hidden input. */
    typingPanel.addEventListener('mousedown', function (e) {
      if (game.running) return;
      e.preventDefault();
      focusInput();
    });

    /* Block paste globally as well. */
    document.addEventListener('paste', function (e) { e.preventDefault(); });

    /* --- control buttons --- */
    btnRestart.addEventListener('click', restartLesson);
    btnStop.addEventListener('click', function () { finishLesson(true); });

    btnSummaryRestart.addEventListener('click', restartLesson);
    btnSummaryNext.addEventListener('click', function () {
      const next = (state.lessonIndex + 1) % LESSONS.length;
      loadLesson(next);
    });

    btnGameClose.addEventListener('click', function () {
      closeGame();
      loadLesson(state.lessonIndex);
    });

    /* --- global game key handling (capture phase) --- */
    document.addEventListener('keydown', onGameKeyDown, true);

    /* Keep the input focused if the window regains focus while on a lesson. */
    window.addEventListener('focus', function () {
      if (!game.running) focusInput();
    });
  }

  /* ======================================================================
     11. INIT
     ====================================================================== */

  function init() {
    buildNav();
    bindEvents();
    loadLesson(0);

    // Give the browser a moment to lay out, then focus again so the user
    // can start typing immediately without clicking.
    window.setTimeout(focusInput, 120);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();