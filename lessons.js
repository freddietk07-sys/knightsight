// KnightSight opening lessons: decisions first, theory second.
//
// `name` keys saved progress, so never rename one. `steps` is the line used by recall and engine practice.
// Coach text: one point per bubble, 110 characters at most, squares written as [e5].
//
// Every stage: `path` = moves from the start position, `fen` = the position after them.
//   lead   (optional) how many of the last moves in `path` to animate when the stage opens.
//   arrow  (optional, show stages) drawn while `say` is on screen, after the line has played.
// watch     plays `moves` from `fen`.
// spot      tap `answer`; `from` is the piece doing the looking.
// show      plays `line` from `fen`, then rewinds it.
// decide    accept[best] holds the text for the best move. Anything in `accept` finishes the stage.
//           works  = sound, not a mistake, then take back. `show` plays on after the move and rewinds;
//                    `after` is a second bubble, shown with `arrow` once `show` has been rewound.
//           refute = the punishing line, starting with the opponent's reply.
// transfer  same as decide, in a new position with no cue.
// check.answers are plain text. All other coach text may contain [squares].

const same=(moves,entry)=>Object.fromEntries(moves.split(' ').map(san=>[san,entry]));

export const LESSONS=[
{
 name:'Italian Game',side:'White',level:'Beginner',
 idea:'Get your pieces out fast, castle, and aim at f7, the pawn only the king protects.',
 steps:[
  ['e4','Takes space in the centre and opens a path for your [f1] bishop.'],
  ['e5','Black does the same.'],
  ['Nf3','Brings a piece out and attacks the pawn on [e5].'],
  ['Nc6','Protects [e5] and brings a piece out.'],
  ['Bc4','Your bishop looks down the diagonal at [f7], which only the king guards.'],
  ['Bc5','Black’s bishop looks at [f2] in the same way.'],
  ['c3','Gets ready to put a second pawn in the centre, on [d4].'],
  ['Nf6','Develops and attacks your pawn on [e4].'],
  ['d3','Protects [e4] and opens a path for your [c1] bishop.']
 ],
 nudges:{
  0:'Start with a centre pawn that also frees a bishop.',
  2:'Bring out a piece that attacks something straight away.',
  4:'Which piece can aim at the pawn only Black’s king guards?',
  6:'You’d like a second centre pawn soon. Prepare it with a small pawn move.',
  8:'Black’s knight is attacking something of yours. Protect it with a pawn.'
 },
 stages:[
  {type:'watch',path:'',fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',seat:'w',moves:['e4','e5','Nf3'],
   say:'This is how the Italian Game starts. Watch the first three moves.'},
  {type:'spot',path:'e4 e5 Nf3',fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',seat:'b',from:'f3',answer:'e5',
   prompt:'Swap seats: you’re Black for a minute. White’s knight just landed on [f3]. Tap the pawn it attacks.',
   wrong:'Not that one. Knights jump in an L: two squares one way, then one to the side.',
   right:'Yes, [e5]. And right now nothing protects it.'},
  {type:'show',path:'e4 e5 Nf3',fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',seat:'b',line:['a6','Nxe5'],
   say:'If you play something quiet, White just takes it. A pawn for nothing.'},
  {type:'decide',path:'e4 e5 Nf3',fen:'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',seat:'b',
   prompt:'Your move. Find a way to protect [e5]. More than one works.',
   best:'Nc6',
   accept:{Nc6:'It protects [e5] and brings a piece out. Two jobs, one move.'},
   works:{
    d6:{title:'d6 is playable',text:'That works. If the knight takes, your [d6] pawn takes back.',show:['Nxe5','dxe5'],arrow:['f8','d6'],
     after:'One cost: your [f8] bishop now stops at [e7]. The course move protects [e5] and brings a piece out.'},
    Qe7:{title:'It protects, but',text:'It does protect [e5]. But your queen now blocks the [f8] bishop. Look for a move with no downside.',arrow:['f8','e7']},
    Qf6:{title:'It protects, but',text:'It does protect [e5]. But the queen is out early, on the square your [g8] knight wants.',arrow:['g8','f6']},
    Bd6:{title:'It protects, but',text:'It does protect [e5]. But it stands in front of your [d7] pawn, so your other bishop is stuck.',arrow:['c8','d7']},
    Nf6:{title:'Counterattack',text:'A real opening: you hit [e4] instead of guarding [e5]. For this lesson, find a move that protects.',arrow:['f6','e4']},
    d5:{title:'Counterattack',text:'That’s a gambit: you offer a pawn and hit back. Brave, but today’s job is to protect [e5].'},
    f5:{title:'Counterattack',text:'That’s a gambit: you leave [e5] and hit [e4]. Brave, but risky. Today’s job is to protect [e5].'}
   },
   refute:{
    f6:{line:['Nxe5','fxe5','Qh5+'],text:'White takes anyway. The f-pawn opened a road to your king, and [e5] falls next.'},
    Qg5:{line:['Nxg5'],text:'The knight on [f3] can jump to [g5] too. Check where it reaches before you land.'},
    Qh4:{line:['Nxh4'],text:'The knight on [f3] can jump to [h4] too. Check where it reaches before you land.'}
   },
   otherwise:'That doesn’t keep [e5] safe. Here’s White’s best reply.',
   hints:['Most of your pieces are still at home. Which one could reach a square that touches [e5]?',
    {square:'b8',text:'Try the knight on [b8]. Which of its squares touches [e5]?'},
    {arrow:['b8','c6'],text:'Knight to [c6].'}]},
  {type:'decide',path:'e4 e5 Nf3 Nc6',fen:'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',seat:'w',
   prompt:'Back to White. Only the king guards [f7]. Bring out a new piece that aims at it.',
   best:'Bc4',
   accept:{Bc4:'From [c4] your bishop sees all the way to [f7]. You’re nearly ready to castle too.'},
   works:{
    Bb5:{title:'Another opening',text:'That’s the Spanish, a great opening. It bothers the [c6] knight, but doesn’t aim at [f7].'},
    d4:{title:'Another opening',text:'That’s the Scotch, a good way to open the centre. Today, aim a piece at [f7].'},
    Nc3:{title:'Sound move',text:'Good development. But this knight doesn’t look at [f7]. Which piece could?'},
    Be2:{title:'Sound, but shy',text:'It lets you castle. But from [e2] the bishop can’t see [f7]. Can it go further?'},
    Bd3:{title:'Playable, but',text:'The bishop is out, but it stands in front of your [d2] pawn. Your other bishop gets stuck.',arrow:['c1','d2']},
    ...same('h3 a4 a3 d3 g3 c3',{title:'Playable',text:'Nothing wrong with it. But it’s a pawn move, and your pieces are still at home.'})
   },
   refute:{
    Ng5:{line:['Qxg5'],text:'It does aim at [f7], but Black’s queen could already see [g5]. That’s a knight for nothing.'},
    Nxe5:{line:['Nxe5'],text:'The knight on [c6] was guarding [e5]. You lose a knight and get one pawn.'}
   },
   otherwise:'That doesn’t aim a new piece at [f7]. Here’s Black’s best reply.',
   hints:['Which of your pieces moves along diagonals, and has a clear path out?',
    {square:'f1',text:'It’s the bishop on [f1]. From which square can it see [f7]?'},
    {arrow:['f1','c4'],text:'Bishop to [c4].'}]},
  {type:'decide',path:'e4 e5 Nf3 Nc6 Bc4 Bc5',lead:2,fen:'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',seat:'w',
   prompt:'You’d love a pawn on [d4], but Black guards it three times. Which pawn move prepares it?',
   best:'c3',
   accept:{c3:'Now if you push to [d4] and Black takes, your c-pawn takes back. You keep a pawn there.'},
   works:{
    'O-O':{title:'Very sound',text:'Castling is excellent here, and many players do it first. For today, prepare [d4] with a pawn.'},
    d3:{title:'Sound, but slower',text:'Solid, and it guards [e4]. But it’s the same pawn you’d like on [d4]. Which pawn could help it?'},
    d4:{title:'A gambit',text:'It can be tried as a gambit, but Black simply takes. Back the pawn up first and you keep it.',show:['Bxd4']},
    b4:{title:'A famous gambit',text:'That’s the Evans Gambit: a pawn given up for speed. Fun, but today keep all your pawns.'},
    ...same('Nc3 Na3',{title:'Sound development',text:'A piece comes out, which is good. But it doesn’t help you get a pawn to [d4].'}),
    Bb5:{title:'Playable, but',text:'Playable, but you’ve moved the same piece twice and [d4] isn’t any closer.'},
    ...same('a4 h3 a3 Bb3 Qe2 Bd5 Be2',{title:'Playable',text:'That’s safe enough. But it doesn’t help a pawn get to [d4].'})
   },
   refute:{
    'Bxf7+':{line:['Kxf7','Nxe5+','Nxe5'],text:'It looks scary, but you gave up two pieces for two pawns. No one is left to attack.'},
    Nxe5:{line:['Nxe5'],text:'The knight on [c6] still guards [e5]. You lose a knight for a pawn.'},
    Ng5:{line:['Qxg5'],text:'Two pieces on [f7], good idea. But Black’s queen takes the knight on [g5] for free.'}
   },
   otherwise:'That doesn’t prepare a pawn on [d4]. Here’s Black’s best reply.',
   hints:['If Black takes on [d4], you’d like to take back with a pawn. Which pawn could do that?',
    {square:'c2',text:'It’s the pawn on [c2]. One small step is enough.'},
    {arrow:['c2','c3'],text:'Pawn to [c3].'}]},
  {type:'transfer',path:'e4 e5 Nf3 Nc6 Bc4 Nf6',fen:'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',seat:'w',
   prompt:'New position, still White. No arrows. What does Black want, and what’s your move?',
   best:'d3',
   accept:{
    d3:'You saw the threat to [e4] and protected it. Your [c1] bishop gets a path too.',
    Nc3:'You guarded [e4] and brought a piece out. If Black takes, you take back. Then d5 hits two pieces.',
    Qe2:'You saw the threat to [e4] and protected it. A pawn or knight would save your queen for later.'
   },
   works:{
    Ng5:{title:'A real idea, but',text:'It guards [e4] and hits [f7]. But the knight has moved twice, and Black hits back with d5.'},
    d4:{title:'A real idea, but',text:'Strong players do play this and let [e4] go for a while. Today, protect the pawn.'},
    'O-O':{title:'A real idea, but',text:'You can castle and let [e4] go. It’s playable, but today keep the pawn.',show:['Nxe4']},
    Bd5:{title:'It protects, but',text:'That does protect [e4]. But you’ve moved the same piece twice. Bring something new instead.'},
    ...same('h3 Bb5',{title:'Playable, but',text:'Black can take on [e4]. It’s not a disaster, but today keep the pawn.',show:['Nxe4']}),
    Bd3:{title:'It protects, but',text:'That does protect [e4]. But you moved the bishop twice, and it blocks your d-pawn.'}
   },
   refute:{
    'Bxf7+':{line:['Kxf7'],text:'One check, then it’s over. You gave a bishop for a pawn, and [e4] is still attacked.'},
    Nxe5:{line:['Nxe5'],text:'The knight on [c6] guards [e5]. You lose a knight for a pawn.'}
   },
   otherwise:'Black has a good reply. Look again at what the knight on [f6] wants.',
   hints:['Black’s knight just moved to [f6]. Where can it jump next?',
    {square:'e4',text:'It’s after your pawn on [e4]. Protect it, ideally with a useful move.'},
    {arrow:['d2','d3'],text:'Pawn to [d3] does it, and frees your [c1] bishop.'}]}
 ],
 check:{question:'Why does White play c3 in this opening?',
  answers:['To back up a pawn on d4','To stop Black castling','To attack the bishop on c5'],correct:0,
  why:'With a pawn on [c3], you can take back with a pawn if Black captures on [d4].'}
},
{
 name:'London System',side:'White',level:'Beginner',
 idea:'A calm setup you can use against almost anything. Bishop out first, then lock the pawns.',
 steps:[
  ['d4','Takes space in the centre. Your queen already guards this pawn.'],
  ['d5','Black does the same.'],
  ['Bf4','The bishop comes out before e3 can shut it in.'],
  ['Nf6','Develops and keeps an eye on [e4].'],
  ['e3','Backs up [d4] and opens a path for your other bishop.'],
  ['e6','Backs up [d5], but shuts in Black’s own [c8] bishop.'],
  ['Nf3','Another piece out. You’re one bishop move from castling.'],
  ['c5','Black’s side pawn attacks [d4].'],
  ['c3','Puts another pawn behind [d4], so your centre stays put.']
 ],
 nudges:{
  0:'Start with the centre pawn your queen already guards.',
  2:'One of your bishops will get shut in soon. Do something about it now.',
  4:'Back up your centre pawn and give the other bishop a way out.',
  6:'Bring out a piece on the side where you want to castle.',
  8:'Your centre pawn is under attack. Put another pawn behind it.'
 },
 stages:[
  {type:'watch',path:'',fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',seat:'w',moves:['d4','d5'],
   say:'The London is a setup, not a memory test. It starts with a pawn each in the centre.'},
  {type:'show',path:'d4 d5',fen:'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',seat:'w',line:['e3','Nf6'],arrow:['c1','e3'],
   say:'You’ll want e3 to support [d4]. But play it now and your [c1] bishop is stuck behind it.'},
  {type:'decide',path:'d4 d5',fen:'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',seat:'w',
   prompt:'So you want e3 soon. What should you do first?',
   best:'Bf4',
   accept:{Bf4:'Bishop out first, door shut later. From [f4] it looks right at [c7].'},
   works:{
    Bg5:{title:'Right idea',text:'The bishop is out, which is the point. In the London it goes to [f4], where it eyes [c7].'},
    c4:{title:'Another opening',text:'That’s the Queen’s Gambit, which has its own lesson. Today, think about the [c1] bishop.'},
    Nf3:{title:'Good move, but',text:'Often played here. But after e3 next, your [c1] bishop is still shut in. Free it first.'},
    e3:{title:'Solid, but',text:'Solid. But your [c1] bishop is now behind its own pawn. What could go before e3?',arrow:['c1','e3']},
    Be3:{title:'It’s out, but',text:'The bishop is out, but it’s standing on the square your e-pawn wants.'},
    e4:{title:'A gambit',text:'Black takes it. Some players give this pawn on purpose, but the London keeps its pawns.',show:['dxe4']},
    Bd2:{title:'Not far enough',text:'It moved, but on [d2] it’s still behind your pawns. Can it get past [e3]?'},
    ...same('Nd2 c3 g3 a3 Nc3 h3 a4 b3',{title:'Playable',text:'Nothing wrong with it. But when e3 comes, your [c1] bishop will be shut in.'})
   },
   refute:{
    Bh6:{line:['Nxh6'],text:'That’s past [e3], but too far. Black’s knight takes it for free.'}
   },
   otherwise:'That doesn’t solve the [c1] bishop problem. Here’s Black’s best reply.',
   hints:['Which piece would a pawn on [e3] trap behind it?',
    {square:'c1',text:'The bishop on [c1]. Find it a safe square past [e3].'},
    {arrow:['c1','f4'],text:'Bishop to [f4].'}]},
  {type:'watch',path:'d4 d5',fen:'rnbqkbnr/ppp1pppp/8/3p4/3P4/8/PPP1PPPP/RNBQKBNR w KQkq - 0 2',seat:'w',moves:['Bf4','Nf6','e3','e6','Nf3','c5'],
   say:'Now e3 is fine, because the bishop is already outside. Then Black hits your centre.'},
  {type:'decide',path:'d4 d5 Bf4 Nf6 e3 e6 Nf3 c5',fen:'rnbqkb1r/pp3ppp/4pn2/2pp4/3P1B2/4PN2/PPP2PPP/RN1QKB1R w KQkq - 0 5',seat:'w',
   prompt:'Black’s [c5] pawn attacks [d4]. You’re holding for now. Which pawn move makes it rock solid?',
   best:'c3',
   accept:{c3:'[d4] now has two pawns behind it. That triangle is the heart of the London.'},
   works:{
    Nc3:{title:'Sound, but',text:'A good square, but the knight blocks your c-pawn. That pawn has a job to do.'},
    c4:{title:'Livelier',text:'Playable. You hit [d5] back instead of holding [d4]. The London way is calmer.'},
    dxc5:{title:'Playable, but',text:'You can take, but Black’s bishop takes back and gets developed for free.',show:['Bxc5']},
    'Bb5+':{title:'Playable, but',text:'A check, but Black just blocks it. [d4] is no stronger than before.',show:['Nc6']},
    Nbd2:{title:'Sound move',text:'A good London move, and it’ll come soon. First, put a pawn behind [d4].'},
    Bxb8:{title:'Playable, but',text:'You swap your best bishop for a knight that hadn’t moved. Keep it, and back up [d4].',show:['Rxb8']},
    ...same('Be2 Bd3',{title:'Sound development',text:'That gets you ready to castle, which is good. But today, give [d4] a pawn’s support.'}),
    ...same('Bg3 Be5 Ne5 Nfd2',{title:'Playable, but',text:'You’ve moved the same piece twice. A pawn could make [d4] solid for good.'}),
    ...same('h3 a3 a4 h4 b3 Qc1 Na3 Qe2 Qd3 g3',{title:'Playable',text:'Your centre holds, so this is safe enough. But it doesn’t make [d4] any stronger.'})
   },
   refute:{
    b4:{line:['cxb4'],text:'That isn’t support, it’s a free pawn. Black takes it and [d4] is no stronger.'},
    Bd6:{line:['Bxd6'],text:'Black’s bishop on [f8] can see [d6]. You lose a bishop for nothing.'}
   },
   otherwise:'That doesn’t give [d4] another pawn. Here’s Black’s best reply.',
   hints:['Pawns protect diagonally. Which pawn could stand diagonally behind [d4]?',
    {square:'c2',text:'The pawn on [c2]. A small step does it.'},
    {arrow:['c2','c3'],text:'Pawn to [c3].'}]},
  {type:'spot',path:'d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Qb6',lead:2,fen:'rnb1kb1r/pp3ppp/1q2pn2/2pp4/3P1B2/2P1PN2/PP3PPP/RN1QKB1R w KQkq - 1 6',seat:'w',from:'b6',answer:'b2',
   prompt:'Black’s queen comes out to [b6]. It wants a pawn. Tap the one it attacks.',
   wrong:'Not that one. Queens stop at the first thing in their way. Follow each line from [b6].',
   right:'Yes, [b2]. Your bishop used to guard it from [c1]. Now nothing does.'},
  {type:'decide',path:'d4 d5 Bf4 Nf6 e3 e6 Nf3 c5 c3 Qb6',fen:'rnb1kb1r/pp3ppp/1q2pn2/2pp4/3P1B2/2P1PN2/PP3PPP/RN1QKB1R w KQkq - 1 6',seat:'w',
   prompt:'So the early bishop move has one cost. How do you look after [b2]?',
   best:'Qb3',
   accept:{
    Qb3:'It guards [b2] and offers a queen swap. If Black takes, your a-pawn takes back.',
    Qc2:'It guards [b2] and keeps the queens on. Your queen has a nice view of the centre too.',
    ...same('Qc1 Qd2 Qe2',`It guards [b2], and that’s what matters. Many players choose [b3] to face Black’s queen.`),
    b3:'It takes the pawn off the danger square. Simple and fine. A queen on [b3] guards [c3] as well.'
   },
   works:{
    'Qa4+':{title:'Playable, but',text:'The check works, and [b2] can’t be taken this second. But Black blocks, and you still have to guard it.'},
    Bxb8:{title:'Playable, but',text:'Black takes back, and you’ve swapped your best bishop. [b2] still needs guarding.',show:['Rxb8']},
    Nbd2:{title:'A gambit',text:'Some strong players do let [b2] go to get ahead in development. Today, keep the pawn.',show:['Qxb2']},
    Na3:{title:'Tricky, but',text:'It sets a trap with the knight, but [b2] can still be taken. Let’s guard it properly.',show:['Qxb2']}
   },
   refute:{
    Bd3:{line:['Qxb2'],text:'A natural move, but Black takes on [b2]. Now the queen also hits [c3] and your rook.'},
    Be2:{line:['Qxb2'],text:'A natural move, but Black takes on [b2]. Now the queen also hits [c3] and your rook.'},
    h3:{line:['Qxb2'],text:'Black takes on [b2]. Now the queen also hits [c3] and your rook.'},
    dxc5:{line:['Qxb2'],text:'You took a pawn, but so does Black. And that queen also hits [c3] and your rook.'}
   },
   otherwise:'[b2] still isn’t properly looked after. Here’s Black’s best reply.',
   hints:['Which of your pieces could reach a square that touches [b2]?',
    {square:'d1',text:'Your queen on [d1] can do it in one move.'},
    {arrow:['d1','b3'],text:'Queen to [b3]. It guards [b2] and faces Black’s queen.'}]},
  {type:'transfer',path:'d4 d5 c4 c6 Nf3 Nf6 e3',fen:'rnbqkb1r/pp2pppp/2p2n2/3p4/2PP4/4PN2/PP3PPP/RNBQKB1R b KQkq - 0 4',seat:'b',
   prompt:'Swap seats: you’re Black in a new position. You’d like ...e6 soon. What do you play?',
   best:'Bf5',
   accept:{
    Bf5:'Bishop out first, then ...e6. The same idea as the London, from the other side.',
    Bg4:'Bishop out before ...e6, and it bothers the knight on [f3]. You spotted the idea.'
   },
   works:{
    e6:{title:'Sound, but',text:'A real opening. But your [c8] bishop is now shut in. What could you do before ...e6?',arrow:['c8','e6']},
    Bd7:{title:'Not far enough',text:'It moved, but [d7] is still behind the pawn you want on [e6]. Go past it.'},
    Be6:{title:'It’s out, but',text:'The bishop is out, but it’s standing on the square your e-pawn wants.'},
    ...same('g6 a6 Nbd7 b6 Qc7 h6 Qb6 Ne4 Na6 a5 h5 Qd6',
     {title:'Playable',text:'That’s playable. But when ...e6 comes, your [c8] bishop will be shut in.'})
   },
   refute:{
    Bh3:{line:['gxh3'],text:'Past [e6], but too far. White’s g-pawn takes it for free.'}
   },
   otherwise:'That doesn’t help the piece ...e6 will shut in. Here’s White’s best reply.',
   hints:['Which of your pieces would a pawn on [e6] get in the way of?',
    {square:'c8',text:'The bishop on [c8]. Get it past [e6] while the path is clear.'},
    {arrow:['c8','f5'],text:'Bishop to [f5].'}]}
 ],
 check:{question:'What is the price of moving the bishop to f4 early?',
  answers:['You can no longer castle','The b2 pawn loses its guard','The e-pawn gets stuck'],correct:1,
  why:'From [c1] the bishop protects [b2]. Once it leaves, watch for a black queen coming to [b6].'}
},
{
 name:'Queen’s Gambit',side:'White',level:'Intermediate',
 idea:'Offer a side pawn to pull Black’s centre apart. You can usually win it back.',
 steps:[
  ['d4','Takes the centre with a pawn your queen guards.'],
  ['d5','Black does the same.'],
  ['c4','Attacks [d5] with a side pawn. If Black takes it, Black gives up the centre.'],
  ['e6','Black declines and backs up [d5] with a pawn.'],
  ['Nc3','Brings a piece out and puts a second attacker on [d5].'],
  ['Nf6','Black brings out a second defender for [d5].'],
  ['Bg5','Pins the knight: if it moves, your bishop can take the queen.']
 ],
 nudges:{
  0:'Start with the centre pawn your queen guards.',
  2:'Attack Black’s centre pawn with a pawn from the side.',
  4:'Bring out a piece that adds pressure to Black’s centre pawn.',
  6:'One black piece is helping guard the centre. Make it awkward for it to move.'
 },
 stages:[
  {type:'watch',path:'',fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',seat:'w',moves:['d4','d5','c4'],
   say:'Three moves in and you’re already asking Black a question.'},
  {type:'spot',path:'d4 d5 c4',fen:'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2',seat:'w',from:'c4',answer:'d5',
   prompt:'Your pawn went to [c4] for a reason. Tap what it attacks.',
   wrong:'Not that one. Pawns move straight, but they capture one square diagonally.',
   right:'Yes, [d5]. You’re offering a side pawn to pull Black’s centre pawn away.'},
  {type:'decide',path:'d4 d5 c4 dxc4',lead:1,fen:'rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',seat:'w',
   prompt:'Black took it. Don’t panic. How can you get ready to win the pawn back?',
   best:'e3',
   accept:{
    e3:'The door opens and your [f1] bishop looks straight at [c4]. The pawn is hard to keep.',
    e4:'You grab the centre and open the [f1] bishop’s path to [c4]. Bolder than e3, and just as good.'
   },
   works:{
    'Qa4+':{title:'It works, but',text:'It does win the pawn back. But your queen is out early and may get chased.',show:['Nd7','Qxc4']},
    Nf3:{title:'Very sound',text:'A strong move that many players choose. But nothing is aimed at [c4] yet. Can you do that now?'},
    Nc3:{title:'Very sound',text:'Good development. But nothing is aimed at [c4] yet. Can you do that now?'},
    Bf4:{title:'Playable',text:'A fine square, but it’s the other bishop that can reach [c4].'},
    Nd2:{title:'It aims there, but',text:'It does look at [c4]. But it blocks your [c1] bishop and stops your queen guarding [d4].'},
    Qc2:{title:'It aims there, but',text:'It does attack [c4]. But your queen was the only guard of [d4], and Black can take that.',show:['Qxd4']}
   },
   refute:{
    b3:{line:['cxb3','axb3'],text:'A pawn each, so you’re still one down. Attack [c4] with a piece instead.'}
   },
   otherwise:'Black keeps the extra pawn for now. Aim something at [c4].',
   hints:['Which of your pieces would love to land on [c4]?',
    {square:'f1',text:'The bishop on [f1]. A pawn is standing in its way.'},
    {arrow:['e2','e3'],text:'Pawn to [e3] opens the path.'}]},
  {type:'watch',path:'d4 d5 c4 dxc4',fen:'rnbqkbnr/ppp1pppp/8/8/2pP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',seat:'w',moves:['e3','b5','a4','c6','axb5','cxb5'],
   say:'Say Black props the pawn up with more pawns. You chip away. Look at what has opened up.'},
  {type:'decide',path:'d4 d5 c4 dxc4 e3 b5 a4 c6 axb5 cxb5',fen:'rnbqkbnr/p3pppp/8/1p6/2pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 6',seat:'w',
   prompt:'Black has the pawn, but moved a lot of pawns to keep it. What did that leave loose?',
   best:'Qf3',
   accept:{Qf3:'The queen hits the rook on [a8], and nothing protects it. Black must lose a piece.'},
   works:{},
   refute:{
    Bxc4:{line:['bxc4'],text:'The pawn on [b5] was guarding [c4]. A bishop for a pawn, when there was something much bigger.'},
    Qa4:{line:['bxa4'],text:'The pawn on [b5] attacks [a4]. That’s your queen gone.'}
   },
   otherwise:'That lets the chance go. Black’s pawns have left a long diagonal open. Look along it.',
   hints:['Look at Black’s back row. Which piece has no protection?',
    {square:'a8',text:'The rook on [a8]. The diagonal from [f3] to [a8] is wide open.'},
    {arrow:['d1','f3'],text:'Queen to [f3].'}]},
  {type:'watch',path:'d4 d5 c4',fen:'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2',seat:'w',moves:['e6','Nc3','Nf6'],
   say:'So most players don’t take. They guard [d5] with a pawn and a knight instead.'},
  {type:'decide',path:'d4 d5 c4 e6 Nc3 Nf6',fen:'rnbqkb1r/ppp2ppp/4pn2/3p4/2PP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4',seat:'w',
   prompt:'Black’s [f6] knight helps guard [d5]. How can you make that knight awkward to move?',
   best:'Bg5',
   accept:{Bg5:'That’s a pin. If the knight moves, your bishop can take the queen behind it.'},
   works:{
    cxd5:{title:'Very sound',text:'A good move that settles the centre at once. But it doesn’t trouble the knight.'},
    Nf3:{title:'Sound development',text:'A good move. But the [f6] knight is still free. Which piece could tie it down?'},
    Bf4:{title:'Close',text:'A good square for the bishop. But there’s one where it would tie the knight down.'},
    Bd2:{title:'Not far enough',text:'Safe, but from [d2] the bishop doesn’t trouble the knight. Can it go further?'},
    e3:{title:'Sound, but',text:'Solid, but it shuts your [c1] bishop in. That bishop has a job to do.',arrow:['c1','e3']},
    ...same('a3 h3 g3 Rb1 Qc2',{title:'Playable',text:'Safe enough, but quiet. The [f6] knight is still free. Which piece could tie it down?'})
   },
   refute:{
    e4:{line:['Nxe4','Nxe4','dxe4'],text:'Black’s knight and pawn both cover [e4], and only your knight guards it. That’s a pawn gone.'},
    Bh6:{line:['gxh6'],text:'One square too far. Black’s g-pawn takes your bishop.'}
   },
   otherwise:'That leaves the [f6] knight free. Here’s Black’s best reply.',
   hints:['Black’s queen stands behind that knight on a diagonal. Who can use that?',
    {square:'c1',text:'The bishop on [c1]. Line it up with the knight and the queen.'},
    {arrow:['c1','g5'],text:'Bishop to [g5].'}]},
  {type:'decide',path:'d4 d5 c4 e6 Nc3 Nf6 Bg5 Nbd7 cxd5 exd5',lead:4,fen:'r1bqkb1r/pppn1ppp/5n2/3p2B1/3P4/2N5/PP2PPPP/R2QKBNR w KQkq - 0 6',seat:'w',
   prompt:'The [f6] knight is pinned, and it’s the only guard of [d5]. What do you play?',
   best:'e3',
   accept:{
    e3:'Calm and good. You left [d5] alone, which is right: that pawn is bait. Your bishop can come out next.',
    Nf3:'Good. You left [d5] alone, which is right: that pawn is bait. And a piece came out.',
    ...same('Qc2 Rc1 Qb3 Qd3 Qa4 Qd2 Qc1 Rb1','Fine. You left [d5] alone, which is right: that pawn is bait.'),
    ...same('Bh4 Bf4 a3 f3 a4 h3 h4','Safe. You left [d5] alone, which is right: that pawn is bait. Pieces next.')
   },
   works:{},
   refute:{
    Nxd5:{line:['Nxd5','Bxd8','Bb4+','Qd2','Bxd2+','Kxd2','Kxd8'],
     text:'The knight moved anyway! The check wins your queen back, and Black ends up a knight ahead.'}
   },
   otherwise:'You left [d5] alone, which is right. But this gives Black something else. Watch.',
   hints:['Imagine you take on [d5]. Must the pinned knight really stay still?',
    {square:'f8',text:'If the knight moves, this bishop can give check on [b4]. So [d5] is bait.'},
    {arrow:['e2','e3'],text:'Leave the bait. Pawn to [e3] lets your last bishop out.'}]},
  {type:'transfer',path:'d4 d5 c4 dxc4 e3 b5 a4 a6',fen:'rnbqkbnr/2p1pppp/p7/1p6/P1pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 5',seat:'w',
   prompt:'New position. Black took on [c4], and props [b5] up with the a-pawn this time. Your move?',
   best:'axb5',
   accept:{
    axb5:'If the a-pawn takes back, your rook takes on [a8]. So Black’s prop doesn’t hold.',
    Qf3:'You went for the rook on [a8], and [b5] is still under fire. Black can’t fix both.'
   },
   works:{
    Nf3:{title:'Sound, but',text:'Fine development. But Black’s prop on [a6] is weaker than it looks. Test it.'},
    b3:{title:'Right plan, but',text:'Chipping at the chain is right. But look at who stands behind the [a6] pawn.'}
   },
   refute:{
    Bxc4:{line:['bxc4'],text:'The pawn on [b5] guards [c4]. You lose a bishop for a pawn.'}
   },
   otherwise:'That lets Black off. If the [a6] pawn ever captures, what happens behind it?',
   hints:['Imagine the [a6] pawn captures something. What happens on the a-file?',
    {square:'a8',text:'The rook on [a8] would face your rook on [a1], with nobody guarding it.'},
    {arrow:['a4','b5'],text:'Take on [b5].'}]}
 ],
 check:{question:'Black takes your pawn on c4. How should you feel?',
  answers:['Worried: you’re simply a pawn down','Pleased: Black can’t castle any more','Relaxed: you can usually win it back'],correct:2,
  why:'Your [f1] bishop aims at [c4] once the e-pawn moves. Hanging on to the pawn often costs Black more.'}
},
{
 name:'Sicilian Defence',side:'Black',level:'Intermediate',
 idea:'Fight for the centre from the side, and swap a side pawn for a centre pawn.',
 steps:[
  ['e4','White takes space in the centre.'],
  ['c5','Guards [d4] from the side instead of copying White.'],
  ['Nf3','White brings a knight out and gets ready to push to [d4].'],
  ['d6','Guards [e5] and opens a path for your [c8] bishop.'],
  ['d4','White opens the centre.'],
  ['cxd4','Your side pawn for a centre pawn. A good trade for you.'],
  ['Nxd4','White takes back with the knight.'],
  ['Nf6','Brings a piece out and attacks [e4].'],
  ['Nc3','White protects [e4] and brings a piece out.'],
  ['a6','Keeps White’s bishop and knights off [b5]. This is the Najdorf.']
 ],
 nudges:{
  1:'Don’t copy White. Guard a centre square from the side.',
  3:'A small centre pawn move that lets a bishop breathe.',
  5:'White has offered a trade. Is it a good one for you?',
  7:'Bring out a piece that attacks something straight away.',
  9:'White’s pieces would like a square on your left side. Take it away.'
 },
 stages:[
  {type:'watch',path:'',fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',seat:'b',moves:['e4','c5','Nf3','d6','d4'],
   say:'You’re Black. You don’t copy White here: you push a side pawn. Then White hits the centre.'},
  {type:'spot',path:'e4 c5 Nf3 d6 d4',fen:'rnbqkbnr/pp2pppp/3p4/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3',seat:'b',from:'d4',answer:'c5',
   prompt:'White’s pawn just landed on [d4]. Tap the pawn of yours it attacks.',
   wrong:'Not that one. Pawns capture one square diagonally forward.',
   right:'Yes, [c5]. But the two pawns attack each other, and it’s your turn.'},
  {type:'decide',path:'e4 c5 Nf3 d6 d4',fen:'rnbqkbnr/pp2pppp/3p4/2p5/3PP3/5N2/PPP2PPP/RNBQKB1R b KQkq - 0 3',seat:'b',
   prompt:'What do you do about it?',
   best:'cxd4',
   accept:{cxd4:'Your side pawn for one of White’s centre pawns. That trade is the point of the Sicilian.'},
   works:{
    Nf6:{title:'A real option',text:'Playable: you hit [e4] instead. But there’s a simple trade on the board that you’d like.',arrow:['f6','e4']},
    Nd7:{title:'It holds, but',text:'It protects [c5]. But White can push past to [d5], and your pieces get cramped.',show:['d5']}
   },
   refute:{
    e5:{line:['dxe5','dxe5','Qxd8+','Kxd8','Nxe5'],text:'A pawn gone, and your king has moved, so it can’t castle any more.'},
    Nc6:{line:['d5'],text:'White’s pawn steps up and hits your knight, so it has to move again. White gains space for free.'},
    a6:{line:['dxc5','dxc5','Qxd8+','Kxd8'],text:'White takes. If you take back, the queens come off and your king can’t castle any more.'},
    e6:{line:['dxc5','dxc5','Qxd8+','Kxd8'],text:'White takes. If you take back, the queens come off and your king can’t castle any more.'}
   },
   otherwise:'White gets to choose what happens in the centre. Here’s the best reply.',
   hints:['Side pawns are worth a little less than centre pawns. Can you swap one for the other?',
    {square:'c5',text:'It’s this pawn. What can it capture?'},
    {arrow:['c5','d4'],text:'Take on [d4].'}]},
  {type:'decide',path:'e4 c5 Nf3 d6 d4 cxd4 Nxd4',lead:2,fen:'rnbqkbnr/pp2pppp/3p4/8/3NP3/8/PPP2PPP/RNBQKB1R b KQkq - 0 4',seat:'b',
   prompt:'Your pieces are all at home. Bring one out so that it attacks something.',
   best:'Nf6',
   accept:{
    Nf6:'It attacks [e4], and nothing protects that pawn. White has to spend a move on it.',
    Nc6:'It comes out and hits the knight on [d4]. Also a real Sicilian. The course goes for [e4].'
   },
   works:{
    e5:{title:'Playable, but',text:'It hits the knight, but no piece came out. And your [d6] pawn loses its best helper.'},
    ...same('g6 a6 e6',{title:'Another Sicilian',text:'Many Sicilian players use this move. But no piece came out, and nothing is attacked yet.'}),
    ...same('Bd7 Nd7',{title:'Playable, but',text:'A piece came out, but it attacks nothing. Can you give White something to worry about?'}),
    Qc7:{title:'Playable, but',text:'Your queen is out early and hits nothing loose. A knight could do more.'},
    ...same('h5 h6',{title:'Playable, but slow',text:'You can get away with it. But no piece came out, and nothing is attacked.'}),
    'Qa5+':{title:'Check, but',text:'It’s a check, but White blocks by bringing a piece out. That helps White more than you.',show:['Nc3']}
   },
   refute:{
    Bg4:{line:['Qxg4'],text:'It attacks the queen, but the queen can take it. That’s a bishop for nothing.'},
    d5:{line:['exd5','Qxd5','Nc3'],text:'You take back with the queen, and White’s knight comes out by chasing it.'}
   },
   otherwise:'White isn’t under any pressure. Here’s the best reply.',
   hints:['White has a pawn that nothing protects. Which one?',
    {square:'e4',text:'The pawn on [e4]. Which of your pieces can attack it in one move?'},
    {arrow:['g8','f6'],text:'Knight to [f6].'}]},
  {type:'spot',path:'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3',lead:2,fen:'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5',seat:'b',from:'f1',answer:'b5',
   prompt:'White guarded [e4]. Now look at the bishop on [f1]. Tap the square where it could give check.',
   wrong:'Not there. Find your king on [e8], then follow the open diagonal away from it.',
   right:'Yes, [b5]. White’s knights like that square as well.'},
  {type:'decide',path:'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3',fen:'rnbqkb1r/pp2pppp/3p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R b KQkq - 2 5',seat:'b',
   prompt:'There’s no rush here. Which small pawn move keeps White’s pieces off [b5]?',
   best:'a6',
   accept:{a6:'Anything landing on [b5] can now be taken by a pawn. Champions have trusted this move.'},
   works:{
    Bd7:{title:'It covers b5, but',text:'Your bishop does watch [b5]. But a pawn can do that job and leave your bishop free.'},
    Nbd7:{title:'Playable, but',text:'It gets in the way of a check. But White’s pieces can still land on [b5].'},
    Nc6:{title:'A good Sicilian',text:'A good move, and a real opening. But [b5] is still open to White.'},
    ...same('e6 g6',{title:'A good Sicilian',text:'A real Sicilian setup. But [b5] is still open to White.'}),
    e5:{title:'Playable, but',text:'You hit the knight, but look: White has that check. Better to cover [b5] first.',show:['Bb5+']},
    h6:{title:'Wrong side',text:'Safe enough, and it covers [g5]. But [b5] is the square White’s bishop wants.'},
    Qc7:{title:'Playable, but',text:'Your queen often goes here. But [b5] is open, and a knight there would chase it.'}
   },
   refute:{
    b5:{line:['Bxb5+'],text:'The pawn lands there with nothing behind it. White takes it, and it’s check.'},
    Nxe4:{line:['Nxe4'],text:'White’s knight on [c3] was guarding [e4]. You lose a knight for a pawn.'}
   },
   otherwise:'White can still use [b5]. Here’s the best reply.',
   hints:['Pawns guard diagonally. Which pawn could stand diagonally behind [b5]?',
    {square:'a7',text:'The pawn on [a7]. One step is enough.'},
    {arrow:['a7','a6'],text:'Pawn to [a6].'}]},
  {type:'transfer',path:'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3',fen:'rnbqkb1r/pp2pp1p/3p1np1/8/3NP3/2N1B3/PPP2PPP/R2QKB1R b KQkq - 1 6',seat:'b',
   prompt:'New position: you chose ...g6 instead. White’s bishop just came to [e3]. What do you play?',
   best:'Bg7',
   accept:{
    Bg7:'Calm and strong. You didn’t chase the bishop, and now you’re ready to castle.',
    Nc6:'A piece comes out, and it blocks any check from [b5]. Solid.',
    a6:'You took [b5] away first. That makes everything else easier.',
    Bd7:'It comes out and watches [b5]. No nasty check now.',
    Nbd7:'It comes out and gets in the way of a check from [b5]. Good.'
   },
   works:{
    e5:{title:'Playable, but',text:'It hits the knight. But [d6] gets weaker, and your king is still in the middle. Try developing.'},
    ...same('h5 h6',{title:'Playable, but slow',text:'You can get away with it, but your king is still in the middle. Bring a piece out.'}),
    ...same('Na6 e6 Qa5 Qd7',{title:'Playable, but',text:'Not a mistake, but there’s an easier way. Which piece did ...g6 make room for?'})
   },
   refute:{
    Ng4:{line:['Bb5+','Bd7','Qxg4'],text:'Check! You block, but your blocker can’t leave the king. So White’s queen takes the knight.'},
    Nxe4:{line:['Nxe4'],text:'White’s knight on [c3] guards [e4]. You lose a knight for a pawn.'}
   },
   otherwise:'That gives White something. Watch the reply, then look for calm development.',
   hints:['Before you chase anything, ask: does White have a check?',
    {square:'f8',text:'Your bishop on [f8] has a new square. It also clears the way to castle.'},
    {arrow:['f8','g7'],text:'Bishop to [g7].'}]}
 ],
 check:{question:'What does Black get from the trade on d4?',
  answers:['An extra pawn','A centre pawn for a side pawn','A lead in development'],correct:1,
  why:'You keep both centre pawns and White has only one. Your rook can use the c-file later too.'}
},
{
 name:'Caro-Kann Defence',side:'Black',level:'Beginner',
 idea:'Build a solid centre, and get your light-squared bishop out before the door shuts.',
 steps:[
  ['e4','White takes space in the centre.'],
  ['c6','Prepares ...d5, so a pawn can take back if White captures.'],
  ['d4','White takes more of the centre.'],
  ['d5','Challenges the pawn on [e4].'],
  ['Nc3','White protects [e4].'],
  ['dxe4','Trades pawns, so White’s big centre is gone.'],
  ['Nxe4','White takes back.'],
  ['Bf5','Bishop out, hitting the knight. Later ...e6 won’t shut it in.']
 ],
 nudges:{
  1:'You want to push your d-pawn next turn. Give it some support first.',
  3:'You prepared something last move. Now do it.',
  5:'White’s centre pawn can be traded off. Go ahead.',
  7:'Bring out the bishop that often gets shut in. Can it bother something?'
 },
 stages:[
  {type:'watch',path:'',fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',seat:'b',moves:['e4'],
   say:'You’re Black. White takes the centre, and you’d like to hit back at [e4].'},
  {type:'show',path:'e4',fen:'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',seat:'b',line:['d5','exd5','Qxd5','Nc3'],
   say:'Push ...d5 at once and only your queen can take back. Then it gets chased. Playable, but awkward.'},
  {type:'decide',path:'e4 c6 d4',lead:2,fen:'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2',seat:'b',
   prompt:'So you play ...c6 first, and White takes more space. What now?',
   best:'d5',
   accept:{d5:'Now if White takes, your c-pawn takes back. Your queen stays at home.'},
   works:{
    ...same('d6 g6',{title:'Playable',text:'A slower setup that some people like. But you prepared a push last move. Use it.'}),
    e6:{title:'Solid, but',text:'Solid, but it shuts in your [c8] bishop. You prepared a different push last move.',arrow:['c8','e6']},
    Nf6:{title:'Playable, but',text:'It attacks [e4], but White pushes past and your knight has to move again.',show:['e5']},
    ...same('a5 a6 h6 Qc7',{title:'Playable, but slow',text:'You can get away with it, but White keeps both centre pawns. Challenge one.'})
   },
   refute:{
    e5:{line:['dxe5','Qa5+','Nc3','Qxe5','Nf3'],text:'You can win the pawn back, but only with your queen. White develops by chasing it.'},
    f5:{line:['exf5'],text:'That’s a pawn for nothing, and the diagonal to your king is open.'}
   },
   otherwise:'White keeps a big, easy centre. Here’s the best reply.',
   hints:['Why did you play ...c6? Which square does that pawn guard?',
    {square:'d7',text:'It guards [d5]. So the pawn on [d7] can go there safely.'},
    {arrow:['d7','d5'],text:'Pawn to [d5].'}]},
  {type:'watch',path:'e4 c6 d4',fen:'rnbqkbnr/pp1ppppp/2p5/8/3PP3/8/PPP2PPP/RNBQKBNR b KQkq - 0 2',seat:'b',moves:['d5','Nc3','dxe4','Nxe4'],
   say:'You challenge [e4], White guards it, and you trade. Now White’s knight sits in the middle.'},
  {type:'decide',path:'e4 c6 d4 d5 Nc3 dxe4 Nxe4',fen:'rnbqkbnr/pp2pppp/2p5/8/3PN3/8/PPP2PPP/R1BQKBNR b KQkq - 0 4',seat:'b',
   prompt:'Bring out a piece, and bother that knight on [e4] while you do it.',
   best:'Bf5',
   accept:{
    Bf5:'The bishop is out and it hits the knight. Later ...e6 can’t shut it in.',
    Nf6:'Also a real main line. A swap on [f6] will change your pawns. The course uses the bishop.'
   },
   works:{
    Nd7:{title:'Very sound',text:'Champions play this. It prepares ...Nf6. But it doesn’t bother the knight yet.'},
    e6:{title:'Solid, but',text:'Solid, but your [c8] bishop is now shut in. Can it come out before ...e6?',arrow:['c8','e6']},
    Qd5:{title:'It attacks, but',text:'It hits the knight, but White guards by moving it, and now your queen is attacked.',show:['Nc3']},
    ...same('g6 h6 a5 a6 Qc7',{title:'Playable',text:'You can get away with it. But no new piece is bothering the knight on [e4].'})
   },
   refute:{
    e5:{line:['dxe5','Qxd1+','Kxd1'],text:'The queens come off and you’re simply a pawn down.'},
    f5:{line:['Ng5'],text:'It pushes the knight to a better square. Now [e6] is a hole no pawn of yours can cover.'},
    Bg4:{line:['Qxg4'],text:'White’s queen can see [g4]. That’s a bishop for nothing.'}
   },
   otherwise:'White’s knight stays strong in the middle. Here’s the best reply.',
   hints:['One of your pieces has just been given a clear diagonal. Which one?',
    {square:'c8',text:'The bishop on [c8]. Where could it touch [e4]?'},
    {arrow:['c8','f5'],text:'Bishop to [f5].'}]},
  {type:'spot',path:'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4',lead:4,fen:'rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - 0 6',seat:'b',from:'h4',answer:'h5',
   prompt:'White chased your bishop, then pushed the h-pawn. Tap the square it needs to attack your bishop.',
   wrong:'Not there. Pawns attack diagonally. From where would the h-pawn touch [g6]?',
   right:'Yes, [h5]. And look around [g6]: your bishop has no safe square to run to.'},
  {type:'decide',path:'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4',fen:'rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq - 0 6',seat:'b',
   prompt:'That pawn is coming. How do you look after your bishop?',
   best:'h6',
   accept:{h6:'You made a hiding place. If the pawn comes, your bishop drops back to [h7].'},
   works:{
    h5:{title:'It stops the pawn, but',text:'It blocks the pawn. But you can’t play ...h6 now, so White’s pieces can settle on [g5].'}
   },
   refute:{
    e6:{line:['h5','Bf5','Nxf5','exf5'],text:'The bishop had no safe square. You take back, but your pawns are doubled and your best bishop is gone.'},
    Nd7:{line:['h5','Bf5','Nxf5'],text:'Your bishop is caught: every square it can reach is covered. At best you swap it and fall behind.'},
    Nf6:{line:['h5','Nxh5','Nxh5','Bxh5','Qxh5'],text:'You can take the pawn, but White has more pieces on [h5]. You end up a piece down.'}
   },
   otherwise:'That doesn’t solve it. Here’s White’s best reply.',
   hints:['Your bishop needs somewhere to go when the pawn arrives. Can you make a square?',
    {square:'h7',text:'If [h7] were empty, the bishop could hide there. That means moving this pawn.'},
    {arrow:['h7','h6'],text:'Pawn to [h6].'}]},
  {type:'transfer',path:'e4 c6 d4 d5 e5',fen:'rnbqkbnr/pp2pppp/2p5/3pP3/3P4/8/PPP2PPP/RNBQKBNR b KQkq - 0 3',seat:'b',
   prompt:'New position. White pushed past instead of guarding. You’d like ...e6 soon. What do you play?',
   best:'Bf5',
   accept:{
    Bf5:'Bishop out first, then ...e6. You remembered what that move does to your bishop.',
    c5:'Strong: you hit [d4] straight away. Just remember your [c8] bishop before you play ...e6.'
   },
   works:{
    e6:{title:'Sound, but',text:'Playable, but your [c8] bishop is now shut in. What could come before ...e6?',arrow:['c8','e6']},
    ...same('a6 a5 g6 Qc7',{title:'Playable, but slow',text:'You can get away with it. But when ...e6 comes, one of your pieces gets shut in. Which?'}),
    Bd7:{title:'Not far enough',text:'It moved, but [d7] is still behind the pawn you want on [e6]. Go past it.'},
    Be6:{title:'It’s out, but',text:'The bishop is out, but it’s standing on the square your e-pawn wants.'}
   },
   refute:{
    Bg4:{line:['Qxg4'],text:'Right piece, wrong square. White’s queen can see [g4] and takes it for free.'},
    Nf6:{line:['exf6','exf6'],text:'White’s pawn on [e5] covers [f6]. That’s a knight for a pawn.'}
   },
   otherwise:'That doesn’t help the piece ...e6 will shut in. Here’s White’s best reply.',
   hints:['Which of your pieces would a pawn on [e6] get in the way of?',
    {square:'c8',text:'The bishop on [c8]. Find it a safe square past [e6].'},
    {arrow:['c8','f5'],text:'Bishop to [f5].'}]}
 ],
 check:{question:'Your bishop is on g6 and White plays h4. What is the danger?',
  answers:['h5, and the bishop has nowhere safe to go','A check on your king next move','White wins the pawn on c6'],correct:0,
  why:'A pawn on [h5] hits [g6]. Playing ...h6 first gives your bishop a hiding place on [h7].'}
},
{
 name:'King’s Indian Defence',side:'Black',level:'Intermediate',
 idea:'Let White build a big centre, get your king safe, then knock the centre down.',
 steps:[
  ['d4','White takes space in the centre.'],
  ['Nf6','Brings a knight out and stops White playing e4 for now.'],
  ['c4','White takes more space.'],
  ['g6','Makes room for your bishop on [g7].'],
  ['Nc3','White gets ready to play e4.'],
  ['Bg7','Your bishop sits on the longest diagonal and helps you castle.'],
  ['e4','White has a huge centre. You’ll attack it soon.'],
  ['d6','Stops the e-pawn from chasing your knight.'],
  ['Nf3','White brings another piece out.'],
  ['O-O','King safe first. Next you can hit the centre with ...e5.']
 ],
 nudges:{
  1:'Bring out a piece that watches the [e4] square.',
  3:'One of your bishops wants the long diagonal. Make room for it.',
  5:'You made a space last move. Fill it.',
  7:'White’s e-pawn wants to chase your knight. Take its next square away.',
  9:'Before you open the centre, look after your most important piece.'
 },
 stages:[
  {type:'watch',path:'',fen:'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',seat:'b',moves:['d4','Nf6','c4','g6','Nc3','Bg7','e4'],
   say:'You’re Black. You let White build a big centre on purpose. You’ll attack it later.'},
  {type:'spot',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4',fen:'rnbqk2r/ppppppbp/5np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR b KQkq - 0 4',seat:'b',from:'e4',answer:'e5',
   prompt:'White’s e-pawn isn’t finished. Tap the square it needs to attack your knight.',
   wrong:'Not there. Pawns attack diagonally. From where would the e-pawn touch [f6]?',
   right:'Yes, [e5]. One step, and your knight has to run.'},
  {type:'show',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4',fen:'rnbqk2r/ppppppbp/5np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR b KQkq - 0 4',seat:'b',line:['c6','e5','Ng8'],
   say:'Make a quiet move and the pawn steps up. Your knight goes home, and White keeps the space.'},
  {type:'decide',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4',fen:'rnbqk2r/ppppppbp/5np1/8/2PPP3/2N5/PP3PPP/R1BQKBNR b KQkq - 0 4',seat:'b',
   prompt:'What can you do about that pawn push?',
   best:'d6',
   accept:{d6:'Now if the pawn steps to [e5], you can take it. Your knight can relax.'},
   works:{
    'O-O':{title:'Very sound',text:'Strong players castle here too, and drop back if the pawn comes. Today, stop it first.',show:['e5','Ne8']},
    c5:{title:'A real idea',text:'You hit [d4] instead, and that’s playable. But first, let’s make [e5] safe.',arrow:['c5','d4']},
    ...same('h6 a5',{title:'Playable, but',text:'You can survive it, but the pawn still gets to [e5]. Which pawn could guard that square?'})
   },
   refute:{
    Nxe4:{line:['Nxe4'],text:'White’s knight on [c3] guards [e4]. You lose a knight for a pawn.'},
    e5:{line:['dxe5','Ng8'],text:'White’s d-pawn takes it. You’re a pawn down and your knight is chased anyway.'},
    d5:{line:['e5'],text:'The pawn walks past and hits your knight. That’s the push you wanted to stop.'}
   },
   otherwise:'White’s centre stays in charge. A pawn that guards [e5] would help. Here’s the best reply.',
   hints:['Which of your pawns could guard [e5] with a small step?',
    {square:'d7',text:'The pawn on [d7]. Pawns guard diagonally.'},
    {arrow:['d7','d6'],text:'Pawn to [d6].'}]},
  {type:'decide',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3',lead:2,fen:'rnbqk2r/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP3PPP/R1BQKB1R b KQkq - 1 5',seat:'b',
   prompt:'You’ll want to hit that centre with ...e5 soon. Is now the time, or does something come first?',
   best:'O-O',
   accept:{'O-O':'King safe, rook closer to the middle. Now you can open the centre without fear.'},
   works:{
    ...same('Na6 Nbd7 Nc6 Bd7',{title:'Sound development',text:'A sensible move. But your king is still in the middle, and you’re about to open it.'}),
    Bg4:{title:'Playable',text:'It bothers the knight on [f3], which is fine. But your king is still in the middle.'},
    c5:{title:'Playable, but',text:'You can hit the centre this way. But it’s safer once your king has left the middle.'},
    ...same('a5 c6 b6 a6 e6 h6 Qd7',{title:'Playable, but',text:'Safe enough for now. But one move would make your king much safer.'})
   },
   refute:{
    e5:{line:['dxe5','dxe5','Qxd8+','Kxd8','Nxe5'],text:'Too soon. You’re a pawn down, you can’t castle, and that knight eyes a fork on [f7].'},
    Nxe4:{line:['Nxe4'],text:'White’s knight on [c3] guards [e4]. You lose a knight for a pawn.'}
   },
   otherwise:'Your king is still in the middle. Here’s White’s best reply.',
   hints:['What’s your most important piece, and where is it standing?',
    {square:'e8',text:'Your king on [e8]. The path to [g8] is clear.'},
    {arrow:['e8','g8'],text:'Castle: king to [g8].'}]},
  {type:'decide',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2',lead:2,fen:'rnbq1rk1/ppp1ppbp/3p1np1/8/2PPP3/2N2N2/PP2BPPP/R1BQK2R b KQ - 3 6',seat:'b',
   prompt:'Your king is safe. White’s centre looks big. Which pawn push hits back at it?',
   best:'e5',
   accept:{
    e5:'This is what you were waiting for. It hits [d4], and your [d6] pawn backs it up.',
    c5:'It hits [d4] from the side. Also a real plan. The most common push is ...e5.'
   },
   works:{
    ...same('Na6 Nbd7 Nc6 Bg4 Bd7 Re8 Qe8',{title:'Sound, but',text:'A sensible move. But White’s centre is still untouched. Find the push that hits it.'}),
    ...same('a5 c6 a6 b6 h6 e6',{title:'Playable, but',text:'It’s a pawn move, but it doesn’t touch White’s centre. Which push attacks [d4]?'}),
    ...same('Nh5 Kh8 Qd7',{title:'Playable, but',text:'You can get away with it, but the centre is still all White’s. Hit it with a pawn.'})
   },
   refute:{
    d5:{line:['cxd5','Nxd5','exd5'],text:'White has two pawns covering [d5]. You lose a pawn, or a knight if you take back.'},
    Nxe4:{line:['Nxe4'],text:'White’s knight on [c3] guards [e4]. You lose a knight for a pawn.'}
   },
   otherwise:'White’s big centre is still standing. Here’s the best reply.',
   hints:['Which white pawn could you attack with one of your own?',
    {square:'d4',text:'The pawn on [d4]. Your e-pawn or c-pawn can hit it.'},
    {arrow:['e7','e5'],text:'Pawn to [e5]. Your [d6] pawn protects it.'}]},
  {type:'spot',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5',lead:1,fen:'rnbq1rk1/ppp2pbp/3p1np1/4p3/2PPP3/2N2N2/PP2BPPP/R1BQK2R w KQ - 0 7',seat:'b',from:'g7',answer:'f6',
   prompt:'One more thing. Your [g7] bishop is aimed at the centre. Tap the first piece in its way.',
   wrong:'Not that one. Start at [g7] and go one square at a time towards the middle.',
   right:'Yes, your own knight on [f6]. When it moves, the bishop wakes up. Remember that.'},
  {type:'transfer',path:'d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 dxe5 dxe5 Qxd8 Rxd8 Nxe5',lead:5,fen:'rnbr2k1/ppp2pbp/5np1/4N3/2P1P3/2N5/PP2BPPP/R1B1K2R b KQ - 0 9',seat:'b',
   prompt:'New position. White swapped queens, then took your pawn. What do you play?',
   best:'Nxe4',
   accept:{
    Nxe4:'The knight takes and wakes your bishop. If White takes back, [e5] is yours. Pawns level.',
    Re8:'You lined up on [e5], and ...Nxe4 comes next. You’ll get your pawn back.'
   },
   works:{},
   refute:{
    Ng4:{line:['Nxg4'],text:'Right idea, the bishop is open. But the knight on [e5] can take on [g4].'}
   },
   otherwise:'White stays a pawn up. Look for a move that wakes your [g7] bishop and takes something.',
   hints:['Which of your pieces is aimed at [e5], but blocked?',
    {square:'f6',text:'Your [f6] knight is in the bishop’s way. Can it leave and take something?'},
    {arrow:['f6','e4'],text:'Knight takes on [e4]. Now the bishop hits [e5].'}]}
 ],
 check:{question:'White has a big pawn centre. What is your plan?',
  answers:['Copy it with your own pawns at once','Swap pieces until it goes away','Castle, then hit it with a pawn push'],correct:2,
  why:'Safe king first. Then ...e5 (or ...c5) attacks [d4], and your [g7] bishop joins in.'}
}
];

