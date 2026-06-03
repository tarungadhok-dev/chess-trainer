/* ============================================================================
 * app.js — UI controller and game flow for the Chess Trainer.
 * Wires the engine (engine.js) and bot (ai.js) to the curriculum
 * (curriculum.js): level select -> lessons (tutorial -> mini-game) -> final
 * game with feedback. Includes a hint system and progress tracking.
 * ==========================================================================*/
(function () {
  'use strict';

  /* ---- Piece glyphs (solid chess symbols, colored by CSS) ---- */
  var GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  var VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  var FILES = 'abcdefgh';

  /* ---- Application state ---- */
  var state = {
    screen: 'home',
    levelKey: null,
    lessonIndex: 0,
    phase: null,            // 'tutorial' | 'mini' | 'final'
    tutorialStep: 0,
    game: null,
    playerColor: 'w',
    botLevel: 'beginner',
    orientation: 'w',
    selected: null,
    legalTargets: [],
    lastMove: null,
    goal: null,
    startBalance: 0,
    checklistDone: {},
    promotedThisGame: false,
    thinking: false,
    finished: false,
    hintIndex: -1,
    hints: [],
    moveList: [],
    isFinalGame: false,
    analysis: null,         // precomputed best-move analysis for the player turn
    feedback: { moves: [], totalLoss: 0, count: 0, worst: null },
    puzzleIndex: 0,         // which puzzle within the current lesson
    finalLevel: 4,         // bot strength (1-8) for the final game
    coachChat: []
  };

  // A lesson may carry a `puzzles` array (new) or a single `miniGame` (legacy).
  function lessonPuzzles(lesson) {
    if (lesson.puzzles && lesson.puzzles.length) return lesson.puzzles;
    if (lesson.miniGame) return [lesson.miniGame];
    return [];
  }

  var STORAGE_KEY = 'chessTrainerProgress_v1';

  /* ======================= Progress persistence ======================= */
  function loadProgress() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveProgress(p) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); } catch (e) { }
  }
  function markComplete(levelKey, id) {
    var p = loadProgress();
    p[levelKey] = p[levelKey] || {};
    p[levelKey][id] = true;
    saveProgress(p);
  }
  function isComplete(levelKey, id) {
    var p = loadProgress();
    return !!(p[levelKey] && p[levelKey][id]);
  }

  /* ======================= Material helpers ======================= */
  function balanceFor(game, color) {
    var mine = 0, theirs = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var pc = game.board[sq];
      if (!pc) continue;
      var v = VALUES[pc.toLowerCase()];
      var c = pc === pc.toUpperCase() ? 'w' : 'b';
      if (c === color) mine += v; else theirs += v;
    }
    return mine - theirs;
  }

  /* ======================= Rendering: screens ======================= */
  var app = document.getElementById('app');

  function render() {
    if (state.screen === 'home') return renderHome();
    if (state.screen === 'lessons') return renderLessonList();
    if (state.screen === 'lesson') return renderLesson();
    if (state.screen === 'report') return renderReport();
    if (state.screen === 'models') return renderModelGames();
    if (state.screen === 'gameplayer') return renderGamePlayer();
  }

  function el(tag, attrs, children) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (children || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }

  function clear() { app.innerHTML = ''; }

  /* ---------------- Home / level select ---------------- */
  function renderHome() {
    clear();
    var header = el('header', { class: 'site-header' }, [
      el('h1', { html: '♟ Chess Trainer' }),
      el('p', { class: 'subtitle', text: 'Learn to play chess through guided lessons, forced-tactic mini-games, and full games with feedback.' })
    ]);

    var cards = el('div', { class: 'level-grid' });
    LEVEL_ORDER.forEach(function (key) {
      var lvl = CURRICULUM[key];
      var prog = loadProgress()[key] || {};
      var total = lvl.lessons.length + 1; // + final game
      var done = lvl.lessons.filter(function (l) { return prog[l.id]; }).length + (prog['final'] ? 1 : 0);
      var pct = Math.round(100 * done / total);
      var card = el('div', { class: 'level-card lvl-' + key, onclick: function () { openLevel(key); } }, [
        el('div', { class: 'level-badge', text: lvl.name }),
        el('h2', { text: lvl.name }),
        el('p', { class: 'tagline', text: lvl.tagline }),
        el('div', { class: 'progress-bar' }, [el('div', { class: 'progress-fill', style: 'width:' + pct + '%' })]),
        el('div', { class: 'progress-label', text: done + ' / ' + total + ' complete' })
      ]);
      cards.appendChild(card);
    });

    // Model Games entry
    var modelsCard = el('div', { class: 'models-banner', onclick: function () { state.screen = 'models'; render(); } }, [
      el('div', { class: 'models-icon', text: '♜' }),
      el('div', { class: 'models-text' }, [
        el('h3', { text: 'Study Model Games' }),
        el('p', { text: 'Replay annotated grandmaster classics move by move — and let the AI coach pull out the key ideas and opening lessons.' })
      ]),
      el('div', { class: 'models-go', text: 'Open →' })
    ]);

    var how = el('div', { class: 'how-it-works' }, [
      el('h3', { text: 'How it works' }),
      el('ol', {}, [
        el('li', { html: '<b>Learn</b> — read a short, illustrated tutorial on a key idea.' }),
        el('li', { html: '<b>Drill</b> — solve a set of puzzles set up to <i>force</i> you to use what you learned, against a bot. The answer is never shown — solve it yourself (hints are there if you\'re stuck).' }),
        el('li', { html: '<b>Play</b> — finish each level with a full game against an adjustable bot (8 strength levels), and get a performance report with notes from an <b>AI coach</b>.' }),
        el('li', { html: '<b>Study</b> — replay annotated <b>model games</b> from the masters and extract ideas with the AI.' })
      ])
    ]);

    app.appendChild(header);
    app.appendChild(cards);
    app.appendChild(modelsCard);
    app.appendChild(how);
  }

  function openLevel(key) {
    state.levelKey = key;
    state.screen = 'lessons';
    render();
  }

  /* ---------------- Lesson list for a level ---------------- */
  function renderLessonList() {
    clear();
    var lvl = CURRICULUM[state.levelKey];
    var prog = loadProgress()[state.levelKey] || {};

    app.appendChild(el('header', { class: 'site-header compact' }, [
      el('button', { class: 'btn ghost back', text: '← Levels', onclick: function () { state.screen = 'home'; render(); } }),
      el('h1', { text: lvl.name + ' Track' }),
      el('p', { class: 'subtitle', text: lvl.tagline })
    ]));

    var list = el('div', { class: 'lesson-list' });
    lvl.lessons.forEach(function (lesson, i) {
      var done = !!prog[lesson.id];
      var prevDone = i === 0 || !!prog[lvl.lessons[i - 1].id];
      var locked = false; // lessons are open; progression encouraged, not forced
      var row = el('div', { class: 'lesson-row' + (done ? ' done' : '') + (locked ? ' locked' : ''), onclick: function () { if (!locked) startLesson(state.levelKey, i); } }, [
        el('div', { class: 'lesson-num', text: done ? '✓' : String(i + 1) }),
        el('div', { class: 'lesson-info' }, [
          el('h3', { text: lesson.title }),
          el('p', { text: lesson.concept })
        ]),
        el('div', { class: 'lesson-go', text: done ? 'Replay' : 'Start' })
      ]);
      list.appendChild(row);
    });

    // Final game row
    var finalDone = !!prog['final'];
    var lessonsAllDone = lvl.lessons.every(function (l) { return prog[l.id]; });
    var finalRow = el('div', { class: 'lesson-row final' + (finalDone ? ' done' : ''), onclick: function () { startFinalGame(state.levelKey); } }, [
      el('div', { class: 'lesson-num', text: finalDone ? '✓' : '♛' }),
      el('div', { class: 'lesson-info' }, [
        el('h3', { text: 'Final Game + Feedback' }),
        el('p', { text: lessonsAllDone ? 'You are ready! Play a full game and get your report.' : 'Play a full game vs the ' + lvl.name + ' bot. (Finish the lessons first for the best experience.)' })
      ]),
      el('div', { class: 'lesson-go', text: 'Play' })
    ]);
    list.appendChild(finalRow);

    app.appendChild(list);
  }

  /* ======================= Lesson flow ======================= */
  function startLesson(levelKey, index) {
    state.levelKey = levelKey;
    state.lessonIndex = index;
    state.puzzleIndex = 0;
    state.phase = 'tutorial';
    state.tutorialStep = 0;
    state.screen = 'lesson';
    state.isFinalGame = false;
    render();
  }

  function currentLesson() {
    return CURRICULUM[state.levelKey].lessons[state.lessonIndex];
  }

  function renderLesson() {
    if (state.phase === 'tutorial') return renderTutorial();
    return renderPlay();
  }

  /* ---------------- Tutorial ---------------- */
  function renderTutorial() {
    clear();
    var lesson = currentLesson();
    var step = lesson.tutorial[state.tutorialStep];
    var total = lesson.tutorial.length;

    // Determine a board to show (carry forward last fen).
    var fen = step.fen || lastTutorialFen(lesson, state.tutorialStep);
    var demoGame = new Chess(fen);

    var layout = el('div', { class: 'lesson-layout' });

    // Left: board
    var boardWrap = el('div', { class: 'board-col' });
    boardWrap.appendChild(buildBoard(demoGame, { interactive: false, orientation: 'w' }));
    boardWrap.appendChild(el('div', { class: 'board-caption', text: 'Illustration — study the position' }));
    layout.appendChild(boardWrap);

    // Right: tutorial text
    var panel = el('div', { class: 'panel-col' });
    panel.appendChild(el('button', { class: 'btn ghost back', text: '← ' + CURRICULUM[state.levelKey].name + ' lessons', onclick: function () { state.screen = 'lessons'; render(); } }));
    panel.appendChild(el('div', { class: 'lesson-chip', text: 'Lesson ' + (state.lessonIndex + 1) + ' · ' + CURRICULUM[state.levelKey].name }));
    panel.appendChild(el('h2', { text: lesson.title }));
    panel.appendChild(el('div', { class: 'tutorial-progress', text: 'Step ' + (state.tutorialStep + 1) + ' of ' + total }));
    panel.appendChild(el('div', { class: 'tutorial-text', text: step.text }));

    var nav = el('div', { class: 'tutorial-nav' });
    if (state.tutorialStep > 0)
      nav.appendChild(el('button', { class: 'btn ghost', text: 'Back', onclick: function () { state.tutorialStep--; render(); } }));
    if (state.tutorialStep < total - 1)
      nav.appendChild(el('button', { class: 'btn primary', text: 'Next', onclick: function () { state.tutorialStep++; render(); } }));
    else
      nav.appendChild(el('button', { class: 'btn primary', text: 'Start the Challenge →', onclick: function () { beginMiniGame(); } }));
    panel.appendChild(nav);

    layout.appendChild(panel);
    app.appendChild(layout);
  }

  function lastTutorialFen(lesson, idx) {
    for (var i = idx; i >= 0; i--) if (lesson.tutorial[i].fen) return lesson.tutorial[i].fen;
    return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }

  /* ---------------- Puzzle setup ---------------- */
  function currentPuzzle() {
    var puzzles = lessonPuzzles(currentLesson());
    return puzzles[state.puzzleIndex] || puzzles[0];
  }

  function beginMiniGame() {
    var lesson = currentLesson();
    var pz = currentPuzzle();
    state.phase = 'mini';
    state.isFinalGame = false;
    setupGame(pz.fen, pz.playerColor || 'w', pz.botLevel || lesson.botLevel || CURRICULUM[state.levelKey].botLevel, pz.goal, pz.hints);
    render();
  }

  function startFinalGame(levelKey, level) {
    state.levelKey = levelKey;
    var fg = CURRICULUM[levelKey].finalGame;
    // Explicit pick (from the selector) wins; otherwise use this track's default.
    state.finalLevel = level || fg.defaultLevel || 4;
    state.screen = 'lesson';
    state.phase = 'final';
    state.isFinalGame = true;
    setupGame('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', fg.playerColor, state.finalLevel, null, null);
    render();
  }

  function setupGame(fen, playerColor, botLevel, goal, hints) {
    state.game = new Chess(fen);
    state.playerColor = playerColor;
    state.botLevel = botLevel;
    state.orientation = playerColor;
    state.goal = goal;
    state.hints = hints || [];
    state.hintIndex = -1;
    state.selected = null;
    state.legalTargets = [];
    state.lastMove = null;
    state.checklistDone = {};
    state.promotedThisGame = false;
    state.finished = false;
    state.thinking = false;
    state.moveList = [];
    state.analysis = null;
    state.feedback = { moves: [], totalLoss: 0, count: 0, worst: null };
    state.coachChat = [];
    state.startBalance = balanceFor(state.game, playerColor);
    // If it's the bot's move first, let it move.
    if (state.game.turn !== playerColor) {
      setTimeout(botMove, 350);
    } else if (state.isFinalGame) {
      precomputeAnalysis();
    }
  }

  /* ---------------- Play screen (mini-game & final) ---------------- */
  function renderPlay() {
    clear();
    var lesson = state.isFinalGame ? null : currentLesson();
    var lvl = CURRICULUM[state.levelKey];

    var layout = el('div', { class: 'lesson-layout' });

    // Board column
    var boardCol = el('div', { class: 'board-col' });
    boardCol.appendChild(buildBoard(state.game, { interactive: !state.finished, orientation: state.orientation }));
    boardCol.appendChild(buildStatusBar());
    layout.appendChild(boardCol);

    // Side panel
    var panel = el('div', { class: 'panel-col' });
    panel.appendChild(el('button', { class: 'btn ghost back', text: '← ' + lvl.name + ' track', onclick: function () { confirmLeave(); } }));

    if (state.isFinalGame) {
      panel.appendChild(el('div', { class: 'lesson-chip', text: 'Full Game · ' + lvl.name + ' track' }));
      panel.appendChild(el('h2', { text: 'Full Game' }));
      panel.appendChild(buildLevelSelector());
      panel.appendChild(el('div', { class: 'objective-box' }, [
        el('p', { text: lvl.finalGame.objective })
      ]));
    } else {
      var puzzles = lessonPuzzles(lesson);
      panel.appendChild(el('div', { class: 'lesson-chip', text: 'Challenge · ' + lesson.title }));
      panel.appendChild(el('div', { class: 'puzzle-counter' }, [
        el('h2', { text: 'Puzzle ' + (state.puzzleIndex + 1) + (puzzles.length > 1 ? ' of ' + puzzles.length : '') }),
        puzzles.length > 1 ? el('div', { class: 'puzzle-dots' }, puzzles.map(function (p, i) {
          return el('span', { class: 'pdot' + (i === state.puzzleIndex ? ' cur' : '') + (i < state.puzzleIndex ? ' done' : '') });
        })) : null
      ]));
      panel.appendChild(el('div', { class: 'objective-box' }, [el('p', { text: currentPuzzle().objective })]));
      panel.appendChild(buildObjectiveTracker());
    }

    // Controls
    var controls = el('div', { class: 'controls' });
    controls.appendChild(el('button', { class: 'btn hint', text: '💡 Hint', onclick: showHint }));
    controls.appendChild(el('button', { class: 'btn coach', text: '🧠 Ask Coach', onclick: openCoachChat }));
    controls.appendChild(el('button', { class: 'btn ghost', text: '↺ Reset', onclick: resetGame }));
    if (state.isFinalGame)
      controls.appendChild(el('button', { class: 'btn ghost', text: '🏁 End & Get Feedback', onclick: endFinalGame }));
    panel.appendChild(controls);

    // Hint display
    panel.appendChild(el('div', { id: 'hint-box', class: 'hint-box' + (state._hintText ? '' : ' hidden'), html: state._hintText || '' }));

    // Move list
    panel.appendChild(buildMoveList());

    layout.appendChild(panel);
    app.appendChild(layout);

    // Result overlay
    if (state.finished && state._result) {
      app.appendChild(buildResultOverlay(state._result));
    }
  }

  function confirmLeave() {
    state.screen = 'lessons';
    state._hintText = null;
    state._result = null;
    render();
  }

  /* ---------------- Board widget ---------------- */
  function buildBoard(game, opts) {
    opts = opts || {};
    var orientation = opts.orientation || 'w';
    var grid = game.grid(); // row0 = rank8
    var wrap = el('div', { class: 'board' + (opts.interactive ? ' interactive' : '') });

    var rows = [], cols = [];
    for (var i = 0; i < 8; i++) { rows.push(i); cols.push(i); }
    if (orientation === 'b') { rows.reverse(); cols.reverse(); }

    rows.forEach(function (r) {
      cols.forEach(function (c) {
        var alg = FILES[c] + (8 - r);
        var piece = grid[r][c];
        var dark = (r + c) % 2 === 1;
        var cls = 'sq ' + (dark ? 'dark' : 'light');
        if (state.selected === alg) cls += ' selected';
        if (state.lastMove && (state.lastMove.from === alg || state.lastMove.to === alg)) cls += ' lastmove';
        if (state._hintSquares && state._hintSquares.indexOf(alg) >= 0) cls += ' hint-sq';
        var isTarget = opts.interactive && state.legalTargets.indexOf(alg) >= 0;
        var sqEl = el('div', { class: cls, 'data-sq': alg });
        if (opts.interactive) sqEl.addEventListener('click', function () { onSquareClick(alg); });

        // Coordinate labels on edges
        if ((orientation === 'w' && c === (orientation === 'b' ? 7 : 0)) || (orientation === 'b' && c === 7)) {
          sqEl.appendChild(el('span', { class: 'coord rank', text: String(8 - r) }));
        }
        if ((orientation === 'w' && r === 7) || (orientation === 'b' && r === 0)) {
          sqEl.appendChild(el('span', { class: 'coord file', text: FILES[c] }));
        }

        if (piece) {
          sqEl.appendChild(el('span', { class: 'piece ' + (piece.color === 'w' ? 'white' : 'black'), text: GLYPH[piece.type] }));
        }
        if (isTarget) {
          sqEl.appendChild(el('span', { class: piece ? 'capture-ring' : 'move-dot' }));
        }
        wrap.appendChild(sqEl);
      });
    });

    // King-in-check highlight
    if (game.inCheck()) {
      var ks = game.kingSquare(game.turn);
      if (ks >= 0) {
        var alg2 = Chess.algebraic(ks);
        var node = wrap.querySelector('[data-sq="' + alg2 + '"]');
        if (node) node.classList.add('in-check');
      }
    }
    return wrap;
  }

  function buildStatusBar() {
    var g = state.game;
    var txt, cls = 'status';
    if (state.finished) { txt = state._statusText || 'Game over'; }
    else if (state.thinking) { txt = 'Bot is thinking…'; cls += ' thinking'; }
    else if (g.turn === state.playerColor) {
      txt = 'Your move' + (g.inCheck() ? ' — you are in CHECK!' : '');
      if (g.inCheck()) cls += ' warn';
    } else { txt = 'Opponent to move'; }
    return el('div', { class: cls, text: txt });
  }

  /* ---------------- Objective tracker ---------------- */
  function buildObjectiveTracker() {
    var goal = state.goal;
    var box = el('div', { class: 'tracker' });
    if (!goal) return box;
    if (goal.type === 'checklist') {
      box.appendChild(el('div', { class: 'tracker-title', text: 'Checklist' }));
      goal.items.forEach(function (item) {
        var done = !!state.checklistDone[item.label];
        box.appendChild(el('div', { class: 'track-item' + (done ? ' done' : '') }, [
          el('span', { class: 'check', text: done ? '✓' : '○' }),
          el('span', { text: item.label })
        ]));
      });
    } else if (goal.type === 'material') {
      var bal = balanceFor(state.game, state.playerColor);
      var gained = bal - state.startBalance;
      box.appendChild(el('div', { class: 'tracker-title', text: 'Goal: win material (+' + (goal.gain / 100).toFixed(1) + ' pawns)' }));
      box.appendChild(el('div', { class: 'track-item' + (gained >= goal.gain ? ' done' : '') }, [
        el('span', { class: 'check', text: gained >= goal.gain ? '✓' : '○' }),
        el('span', { text: 'Material swing: ' + (gained >= 0 ? '+' : '') + (gained / 100).toFixed(1) + ' pawns' })
      ]));
    } else if (goal.type === 'checkmate') {
      box.appendChild(el('div', { class: 'tracker-title', text: 'Goal: deliver checkmate' }));
    } else if (goal.type === 'promote') {
      box.appendChild(el('div', { class: 'tracker-title', text: 'Goal: promote a pawn to a queen' }));
    }
    return box;
  }

  /* ---------------- AI strength selector (final game) ---------------- */
  function buildLevelSelector() {
    var box = el('div', { class: 'level-selector' });
    box.appendChild(el('span', { class: 'lvl-label', text: 'Bot strength' }));
    var sel = el('select', {
      class: 'lvl-select',
      onchange: function (e) { startFinalGame(state.levelKey, parseInt(e.target.value, 10)); }
    });
    ChessAI.LEVEL_META.forEach(function (m) {
      var opt = el('option', { value: String(m.level), text: m.name + ' — ' + m.blurb + ' (' + m.elo + ')' });
      if (m.level === state.finalLevel) opt.setAttribute('selected', 'selected');
      sel.appendChild(opt);
    });
    box.appendChild(sel);
    box.appendChild(el('div', { class: 'lvl-hint', text: 'Changing strength restarts the game.' }));
    return box;
  }

  /* ---------------- Move list ---------------- */
  function buildMoveList() {
    var box = el('div', { class: 'movelist' });
    box.appendChild(el('div', { class: 'movelist-title', text: 'Moves' }));
    var inner = el('div', { class: 'movelist-inner' });
    for (var i = 0; i < state.moveList.length; i += 2) {
      var num = (i / 2 + 1) + '.';
      var w = state.moveList[i] || '';
      var b = state.moveList[i + 1] || '';
      inner.appendChild(el('div', { class: 'mv-row' }, [
        el('span', { class: 'mv-num', text: num }),
        el('span', { class: 'mv', text: w }),
        el('span', { class: 'mv', text: b })
      ]));
    }
    box.appendChild(inner);
    setTimeout(function () { inner.scrollTop = inner.scrollHeight; }, 0);
    return box;
  }

  /* ======================= Move interaction ======================= */
  function onSquareClick(alg) {
    if (state.finished || state.thinking) return;
    if (state.game.turn !== state.playerColor) return;

    var piece = state.game.get(alg);
    if (state.selected) {
      if (alg === state.selected) { state.selected = null; state.legalTargets = []; return render(); }
      if (state.legalTargets.indexOf(alg) >= 0) {
        var fromPiece = state.game.get(state.selected);
        var lastRank = state.playerColor === 'w' ? '8' : '1';
        if (fromPiece && fromPiece.type === 'p' && alg[1] === lastRank) {
          return askPromotion(state.selected, alg);
        }
        return doPlayerMove(state.selected, alg, null);
      }
      if (piece && piece.color === state.playerColor) {
        state.selected = alg;
        state.legalTargets = legalTargetsFor(alg);
        return render();
      }
      state.selected = null; state.legalTargets = [];
      return render();
    }
    if (piece && piece.color === state.playerColor) {
      state.selected = alg;
      state.legalTargets = legalTargetsFor(alg);
      return render();
    }
  }

  function legalTargetsFor(alg) {
    return state.game.moves({ square: alg, verbose: true }).map(function (m) { return m.to; });
  }

  function doPlayerMove(from, to, promotion) {
    // Record feedback (final game) before the move alters the position.
    if (state.isFinalGame) recordFeedback(from, to, promotion);

    var mv = state.game.move({ from: from, to: to, promotion: promotion });
    if (!mv) return;
    if (promotion) state.promotedThisGame = true;
    afterMove(mv);
    state.selected = null;
    state.legalTargets = [];
    state._hintText = null;
    state._hintSquares = null;

    if (checkGameEndAndGoal()) { render(); return; }

    render();
    state.thinking = true;
    setTimeout(function () { var sb = document.querySelector('.status'); }, 0);
    setTimeout(botMove, 380);
  }

  function afterMove(mv) {
    state.lastMove = { from: mv.from, to: mv.to };
    state.moveList.push(mv.san);
  }

  function botMove() {
    if (state.finished) { state.thinking = false; return render(); }
    state.thinking = true; render();
    // Defer heavy search so the "thinking" state paints first.
    setTimeout(function () {
      var raw = ChessAI.chooseMove(state.game, state.botLevel);
      if (!raw) { state.thinking = false; checkGameEndAndGoal(); return render(); }
      var mv = state.game.move({
        from: Chess.algebraic(raw.from), to: Chess.algebraic(raw.to),
        promotion: raw.promotion ? raw.promotion.toLowerCase() : null
      });
      state.thinking = false;
      if (mv) afterMove(mv);
      if (checkGameEndAndGoal()) return render();
      if (state.isFinalGame) precomputeAnalysis();
      render();
    }, 30);
  }

  /* ---------------- Promotion chooser ---------------- */
  function askPromotion(from, to) {
    var overlay = el('div', { class: 'overlay' });
    var box = el('div', { class: 'promo-box' });
    box.appendChild(el('h3', { text: 'Promote to:' }));
    var row = el('div', { class: 'promo-row' });
    ['q', 'r', 'b', 'n'].forEach(function (t) {
      row.appendChild(el('button', {
        class: 'promo-btn ' + (state.playerColor === 'w' ? 'white' : 'black'),
        text: GLYPH[t],
        onclick: function () { document.body.removeChild(overlay); doPlayerMove(from, to, t); }
      }));
    });
    box.appendChild(row);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }

  /* ======================= Goal & end detection ======================= */
  // Returns true if the game/mini-game has ended (so caller stops).
  function checkGameEndAndGoal() {
    var g = state.game;

    // Update checklist progress continuously.
    if (state.goal && state.goal.type === 'checklist') updateChecklist();

    // Mini-game success?
    if (!state.isFinalGame && state.goal && goalMet()) {
      state.finished = true;
      lessonSuccess();
      return true;
    }

    // Checkmate / draw resolution.
    if (g.inCheckmate()) {
      state.finished = true;
      var loserIsPlayer = g.turn === state.playerColor;
      if (state.isFinalGame) {
        finishFinalGame(loserIsPlayer ? 'loss' : 'win', loserIsPlayer ? 'You were checkmated.' : 'Checkmate! You won the game.');
      } else if (loserIsPlayer) {
        miniFail('You got checkmated. Press Reset and try the idea again.');
      } else {
        // Player delivered mate but goal may not have been "checkmate" — still success if goal met, else treat as success.
        lessonSuccess();
      }
      return true;
    }
    if (g.isDraw()) {
      state.finished = true;
      if (state.isFinalGame) finishFinalGame('draw', g.inStalemate() ? 'Stalemate — the game is a draw.' : 'The game is a draw.');
      else miniFail(g.inStalemate() ? 'Stalemate! That’s only a draw — reset and look for the win.' : 'Drawn position. Reset to try the winning idea again.');
      return true;
    }
    return false;
  }

  function goalMet() {
    var goal = state.goal, g = state.game;
    if (!goal) return false;
    if (goal.type === 'checkmate') return g.inCheckmate() && g.turn !== state.playerColor;
    if (goal.type === 'material') return (balanceFor(g, state.playerColor) - state.startBalance) >= goal.gain;
    if (goal.type === 'promote') return state.promotedThisGame || hasPromotedPawn();
    if (goal.type === 'checklist') return goal.items.every(function (it) { return state.checklistDone[it.label]; });
    return false;
  }

  function hasPromotedPawn() {
    // A player pawn can never sit on the last rank; promotion is tracked via flag.
    return false;
  }

  function updateChecklist() {
    var g = state.game;
    state.goal.items.forEach(function (item) {
      if (state.checklistDone[item.label]) return;
      var squares = item.squares || [item.square];
      var ok = squares.some(function (sq) {
        var p = g.board[Chess.squareFromAlgebraic(sq)];
        return p && p === (state.playerColor === 'w' ? item.piece.toUpperCase() : item.piece.toLowerCase());
      });
      if (ok) state.checklistDone[item.label] = true;
    });
  }

  /* ---------------- Mini-game outcomes ---------------- */
  function lessonSuccess() {
    state.finished = true;
    var lvl = CURRICULUM[state.levelKey];
    var puzzles = lessonPuzzles(currentLesson());
    var morePuzzles = state.puzzleIndex < puzzles.length - 1;
    var actions;

    if (morePuzzles) {
      // Solved one puzzle of several — move to the next.
      state._statusText = 'Solved! (' + (state.puzzleIndex + 1) + '/' + puzzles.length + ')';
      actions = [
        { label: 'Next Puzzle →', primary: true, fn: function () { dismissResult(); state.puzzleIndex++; beginMiniGame(); } },
        { label: 'Replay this one', fn: function () { dismissResult(); resetGame(); } },
        { label: 'Back to lessons', fn: function () { dismissResult(); state.screen = 'lessons'; render(); } }
      ];
      state._result = {
        type: 'success',
        title: '✅ Solved!',
        body: 'Puzzle ' + (state.puzzleIndex + 1) + ' of ' + puzzles.length + ' down. ' + encourage(),
        actions: actions
      };
      return;
    }

    // Last puzzle of the lesson — mark the whole lesson complete.
    markComplete(state.levelKey, currentLesson().id);
    var hasNext = state.lessonIndex < lvl.lessons.length - 1;
    state._statusText = 'Lesson complete!';
    state._result = {
      type: 'success',
      title: '🎉 Lesson complete!',
      body: 'You finished every puzzle in <b>' + currentLesson().title + '</b>. ' + encourage(),
      actions: [
        hasNext
          ? { label: 'Next Lesson →', primary: true, fn: function () { dismissResult(); startLesson(state.levelKey, state.lessonIndex + 1); } }
          : { label: 'Play the Final Game →', primary: true, fn: function () { dismissResult(); startFinalGame(state.levelKey); } },
        { label: 'Replay lesson', fn: function () { dismissResult(); state.puzzleIndex = 0; beginMiniGame(); } },
        { label: 'Back to lessons', fn: function () { dismissResult(); state.screen = 'lessons'; render(); } }
      ]
    };
  }

  function miniFail(msg) {
    state.finished = true;
    state._statusText = 'Try again';
    state._result = {
      type: 'fail',
      title: 'Not quite — try again',
      body: msg,
      actions: [
        { label: '↺ Try Again', primary: true, fn: function () { dismissResult(); resetGame(); } },
        { label: 'Review the lesson', fn: function () { dismissResult(); state.phase = 'tutorial'; state.tutorialStep = 0; render(); } },
        { label: 'Back to lessons', fn: function () { dismissResult(); state.screen = 'lessons'; render(); } }
      ]
    };
  }

  function encourage() {
    var msgs = ['Keep the momentum going!', 'Your tactical eye is sharpening.', 'On to the next idea!', 'That’s how the masters do it.'];
    return msgs[Math.floor(Math.random() * msgs.length)];
  }

  function dismissResult() { state._result = null; }

  function buildResultOverlay(result) {
    var overlay = el('div', { class: 'overlay' });
    var box = el('div', { class: 'result-box ' + result.type });
    box.appendChild(el('h2', { text: result.title }));
    box.appendChild(el('p', { class: 'result-body', html: result.body }));
    var row = el('div', { class: 'result-actions' });
    result.actions.forEach(function (a) {
      row.appendChild(el('button', { class: 'btn ' + (a.primary ? 'primary' : 'ghost'), text: a.label, onclick: a.fn }));
    });
    box.appendChild(row);
    overlay.appendChild(box);
    return overlay;
  }

  /* ======================= Hints ======================= */
  function showHint() {
    if (state.finished) return;
    if (state.game.turn !== state.playerColor) return;

    // Mini-games: progressive scripted hints, then the engine move.
    if (!state.isFinalGame && state.hints && state.hints.length) {
      state.hintIndex++;
      if (state.hintIndex < state.hints.length) {
        state._hintText = '<b>Hint ' + (state.hintIndex + 1) + ':</b> ' + state.hints[state.hintIndex];
        // On the final scripted hint, also show the engine's best squares.
        if (state.hintIndex === state.hints.length - 1) highlightEngineHint();
        return render();
      }
    }
    // Final game (or out of scripted hints): engine hint.
    var hint = ChessAI.getHint(state.game, state.isFinalGame ? 3 : 4);
    if (hint) {
      state._hintText = '<b>Hint:</b> Consider <b>' + (hint.san || (hint.from + '–' + hint.to)) + '</b>. ' + hint.reason;
      state._hintSquares = [hint.from, hint.to];
    } else {
      state._hintText = 'No suggestion available.';
    }
    render();
  }

  function highlightEngineHint() {
    var hint = ChessAI.getHint(state.game, 4);
    if (hint) state._hintSquares = [hint.from, hint.to];
  }

  /* ======================= Reset ======================= */
  function resetGame() {
    state._hintText = null;
    state._hintSquares = null;
    state._result = null;
    state._statusText = null;
    if (state.isFinalGame) {
      startFinalGame(state.levelKey);
    } else {
      beginMiniGame();
    }
  }

  /* ======================= Final-game feedback ======================= */
  function precomputeAnalysis() {
    if (state.game.turn !== state.playerColor || state.finished) { state.analysis = null; return; }
    // Depth-3 search to grade the upcoming player move.
    state.analysis = ChessAI.bestMove(state.game, 3);
  }

  function recordFeedback(from, to, promotion) {
    var analysis = state.analysis;
    if (!analysis || !analysis.scored) { precomputeAnalysis(); analysis = state.analysis; }
    if (!analysis) return;
    var fromSq = Chess.squareFromAlgebraic(from), toSq = Chess.squareFromAlgebraic(to);
    var bestVal = -Infinity, playedVal = null, bestMoveObj = null;
    analysis.scored.forEach(function (s) {
      if (s.val > bestVal) { bestVal = s.val; bestMoveObj = s.move; }
    });
    analysis.scored.forEach(function (s) {
      if (s.move.from === fromSq && s.move.to === toSq) {
        if (playedVal === null || s.val > playedVal) playedVal = s.val;
      }
    });
    if (playedVal === null) playedVal = bestVal; // move not found (shouldn't happen)
    var loss = Math.max(0, bestVal - playedVal);
    var sanBest = '';
    try { sanBest = state.game.toSan(bestMoveObj); } catch (e) { }
    var moveNo = Math.floor(state.moveList.length / 2) + 1;
    state.feedback.moves.push({ loss: loss, best: sanBest, moveNo: moveNo });
    state.feedback.totalLoss += loss;
    state.feedback.count++;
    if (!state.feedback.worst || loss > state.feedback.worst.loss) {
      state.feedback.worst = { loss: loss, best: sanBest, moveNo: moveNo };
    }
    state.analysis = null;
  }

  function endFinalGame() {
    if (state.finished) return;
    state.finished = true;
    finishFinalGame('ended', 'Game ended early. Here is your report.');
  }

  function finishFinalGame(outcome, message) {
    markComplete(state.levelKey, 'final');
    state.finished = true;
    state._finalOutcome = outcome;
    state._finalMessage = message;
    state.screen = 'report';
    render();
  }

  function classify(loss) {
    if (loss < 25) return { tag: 'Best', cls: 'best', sym: '★' };
    if (loss < 70) return { tag: 'Good', cls: 'good', sym: '✓' };
    if (loss < 130) return { tag: 'Inaccuracy', cls: 'inacc', sym: '?!' };
    if (loss < 280) return { tag: 'Mistake', cls: 'mist', sym: '?' };
    return { tag: 'Blunder', cls: 'blun', sym: '??' };
  }

  function renderReport() {
    clear();
    var fb = state.feedback;
    var lvl = CURRICULUM[state.levelKey];
    var counts = { Best: 0, Good: 0, Inaccuracy: 0, Mistake: 0, Blunder: 0 };
    fb.moves.forEach(function (m) { counts[classify(m.loss).tag]++; });
    var avg = fb.count ? fb.totalLoss / fb.count : 0;
    var accuracy = Math.max(5, Math.min(99, Math.round(100 * Math.exp(-avg / 140))));

    app.appendChild(el('header', { class: 'site-header compact' }, [
      el('h1', { text: 'Game Report' }),
      el('p', { class: 'subtitle', text: lvl.name + ' bot · ' + outcomeText(state._finalOutcome) })
    ]));

    var card = el('div', { class: 'report-card' });
    card.appendChild(el('p', { class: 'report-msg', text: state._finalMessage || '' }));

    // Accuracy dial
    card.appendChild(el('div', { class: 'accuracy' }, [
      el('div', { class: 'acc-num', text: accuracy + '%' }),
      el('div', { class: 'acc-label', text: 'Accuracy' })
    ]));

    // Move quality breakdown
    var stats = el('div', { class: 'stat-grid' });
    [['Best', 'best'], ['Good', 'good'], ['Inaccuracy', 'inacc'], ['Mistake', 'mist'], ['Blunder', 'blun']].forEach(function (pair) {
      stats.appendChild(el('div', { class: 'stat ' + pair[1] }, [
        el('div', { class: 'stat-num', text: String(counts[pair[0]]) }),
        el('div', { class: 'stat-name', text: pair[0] })
      ]));
    });
    card.appendChild(stats);

    // Narrative coaching (instant, offline)
    card.appendChild(el('h3', { text: 'Quick notes' }));
    card.appendChild(el('div', { class: 'coach', html: coachNotes(counts, avg, fb) }));

    // AI coach (async, Gemini)
    var aiSection = el('div', { class: 'ai-report' });
    aiSection.appendChild(el('h3', { html: '🧠 AI Coach <span class="ai-badge">Gemini</span>' }));
    var aiBody = el('div', { class: 'ai-body' });
    aiSection.appendChild(aiBody);
    card.appendChild(aiSection);
    fetchAIReport(aiBody, counts, avg);

    // Actions
    var actions = el('div', { class: 'result-actions' });
    actions.appendChild(el('button', { class: 'btn primary', text: 'Play Again', onclick: function () { startFinalGame(state.levelKey); } }));
    actions.appendChild(el('button', { class: 'btn ghost', text: 'Back to ' + lvl.name + ' track', onclick: function () { state.screen = 'lessons'; render(); } }));
    actions.appendChild(el('button', { class: 'btn ghost', text: 'All levels', onclick: function () { state.screen = 'home'; render(); } }));
    card.appendChild(actions);

    app.appendChild(card);
  }

  function outcomeText(o) {
    return { win: 'You won 🎉', loss: 'You lost', draw: 'Draw', ended: 'Ended early' }[o] || '';
  }

  function coachNotes(counts, avg, fb) {
    var notes = [];
    if (fb.count === 0) {
      return 'No moves were recorded for analysis. Play through a game to receive feedback!';
    }
    if (counts.Blunder === 0 && counts.Mistake === 0) {
      notes.push('Excellent discipline — no serious mistakes! Your moves were consistently sound.');
    } else {
      notes.push('You made ' + counts.Blunder + ' blunder(s) and ' + counts.Mistake + ' mistake(s). Slowing down before committing to a move will cut these down fast.');
    }
    if (fb.worst && fb.worst.loss >= 130 && fb.worst.best) {
      notes.push('Your costliest moment was around move ' + fb.worst.moveNo + '. A stronger continuation there was <b>' + fb.worst.best + '</b>.');
    }
    if (counts.Best + counts.Good >= fb.count * 0.6) {
      notes.push('The majority of your moves were strong — nice work keeping your pieces active and your king safe.');
    }
    if (avg > 150) {
      notes.push('Tip: before each move, ask “what is my opponent threatening?” and “are any of my pieces hanging?” Most lost points come from missing simple threats.');
    } else if (avg > 60) {
      notes.push('Tip: look for forcing moves first — checks, captures, and threats — to find tactics your opponent can’t ignore.');
    } else {
      notes.push('Tip: you’re playing accurately! Challenge yourself on the next level up.');
    }
    return notes.map(function (n) { return '<p>' + n + '</p>'; }).join('');
  }

  /* ======================= Model games (replayer) ======================= */
  function applySan(g, san) {
    var clean = san.replace(/[+#]$/, '');
    var legal = g.moves({ verbose: true });
    for (var i = 0; i < legal.length; i++) {
      if (g.toSan(legal[i]._raw).replace(/[+#]$/, '') === clean) {
        return g.move({ from: legal[i].from, to: legal[i].to, promotion: legal[i]._raw.promotion ? legal[i]._raw.promotion.toLowerCase() : null });
      }
    }
    return null;
  }

  function renderModelGames() {
    clear();
    app.appendChild(el('header', { class: 'site-header compact' }, [
      el('button', { class: 'btn ghost back', text: '← Home', onclick: function () { state.screen = 'home'; render(); } }),
      el('h1', { text: 'Model Games' }),
      el('p', { class: 'subtitle', text: 'Replay famous master games move by move and learn the ideas behind them.' })
    ]));
    var list = el('div', { class: 'lesson-list' });
    MODEL_GAMES.forEach(function (game) {
      list.appendChild(el('div', { class: 'lesson-row', onclick: function () { openModelGame(game.id); } }, [
        el('div', { class: 'lesson-num', text: '♟' }),
        el('div', { class: 'lesson-info' }, [
          el('h3', { text: game.white + ' vs ' + game.black }),
          el('p', { text: game.event + ' · ' + game.theme })
        ]),
        el('div', { class: 'lesson-go', text: 'Study →' })
      ]));
    });
    app.appendChild(list);
  }

  function openModelGame(id) {
    var game = MODEL_GAMES.filter(function (g) { return g.id === id; })[0];
    if (!game) return;
    var positions = [{ fen: new Chess().fen(), last: null, san: null }];
    var g = new Chess();
    for (var i = 0; i < game.moves.length; i++) {
      var mv = applySan(g, game.moves[i]);
      positions.push({ fen: g.fen(), last: mv ? { from: mv.from, to: mv.to } : null, san: game.moves[i] });
    }
    state.replay = { game: game, positions: positions, ply: 0, timer: null, ideasData: null };
    state.screen = 'gameplayer';
    render();
  }

  function stopAuto() { var rp = state.replay; if (rp && rp.timer) { clearInterval(rp.timer); rp.timer = null; } }
  function toggleAuto() {
    var rp = state.replay;
    if (rp.timer) { stopAuto(); return render(); }
    rp.timer = setInterval(function () {
      if (rp.ply >= rp.positions.length - 1) { stopAuto(); return render(); }
      rp.ply++; render();
    }, 1100);
    render();
  }

  function plyLabel(ply) { // ply is 1-based half-move
    var moveNo = Math.ceil(ply / 2);
    return moveNo + (ply % 2 === 1 ? '.' : '...');
  }

  function renderGamePlayer() {
    clear();
    var rp = state.replay, game = rp.game;
    var pos = rp.positions[rp.ply];
    var demo = new Chess(pos.fen);
    state.lastMove = pos.last; state.selected = null; state._hintSquares = null;

    var layout = el('div', { class: 'lesson-layout' });

    var boardCol = el('div', { class: 'board-col' });
    boardCol.appendChild(buildBoard(demo, { interactive: false, orientation: 'w' }));
    var ctr = el('div', { class: 'replay-controls' });
    ctr.appendChild(el('button', { class: 'btn ghost', text: '⏮', onclick: function () { stopAuto(); rp.ply = 0; render(); } }));
    ctr.appendChild(el('button', { class: 'btn ghost', text: '◀', onclick: function () { stopAuto(); if (rp.ply > 0) rp.ply--; render(); } }));
    ctr.appendChild(el('button', { class: 'btn primary', text: rp.timer ? '⏸ Pause' : '▶ Play', onclick: toggleAuto }));
    ctr.appendChild(el('button', { class: 'btn ghost', text: '▶', onclick: function () { stopAuto(); if (rp.ply < rp.positions.length - 1) rp.ply++; render(); } }));
    ctr.appendChild(el('button', { class: 'btn ghost', text: '⏭', onclick: function () { stopAuto(); rp.ply = rp.positions.length - 1; render(); } }));
    boardCol.appendChild(ctr);
    layout.appendChild(boardCol);

    var panel = el('div', { class: 'panel-col' });
    panel.appendChild(el('button', { class: 'btn ghost back', text: '← Model games', onclick: function () { stopAuto(); state.screen = 'models'; render(); } }));
    panel.appendChild(el('h2', { text: game.white + ' vs ' + game.black }));
    panel.appendChild(el('div', { class: 'lesson-chip', text: game.event + ' · ' + game.result }));
    panel.appendChild(el('div', { class: 'objective-box' }, [el('p', { text: game.summary })]));

    // Annotation for the current move.
    var note = rp.ply > 0 ? (game.notes && game.notes[rp.ply - 1]) : null;
    var noteBox = el('div', { class: 'annotation' });
    if (rp.ply === 0) {
      noteBox.classList.add('muted');
      noteBox.textContent = 'Starting position. Step with ▶ or press Play to watch the game.';
    } else {
      noteBox.appendChild(el('span', { class: 'anno-move', text: plyLabel(rp.ply) + ' ' + pos.san }));
      if (note) noteBox.appendChild(el('span', { class: 'anno-text', text: ' — ' + note }));
    }
    panel.appendChild(noteBox);

    var aiRow = el('div', { class: 'controls' });
    aiRow.appendChild(el('button', { class: 'btn coach', text: '🧠 Explain the ideas', onclick: explainModelGame }));
    panel.appendChild(aiRow);
    var aiBox = el('div', { id: 'model-ai', class: 'ai-body' });
    if (rp.ideasData) renderGameIdeas(aiBox, rp.ideasData);
    panel.appendChild(aiBox);

    panel.appendChild(buildReplayMoveList());
    layout.appendChild(panel);
    app.appendChild(layout);
  }

  function buildReplayMoveList() {
    var rp = state.replay;
    var box = el('div', { class: 'movelist' });
    box.appendChild(el('div', { class: 'movelist-title', text: 'Moves — click to jump' }));
    var inner = el('div', { class: 'movelist-inner' });
    var moves = rp.game.moves;
    for (var i = 0; i < moves.length; i += 2) {
      var row = el('div', { class: 'mv-row' }, [el('span', { class: 'mv-num', text: (i / 2 + 1) + '.' })]);
      [i, i + 1].forEach(function (idx) {
        if (idx >= moves.length) { row.appendChild(el('span', { class: 'mv' })); return; }
        var ply = idx + 1;
        row.appendChild(el('span', {
          class: 'mv clickable' + (rp.ply === ply ? ' cur' : ''),
          text: moves[idx],
          onclick: function () { stopAuto(); state.replay.ply = ply; render(); }
        }));
      });
      inner.appendChild(row);
    }
    box.appendChild(inner);
    setTimeout(function () { var cur = inner.querySelector('.mv.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' }); }, 0);
    return box;
  }

  function explainModelGame() {
    var out = document.getElementById('model-ai');
    if (!aiAvailable()) {
      out.innerHTML = '';
      out.appendChild(el('p', { class: 'ai-muted', text: 'Add a Gemini API key (or run via the local server) to get AI explanations.' }));
      return;
    }
    out.innerHTML = '';
    out.appendChild(el('div', { class: 'ai-loading' }, [el('span', { class: 'spinner' }), el('span', { text: 'Analyzing the game…' })]));
    var game = state.replay.game;
    var schema = {
      type: 'object',
      properties: {
        overview: { type: 'string' },
        ideas: { type: 'array', items: { type: 'string' } },
        opening: { type: 'string' },
        takeaway: { type: 'string' }
      },
      required: ['overview', 'ideas', 'opening', 'takeaway']
    };
    var prompt = 'Explain this famous chess game for an improving student.\n' +
      'Game: ' + game.white + ' vs ' + game.black + ', ' + game.event + '. Theme: ' + game.theme + '.\n' +
      'Moves (SAN): ' + game.moves.join(' ') + '\n\n' +
      'Provide: overview (2-3 sentences on what happens and why it is instructive); ideas (3-5 concrete strategic/tactical ideas a student should take away); opening (name the opening if recognizable and the opening principle it demonstrates); takeaway (one memorable sentence).';
    window.GeminiCoach.generateJSON(prompt, schema).then(function (r) {
      state.replay.ideasData = r;
      var box = document.getElementById('model-ai');
      if (box) renderGameIdeas(box, r);
    }).catch(function (e) {
      var box = document.getElementById('model-ai');
      if (box) { box.innerHTML = ''; box.appendChild(el('p', { class: 'ai-muted', text: 'AI unavailable: ' + e.message })); }
    });
  }

  function renderGameIdeas(container, r) {
    container.innerHTML = '';
    container.appendChild(el('div', { class: 'ai-headline', text: '🧠 Key ideas' }));
    container.appendChild(el('p', { class: 'ai-summary', text: r.overview || '' }));
    container.appendChild(aiList('💡 Ideas to learn', 'good', r.ideas));
    if (r.opening) container.appendChild(el('div', { class: 'ai-next' }, [el('b', { text: 'Opening: ' }), document.createTextNode(r.opening)]));
    if (r.takeaway) container.appendChild(el('p', { class: 'ai-summary', html: '<i>“' + r.takeaway + '”</i>' }));
  }

  /* ======================= AI Coach (Gemini) ======================= */
  function aiAvailable() { return !!(window.GeminiCoach && window.GeminiCoach.isAvailable()); }

  function promptForKeyThen(fn) {
    var k = window.prompt('Paste your Google Gemini API key to enable the AI coach:', '');
    if (k && k.trim()) { window.GeminiCoach.setKey(k.trim()); fn(); }
  }

  // ---- Game report (structured output) ----
  function fetchAIReport(container, counts, avg) {
    if (!aiAvailable()) {
      container.appendChild(el('p', { class: 'ai-muted', text: 'Add a Gemini API key (config.js, or the “Ask Coach” button) to unlock personalized AI coaching here. The quick notes above are always available.' }));
      return;
    }
    container.appendChild(el('div', { class: 'ai-loading' }, [
      el('span', { class: 'spinner' }), el('span', { text: 'Your coach is reviewing the game…' })
    ]));

    var fb = state.feedback;
    var lvl = CURRICULUM[state.levelKey];
    var schema = {
      type: 'object',
      properties: {
        headline: { type: 'string', description: 'Short, upbeat title (max ~8 words).' },
        summary: { type: 'string', description: '2-3 sentences on how the student played.' },
        strengths: { type: 'array', items: { type: 'string' }, description: '2-3 concrete positives.' },
        improvements: { type: 'array', items: { type: 'string' }, description: '2-3 specific, actionable improvements referencing the actual game.' },
        nextFocus: { type: 'string', description: 'One concrete tactic or principle to practice next.' }
      },
      required: ['headline', 'summary', 'strengths', 'improvements', 'nextFocus']
    };
    var prompt = 'A student just finished a practice chess game in a training app. Coach them.\n' +
      'Student level: ' + lvl.name + '.\n' +
      'Result: ' + outcomeText(state._finalOutcome) + '.\n' +
      'Move-quality tally — Best:' + counts.Best + ', Good:' + counts.Good + ', Inaccuracy:' + counts.Inaccuracy + ', Mistake:' + counts.Mistake + ', Blunder:' + counts.Blunder + '.\n' +
      'Average centipawn loss per move: ' + Math.round(avg) + '.\n' +
      (fb.worst && fb.worst.best ? ('Their costliest moment was around move ' + fb.worst.moveNo + '; a stronger move there was ' + fb.worst.best + '.\n') : '') +
      'Full game moves in SAN: ' + (state.moveList.join(' ') || '(none)') + '\n\n' +
      'Be encouraging and specific. Reference their actual moves/patterns where possible. Keep it appropriate for a ' + lvl.name + ' player.';

    window.GeminiCoach.generateJSON(prompt, schema).then(function (r) {
      container.innerHTML = '';
      container.appendChild(el('div', { class: 'ai-headline', text: r.headline || '' }));
      container.appendChild(el('p', { class: 'ai-summary', text: r.summary || '' }));
      var grid = el('div', { class: 'ai-grid' });
      grid.appendChild(aiList('💪 Strengths', 'good', r.strengths));
      grid.appendChild(aiList('🎯 To improve', 'mist', r.improvements));
      container.appendChild(grid);
      if (r.nextFocus) {
        container.appendChild(el('div', { class: 'ai-next' }, [
          el('b', { text: 'Practice next: ' }), document.createTextNode(r.nextFocus)
        ]));
      }
      container.appendChild(el('button', { class: 'btn coach', text: '🧠 Ask the coach a question', onclick: openCoachChat }));
    }).catch(function (e) {
      container.innerHTML = '';
      container.appendChild(el('p', { class: 'ai-muted', text: 'AI coach unavailable: ' + e.message }));
      container.appendChild(el('p', { class: 'ai-muted', text: 'Tip: open the app through the local server (perl serve.pl) rather than as a file:// page so the browser can reach the API.' }));
    });
  }

  function aiList(title, cls, items) {
    var ul = el('ul', {}, (items || []).map(function (t) { return el('li', { text: t }); }));
    return el('div', { class: 'ai-col ' + cls }, [el('h4', { text: title }), ul]);
  }

  // ---- Conversational coach (free text chat) ----
  function coachContext() {
    var g = state.game;
    var lines = [];
    if (g) {
      lines.push('Current position FEN: ' + g.fen());
      lines.push('Side to move: ' + (g.turn === 'w' ? 'White' : 'Black') + '. The student plays ' + (state.playerColor === 'w' ? 'White' : 'Black') + '.');
    }
    if (!state.isFinalGame && !state.finished && state.levelKey != null) {
      var lesson = currentLesson();
      if (lesson) {
        lines.push('This is a training DRILL teaching "' + lesson.title + '": ' + lesson.concept);
        lines.push('Drill objective: ' + currentPuzzle().objective);
        lines.push('Coach toward the idea with leading questions and graded hints. Only reveal the exact winning move if the student explicitly asks or is clearly stuck.');
      }
    } else if (state.isFinalGame) {
      lines.push('This is a full practice game versus a ' + state.botLevel + ' bot.');
    }
    if (state.moveList && state.moveList.length) lines.push('Moves so far (SAN): ' + state.moveList.join(' '));
    return lines.join('\n');
  }

  function greetingForContext() {
    if (!state.isFinalGame && !state.finished && state.levelKey != null) {
      var lesson = currentLesson();
      if (lesson) return 'Hi! I\'m your coach. We\'re working on ' + lesson.title.toLowerCase() + '. Ask me anything — I can give you a nudge without spoiling the whole idea.';
    }
    if (state.finished) return 'Good game! Ask me anything about how it went or what to work on.';
    return 'Hi! I\'m your AI chess coach. Ask me about the position, a plan, or why a move works.';
  }

  function coachBubble(role, text) {
    return el('div', { class: 'bubble ' + (role === 'user' ? 'me' : 'coach') }, [
      el('div', { class: 'bubble-text', text: text })
    ]);
  }

  function openCoachChat() {
    if (!aiAvailable()) return promptForKeyThen(openCoachChat);
    var overlay = el('div', { class: 'overlay' });
    var box = el('div', { class: 'coach-box' });
    box.appendChild(el('div', { class: 'coach-head' }, [
      el('h3', { html: '🧠 AI Chess Coach <span class="ai-badge">Gemini</span>' }),
      el('button', { class: 'coach-close', text: '✕', onclick: function () { document.body.removeChild(overlay); } })
    ]));
    var log = el('div', { class: 'coach-log' });
    box.appendChild(log);
    state.coachChat.forEach(function (m) { log.appendChild(coachBubble(m.role, m.text)); });
    if (!state.coachChat.length) log.appendChild(coachBubble('model', greetingForContext()));

    var inputRow = el('div', { class: 'coach-input' });
    var input = el('input', { type: 'text', class: 'coach-text', placeholder: 'Ask anything about this position…' });
    var send = el('button', { class: 'btn primary', text: 'Send' });

    function doSend() {
      var q = input.value.trim();
      if (!q) return;
      input.value = '';
      state.coachChat.push({ role: 'user', text: q });
      log.appendChild(coachBubble('user', q));
      var thinking = coachBubble('model', '…');
      thinking.classList.add('thinking-bubble');
      log.appendChild(thinking);
      log.scrollTop = log.scrollHeight;
      send.disabled = true;
      var system = window.GeminiCoach.SYSTEM + '\n\nCURRENT CONTEXT:\n' + coachContext();
      window.GeminiCoach.generateText(state.coachChat, system).then(function (ans) {
        thinking.remove(); send.disabled = false;
        state.coachChat.push({ role: 'model', text: ans });
        log.appendChild(coachBubble('model', ans));
        log.scrollTop = log.scrollHeight;
        input.focus();
      }).catch(function (e) {
        thinking.remove(); send.disabled = false;
        log.appendChild(coachBubble('model', '⚠️ ' + e.message + '\n\nIf you opened the app as a file, run it via the local server (perl serve.pl) so I can connect.'));
        log.scrollTop = log.scrollHeight;
      });
    }
    send.addEventListener('click', doSend);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') doSend(); });
    inputRow.appendChild(input);
    inputRow.appendChild(send);
    box.appendChild(inputRow);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) document.body.removeChild(overlay); });
    document.body.appendChild(overlay);
    setTimeout(function () { input.focus(); }, 0);
  }

  /* ======================= Boot ======================= */
  render();
})();
