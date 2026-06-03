/* ============================================================================
 * curriculum.js — Training content.
 *
 * Three levels (beginner / intermediate / expert). Each lesson has:
 *   - a tutorial (illustrated concept — never spoils the puzzle answers)
 *   - a `puzzles` ARRAY: several hand-crafted, engine-verified positions that
 *     force the taught idea. Objectives state the GOAL, not the move; the actual
 *     solution is only revealed through the opt-in, progressive Hint button.
 * Each level ends with a full game vs a chosen bot strength, plus a report.
 *
 * Also exports MODEL_GAMES — annotated master games for study.
 *
 * Goal schema (evaluated in app.js):
 *   { type:'checkmate' }                       deliver checkmate
 *   { type:'material', gain:Number }           improve material balance by N cp
 *   { type:'promote' }                         push a pawn to the last rank
 *   { type:'checklist', items:[{piece,square|squares}] }  all items achieved
 * ==========================================================================*/
(function (global) {
  'use strict';

  var CURRICULUM = {
    /* ===================== BEGINNER ===================== */
    beginner: {
      name: 'Beginner',
      tagline: 'Core principles and the four tactics every player must know.',
      botLevel: 'beginner',
      lessons: [
        {
          id: 'b1',
          title: 'Control the Center',
          concept: 'Opening principles: occupy the center, develop pieces, castle.',
          tutorial: [
            { text: 'Welcome! Chess is won by controlling space and activating your pieces. The four central squares — e4, d4, e5, d5 — are the most valuable real estate on the board. Pieces in the center attack more squares and reach the action faster.' },
            { text: 'Principle 1 — Occupy the center with a pawn. Pushing a center pawn (e4 or d4) stakes a claim and opens lines for your bishop and queen.', fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1' },
            { text: 'Principle 2 — Develop knights and bishops toward the center. "Knights before bishops" is a good rule of thumb. A knight on f3 or c3 is far stronger than one stuck on the rim ("a knight on the rim is dim").', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3' },
            { text: 'Principle 3 — Castle early to tuck your king into safety and connect your rooks. A king stranded in the center is a target.', fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4' },
            { text: 'Your mission: build an ideal setup. The objective tracker shows your checklist — see if you can complete it.' }
          ],
          puzzles: [
            {
              fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
              objective: 'Build a strong center and develop your pieces. Complete the checklist on the right.',
              goal: {
                type: 'checklist',
                items: [
                  { label: 'Pawn on e4', piece: 'P', square: 'e4' },
                  { label: 'Pawn on d4', piece: 'P', square: 'd4' },
                  { label: 'Knight on c3', piece: 'N', square: 'c3' },
                  { label: 'Knight on f3', piece: 'N', square: 'f3' },
                  { label: 'King castled', piece: 'K', squares: ['g1', 'c1', 'b1'] }
                ]
              },
              hints: [
                'Start by claiming the center with a pawn, then prepare the second center pawn.',
                'Develop both knights toward the middle before your bishops.',
                'Reveal: aim for pawns on e4 & d4, knights on f3 & c3, then castle (O-O).'
              ]
            }
          ]
        },
        {
          id: 'b2',
          title: 'The Knight Fork',
          concept: 'A fork attacks two enemy pieces at once so you win one of them.',
          tutorial: [
            { text: 'A FORK is a single move that attacks two (or more) enemy pieces at the same time. Your opponent can only save one — so you win the other. Knights are the best forkers because they jump and attack in a star shape that pawns and bishops cannot block.' },
            { text: 'The most devastating fork hits the enemy king AND another piece. Because the king must escape check, the other piece is left hanging. This illustration shows a knight on c7 attacking both the king on e8 and the rook on a8 — a classic "family fork".', fen: 'r3k3/5ppp/8/8/2N5/8/8/6K1 w - - 0 1' },
            { text: 'Now try the puzzles. Each one hides a knight fork — find it. Use a hint only if you get stuck.' }
          ],
          puzzles: [
            {
              fen: 'r3kb1r/5ppp/8/3N4/8/8/PPP2PPP/2B2RK1 w - - 0 1',
              objective: 'You are White. A knight fork wins material here — find it.',
              goal: { type: 'material', gain: 250 },
              hints: ['Look for a knight jump that attacks two pieces at once.',
                'Is there a square where your knight checks the king AND hits the rook?',
                'Reveal: Nc7+ forks the king and the a8-rook; after the king moves, take the rook.']
            },
            {
              fen: '2b3k1/pp3ppp/8/3N4/8/8/PPP2PPP/6K1 w - - 0 1',
              objective: 'White to move. Win a piece with a knight fork.',
              goal: { type: 'material', gain: 250 },
              hints: ['Your knight can give check and hit a loose piece at the same time.',
                'Which check also attacks the undefended bishop in the corner?',
                'Reveal: Ne7+ forks the king and the c8-bishop; then Nxc8.']
            },
            {
              fen: '4r1k1/p4p1p/8/3N4/8/8/PPP3PP/6K1 w - - 0 1',
              objective: 'White to move. Win the exchange (rook for knight) with a fork.',
              goal: { type: 'material', gain: 150 },
              hints: ['A knight check can also attack the rook.',
                'Jump toward the enemy king and the e8-rook at once.',
                'Reveal: Nf6+ forks the king and rook; then Nxe8.']
            }
          ]
        },
        {
          id: 'b3',
          title: 'The Pin',
          concept: 'A pin freezes an enemy piece so it cannot move — then you win it.',
          tutorial: [
            { text: 'A PIN happens when you attack a piece that is shielding a more valuable piece behind it. If the pinned piece moves, it would expose the valuable one — so it is "pinned" in place. When the piece behind is the KING, the pin is absolute: the pinned piece is frozen by the rules of chess.' },
            { text: 'Here the white bishop on b5 pins the black knight on c6 to the king on e8. The knight literally cannot move. Now you can pile up on it and win it.', fen: '3qkbnr/p1p1pppp/2n5/1B6/8/8/PPPP1PPP/RNBQ1RK1 w k - 0 1' },
            { text: 'In each puzzle a black piece is pinned and cannot run. Find how to win it.' }
          ],
          puzzles: [
            {
              fen: '3qkbnr/p1p1pppp/2n5/1B6/3P4/8/PPP2PPP/RNBQ1RK1 w k - 0 1',
              objective: 'A black piece is pinned and cannot move. Win it.',
              goal: { type: 'material', gain: 250 },
              hints: ['One black piece is pinned to its king — it can\'t legally move.',
                'Add another attacker onto the frozen piece.',
                'Reveal: d5 attacks the pinned knight; then dxc6 (or Bxc6) wins it.']
            },
            {
              fen: '4k3/pp3ppp/8/4b3/3P4/8/PPP3PP/4R1K1 w - - 0 1',
              objective: 'White to move. The pin wins a piece — find it.',
              goal: { type: 'material', gain: 250 },
              hints: ['The bishop is pinned against its king on the e-file.',
                'You can simply capture the frozen bishop.',
                'Reveal: Rxe5+ (or dxe5) wins the pinned bishop.']
            },
            {
              fen: '4k3/pp4pp/8/4q3/3P4/8/PPP3PP/4R1K1 w - - 0 1',
              objective: 'White to move. The pinned queen is trapped — win it.',
              goal: { type: 'material', gain: 500 },
              hints: ['The black queen is pinned to its king on the e-file and can\'t flee.',
                'Take it with a smaller piece.',
                'Reveal: dxe5 (or Rxe5+) wins the queen.']
            }
          ]
        },
        {
          id: 'b4',
          title: 'Back-Rank & Basic Mates',
          concept: 'A king trapped behind its own pawns is mated on the back rank.',
          tutorial: [
            { text: 'After castling, the king often hides behind three pawns (f7, g7, h7 for Black). That is usually safe — but if those pawns never move, the king has no escape squares. A rook or queen that reaches the back rank can deliver instant checkmate. This is the BACK-RANK MATE.' },
            { text: 'Look: the black king on g8 is boxed in by its own pawns. A heavy piece landing on the 8th rank gives check, and the king has nowhere to go.', fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1' },
            { text: 'Each puzzle is mate in one. Find the killing move. (Lesson within the lesson: give your OWN king "luft" — an escape square — so this never happens to you!)' }
          ],
          puzzles: [
            { fen: '6k1/r4ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', objective: 'Mate in one. The king is trapped behind its pawns.', goal: { type: 'checkmate' }, hints: ['The king can\'t move — its own pawns block every escape.', 'Bring a rook to the back rank with check.', 'Reveal: Re8#.'] },
            { fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', objective: 'Mate in one on the back rank.', goal: { type: 'checkmate' }, hints: ['Find the back-rank check the king can\'t escape.', 'Slide a rook all the way to the 8th rank.', 'Reveal: Ra8#.'] },
            { fen: '3r2k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', objective: 'Mate in one — but mind the defender.', goal: { type: 'checkmate' }, hints: ['The black rook guards the back rank. Can you mate AND remove it?', 'Capture on d8.', 'Reveal: Rxd8#.'] },
            { fen: '4r1k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1', objective: 'Mate in one with the queen.', goal: { type: 'checkmate' }, hints: ['Your queen can crash into the back rank.', 'Take the e8-rook with check.', 'Reveal: Qxe8#.'] },
            { fen: '6k1/5ppp/8/8/8/8/5PPP/Q5K1 w - - 0 1', objective: 'Mate in one with the queen.', goal: { type: 'checkmate' }, hints: ['Reach the 8th rank where the king is boxed in.', 'Head for the corner of the back rank.', 'Reveal: Qa8#.'] },
            { fen: '6k1/1R6/8/8/8/8/8/R5K1 w - - 0 1', objective: 'Two-rook "ladder": mate in one.', goal: { type: 'checkmate' }, hints: ['One rook already cuts the 7th rank; the other delivers mate on the 8th.', 'Bring the back rook up the board.', 'Reveal: Ra8#.'] }
          ]
        },
        {
          id: 'b5',
          title: 'Checkmate with King & Queen',
          concept: 'The fundamental checkmate: drive the lone king to the edge.',
          tutorial: [
            { text: 'Every player must know how to checkmate a lone king with a king and queen. The queen alone cannot do it — you need your king to help. The technique: use the queen to box the enemy king toward the edge of the board, then bring your own king up to support the final blow.' },
            { text: 'Key idea — keep your queen a KNIGHT\'S-MOVE away from the enemy king to shrink its box without stalemating it. Walk your king closer, and only when your king guards the mating square do you give check on the edge.', fen: '4k3/8/4K3/4Q3/8/8/8/8 w - - 0 1' },
            { text: 'Warning: do NOT stalemate! If the enemy king has no legal move but is NOT in check, the game is a draw. Always leave it a square until your king is ready to deliver mate.' },
            { text: 'Your turn — drive the lone king to the edge and checkmate it. Take your time.' }
          ],
          puzzles: [
            {
              fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1',
              objective: 'Checkmate the lone black king with your king and queen. Avoid stalemate!',
              goal: { type: 'checkmate' },
              hints: ['Keep your queen a knight\'s-move from the enemy king to herd it to an edge.',
                'Walk your own king up — the queen alone can never mate.',
                'Reveal: only deliver mate when your king guards the square beside the enemy king.']
            }
          ]
        }
      ],
      finalGame: {
        objective: 'Play a full game against the bot. Apply everything: control the center, develop, castle, and watch for forks and pins. You will get a full performance report at the end.',
        playerColor: 'w',
        defaultLevel: 2
      }
    },

    /* ===================== INTERMEDIATE ===================== */
    intermediate: {
      name: 'Intermediate',
      tagline: 'Combinational vision: skewers, discoveries, and forced mates.',
      botLevel: 'intermediate',
      lessons: [
        {
          id: 'i1',
          title: 'The Skewer',
          concept: 'Like a pin in reverse: hit the valuable piece in front, win the one behind.',
          tutorial: [
            { text: 'A SKEWER is a pin turned inside-out. You attack a valuable piece (often the king) on a line; when it is forced to move out of the way, you capture the piece standing behind it. Rooks, bishops, and queens — the line-pieces — deliver skewers.' },
            { text: 'Here the white rook will check the black king. The king must step off the file, and the queen lurking behind it falls. Front piece more valuable, back piece captured — that is a skewer.', fen: '3q4/8/8/8/3k4/8/8/3R2K1 w - - 0 1' },
            { text: 'Each puzzle hides a skewer that wins the queen. Line your rook up and find it.' }
          ],
          puzzles: [
            { fen: '3q4/8/8/8/3k4/8/5PPP/R5K1 w - - 0 1', objective: 'Win the queen with a skewer.', goal: { type: 'material', gain: 500 }, hints: ['The king and queen share a file. Attack the king so the queen falls.', 'Check along the d-file.', 'Reveal: Rd1+, then Rxd8.'] },
            { fen: '4q3/8/8/4k3/8/8/5PP1/R5K1 w - - 0 1', objective: 'Skewer the king to win the queen.', goal: { type: 'material', gain: 500 }, hints: ['King in front, queen behind, same file.', 'Check on the e-file.', 'Reveal: Re1+, then Rxe8.'] },
            { fen: '2q5/8/8/2k5/8/8/5PP1/1R4K1 w - - 0 1', objective: 'Find the skewer and win the queen.', goal: { type: 'material', gain: 500 }, hints: ['Line your rook up against the king with the queen behind.', 'Check on the c-file.', 'Reveal: Rc1+, then Rxc8.'] },
            { fen: '5q2/8/8/8/5k2/8/6P1/R5K1 w - - 0 1', objective: 'Skewer to win the queen.', goal: { type: 'material', gain: 500 }, hints: ['King and queen on the same file again.', 'Check on the f-file.', 'Reveal: Rf1+, then Rxf8.'] }
          ]
        },
        {
          id: 'i2',
          title: 'The Discovered Check',
          concept: 'Move one piece to unleash a check from the piece behind it.',
          tutorial: [
            { text: 'A DISCOVERED ATTACK happens when you move one piece out of the way to "discover" an attack from a piece hidden behind it. When the discovered attack is a CHECK, it is devastating: the moving piece can grab material with impunity, because the opponent must answer the check first.' },
            { text: 'Here a white knight stands in front of a rook aimed at the black king. When the knight leaps away — capturing as it goes — the rook delivers check, and the opponent has no time to recapture.', fen: '4k3/3q4/8/4N3/8/8/8/4R1K1 w - - 0 1' },
            { text: 'In each puzzle, move the blocking piece to grab material while uncovering a check.' }
          ],
          puzzles: [
            { fen: '4kbnr/pppq1ppp/8/4N3/8/8/PPP2PPP/4R1K1 w - - 0 1', objective: 'Win the queen with a discovered check.', goal: { type: 'material', gain: 500 }, hints: ['Your rook is aimed at the king — only your knight blocks the line.', 'Move the knight so it grabs the queen and uncovers the check.', 'Reveal: Nxd7 wins the queen — the rook checks, so Black can\'t recapture.'] },
            { fen: '8/pp4pk/3b4/8/4N3/8/PP4PP/1B4K1 w - - 0 1', objective: 'White to move. A discovered check wins a piece.', goal: { type: 'material', gain: 250 }, hints: ['Your bishop on b1 is aimed at the king — your knight is in the way.', 'Move the knight WITH a capture and uncover the check.', 'Reveal: Nxd6+ grabs the bishop with discovered check.'] }
          ]
        },
        {
          id: 'i3',
          title: 'The Double Attack',
          concept: 'One queen move that attacks two targets — including the king.',
          tutorial: [
            { text: 'The DOUBLE ATTACK is the broadest tactical idea: a single move that creates two threats at once. The queen, which moves like a rook and bishop combined, is the supreme double-attacker. A favorite pattern is a queen check that ALSO attacks a loose (undefended) piece far away.' },
            { text: 'Loose pieces drop off! Always scan for enemy pieces with no defender. Here a queen check on a4 forks the king on e8 and the undefended bishop on b4 in one stroke.', fen: '4k3/8/8/8/1b6/8/8/Q5K1 w - - 0 1' },
            { text: 'Find the double attack that wins the loose piece.' }
          ],
          puzzles: [
            { fen: '4k2r/p1p1pppp/5n2/8/1b6/8/1PP2PPP/Q4RK1 w - - 0 1', objective: 'Win the loose bishop with a double attack.', goal: { type: 'material', gain: 250 }, hints: ['The bishop on b4 has no defender — attack it WITH tempo.', 'A queen check can hit the king and the bishop at the same time.', 'Reveal: Qa4+ forks the king and bishop; then Qxb4.'] }
          ]
        },
        {
          id: 'i4',
          title: 'The Smothered Mate',
          concept: 'A queen sacrifice lets a knight mate a king buried by its own pieces.',
          tutorial: [
            { text: 'A SMOTHERED MATE is one of the prettiest patterns in chess: the enemy king is so hemmed in by its own pieces that a lone knight delivers checkmate — a knight\'s check cannot be blocked or captured here. The trick is often a QUEEN SACRIFICE to force the king\'s own rook to block its last escape.' },
            { text: 'Picture the king on h8 with a rook on f8 and pawns on g7, h7. A white knight on h6 already covers the only flight square, g8. If we could just plug f8... that is where the sacrifice comes in.', fen: '5r1k/ppp3pp/7N/8/8/1Q6/PPP2PPP/6K1 w - - 0 1' },
            { text: 'Deliver the smothered mate. It takes two moves — a sacrifice, then the knight finishes.' }
          ],
          puzzles: [
            { fen: '5r1k/ppp3pp/7N/8/8/1Q6/PPP2PPP/6K1 w - - 0 1', objective: 'Force a smothered mate. (Two moves.)', goal: { type: 'checkmate' }, hints: ['Your knight on h6 already guards g8 — the king\'s only escape.', 'Can you force the rook to block its own king\'s last square?', 'Reveal: Qg8+! Rxg8, then Nf7# — the king is smothered.'] }
          ]
        },
        {
          id: 'i5',
          title: 'The Deflection Sacrifice',
          concept: 'Sacrifice to drag away the one defender, then crash through to mate.',
          tutorial: [
            { text: 'DEFLECTION means forcing an enemy piece to abandon an important duty. If a single defender is the only thing holding your attack together, sacrifice to "deflect" it — lure it away — and the position collapses. This is the engine behind countless back-rank combinations.' },
            { text: 'Here Black\'s rook on e8 is the only guard of the back rank. A white queen on e2 backed by a rook on e1 forms a battery. If the e8-rook can be deflected, the second rook mates.', fen: 'r3r1k1/ppp2ppp/8/8/8/8/PPP1QPPP/4R1K1 w - - 0 1' },
            { text: 'Win by deflection — sacrifice to remove the defender, then mate.' }
          ],
          puzzles: [
            { fen: 'r3r1k1/ppp2ppp/8/8/8/8/PPP1QPPP/4R1K1 w - - 0 1', objective: 'Win by deflection. (Two moves.)', goal: { type: 'checkmate' }, hints: ['The black rook on e8 is the only defender of the back rank.', 'Can you force a different rook to leave the 8th rank?', 'Reveal: Qxe8+! Rxe8, then Rxe8# behind the trapped king.'] }
          ]
        }
      ],
      finalGame: {
        objective: 'Play a full game against the bot. Hunt for skewers, discovered checks, and back-rank weaknesses, while keeping your own king safe. A detailed report follows.',
        playerColor: 'w',
        defaultLevel: 4
      }
    },

    /* ===================== EXPERT ===================== */
    expert: {
      name: 'Expert',
      tagline: 'Master-level ideas: double checks, windmills, and pure endgames.',
      botLevel: 'expert',
      lessons: [
        {
          id: 'e1',
          title: 'The Double Check',
          concept: 'Two checks at once: the king MUST move — it cannot block or capture.',
          tutorial: [
            { text: 'A DOUBLE CHECK is the most forcing move in all of chess. It happens when one piece moves to deliver check while simultaneously uncovering check from a piece behind it — so TWO of your pieces attack the king at once. Against a double check there is only ONE legal response: the king must move. You cannot block two lines at once, and capturing one checker still leaves the other.' },
            { text: 'That is why a double check ignores defenders entirely. Here a knight on e5 stands in front of a bishop on b2 aimed down the long diagonal at the king on h8. The rook guards f7 and the king looks safe — but watch what happens when the knight jumps to f7.', fen: '3q1r1k/ppp4p/8/4N3/8/8/PBP2P1P/2K3R1 w - - 0 1' },
            { text: 'You appear to be down material — but material is irrelevant when there is a forced mate. Find the double check that ends the game in one move.' }
          ],
          puzzles: [
            { fen: '3q1r1k/ppp4p/8/4N3/8/8/PBP2P1P/2K3R1 w - - 0 1', objective: 'Deliver checkmate with a double check — in one move.', goal: { type: 'checkmate' }, hints: ['Look for a move by the piece that is BLOCKING one of your long-range attackers.', 'If your knight moves, your bishop on b2 also checks along the diagonal.', 'Reveal: Nf7#! Knight and bishop check at once — the rook is powerless.'] }
          ]
        },
        {
          id: 'e2',
          title: 'The Windmill',
          concept: 'A see-saw of discovered checks that scythes through enemy material.',
          tutorial: [
            { text: 'The WINDMILL (or see-saw) is a spectacular mechanism: a rook and a bishop work together so that the rook delivers a series of discovered checks, capturing a piece on every swing while the enemy king is forced to shuffle helplessly back and forth. It was made famous by Carlos Torre vs. Emanuel Lasker, 1925.' },
            { text: 'The key is a bishop on the long diagonal (here f6) that checks the king on h8 whenever the rook vacates g7. The rook swings out with a discovered check, grabs material, swings back to g7 with a direct check, and repeats.', fen: '5rk1/1p3ppp/5B2/7q/8/6R1/PPP4P/6K1 w - - 0 1' },
            { text: 'Operate the windmill. Keep returning to g7 with check between captures, and finally harvest the queen.' }
          ],
          puzzles: [
            { fen: '5rk1/1p3ppp/5B2/7q/8/6R1/PPP4P/6K1 w - - 0 1', objective: 'Run the windmill to a decisive material lead.', goal: { type: 'material', gain: 500 }, hints: ['Begin by grabbing the g7 pawn with check — the king must go to h8.', 'Swing the rook out with a discovered check to grab a pawn, then return to g7+.', 'Reveal: Rxg7+ Kh8, Rxf7+ Kg8, Rg7+ Kh8, Rxb7+ … then Rg5+ and Rxh5.'] }
          ]
        },
        {
          id: 'e3',
          title: 'The Decoy (Anastasia\'s Mate)',
          concept: 'Lure the king to a fatal square with a sacrifice, then mate.',
          tutorial: [
            { text: 'A DECOY sacrifice lures an enemy piece — usually the king — onto a square where it can be mated or forked. You give up material not to win it back, but to drag the target exactly where you need it. Combined with a knight, this produces ANASTASIA\'S MATE.' },
            { text: 'In Anastasia\'s mate a knight (here on e7) covers the escape squares g8 and g6, while a rook delivers mate along the h-file. The problem: the h-file is closed. The solution: a queen sacrifice on h7 that drags the king onto the open file.', fen: 'r6k/ppp1N1pp/8/7Q/8/8/PPP2PP1/2K1R3 w - - 0 1' },
            { text: 'Deliver Anastasia\'s mate. (Two moves: a decoy sacrifice, then the rook finishes.)' }
          ],
          puzzles: [
            { fen: 'r6k/ppp1N1pp/8/7Q/8/8/PPP2PP1/2K1R3 w - - 0 1', objective: 'Deliver Anastasia\'s mate. (Two moves.)', goal: { type: 'checkmate' }, hints: ['Your knight on e7 already covers g8 and g6 — the king\'s only flights.', 'Can you drag the king onto the open h-file?', 'Reveal: Qxh7+! Kxh7, then Rh1#.'] }
          ]
        },
        {
          id: 'e4',
          title: 'King & Pawn: The Opposition',
          concept: 'The master key to king-and-pawn endgames: seize the opposition.',
          tutorial: [
            { text: 'Endgames decide most games, and the OPPOSITION decides most king-and-pawn endgames. Two kings stand on the same file with one empty square between them. The player who does NOT have to move "has the opposition" — the other king is forced to give way. Controlling the opposition lets your king force a path forward.' },
            { text: 'To win with a lone pawn, your KING must lead the way, not the pawn. Use the opposition to outflank the enemy king, reach the squares in front of your pawn, and only then escort it home. A spare pawn move is a precious reserve tempo to seize the opposition at the right moment.', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1' },
            { text: 'Promote your pawn with correct technique. Lead with the king — do not push the pawn too early.' }
          ],
          puzzles: [
            { fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1', objective: 'Escort your pawn to promotion using the opposition.', goal: { type: 'promote' }, hints: ['Advance your KING first, not the pawn — clear a path.', 'Try to face the enemy king with one square between you (the opposition).', 'Reveal: use your pawn\'s spare move to lose a tempo, force the king aside, then queen.'] }
          ]
        },
        {
          id: 'e5',
          title: 'The Pawn Breakthrough',
          concept: 'Sacrifice pawns to create an unstoppable passed pawn that queens.',
          tutorial: [
            { text: 'A PAWN BREAKTHROUGH turns a static pawn majority into a queen. By sacrificing one or two pawns at the right moment, you blast open a path so one of your pawns runs to the promotion square faster than the enemy king can catch it. Use the "rule of the square" to confirm the king is too far away.' },
            { text: 'The classic example: white pawns on a5, b5, c5 against black pawns on a7, b7, c7. It looks balanced — but White to move wins by force with a breakthrough sacrifice starting with the central pawn.', fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1' },
            { text: 'Engineer the breakthrough and promote a pawn before the king can return.' }
          ],
          puzzles: [
            { fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1', objective: 'Break through and promote a pawn.', goal: { type: 'promote' }, hints: ['The central thrust unlocks everything.', 'Whichever pawn Black captures with, push the OTHER outside pawn next.', 'Reveal: b6! Then push a6 or c6 — one pawn runs to queen; the king is too far.'] }
          ]
        }
      ],
      finalGame: {
        objective: 'Play a full game against the bot. Combine opening principles, tactical vision, and endgame technique. A full report follows.',
        playerColor: 'w',
        defaultLevel: 6
      }
    }
  };

  /* ===================== MODEL GAMES =====================
   * Annotated master games for study. Moves are SAN; app.js replays and
   * verifies them. `notes` maps a half-move index (0-based) to a comment.    */
  var MODEL_GAMES = [
    {
      id: 'opera',
      white: 'Paul Morphy',
      black: 'Duke of Brunswick & Count Isouard',
      event: 'Paris Opera, 1858',
      result: '1-0',
      theme: 'Development & open lines',
      summary: 'The most famous illustration of rapid development. Morphy brings every piece into the attack, opens the center against an uncastled king, and finishes with a clean queen sacrifice and back-rank mate.',
      moves: ['e4', 'e5', 'Nf3', 'd6', 'd4', 'Bg4', 'dxe5', 'Bxf3', 'Qxf3', 'dxe5', 'Bc4', 'Nf6', 'Qb3', 'Qe7', 'Nc3', 'c6', 'Bg5', 'b5', 'Nxb5', 'cxb5', 'Bxb5+', 'Nbd7', 'O-O-O', 'Rd8', 'Rxd7', 'Rxd7', 'Rd1', 'Qe6', 'Bxd7+', 'Nxd7', 'Qb8+', 'Nxb8', 'Rd8#'],
      notes: {
        0: 'A classical open-game start, fighting for the center.',
        5: 'Pinning the knight — but this bishop will soon be given up, helping White develop with tempo.',
        12: 'Qb3 hits b7 and f7 at once — a double attack on the weak squares around the king.',
        17: '...b5 tries to chase the bishop, but it walks into a storm.',
        18: 'Nxb5! A sacrifice to rip open the center while Black is undeveloped.',
        22: 'O-O-O brings the last rook into the attack with check — develop with purpose!',
        30: 'Qb8+!! The decoy queen sacrifice that sets up mate.',
        32: 'Rd8# — every White piece participated; Black\'s never did.'
      }
    },
    {
      id: 'immortal',
      white: 'Adolf Anderssen',
      black: 'Lionel Kieseritzky',
      event: 'London, 1851 — "The Immortal Game"',
      result: '1-0',
      theme: 'Romantic attacking sacrifice',
      summary: 'Anderssen sacrifices a bishop, both rooks, and the queen — and mates with three minor pieces. The purest example of activity and initiative outweighing material.',
      moves: ['e4', 'e5', 'f4', 'exf4', 'Bc4', 'Qh4+', 'Kf1', 'b5', 'Bxb5', 'Nf6', 'Nf3', 'Qh6', 'd3', 'Nh5', 'Nh4', 'Qg5', 'Nf5', 'c6', 'g4', 'Nf6', 'Rg1', 'cxb5', 'h4', 'Qg6', 'h5', 'Qg5', 'Qf3', 'Ng8', 'Bxf4', 'Qf6', 'Nc3', 'Bc5', 'Nd5', 'Qxb2', 'Bd6', 'Bxg1', 'e5', 'Qxa1+', 'Ke2', 'Na6', 'Nxg7+', 'Kd8', 'Qf6+', 'Nxf6', 'Be7#'],
      notes: {
        0: 'A King\'s Gambit — White offers a pawn for rapid development and attacking lines.',
        5: '...Qh4+ is tempting but the queen will lose time being chased.',
        20: 'Rg1 calmly gives up the bishop on b5 — Anderssen values the attack over material.',
        33: '...Qxb2 grabs a rook; Black is winning on material but hopelessly behind in development.',
        35: '...Bxg1 takes a second rook — Anderssen ignores it all.',
        40: 'Nxg7+ — the mating net closes with just minor pieces.',
        44: 'Be7# — checkmate with bishop and knights while a whole army of Black pieces sits idle.'
      }
    },
    {
      id: 'evergreen',
      white: 'Adolf Anderssen',
      black: 'Jean Dufresne',
      event: 'Berlin, 1852 — "The Evergreen Game"',
      result: '1-0',
      theme: 'Combination & double-bishop attack',
      summary: 'Another Anderssen masterpiece: a sweeping combination with a queen sacrifice and the two bishops raking the king. A model of how a lead in development converts into a forced mate.',
      moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'b4', 'Bxb4', 'c3', 'Ba5', 'd4', 'exd4', 'O-O', 'd3', 'Qb3', 'Qf6', 'e5', 'Qg6', 'Re1', 'Nge7', 'Ba3', 'b5', 'Qxb5', 'Rb8', 'Qa4', 'Bb6', 'Nbd2', 'Bb7', 'Ne4', 'Qf5', 'Bxd3', 'Qh5', 'Nf6+', 'gxf6', 'exf6', 'Rg8', 'Rad1', 'Qxf3', 'Rxe7+', 'Nxe7', 'Qxd7+', 'Kxd7', 'Bf5+', 'Ke8', 'Bd7+', 'Kf8', 'Bxe7#'],
      notes: {
        0: 'The Evans Gambit — White sacrifices a pawn (b4) to seize the center and open lines.',
        12: 'O-O — castling into a fierce initiative.',
        32: 'Nf6+!! opening lines toward the black king.',
        37: '...Qxf3 looks crushing for Black, threatening mate — but Anderssen has seen further.',
        38: 'Rxe7+!! A rook sacrifice to drag the king out.',
        40: 'Qxd7+!! The famous queen sacrifice — the king is decoyed into a mating net.',
        46: 'Bxe7# — the two bishops finish a flawless combination.'
      }
    },
    {
      id: 'scholars',
      white: 'Demonstration',
      black: 'Demonstration',
      event: 'Common opening trap',
      result: '1-0',
      theme: 'Beware the early queen / Scholar\'s Mate',
      summary: 'A short trap every beginner must know — from BOTH sides. White targets the weak f7 square with the queen and bishop. Learn it so you can deliver it AND, more importantly, defend against it.',
      moves: ['e4', 'e5', 'Bc4', 'Bc5', 'Qh5', 'Nc6', 'Qxf7#'],
      notes: {
        4: 'Qh5 eyes the f7 pawn — defended only by the king.',
        5: '...Nc6 develops but ignores the threat. The defense was ...Qe7 or ...g6 hitting the queen.',
        6: 'Qxf7# — the bishop on c4 guards the queen, and the king cannot escape. Always check what your opponent\'s last move threatens!'
      }
    }
  ];

  global.CURRICULUM = CURRICULUM;
  global.MODEL_GAMES = MODEL_GAMES;
  global.LEVEL_ORDER = ['beginner', 'intermediate', 'expert'];
})(typeof window !== 'undefined' ? window : this);