const MAX=110;
const isSquare=s=>typeof s==='string'&&/^[a-h][1-8]$/.test(s);

// Returns a list of problems, empty when the data is sound. Pass the chess.js Chess class.
export function validateLessons(Chess){
 const out=[],names=new Set();
 for(const l of LESSONS){
  const bad=(where,why)=>out.push(`${l.name} · ${where}: ${why}`);
  const text=(where,s,max=MAX)=>{
   if(typeof s!=='string'||!s.trim())return bad(where,'missing text');
   if(s.length>max)bad(where,`${s.length} characters: ${s}`);
   if(/[—–]/.test(s))bad(where,'long dash in coach text');
   for(const m of s.matchAll(/\[([^\]]*)\]/g))if(!isSquare(m[1]))bad(where,`[${m[1]}] is not a square`);
  };
  const play=(where,game,moves)=>{for(const san of moves){
   let v;try{v=game.move(san)}catch{v=null}
   if(!v){bad(where,`${san} is illegal in ${game.fen()}`);return false}
   if(v.san!==san)bad(where,`write ${v.san}, not ${san}`)}
   return true};
  const arrow=(where,a)=>{if(!Array.isArray(a)||a.length!==2||!a.every(isSquare))bad(where,'arrow must be [from,to]')};

  if(names.has(l.name))bad('name','duplicate');names.add(l.name);
  if(!['White','Black'].includes(l.side))bad('side',l.side);
  text('idea',l.idea);
  play('steps',new Chess(),l.steps.map(s=>s[0]));
  l.steps.forEach(([san,t],i)=>{text(`step ${i+1} ${san}`,t);
   const mine=(i%2===0)===(l.side==='White');
   if(mine)text(`nudge ${i}`,l.nudges[i]);else if(l.nudges[i])bad(`nudge ${i}`,'not the learner’s move');
   if(mine&&l.nudges[i]?.includes(san))bad(`nudge ${i}`,'gives the move away')});
  for(const i of Object.keys(l.nudges))if(!l.steps[i])bad(`nudge ${i}`,'no such move');

  const count=t=>l.stages.filter(s=>s.type===t).length;
  if(l.stages.length<5||l.stages.length>9)bad('stages',`${l.stages.length} stages`);
  if(count('decide')<2||count('decide')>4)bad('stages',`${count('decide')} decide stages`);
  if(count('transfer')!==1||l.stages.at(-1).type!=='transfer')bad('stages','must end with one transfer');
  if((JSON.stringify(l.stages).match(/Swap seats/g)||[]).length>1)bad('stages','swaps seats more than once');

  l.stages.forEach((s,i)=>{
   const at=`stage ${i+1} ${s.type}`,path=s.path?s.path.split(' '):[];
   const start=new Chess();if(!play(at+' path',start,path))return;
   if(start.fen()!==s.fen)return bad(at,`fen should be ${start.fen()}`);
   if(!['w','b'].includes(s.seat))bad(at,'seat');
   if(s.lead!==undefined&&!(Number.isInteger(s.lead)&&s.lead>0&&s.lead<=path.length))bad(at,'lead');
   if(s.arrow)arrow(at,s.arrow);
   if(s.type==='watch'){text(at,s.say);play(at,new Chess(s.fen),s.moves);return}
   if(s.type==='show'){text(at,s.say);play(at,new Chess(s.fen),s.line);return}
   if(s.type==='spot'){for(const k of ['prompt','wrong','right'])text(`${at} ${k}`,s[k]);
    if(!isSquare(s.from)||!isSquare(s.answer))bad(at,'from and answer must be squares');
    if(!start.get(s.from))bad(at,`nothing on ${s.from}`);return}
   if(s.type!=='decide'&&s.type!=='transfer')return bad(at,'unknown type');
   if(start.turn()!==s.seat)bad(at,'it is not this seat’s turn');
   text(at+' prompt',s.prompt);text(at+' otherwise',s.otherwise);
   if(!s.accept[s.best])bad(at,'best needs its text in accept');
   const seen=new Set();
   for(const group of ['accept','works','refute'])for(const [san,v] of Object.entries(s[group])){
    const where=`${at} ${group} ${san}`,g=new Chess(s.fen);
    if(seen.has(san))bad(where,'listed twice');seen.add(san);
    if(!play(where,g,[san]))continue;
    if(group==='accept'){text(where,v);continue}
    text(where,v.text);
    if(group==='refute'){if(!v.line?.length)bad(where,'needs a line');else play(where,g,v.line);continue}
    text(where+' title',v.title,28);
    if(v.show)play(where,g,v.show);
    if(v.after)text(where+' after',v.after);
    if(v.arrow)arrow(where,v.arrow);
   }
   if(s.hints?.length!==3)bad(at,'needs three hints');
   else{const [q,sq,ar]=s.hints;text(at+' hint 1',q);text(at+' hint 2',sq.text);text(at+' hint 3',ar.text);
    if(!isSquare(sq.square))bad(at+' hint 2','square');arrow(at+' hint 3',ar.arrow);
    if(!start.moves({verbose:true}).some(m=>m.san===s.best&&m.from===ar.arrow[0]&&m.to===ar.arrow[1]))bad(at+' hint 3','arrow is not the best move')}
  });
  const c=l.check;text('check question',c.question);text('check why',c.why);
  if(!(c.answers?.length>=3&&c.correct>=0&&c.correct<c.answers.length))bad('check','answers');
 }
 return out;
}
