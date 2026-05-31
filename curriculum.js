/* ============================================================================
 * curriculum.js — The training content: three levels (beginner / intermediate
 * / expert), each with several lessons. Every lesson has:
 *   - a tutorial (illustrated text steps, optionally with a board FEN)
 *   - a mini-game: a hand-crafted position that FORCES the taught idea, played
 *     against a bot, with a measurable goal and graded hints
 * Each level ends with a full game vs the level's bot and end-of-game feedback.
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
            { text: 'Your mission: from the starting position, build an ideal setup — pawns on e4 and d4, knights on c3 and f3, and get your king castled. The objective tracker on the right shows your checklist.' }
          ],
          miniGame: {
            fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
            playerColor: 'w',
            botLevel: 'beginner',
            objective: 'Build a strong center and develop: get pawns to e4 and d4, knights to c3 and f3, and castle your king to safety.',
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
              'Start by claiming the center: play a pawn to e4, then prepare d4.',
              'Develop your knights toward the middle — Nf3 and Nc3 are ideal squares.',
              'Once your kingside knight and bishop are developed, castle with O-O (king to g1).'
            ]
          }
        },
        {
          id: 'b2',
          title: 'The Knight Fork',
          concept: 'A fork attacks two enemy pieces at once so you win one of them.',
          tutorial: [
            { text: 'A FORK is a single move that attacks two (or more) enemy pieces at the same time. Your opponent can only save one — so you win the other. Knights are the best forkers because they jump and attack in a star shape that pawns and bishops cannot block.' },
            { text: 'The most devastating fork hits the enemy king AND another piece. Because the king must escape check, the other piece is left hanging. Look at this knight on c7: it attacks both the king on e8 and the rook on a8 — a classic "family fork."', fen: 'r3k3/5ppp/8/8/2N5/8/8/6K1 w - - 0 1' },
            { text: 'Your turn. You are White. There is a knight fork that wins the rook on a8. Find the move that attacks the king and the rook simultaneously, then capture the rook.' }
          ],
          miniGame: {
            fen: 'r3kb1r/5ppp/8/3N4/8/8/PPP2PPP/2B2RK1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'beginner',
            objective: 'Win the rook with a knight fork. Jump your knight to a square that attacks the king and the a8-rook at once, then capture the rook.',
            goal: { type: 'material', gain: 250 },
            hints: [
              'Find a knight move that gives check AND attacks a second piece.',
              'The square c7 is special — a knight there hits both the king on e8 and the rook on a8.',
              'Play Nc7+. After the king moves out of check, capture the rook with Nxa8.'
            ]
          }
        },
        {
          id: 'b3',
          title: 'The Pin',
          concept: 'A pin freezes an enemy piece so it cannot move — then you win it.',
          tutorial: [
            { text: 'A PIN happens when you attack a piece that is shielding a more valuable piece behind it. If the pinned piece moves, it would expose the valuable one — so it is "pinned" in place. When the piece behind is the KING, the pin is absolute: the pinned piece is frozen by the rules of chess.' },
            { text: 'Here the white bishop on b5 pins the black knight on c6 to the king on e8. The knight literally cannot move. Now you can pile up on it and win it.', fen: '3qkbnr/p1p1pppp/2n5/1B6/8/8/PPPP1PPP/RNBQ1RK1 w k - 0 1' },
            { text: 'Your turn. The black knight on c6 is pinned to its king and has no defenders. Attack the frozen knight one more time with a pawn (push to d5), then capture it. It cannot run!' }
          ],
          miniGame: {
            fen: '3qkbnr/p1p1pppp/2n5/1B6/3P4/8/PPP2PPP/RNBQ1RK1 w k - 0 1',
            playerColor: 'w',
            botLevel: 'beginner',
            objective: 'Exploit the pin to win the knight. Push your d-pawn to d5 to attack the pinned knight on c6, then capture it. It is frozen and cannot escape.',
            goal: { type: 'material', gain: 250 },
            hints: [
              'The knight on c6 is pinned by your bishop — it cannot legally move.',
              'Attack the frozen knight again with a pawn: play d4–d5.',
              'After d5, capture with dxc6 (or Bxc6) to win the pinned knight.'
            ]
          }
        },
        {
          id: 'b4',
          title: 'The Back-Rank Mate',
          concept: 'A king trapped behind its own pawns is mated on the back rank.',
          tutorial: [
            { text: 'After castling, the king often hides behind three pawns (f7, g7, h7 for Black). That is usually safe — but if those pawns never move, the king has no escape squares. A rook or queen that reaches the back rank can deliver instant checkmate. This is the BACK-RANK MATE.' },
            { text: 'Look: the black king on g8 is boxed in by its own pawns. A white rook landing on the 8th rank gives check, and the king has nowhere to go. Checkmate.', fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1' },
            { text: 'Your turn. Deliver back-rank checkmate. Find the rook move to the 8th rank that the trapped king cannot escape. (Lesson within the lesson: give your OWN king "luft" — an escape square — so this never happens to you!)' }
          ],
          miniGame: {
            fen: '6k1/r4ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'beginner',
            objective: 'Deliver checkmate on the back rank. The black king is trapped behind its pawns — find the rook move that ends the game.',
            goal: { type: 'checkmate' },
            hints: [
              'The black king cannot move — its own pawns on f7, g7, h7 block every escape.',
              'Bring your rook to the 8th rank with check.',
              'Play Re8#. The black rook on a7 is powerless to stop it.'
            ]
          }
        },
        {
          id: 'b5',
          title: 'Checkmate with King & Queen',
          concept: 'The fundamental checkmate: drive the lone king to the edge.',
          tutorial: [
            { text: 'Every player must know how to checkmate a lone king with a king and queen. The queen alone cannot do it — you need your king to help. The technique: use the queen to box the enemy king toward the edge of the board, then bring your own king up to support the final blow.' },
            { text: 'Key idea — keep your queen a KNIGHT\'S-MOVE away from the enemy king to shrink its box without stalemating it. Walk your king closer, and only when your king guards the mating square do you give check on the edge.', fen: '4k3/8/4K3/4Q3/8/8/8/8 w - - 0 1' },
            { text: 'Warning: do NOT stalemate! If the enemy king has no legal move but is NOT in check, the game is a draw. Always leave it a square until your king is ready to deliver mate.' },
            { text: 'Your turn. You have king and queen versus a lone king. Drive it to the edge and checkmate it. Take your time — use the hint button if you get stuck.' }
          ],
          miniGame: {
            fen: '4k3/8/8/8/8/8/4Q3/4K3 w - - 0 1',
            playerColor: 'w',
            botLevel: 'beginner',
            objective: 'Checkmate the lone black king using your king and queen. Box it to the edge, bring your king up, and avoid stalemate.',
            goal: { type: 'checkmate' },
            hints: [
              'Keep your queen a knight\'s-move away from the enemy king to herd it toward an edge.',
              'Walk your own king up the board — the queen alone can never mate.',
              'Deliver mate only when your king guards the square next to the enemy king. Beware stalemate!'
            ]
          }
        }
      ],
      finalGame: {
        objective: 'Play a full game against the Beginner bot. Apply everything: control the center, develop, castle, and watch for forks and pins. You will get a full performance report at the end.',
        playerColor: 'w',
        botLevel: 'beginner'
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
            { text: 'Your turn. Line up your rook against the black king so that when it moves, you win the queen behind it.' }
          ],
          miniGame: {
            fen: '3q4/8/8/8/3k4/8/5PPP/R5K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'intermediate',
            objective: 'Win the queen with a skewer. Check the black king along the d-file; when it steps aside, capture the queen behind it.',
            goal: { type: 'material', gain: 500 },
            hints: [
              'The black king and queen sit on the same file — line your rook up against them.',
              'Play Rd1+ to skewer the king to the queen.',
              'After the king moves off the d-file, play Rxd8 to win the queen.'
            ]
          }
        },
        {
          id: 'i2',
          title: 'The Discovered Check',
          concept: 'Move one piece to unleash a check from the piece behind it.',
          tutorial: [
            { text: 'A DISCOVERED ATTACK happens when you move one piece out of the way to "discover" an attack from a piece hidden behind it. When the discovered attack is a CHECK, it is devastating: the moving piece can grab material with impunity, because the opponent must answer the check first.' },
            { text: 'Here a white knight stands in front of a rook that is aimed at the black king. When the knight leaps away — capturing the queen as it goes — the rook delivers check. Black must respond to the check, so the knight keeps its prize.', fen: '4k3/3q4/8/4N3/8/8/8/4R1K1 w - - 0 1' },
            { text: 'Your turn. You are White. Move your e5-knight to capture the black queen while uncovering a rook check on the e-file.' }
          ],
          miniGame: {
            fen: '4kbnr/pppq1ppp/8/4N3/8/8/PPP2PPP/4R1K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'intermediate',
            objective: 'Win the queen with a discovered check. Move your knight off the e-file — capturing the queen — so your rook checks the king. Black cannot recapture because it must address the check.',
            goal: { type: 'material', gain: 500 },
            hints: [
              'Your rook on e1 is aimed at the black king — only your own knight is in the way.',
              'Move the knight so that it captures the queen AND opens the e-file.',
              'Play Nxd7. The rook gives check, so Black has no time to win your knight back.'
            ]
          }
        },
        {
          id: 'i3',
          title: 'The Double Attack',
          concept: 'One queen move that attacks two targets — including the king.',
          tutorial: [
            { text: 'The DOUBLE ATTACK is the broadest tactical idea: a single move that creates two threats at once. The queen, which moves like a rook and bishop combined, is the supreme double-attacker. A favorite pattern is a queen check that ALSO attacks a loose (undefended) piece far away.' },
            { text: 'Loose pieces drop off! Always scan for enemy pieces with no defender. Here a queen check on a4 forks the king on e8 and the undefended bishop on b4 in one stroke.', fen: '4k3/8/8/8/1b6/8/8/Q5K1 w - - 0 1' },
            { text: 'Your turn. Find the queen move that checks the black king and simultaneously attacks the loose bishop. After the check is met, scoop up the bishop.' }
          ],
          miniGame: {
            fen: '4k2r/p1p1pppp/5n2/8/1b6/8/1PP2PPP/Q4RK1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'intermediate',
            objective: 'Win the loose bishop with a double attack. Deliver a queen check that also hits the undefended bishop on b4, then capture it.',
            goal: { type: 'material', gain: 250 },
            hints: [
              'The bishop on b4 has no defender — find a way to attack it WITH tempo.',
              'A queen check on a4 hits the king on e8 and the bishop on b4 at the same time.',
              'Play Qa4+. After Black answers the check, play Qxb4 to win the bishop.'
            ]
          }
        },
        {
          id: 'i4',
          title: 'The Smothered Mate',
          concept: 'A queen sacrifice lets a knight mate a king buried by its own pieces.',
          tutorial: [
            { text: 'A SMOTHERED MATE is one of the prettiest patterns in chess: the enemy king is so hemmed in by its own pieces that a lone knight delivers checkmate — a knight\'s check cannot be blocked or captured here. The trick is often a QUEEN SACRIFICE to force the king\'s own rook to block its last escape.' },
            { text: 'Picture the king on h8 with a rook on f8 and pawns on g7, h7. A white knight on h6 already covers the only flight square, g8. If we could just plug f8... that is where the sacrifice comes in.', fen: '5r1k/ppp3pp/7N/8/8/1Q6/PPP2PPP/6K1 w - - 0 1' },
            { text: 'Your turn. Sacrifice your queen with check on g8. Black is forced to capture with the rook — blocking its own king\'s escape — and then your knight delivers smothered mate on f7.' }
          ],
          miniGame: {
            fen: '5r1k/ppp3pp/7N/8/8/1Q6/PPP2PPP/6K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'intermediate',
            objective: 'Deliver smothered mate. Sacrifice your queen on g8 to force the rook to block, then mate with your knight. (Two moves: the queen sac, then Nf7#.)',
            goal: { type: 'checkmate' },
            hints: [
              'Your knight on h6 already guards g8 — the king\'s only escape square.',
              'Sacrifice the queen: Qg8+! The rook on f8 is forced to capture (the king can\'t).',
              'After Rxg8, deliver mate with Nf7# — the king is smothered by its own pieces.'
            ]
          }
        },
        {
          id: 'i5',
          title: 'The Deflection Sacrifice',
          concept: 'Sacrifice to drag away the one defender, then crash through to mate.',
          tutorial: [
            { text: 'DEFLECTION means forcing an enemy piece to abandon an important duty. If a single defender is the only thing holding your attack together, sacrifice to "deflect" it — lure it away — and the position collapses. This is the engine behind countless back-rank combinations.' },
            { text: 'Here Black\'s rook on e8 is the only guard of the back rank. A white queen on e2 backed by a rook on e1 forms a battery. If the e8-rook can be deflected, the second rook mates.', fen: 'r3r1k1/ppp2ppp/8/8/8/8/PPP1QPPP/4R1K1 w - - 0 1' },
            { text: 'Your turn. Sacrifice your queen to deflect the defending rook off the back rank, then deliver checkmate with your rook. (Two moves: the queen sacrifice, then the rook mate.)' }
          ],
          miniGame: {
            fen: 'r3r1k1/ppp2ppp/8/8/8/8/PPP1QPPP/4R1K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'intermediate',
            objective: 'Win by deflection. Sacrifice your queen to drag the defending rook off the back rank, then mate with your other rook.',
            goal: { type: 'checkmate' },
            hints: [
              'The black rook on e8 is the only defender of the back rank.',
              'Deflect it: Qxe8+! forces the a8-rook to recapture.',
              'After Rxe8, play Rxe8# — the king is trapped behind its own pawns.'
            ]
          }
        }
      ],
      finalGame: {
        objective: 'Play a full game against the Intermediate bot. Hunt for skewers, discovered checks, and back-rank weaknesses, while keeping your own king safe. A detailed report follows.',
        playerColor: 'w',
        botLevel: 'intermediate'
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
            { text: 'That is why a double check ignores defenders entirely. Here a knight on e5 stands in front of a bishop on b2 that is aimed down the long diagonal at the king on h8. The black rook guards f7 and the king looks safe — but watch what happens when the knight jumps to f7.', fen: '3q1r1k/ppp4p/8/4N3/8/8/PBP2P1P/2K3R1 w - - 0 1' },
            { text: 'When the knight lands on f7, it checks the king AND uncovers the bishop\'s check along the diagonal. Double check! The rook cannot capture the knight (the bishop still checks), nothing can block, and every flight square is covered — g8 by your rook, g7 by your bishop. It is checkmate.' },
            { text: 'Your turn. You appear to be down material — but material is irrelevant when there is a forced mate. Find the double check that ends the game in one move.' }
          ],
          miniGame: {
            fen: '3q1r1k/ppp4p/8/4N3/8/8/PBP2P1P/2K3R1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'expert',
            objective: 'Deliver checkmate with a double check. Find the single move that attacks the king with two pieces at once — defenders cannot help.',
            goal: { type: 'checkmate' },
            hints: [
              'Look for a move by the piece that is BLOCKING one of your long-range attackers.',
              'If your knight moves, your bishop on b2 will check along the diagonal too.',
              'Play Nf7#! The knight and the bishop check at once — the rook on f8 is powerless, and the king has no escape.'
            ]
          }
        },
        {
          id: 'e2',
          title: 'The Windmill',
          concept: 'A see-saw of discovered checks that scythes through enemy material.',
          tutorial: [
            { text: 'The WINDMILL (or see-saw) is a spectacular mechanism: a rook and a bishop work together so that the rook delivers a series of discovered checks, capturing a piece on every swing while the enemy king is forced to shuffle helplessly back and forth. It was made famous by Carlos Torre vs. Emanuel Lasker, 1925.' },
            { text: 'The key is a bishop on the long diagonal (here f6) that checks the king on h8 whenever the rook vacates g7. The rook swings out with a discovered check, grabs material, swings back to g7 with a direct check, and repeats — a windmill.', fen: '5rk1/1p3ppp/5B2/7q/8/6R1/PPP4P/6K1 w - - 0 1' },
            { text: 'Your turn. Start the windmill with Rxg7+. The king must go to h8. Then swing the rook out with discovered checks (Rxf7+, Rxb7+ ...) and finally harvest the queen. Keep returning to g7 with check between captures!' }
          ],
          miniGame: {
            fen: '5rk1/1p3ppp/5B2/7q/8/6R1/PPP4P/6K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'expert',
            objective: 'Operate the windmill. Use Rxg7+ and a series of discovered checks (returning to g7 each time) to devour Black\'s pawns and finally the queen on h5. Reach a decisive material lead.',
            goal: { type: 'material', gain: 500 },
            hints: [
              'Begin with Rxg7+. The king must go to h8 (it cannot take — the bishop guards g7).',
              'Now swing out with a discovered check that grabs a pawn, e.g. Rxf7+, then return Rg7+.',
              'Repeat: Rxb7+, Rg7+ … finally play Rg5+ and Rxh5 to win the queen.'
            ]
          }
        },
        {
          id: 'e3',
          title: 'The Decoy (Anastasia\'s Mate)',
          concept: 'Lure the king to a fatal square with a sacrifice, then mate.',
          tutorial: [
            { text: 'A DECOY sacrifice lures an enemy piece — usually the king — onto a square where it can be mated or forked. You give up material not to win it back, but to drag the target exactly where you need it. Combined with a knight, this produces ANASTASIA\'S MATE.' },
            { text: 'In Anastasia\'s mate a knight (here on e7) covers the escape squares g8 and g6, while a rook delivers mate along the h-file. The problem: the h-file is closed. The solution: a queen sacrifice on h7 that drags the king onto the open file.', fen: 'r6k/ppp1N1pp/8/7Q/8/8/PPP2PP1/2K1R3 w - - 0 1' },
            { text: 'Your turn. Sacrifice your queen on h7 to decoy the king, then deliver Anastasia\'s mate with your rook on the h-file. (Two moves: Qxh7+, then the rook mate.)' }
          ],
          miniGame: {
            fen: 'r6k/ppp1N1pp/8/7Q/8/8/PPP2PP1/2K1R3 w - - 0 1',
            playerColor: 'w',
            botLevel: 'expert',
            objective: 'Deliver Anastasia\'s mate. Decoy the king with a queen sacrifice on h7, then mate along the h-file with your rook.',
            goal: { type: 'checkmate' },
            hints: [
              'Your knight on e7 already covers g8 and g6 — the king\'s only flight squares.',
              'Sacrifice to open and decoy: Qxh7+! The king must recapture (Kxh7).',
              'Now swing your rook to the h-file: Rh1# delivers Anastasia\'s mate.'
            ]
          }
        },
        {
          id: 'e4',
          title: 'King & Pawn: The Opposition',
          concept: 'The master key to king-and-pawn endgames: seize the opposition.',
          tutorial: [
            { text: 'Endgames decide most games, and the OPPOSITION decides most king-and-pawn endgames. Two kings stand on the same file (or rank/diagonal) with one empty square between them. The player who does NOT have to move "has the opposition" — the other king is forced to give way. Controlling the opposition lets your king force a path forward.' },
            { text: 'To win with a lone pawn, your KING must lead the way, not the pawn. Use the opposition to outflank the enemy king, reach the squares in front of your pawn, and only then escort it home. A spare pawn move is a precious reserve tempo to seize the opposition at the right moment.', fen: '4k3/8/4K3/4P3/8/8/8/8 b - - 0 1' },
            { text: 'Your turn. With king and pawn versus the lone king, march your king forward, take the opposition, outflank, and promote the pawn. Do not push the pawn too early — let the king lead!' }
          ],
          miniGame: {
            fen: '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1',
            playerColor: 'w',
            botLevel: 'expert',
            objective: 'Promote your pawn using correct technique. Lead with the king, use the opposition to outflank the defender, and escort the pawn to the 8th rank.',
            goal: { type: 'promote' },
            hints: [
              'Advance your KING first, not the pawn — the king must clear a path.',
              'Aim to stand your king directly in front of (or beside) the enemy king with one square between — that is the opposition.',
              'Use your pawn\'s spare move to lose a tempo and force the enemy king aside, then push through to promote.'
            ]
          }
        },
        {
          id: 'e5',
          title: 'The Pawn Breakthrough',
          concept: 'Sacrifice pawns to create an unstoppable passed pawn that queens.',
          tutorial: [
            { text: 'A PAWN BREAKTHROUGH turns a static pawn majority into a queen. By sacrificing one or two pawns at the right moment, you blast open a path so that one of your pawns runs to the promotion square faster than the enemy king can catch it. Use the "rule of the square" to confirm the king is too far away.' },
            { text: 'The classic example: white pawns on a5, b5, c5 against black pawns on a7, b7, c7. It looks balanced — but White to move wins by force with a breakthrough sacrifice starting with the central pawn.', fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1' },
            { text: 'Your turn. With the black king stranded on the kingside, find the breakthrough. Sacrifice to clear the way, and run a pawn to the 8th rank to promote. The classic key move is the b-pawn push.' }
          ],
          miniGame: {
            fen: '6k1/ppp5/8/PPP5/8/8/8/6K1 w - - 0 1',
            playerColor: 'w',
            botLevel: 'expert',
            objective: 'Engineer a pawn breakthrough. Sacrifice pawns to create an unstoppable passed pawn and promote it to a queen before the black king can return.',
            goal: { type: 'promote' },
            hints: [
              'The central thrust unlocks everything: play b5–b6!',
              'Whichever pawn Black captures with, push the OTHER outside pawn next (a6 or c6) to open a runner.',
              'One of your pawns will reach c8/a8 to promote — the king on g8 is too far to catch it.'
            ]
          }
        }
      ],
      finalGame: {
        objective: 'Play a full game against the Expert bot. Combine opening principles, tactical vision, and endgame technique. Convert advantages cleanly. A full grandmaster-style report follows.',
        playerColor: 'w',
        botLevel: 'expert'
      }
    }
  };

  global.CURRICULUM = CURRICULUM;
  global.LEVEL_ORDER = ['beginner', 'intermediate', 'expert'];
})(typeof window !== 'undefined' ? window : this);
