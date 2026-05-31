/* ============================================================================
 * engine.js — A self-contained legal chess engine (0x88 board representation)
 * No dependencies. Exposes a global `Chess` class.
 *
 * Squares use the 0x88 layout: square = rank * 16 + file.
 *   file = sq & 7,  rank = sq >> 4.  A square is on-board iff (sq & 0x88) === 0.
 * Rank 0 = white's first rank (a1..h1), rank 7 = black's back rank (a8..h8).
 * Pieces are single chars: uppercase = white, lowercase = black, '' = empty.
 * ==========================================================================*/
(function (global) {
  'use strict';

  var WHITE = 'w', BLACK = 'b';

  // Direction offsets in the 0x88 system.
  var OFFSETS = {
    n: [-18, -33, -31, -14, 18, 33, 31, 14],            // knight
    b: [-17, -15, 17, 15],                               // bishop
    r: [-16, 1, 16, -1],                                 // rook
    q: [-17, -16, -15, 1, 17, 16, 15, -1],               // queen / king
    k: [-17, -16, -15, 1, 17, 16, 15, -1]
  };

  var RANK_1 = 0, RANK_8 = 7;

  function fileOf(sq) { return sq & 7; }
  function rankOf(sq) { return sq >> 4; }
  function onBoard(sq) { return (sq & 0x88) === 0; }

  // Algebraic <-> 0x88 conversions.
  function algebraic(sq) {
    return 'abcdefgh'[fileOf(sq)] + (rankOf(sq) + 1);
  }
  function squareFromAlgebraic(s) {
    var f = s.charCodeAt(0) - 97;
    var r = parseInt(s[1], 10) - 1;
    return r * 16 + f;
  }

  function colorOf(piece) {
    if (!piece) return null;
    return piece === piece.toUpperCase() ? WHITE : BLACK;
  }

  function Chess(fen) {
    this.board = new Array(128).fill('');
    this.turn = WHITE;
    this.castling = { K: false, Q: false, k: false, q: false };
    this.epSquare = -1;        // en-passant target square (0x88) or -1
    this.halfmoves = 0;
    this.fullmoves = 1;
    this.history = [];
    this.load(fen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  }

  Chess.WHITE = WHITE;
  Chess.BLACK = BLACK;

  Chess.prototype.load = function (fen) {
    var parts = fen.trim().split(/\s+/);
    var rows = parts[0].split('/');
    this.board = new Array(128).fill('');
    // FEN lists rank 8 first; our rank 7 is the top.
    for (var r = 0; r < 8; r++) {
      var row = rows[r];
      var file = 0;
      var boardRank = 7 - r;
      for (var i = 0; i < row.length; i++) {
        var c = row[i];
        if (/[1-8]/.test(c)) {
          file += parseInt(c, 10);
        } else {
          this.board[boardRank * 16 + file] = c;
          file++;
        }
      }
    }
    this.turn = parts[1] === 'b' ? BLACK : WHITE;
    var cast = parts[2] || '-';
    this.castling = {
      K: cast.indexOf('K') >= 0, Q: cast.indexOf('Q') >= 0,
      k: cast.indexOf('k') >= 0, q: cast.indexOf('q') >= 0
    };
    this.epSquare = (parts[3] && parts[3] !== '-') ? squareFromAlgebraic(parts[3]) : -1;
    this.halfmoves = parts[4] ? parseInt(parts[4], 10) : 0;
    this.fullmoves = parts[5] ? parseInt(parts[5], 10) : 1;
    this.history = [];
  };

  Chess.prototype.fen = function () {
    var rows = [];
    for (var r = 7; r >= 0; r--) {
      var empty = 0, row = '';
      for (var f = 0; f < 8; f++) {
        var p = this.board[r * 16 + f];
        if (!p) { empty++; }
        else {
          if (empty) { row += empty; empty = 0; }
          row += p;
        }
      }
      if (empty) row += empty;
      rows.push(row);
    }
    var cast = (this.castling.K ? 'K' : '') + (this.castling.Q ? 'Q' : '') +
      (this.castling.k ? 'k' : '') + (this.castling.q ? 'q' : '');
    if (!cast) cast = '-';
    var ep = this.epSquare >= 0 ? algebraic(this.epSquare) : '-';
    return rows.join('/') + ' ' + this.turn + ' ' + cast + ' ' + ep +
      ' ' + this.halfmoves + ' ' + this.fullmoves;
  };

  Chess.prototype.get = function (alg) {
    var p = this.board[squareFromAlgebraic(alg)];
    return p ? { type: p.toLowerCase(), color: colorOf(p) } : null;
  };

  // Find the king square for a color.
  Chess.prototype.kingSquare = function (color) {
    var king = color === WHITE ? 'K' : 'k';
    for (var sq = 0; sq < 128; sq++) {
      if (!onBoard(sq)) { sq += 7; continue; }
      if (this.board[sq] === king) return sq;
    }
    return -1;
  };

  // Is `square` attacked by `byColor`?
  Chess.prototype.isAttacked = function (square, byColor) {
    for (var sq = 0; sq < 128; sq++) {
      if (!onBoard(sq)) { sq += 7; continue; }
      var p = this.board[sq];
      if (!p || colorOf(p) !== byColor) continue;
      var type = p.toLowerCase();
      var diff = square - sq;

      if (type === 'p') {
        var dir = byColor === WHITE ? 1 : -1;
        // Pawn attacks diagonally forward.
        if ((diff === 15 * dir || diff === 17 * dir)) return true;
        continue;
      }
      if (type === 'n') {
        if (OFFSETS.n.indexOf(diff) >= 0) return true;
        continue;
      }
      if (type === 'k') {
        if (OFFSETS.k.indexOf(diff) >= 0) return true;
        continue;
      }
      // Sliding pieces: bishop, rook, queen.
      var dirs = type === 'b' ? OFFSETS.b : type === 'r' ? OFFSETS.r : OFFSETS.q;
      for (var d = 0; d < dirs.length; d++) {
        var t = sq + dirs[d];
        while (onBoard(t)) {
          if (t === square) return true;
          if (this.board[t]) break;
          t += dirs[d];
        }
      }
    }
    return false;
  };

  Chess.prototype.inCheck = function (color) {
    color = color || this.turn;
    var ks = this.kingSquare(color);
    if (ks < 0) return false;
    return this.isAttacked(ks, color === WHITE ? BLACK : WHITE);
  };

  // Generate pseudo-legal moves, then filter out moves leaving own king in check.
  // Returns array of move objects: {from, to, piece, captured, promotion, flags}
  // flags: 'n' normal, 'c' capture, 'b' big pawn (double), 'e' en-passant,
  //        'p' promotion, 'k' kingside castle, 'q' queenside castle
  Chess.prototype.moves = function (options) {
    options = options || {};
    var us = this.turn, them = us === WHITE ? BLACK : WHITE;
    var moves = [];
    var self = this;

    function addMove(from, to, flags, promotion) {
      var captured = self.board[to] || (flags === 'e' ?
        (us === WHITE ? 'p' : 'P') : '');
      moves.push({
        from: from, to: to, piece: self.board[from],
        captured: captured, promotion: promotion || '', flags: flags
      });
    }

    for (var sq = 0; sq < 128; sq++) {
      if (!onBoard(sq)) { sq += 7; continue; }
      var p = this.board[sq];
      if (!p || colorOf(p) !== us) continue;
      var type = p.toLowerCase();

      if (type === 'p') {
        var dir = us === WHITE ? 16 : -16;
        var startRank = us === WHITE ? 1 : 6;
        var promoRank = us === WHITE ? RANK_8 : RANK_1;
        var one = sq + dir;
        if (onBoard(one) && !this.board[one]) {
          if (rankOf(one) === promoRank) {
            ['q', 'r', 'b', 'n'].forEach(function (pr) { addMove(sq, one, 'p', us === WHITE ? pr.toUpperCase() : pr); });
          } else {
            addMove(sq, one, 'n');
            var two = sq + dir * 2;
            if (rankOf(sq) === startRank && !this.board[two]) addMove(sq, two, 'b');
          }
        }
        // Captures.
        var caps = us === WHITE ? [15, 17] : [-15, -17];
        for (var ci = 0; ci < caps.length; ci++) {
          var tt = sq + caps[ci];
          if (!onBoard(tt)) continue;
          if (this.board[tt] && colorOf(this.board[tt]) === them) {
            if (rankOf(tt) === promoRank) {
              ['q', 'r', 'b', 'n'].forEach(function (pr) { addMove(sq, tt, 'p', us === WHITE ? pr.toUpperCase() : pr); });
            } else {
              addMove(sq, tt, 'c');
            }
          } else if (tt === this.epSquare) {
            addMove(sq, tt, 'e');
          }
        }
        continue;
      }

      if (type === 'n' || type === 'k') {
        var offs = type === 'n' ? OFFSETS.n : OFFSETS.k;
        for (var o = 0; o < offs.length; o++) {
          var d2 = sq + offs[o];
          if (!onBoard(d2)) continue;
          var tp = this.board[d2];
          if (!tp) addMove(sq, d2, 'n');
          else if (colorOf(tp) === them) addMove(sq, d2, 'c');
        }
        continue;
      }

      // Sliding pieces.
      var dirs = type === 'b' ? OFFSETS.b : type === 'r' ? OFFSETS.r : OFFSETS.q;
      for (var di = 0; di < dirs.length; di++) {
        var t = sq + dirs[di];
        while (onBoard(t)) {
          var tp2 = this.board[t];
          if (!tp2) { addMove(sq, t, 'n'); }
          else { if (colorOf(tp2) === them) addMove(sq, t, 'c'); break; }
          t += dirs[di];
        }
      }
    }

    // Castling.
    var kingSq = this.kingSquare(us);
    if (kingSq >= 0 && !this.isAttacked(kingSq, them)) {
      if (us === WHITE) {
        if (this.castling.K && !this.board[5] && !this.board[6] &&
          this.board[7] === 'R' && !this.isAttacked(5, them) && !this.isAttacked(6, them)) {
          addMove(4, 6, 'k');
        }
        if (this.castling.Q && !this.board[3] && !this.board[2] && !this.board[1] &&
          this.board[0] === 'R' && !this.isAttacked(3, them) && !this.isAttacked(2, them)) {
          addMove(4, 2, 'q');
        }
      } else {
        if (this.castling.k && !this.board[117] && !this.board[118] &&
          this.board[119] === 'r' && !this.isAttacked(117, them) && !this.isAttacked(118, them)) {
          addMove(116, 118, 'k');
        }
        if (this.castling.q && !this.board[115] && !this.board[114] && !this.board[113] &&
          this.board[112] === 'r' && !this.isAttacked(115, them) && !this.isAttacked(114, them)) {
          addMove(116, 114, 'q');
        }
      }
    }

    // Filter to legal moves.
    var legal = [];
    for (var m = 0; m < moves.length; m++) {
      this._makeMoveInternal(moves[m]);
      if (!this.inCheck(us)) legal.push(moves[m]);
      this._undoMoveInternal();
    }

    if (options.square) {
      var fromSq = squareFromAlgebraic(options.square);
      legal = legal.filter(function (mm) { return mm.from === fromSq; });
    }
    if (options.verbose) {
      return legal.map(function (mm) { return decorate(mm); });
    }
    return legal;
  };

  function decorate(m) {
    return {
      from: algebraic(m.from), to: algebraic(m.to),
      piece: m.piece, captured: m.captured, promotion: m.promotion,
      flags: m.flags, _raw: m
    };
  }

  // Apply a raw move (mutates state, pushes to history).
  Chess.prototype._makeMoveInternal = function (move) {
    var us = this.turn, them = us === WHITE ? BLACK : WHITE;
    this.history.push({
      move: move,
      castling: Object.assign({}, this.castling),
      epSquare: this.epSquare,
      halfmoves: this.halfmoves,
      turn: this.turn,
      captured: move.flags === 'e' ? this.board[move.to + (us === WHITE ? -16 : 16)] : this.board[move.to]
    });

    this.board[move.to] = move.promotion || this.board[move.from];
    this.board[move.from] = '';

    // En-passant capture removes the pawn behind the target.
    if (move.flags === 'e') {
      this.board[move.to + (us === WHITE ? -16 : 16)] = '';
    }
    // Castling moves the rook.
    if (move.flags === 'k') {
      if (us === WHITE) { this.board[5] = 'R'; this.board[7] = ''; }
      else { this.board[117] = 'r'; this.board[119] = ''; }
    } else if (move.flags === 'q') {
      if (us === WHITE) { this.board[3] = 'R'; this.board[0] = ''; }
      else { this.board[115] = 'r'; this.board[112] = ''; }
    }

    // Update castling rights.
    if (move.piece === 'K') { this.castling.K = false; this.castling.Q = false; }
    if (move.piece === 'k') { this.castling.k = false; this.castling.q = false; }
    if (move.from === 0 || move.to === 0) this.castling.Q = false;
    if (move.from === 7 || move.to === 7) this.castling.K = false;
    if (move.from === 112 || move.to === 112) this.castling.q = false;
    if (move.from === 119 || move.to === 119) this.castling.k = false;

    // En-passant target.
    this.epSquare = move.flags === 'b' ? (move.from + (us === WHITE ? 16 : -16)) : -1;

    // Clocks.
    if (move.piece.toLowerCase() === 'p' || move.captured) this.halfmoves = 0;
    else this.halfmoves++;
    if (us === BLACK) this.fullmoves++;

    this.turn = them;
  };

  Chess.prototype._undoMoveInternal = function () {
    var last = this.history.pop();
    if (!last) return;
    var move = last.move;
    this.turn = last.turn;
    this.castling = last.castling;
    this.epSquare = last.epSquare;
    this.halfmoves = last.halfmoves;
    if (this.turn === BLACK) this.fullmoves--;

    this.board[move.from] = move.piece;
    this.board[move.to] = '';

    if (move.flags === 'e') {
      this.board[move.to] = '';
      this.board[move.to + (this.turn === WHITE ? -16 : 16)] = last.captured;
    } else if (last.captured) {
      this.board[move.to] = last.captured;
    }

    if (move.flags === 'k') {
      if (this.turn === WHITE) { this.board[7] = 'R'; this.board[5] = ''; }
      else { this.board[119] = 'r'; this.board[117] = ''; }
    } else if (move.flags === 'q') {
      if (this.turn === WHITE) { this.board[0] = 'R'; this.board[3] = ''; }
      else { this.board[112] = 'r'; this.board[115] = ''; }
    }
  };

  // Public move: accepts {from:'e2', to:'e4', promotion:'q'} or SAN-ish object.
  // Returns the move object (verbose) or null if illegal.
  Chess.prototype.move = function (m) {
    var legal = this.moves();
    var from = squareFromAlgebraic(m.from), to = squareFromAlgebraic(m.to);
    var promo = m.promotion ? (this.turn === WHITE ? m.promotion.toUpperCase() : m.promotion.toLowerCase()) : '';
    for (var i = 0; i < legal.length; i++) {
      var lm = legal[i];
      if (lm.from === from && lm.to === to &&
        (!lm.promotion || lm.promotion === promo || !promo)) {
        // Default promotion to queen if not specified.
        if (lm.promotion && !promo) {
          if (lm.promotion.toLowerCase() !== 'q') continue;
        }
        var san = this.toSan(lm, legal);
        this._makeMoveInternal(lm);
        var result = decorate(lm);
        result.san = san;
        result.check = this.inCheck(this.turn);
        result.checkmate = this.inCheckmate();
        return result;
      }
    }
    return null;
  };

  Chess.prototype.undo = function () {
    if (!this.history.length) return null;
    var last = this.history[this.history.length - 1];
    this._undoMoveInternal();
    return decorate(last.move);
  };

  // Standard Algebraic Notation for a raw move.
  Chess.prototype.toSan = function (move, legalList) {
    if (move.flags === 'k') return 'O-O';
    if (move.flags === 'q') return 'O-O-O';
    var piece = move.piece.toLowerCase();
    var san = '';
    if (piece !== 'p') {
      san += move.piece.toUpperCase();
      // Disambiguation.
      var legal = legalList || this.moves();
      var sameTargets = legal.filter(function (mm) {
        return mm.piece === move.piece && mm.to === move.to && mm.from !== move.from;
      });
      if (sameTargets.length) {
        var sameFile = sameTargets.some(function (mm) { return fileOf(mm.from) === fileOf(move.from); });
        var sameRank = sameTargets.some(function (mm) { return rankOf(mm.from) === rankOf(move.from); });
        if (!sameFile) san += 'abcdefgh'[fileOf(move.from)];
        else if (!sameRank) san += (rankOf(move.from) + 1);
        else san += algebraic(move.from);
      }
    }
    if (move.captured) {
      if (piece === 'p') san += 'abcdefgh'[fileOf(move.from)];
      san += 'x';
    }
    san += algebraic(move.to);
    if (move.promotion) san += '=' + move.promotion.toUpperCase();
    // Check / mate suffix.
    this._makeMoveInternal(move);
    if (this.inCheckmate()) san += '#';
    else if (this.inCheck(this.turn)) san += '+';
    this._undoMoveInternal();
    return san;
  };

  Chess.prototype.inCheckmate = function () {
    return this.inCheck() && this.moves().length === 0;
  };
  Chess.prototype.inStalemate = function () {
    return !this.inCheck() && this.moves().length === 0;
  };
  Chess.prototype.insufficientMaterial = function () {
    var pieces = [];
    for (var sq = 0; sq < 128; sq++) {
      if (!onBoard(sq)) { sq += 7; continue; }
      if (this.board[sq]) pieces.push(this.board[sq].toLowerCase());
    }
    if (pieces.length === 2) return true; // K vs K
    if (pieces.length === 3 && (pieces.indexOf('n') >= 0 || pieces.indexOf('b') >= 0)) return true;
    return false;
  };
  Chess.prototype.isDraw = function () {
    return this.inStalemate() || this.insufficientMaterial() || this.halfmoves >= 100;
  };
  Chess.prototype.gameOver = function () {
    return this.inCheckmate() || this.isDraw();
  };

  // Return a simple 8x8 array (rank 8 first) of {type,color}|null for rendering.
  Chess.prototype.grid = function () {
    var out = [];
    for (var r = 7; r >= 0; r--) {
      var row = [];
      for (var f = 0; f < 8; f++) {
        var p = this.board[r * 16 + f];
        row.push(p ? { type: p.toLowerCase(), color: colorOf(p), char: p } : null);
      }
      out.push(row);
    }
    return out;
  };

  // Helpers exposed for the UI / AI.
  Chess.prototype.squareColor = function (alg) {
    var sq = squareFromAlgebraic(alg);
    return (fileOf(sq) + rankOf(sq)) % 2 === 0 ? 'dark' : 'light';
  };

  Chess.algebraic = algebraic;
  Chess.squareFromAlgebraic = squareFromAlgebraic;
  Chess.fileOf = fileOf;
  Chess.rankOf = rankOf;

  global.Chess = Chess;
})(typeof window !== 'undefined' ? window : this);
