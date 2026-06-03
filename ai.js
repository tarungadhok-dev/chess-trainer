/* ============================================================================
 * ai.js — A lightweight chess bot using minimax + alpha-beta pruning.
 * Strength is controlled by search depth and a "blunder" chance so beginner
 * bots feel beatable. Also provides best-move analysis for the hint system.
 * Depends on the global `Chess` class from engine.js.
 * ==========================================================================*/
(function (global) {
  'use strict';

  var VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 };

  // Piece-square tables (from white's perspective, a1 = index 0 of rank 0).
  // Encourage central control, knight development, king safety, pawn advance.
  var PST = {
    p: [
      0, 0, 0, 0, 0, 0, 0, 0,
      5, 10, 10, -20, -20, 10, 10, 5,
      5, -5, -10, 0, 0, -10, -5, 5,
      0, 0, 0, 20, 20, 0, 0, 0,
      5, 5, 10, 25, 25, 10, 5, 5,
      10, 10, 20, 30, 30, 20, 10, 10,
      50, 50, 50, 50, 50, 50, 50, 50,
      0, 0, 0, 0, 0, 0, 0, 0
    ],
    n: [
      -50, -40, -30, -30, -30, -30, -40, -50,
      -40, -20, 0, 5, 5, 0, -20, -40,
      -30, 5, 10, 15, 15, 10, 5, -30,
      -30, 0, 15, 20, 20, 15, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30,
      -30, 0, 10, 15, 15, 10, 0, -30,
      -40, -20, 0, 0, 0, 0, -20, -40,
      -50, -40, -30, -30, -30, -30, -40, -50
    ],
    b: [
      -20, -10, -10, -10, -10, -10, -10, -20,
      -10, 5, 0, 0, 0, 0, 5, -10,
      -10, 10, 10, 10, 10, 10, 10, -10,
      -10, 0, 10, 10, 10, 10, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 5, 10, 10, 5, 0, -10,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -20, -10, -10, -10, -10, -10, -10, -20
    ],
    r: [
      0, 0, 0, 5, 5, 0, 0, 0,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      5, 10, 10, 10, 10, 10, 10, 5,
      0, 0, 0, 0, 0, 0, 0, 0
    ],
    q: [
      -20, -10, -10, -5, -5, -10, -10, -20,
      -10, 0, 5, 0, 0, 0, 0, -10,
      -10, 5, 5, 5, 5, 5, 0, -10,
      0, 0, 5, 5, 5, 5, 0, -5,
      -5, 0, 5, 5, 5, 5, 0, -5,
      -10, 0, 5, 5, 5, 5, 0, -10,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -20, -10, -10, -5, -5, -10, -10, -20
    ],
    k: [
      20, 30, 10, 0, 0, 10, 30, 20,
      20, 20, 0, 0, 0, 0, 20, 20,
      -10, -20, -20, -20, -20, -20, -20, -10,
      -20, -30, -30, -40, -40, -30, -30, -20,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30
    ]
  };

  function pstIndex(sq, color) {
    var file = Chess.fileOf(sq), rank = Chess.rankOf(sq);
    // Tables are written rank-0 first for white; mirror rank for black.
    var r = color === Chess.WHITE ? rank : 7 - rank;
    return r * 8 + file;
  }

  // Static evaluation from white's perspective (centipawns).
  function evaluate(game) {
    var score = 0;
    for (var sq = 0; sq < 128; sq++) {
      if (sq & 0x88) { sq += 7; continue; }
      var p = game.board[sq];
      if (!p) continue;
      var type = p.toLowerCase();
      var color = p === p.toUpperCase() ? Chess.WHITE : Chess.BLACK;
      var val = VALUES[type] + PST[type][pstIndex(sq, color)];
      score += color === Chess.WHITE ? val : -val;
    }
    return score;
  }

  // Order moves: captures (MVV-LVA) first to improve pruning.
  function orderMoves(moves) {
    return moves.sort(function (a, b) {
      var sa = a.captured ? (VALUES[a.captured.toLowerCase()] - VALUES[a.piece.toLowerCase()] / 10) : 0;
      var sb = b.captured ? (VALUES[b.captured.toLowerCase()] - VALUES[b.piece.toLowerCase()] / 10) : 0;
      if (a.promotion) sa += 800;
      if (b.promotion) sb += 800;
      return sb - sa;
    });
  }

  var MATE = 1000000;

  // Quiescence search: at the leaves, keep resolving captures (and check
  // evasions) so the static eval isn't taken in the middle of a trade. This
  // removes most horizon blunders and makes the higher levels genuinely strong.
  function quiescence(game, alpha, beta, colorSign, qdepth) {
    var inCheck = game.inCheck();
    var standPat = colorSign * evaluate(game);
    if (!inCheck) {
      if (standPat >= beta) return beta;
      if (standPat > alpha) alpha = standPat;
    }
    if (qdepth <= 0) return inCheck ? standPat : alpha;

    var all = game.moves();
    if (all.length === 0) return inCheck ? -MATE : 0; // mate / stalemate
    // When in check, consider all evasions; otherwise only captures/promotions.
    var moves = inCheck ? all : all.filter(function (m) { return m.captured || m.promotion; });
    if (moves.length === 0) return alpha; // quiet position
    orderMoves(moves);

    for (var i = 0; i < moves.length; i++) {
      game._makeMoveInternal(moves[i]);
      var val = -quiescence(game, -beta, -alpha, -colorSign, qdepth - 1);
      game._undoMoveInternal();
      if (val >= beta) return beta;
      if (val > alpha) alpha = val;
    }
    return alpha;
  }

  function negamax(game, depth, alpha, beta, colorSign, useQ) {
    if (depth <= 0) {
      return useQ ? quiescence(game, alpha, beta, colorSign, 4) : colorSign * evaluate(game);
    }
    var moves = game.moves();
    if (moves.length === 0) {
      if (game.inCheck()) return -MATE + (10 - depth); // prefer faster mates
      return 0; // stalemate
    }
    orderMoves(moves);
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      game._makeMoveInternal(moves[i]);
      var val = -negamax(game, depth - 1, -beta, -alpha, -colorSign, useQ);
      game._undoMoveInternal();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return best;
  }

  // Iterative-deepening root search with an optional soft time budget.
  // opts: { maxDepth, timeMs, quiescence }
  // Returns { move, score, scored } where scored has an exact value per root move
  // (the root window is never narrowed by beta, so values are comparable).
  function searchBest(game, opts) {
    opts = opts || {};
    var maxDepth = opts.maxDepth || 3;
    var timeMs = opts.timeMs || 0;
    var useQ = opts.quiescence !== false;
    var now = (typeof performance !== 'undefined' && performance.now) ?
      function () { return performance.now(); } : function () { return Date.now(); };
    var deadline = timeMs ? now() + timeMs : Infinity;

    var rootMoves = game.moves();
    if (rootMoves.length === 0) return null;
    orderMoves(rootMoves);
    var colorSign = game.turn === Chess.WHITE ? 1 : -1;

    var bestMoveSoFar = rootMoves[0];
    var bestScoreSoFar = 0;
    var bestScored = rootMoves.map(function (m) { return { move: m, val: 0 }; });

    for (var d = 1; d <= maxDepth; d++) {
      var alpha = -Infinity, beta = Infinity;
      var localBest = null, localBestVal = -Infinity, scored = [];
      var aborted = false;
      for (var i = 0; i < rootMoves.length; i++) {
        game._makeMoveInternal(rootMoves[i]);
        var val = -negamax(game, d - 1, -beta, -alpha, -colorSign, useQ);
        game._undoMoveInternal();
        scored.push({ move: rootMoves[i], val: val });
        if (val > localBestVal) { localBestVal = val; localBest = rootMoves[i]; }
        if (val > alpha) alpha = val;
        if (now() > deadline) { aborted = true; break; }
      }
      // Commit a depth only if it completed (so partial searches don't mislead).
      if (!aborted && localBest) {
        bestMoveSoFar = localBest;
        bestScoreSoFar = localBestVal;
        bestScored = scored;
        // Put the best move first to improve next-depth ordering.
        rootMoves.sort(function (a, b) { return (b === localBest ? 1 : 0) - (a === localBest ? 1 : 0); });
      } else if (aborted && localBest && scored.length === rootMoves.length) {
        bestMoveSoFar = localBest; bestScoreSoFar = localBestVal; bestScored = scored;
      }
      if (aborted) break;
      if (Math.abs(bestScoreSoFar) > MATE - 1000) break; // forced mate found
    }
    return { move: bestMoveSoFar, score: bestScoreSoFar, scored: bestScored };
  }

  // Backward-compatible fixed-depth search (used by hints and game feedback).
  function bestMove(game, depth) {
    return searchBest(game, { maxDepth: depth || 3, timeMs: 0, quiescence: true });
  }

  // Strength ladder, 1 (very weak) … 8 (strongest). Named levels map onto it.
  var LEVELS = {
    1: { maxDepth: 1, timeMs: 0, quiescence: false, blunder: 0.55, topN: 6 },
    2: { maxDepth: 2, timeMs: 0, quiescence: false, blunder: 0.40, topN: 5 },
    3: { maxDepth: 2, timeMs: 0, quiescence: true, blunder: 0.25, topN: 4 },
    4: { maxDepth: 3, timeMs: 0, quiescence: true, blunder: 0.15, topN: 3 },
    5: { maxDepth: 3, timeMs: 900, quiescence: true, blunder: 0.08, topN: 2 },
    6: { maxDepth: 4, timeMs: 1200, quiescence: true, blunder: 0.04, topN: 2 },
    7: { maxDepth: 5, timeMs: 1500, quiescence: true, blunder: 0.0, topN: 1 },
    8: { maxDepth: 6, timeMs: 2000, quiescence: true, blunder: 0.0, topN: 1 }
  };
  var NAMED = { beginner: 2, intermediate: 4, expert: 6 };

  function levelConfig(level) {
    if (typeof level === 'object' && level) return level;
    var n = typeof level === 'number' ? level : (NAMED[level] || 4);
    n = Math.max(1, Math.min(8, Math.round(n)));
    return LEVELS[n];
  }

  // Choose a move at a given difficulty (number 1-8, named level, or config).
  function chooseMove(game, level) {
    var cfg = levelConfig(level);
    var result = searchBest(game, cfg);
    if (!result || !result.move) return null;

    var scored = result.scored.slice().sort(function (a, b) { return b.val - a.val; });
    // Weaker levels sometimes play a slightly sub-optimal (but not losing) move.
    if (cfg.blunder > 0 && Math.random() < cfg.blunder && scored.length > 1) {
      var n = Math.min(cfg.topN, scored.length);
      var pick = 1 + Math.floor(Math.random() * (n - 1));
      // Avoid throwing away large amounts of material even when "blundering".
      if (scored[0].val - scored[pick].val < 350) return scored[pick].move;
    }
    return result.move;
  }

  // Hint: best move for the human, plus a short rationale string.
  function getHint(game, depth) {
    depth = depth || 3;
    var result = bestMove(game, depth);
    if (!result || !result.move) return null;
    var m = result.move;
    var verbose = game.moves({ verbose: true }).find(function (vm) {
      return vm._raw.from === m.from && vm._raw.to === m.to &&
        vm._raw.promotion === m.promotion;
    });
    var reason = explainMove(game, m, result.score);
    return {
      from: Chess.algebraic(m.from),
      to: Chess.algebraic(m.to),
      san: verbose ? game.toSan(m) : '',
      score: result.score,
      reason: reason
    };
  }

  function explainMove(game, move, score) {
    var reasons = [];
    if (move.captured) {
      reasons.push('It wins material by capturing the ' + pieceName(move.captured) + '.');
    }
    if (move.flags === 'k' || move.flags === 'q') {
      reasons.push('Castling tucks your king to safety and connects your rooks.');
    }
    if (move.promotion) {
      reasons.push('Promoting creates a powerful new queen.');
    }
    game._makeMoveInternal(move);
    var givesCheck = game.inCheck();
    var mate = game.inCheckmate();
    game._undoMoveInternal();
    if (mate) reasons.push('It delivers checkmate!');
    else if (givesCheck) reasons.push('It puts the enemy king in check, seizing the initiative.');
    if (!reasons.length) {
      var type = move.piece.toLowerCase();
      if (type === 'n' || type === 'b') reasons.push('It develops a piece toward the center where it controls more squares.');
      else if (type === 'p') reasons.push('It improves your pawn structure and fights for the center.');
      else reasons.push('It improves your position and keeps the pressure on.');
    }
    return reasons.join(' ');
  }

  function pieceName(p) {
    var names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
    return names[p.toLowerCase()] || 'piece';
  }

  // Human-friendly metadata for the difficulty selector (level 1-8).
  var LEVEL_META = [
    { level: 1, name: 'Level 1', blurb: 'Beginner — makes lots of mistakes', elo: '~400' },
    { level: 2, name: 'Level 2', blurb: 'Casual — basic captures', elo: '~600' },
    { level: 3, name: 'Level 3', blurb: 'Improving — spots simple tactics', elo: '~800' },
    { level: 4, name: 'Level 4', blurb: 'Club novice — solid moves', elo: '~1000' },
    { level: 5, name: 'Level 5', blurb: 'Club player — few blunders', elo: '~1200' },
    { level: 6, name: 'Level 6', blurb: 'Strong club — calculates ahead', elo: '~1400' },
    { level: 7, name: 'Level 7', blurb: 'Tough — searches deep', elo: '~1600' },
    { level: 8, name: 'Level 8', blurb: 'Hardest — full strength', elo: '~1800' }
  ];

  global.ChessAI = {
    chooseMove: chooseMove,
    bestMove: bestMove,
    searchBest: searchBest,
    getHint: getHint,
    evaluate: evaluate,
    pieceName: pieceName,
    levelConfig: levelConfig,
    LEVEL_META: LEVEL_META
  };
})(typeof window !== 'undefined' ? window : this);
