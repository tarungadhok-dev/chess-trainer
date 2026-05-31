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

  function negamax(game, depth, alpha, beta, colorSign) {
    if (depth === 0) {
      return colorSign * evaluate(game);
    }
    var moves = game.moves();
    if (moves.length === 0) {
      if (game.inCheck()) return -1000000 + (10 - depth); // prefer faster mates
      return 0; // stalemate
    }
    orderMoves(moves);
    var best = -Infinity;
    for (var i = 0; i < moves.length; i++) {
      game._makeMoveInternal(moves[i]);
      var val = -negamax(game, depth - 1, -beta, -alpha, -colorSign);
      game._undoMoveInternal();
      if (val > best) best = val;
      if (val > alpha) alpha = val;
      if (alpha >= beta) break;
    }
    return best;
  }

  // Return the best move (raw move object) and its score for the side to move.
  function bestMove(game, depth) {
    var moves = game.moves();
    if (moves.length === 0) return null;
    orderMoves(moves);
    var colorSign = game.turn === Chess.WHITE ? 1 : -1;
    var best = null, bestVal = -Infinity, alpha = -Infinity, beta = Infinity;
    var scored = [];
    for (var i = 0; i < moves.length; i++) {
      game._makeMoveInternal(moves[i]);
      var val = -negamax(game, depth - 1, -beta, -alpha, -colorSign);
      game._undoMoveInternal();
      scored.push({ move: moves[i], val: val });
      if (val > bestVal) { bestVal = val; best = moves[i]; }
      if (val > alpha) alpha = val;
    }
    return { move: best, score: bestVal, scored: scored };
  }

  // Choose a move at a given difficulty.
  //   level: 'beginner' | 'intermediate' | 'expert' | numeric depth
  // Beginner/intermediate bots sometimes pick a sub-optimal move on purpose.
  function chooseMove(game, level) {
    var config = {
      beginner: { depth: 2, blunder: 0.35, topN: 4 },
      intermediate: { depth: 3, blunder: 0.12, topN: 2 },
      expert: { depth: 4, blunder: 0.0, topN: 1 }
    };
    var cfg = typeof level === 'object' ? level :
      (config[level] || config.intermediate);

    var result = bestMove(game, cfg.depth);
    if (!result || !result.move) return null;

    // Sort candidate moves by score (best first).
    var scored = result.scored.sort(function (a, b) { return b.val - a.val; });

    // With some probability, a weaker bot plays one of the next-best moves.
    if (cfg.blunder > 0 && Math.random() < cfg.blunder && scored.length > 1) {
      var n = Math.min(cfg.topN, scored.length);
      var pick = 1 + Math.floor(Math.random() * (n - 1));
      return scored[pick].move;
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

  global.ChessAI = {
    chooseMove: chooseMove,
    bestMove: bestMove,
    getHint: getHint,
    evaluate: evaluate,
    pieceName: pieceName
  };
})(typeof window !== 'undefined' ? window : this);
