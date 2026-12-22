"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

/* -------------------------------------------------------------------------- */
/* 1. Memory Match (4x4)                                                      */
/* -------------------------------------------------------------------------- */
const SYMBOLS = ["∑", "π", "Δ", "λ", "Ω", "∫", "√", "∞"];

function createShuffledDeck() {
  const pairs = [...SYMBOLS, ...SYMBOLS].map((symbol, id) => ({ id, symbol }));
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs;
}

export function MemoryMatchGame() {
  const [deck, setDeck] = useState(() => createShuffledDeck());
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);

  function handleFlip(index: number) {
    if (
      flipped.length === 2 ||
      flipped.includes(index) ||
      matched.includes(index)
    ) {
      return;
    }
    const next = [...flipped, index];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next;
      if (deck[a].symbol === deck[b].symbol) {
        setMatched((prev) => [...prev, a, b]);
        setFlipped([]);
      } else {
        setTimeout(() => setFlipped([]), 650);
      }
    }
  }

  function reset() {
    setDeck(createShuffledDeck());
    setFlipped([]);
    setMatched([]);
    setMoves(0);
  }

  const done = matched.length === deck.length;

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Moves: {moves}</span>
        <span>
          Matched: {matched.length / 2} / {SYMBOLS.length}
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2.5">
        {deck.map((card, idx) => {
          const isOpen = flipped.includes(idx) || matched.includes(idx);
          return (
            <button
              key={card.id}
              type="button"
              aria-label={`Card ${idx + 1}`}
              onClick={() => handleFlip(idx)}
              className={cn(
                "aspect-square rounded-2xl border text-2xl font-serif font-bold transition-colors flex items-center justify-center cursor-pointer",
                matched.includes(idx)
                  ? "border-success bg-success-soft text-success"
                  : isOpen
                  ? "border-teal bg-teal-soft text-teal"
                  : "border-border bg-paper-warm hover:bg-surface text-transparent"
              )}
            >
              {isOpen ? card.symbol : "?"}
            </button>
          );
        })}
      </div>

      {done && (
        <div className="rounded-xl bg-success-soft border border-success/30 p-3.5 text-center space-y-2">
          <p className="text-sm font-semibold text-ink">
            All pairs matched in {moves} moves!
          </p>
          <Button size="sm" variant="secondary" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Shuffle another round
          </Button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Word Scramble                                                           */
/* -------------------------------------------------------------------------- */
const SCRAMBLE_BANK = [
  { word: "OSMOSIS", clue: "Movement of water across a semipermeable membrane" },
  { word: "ALGORITHM", clue: "Finite step-by-step procedure for solving a problem" },
  { word: "TANGENT", clue: "Line touching a curve at a single local point" },
  { word: "CATALYST", clue: "Speeds up a chemical reaction without being consumed" },
  { word: "RECURSION", clue: "A function solving a problem by calling itself on smaller inputs" },
  { word: "ISOTOPE", clue: "Atoms with same proton count but different neutron count" },
  { word: "THEOREM", clue: "Mathematical statement proved from axioms" },
  { word: "ENTROPY", clue: "Measure of disorder or uncertainty in a system" },
];

function scrambleWord(word: string): string {
  const chars = word.split("");
  for (let i = chars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  const joined = chars.join("");
  return joined === word ? chars.reverse().join("") : joined;
}

export function WordScrambleGame() {
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState("");
  const [solvedCount, setSolvedCount] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const item = SCRAMBLE_BANK[idx];
  const [scrambled, setScrambled] = useState(() => scrambleWord(item.word));

  useEffect(() => {
    setScrambled(scrambleWord(SCRAMBLE_BANK[idx].word));
    setGuess("");
    setFeedback(null);
  }, [idx]);

  function handleCheck(e: React.FormEvent) {
    e.preventDefault();
    if (guess.trim().toUpperCase() === item.word) {
      setSolvedCount((c) => c + 1);
      setFeedback("Correct!");
    } else {
      setFeedback("Not quite — try rearranging the letters again.");
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-5 text-center">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Word {idx + 1} of {SCRAMBLE_BANK.length}
        </span>
        <span>Solved: {solvedCount}</span>
      </div>

      <div className="rounded-2xl border border-border bg-paper-warm p-6 space-y-2">
        <div className="font-mono text-2xl sm:text-3xl font-bold tracking-[0.25em] text-teal">
          {scrambled}
        </div>
        <p className="text-xs text-muted">Clue: {item.clue}</p>
      </div>

      <form onSubmit={handleCheck} className="flex gap-2">
        <Input
          placeholder="Type unscrambled word…"
          value={guess}
          onChange={(e) => setGuess(e.target.value)}
          className="uppercase font-mono"
        />
        <Button type="submit">Check</Button>
      </form>

      {feedback && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-ink">{feedback}</p>
          {feedback === "Correct!" && idx < SCRAMBLE_BANK.length - 1 && (
            <Button size="sm" onClick={() => setIdx((i) => i + 1)}>
              Next word
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Pattern Recall (Simon-style, ends on miss or round 10)                  */
/* -------------------------------------------------------------------------- */
const PADS = [
  { id: 0, label: "Teal", base: "bg-[#0E6E6E]/25", lit: "bg-[#0E6E6E] text-white" },
  { id: 1, label: "Saffron", base: "bg-[#F2A541]/25", lit: "bg-[#F2A541] text-[#1B1F3B]" },
  { id: 2, label: "Indigo", base: "bg-[#4C5FD5]/25", lit: "bg-[#4C5FD5] text-white" },
  { id: 3, label: "Emerald", base: "bg-[#3BA55C]/25", lit: "bg-[#3BA55C] text-white" },
];

export function PatternRecallGame() {
  const [sequence, setSequence] = useState<number[]>([]);
  const [userStep, setUserStep] = useState(0);
  const [litPad, setLitPad] = useState<number | null>(null);
  const [playingSeq, setPlayingSeq] = useState(false);
  const [status, setStatus] = useState<"idle" | "watching" | "input" | "over" | "won">(
    "idle"
  );

  function playSequence(seq: number[]) {
    setPlayingSeq(true);
    setStatus("watching");
    seq.forEach((pad, i) => {
      setTimeout(() => setLitPad(pad), i * 550 + 200);
      setTimeout(() => setLitPad(null), i * 550 + 520);
    });
    setTimeout(() => {
      setPlayingSeq(false);
      setStatus("input");
      setUserStep(0);
    }, seq.length * 550 + 300);
  }

  function startNew() {
    const first = [Math.floor(Math.random() * 4)];
    setSequence(first);
    playSequence(first);
  }

  function handlePadClick(padId: number) {
    if (playingSeq || status !== "input") return;
    setLitPad(padId);
    setTimeout(() => setLitPad(null), 180);

    if (padId !== sequence[userStep]) {
      setStatus("over");
      return;
    }

    if (userStep + 1 === sequence.length) {
      if (sequence.length >= 10) {
        setStatus("won");
        return;
      }
      const nextSeq = [...sequence, Math.floor(Math.random() * 4)];
      setSequence(nextSeq);
      setTimeout(() => playSequence(nextSeq), 450);
    } else {
      setUserStep((s) => s + 1);
    }
  }

  return (
    <div className="max-w-sm mx-auto space-y-5 text-center">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Sequence length: {sequence.length} / 10</span>
        <Badge variant="teal">
          {status === "idle" && "Ready"}
          {status === "watching" && "Watch pattern…"}
          {status === "input" && "Your turn"}
          {status === "over" && "Round ended"}
          {status === "won" && "Completed 10!"}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {PADS.map((p) => (
          <button
            key={p.id}
            type="button"
            disabled={status !== "input"}
            onClick={() => handlePadClick(p.id)}
            className={cn(
              "h-28 rounded-2xl border border-border font-semibold text-sm transition-all cursor-pointer",
              litPad === p.id ? p.lit : p.base
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      {(status === "idle" || status === "over" || status === "won") && (
        <div className="space-y-2">
          {status === "over" && (
            <p className="text-xs text-muted">
              Nice focus! You recalled {Math.max(0, sequence.length - 1)} steps.
            </p>
          )}
          <Button size="sm" onClick={startNew}>
            {status === "idle" ? "Start pattern" : "Try another round"}
          </Button>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Lights Out (5x5 solvable logic grid)                                    */
/* -------------------------------------------------------------------------- */
function toggleCellAndNeighbours(board: boolean[], index: number): boolean[] {
  const next = [...board];
  const r = Math.floor(index / 5);
  const c = index % 5;
  const coords = [
    [r, c],
    [r - 1, c],
    [r + 1, c],
    [r, c - 1],
    [r, c + 1],
  ];
  for (const [nr, nc] of coords) {
    if (nr >= 0 && nr < 5 && nc >= 0 && nc < 5) {
      const idx = nr * 5 + nc;
      next[idx] = !next[idx];
    }
  }
  return next;
}

function createSolvableLightsBoard(): boolean[] {
  let board = Array<boolean>(25).fill(false);
  for (let i = 0; i < 7; i++) {
    board = toggleCellAndNeighbours(board, Math.floor(Math.random() * 25));
  }
  if (board.every((v) => !v)) {
    board = toggleCellAndNeighbours(board, 12);
  }
  return board;
}

export function LightsOutGame() {
  const [board, setBoard] = useState(() => createSolvableLightsBoard());
  const [moves, setMoves] = useState(0);

  const solved = board.every((lit) => !lit);

  function handleToggle(idx: number) {
    if (solved) return;
    setBoard((b) => toggleCellAndNeighbours(b, idx));
    setMoves((m) => m + 1);
  }

  return (
    <div className="max-w-sm mx-auto space-y-4 text-center">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>Turn every lit tile off</span>
        <span>Moves: {moves}</span>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {board.map((lit, idx) => (
          <button
            key={idx}
            type="button"
            aria-label={`Tile ${idx + 1} ${lit ? "on" : "off"}`}
            onClick={() => handleToggle(idx)}
            className={cn(
              "aspect-square rounded-xl border transition-colors cursor-pointer",
              lit
                ? "border-saffron bg-saffron shadow-sm"
                : "border-border bg-ink/10 hover:bg-ink/15"
            )}
          />
        ))}
      </div>

      {solved ? (
        <div className="rounded-xl bg-success-soft p-3 space-y-2">
          <p className="text-sm font-semibold text-ink flex items-center justify-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-success" />
            Solved in {moves} moves!
          </p>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setBoard(createSolvableLightsBoard());
              setMoves(0);
            }}
          >
            New puzzle
          </Button>
        </div>
      ) : (
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            setBoard(createSolvableLightsBoard());
            setMoves(0);
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          New board
        </Button>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. Brain Teasers (Fixed curated set of 30 riddles)                         */
/* -------------------------------------------------------------------------- */
const BRAIN_TEASERS = [
  { q: "I have cities, but no houses; mountains, but no trees; and water, but no fish. What am I?", a: "A map." },
  { q: "A bat and a ball cost ₹110 in total. The bat costs ₹100 more than the ball. How much does the ball cost?", a: "₹5 (the bat costs ₹105, which is ₹100 more than ₹5)." },
  { q: "If 5 machines take 5 minutes to make 5 widgets, how long would 100 machines take to make 100 widgets?", a: "5 minutes (each machine makes 1 widget in 5 minutes)." },
  { q: "In a lake, a patch of lily pads doubles in size every day. If it takes 48 days to cover the entire lake, how long does it take to cover half the lake?", a: "47 days." },
  { q: "You have a 3-litre jug and a 5-litre jug, with unlimited water. How do you measure exactly 4 litres?", a: "Fill the 5L, pour into 3L (leaving 2L in 5L). Empty 3L, pour the 2L into 3L. Fill 5L again and top up the 3L jug (1L fits), leaving 4L in the 5L jug." },
  { q: "What number comes next in the sequence: 1, 1, 2, 3, 5, 8, 13, …?", a: "21 (the Fibonacci sequence)." },
  { q: "Three switches outside a closed room control three bulbs inside. You may enter the room only once. How do you tell which switch controls which bulb?", a: "Turn Switch 1 ON for a few minutes, then turn it OFF and turn Switch 2 ON. Enter: the lit bulb is Switch 2, the warm dark bulb is Switch 1, and the cold dark bulb is Switch 3." },
  { q: "If you overtake the person in 2nd place during a race, what position are you in now?", a: "2nd place." },
  { q: "A farmer has 17 sheep; all but 9 run away. How many sheep remain?", a: "9 sheep." },
  { q: "How many times can you subtract 5 from 25?", a: "Once—after that, you are subtracting 5 from 20!" },
  { q: "What weighs more: a kilogram of iron or a kilogram of cotton?", a: "Neither—both weigh 1 kilogram." },
  { q: "Two fathers and two sons go for tea, yet only three cups of tea are ordered and everyone gets a full cup. How?", a: "They are grandfather, father, and son (three people)." },
  { q: "Which positive integer equals its own square and its own cube?", a: "1." },
  { q: "What is the only even prime number?", a: "2." },
  { q: "You flip two fair coins. Given that at least one landed Heads, what is the probability both landed Heads?", a: "1/3 (the equally likely outcomes with at least one H are HH, HT, TH)." },
  { q: "A clock strikes 6 in 5 seconds. How long does it take to strike 12?", a: "11 seconds (6 strikes have 5 intervals of 1s; 12 strikes have 11 intervals)." },
  { q: "What gets wetter the more it dries?", a: "A towel." },
  { q: "The more of me there is, the less you see. What am I?", a: "Darkness (or fog)." },
  { q: "I speak without a mouth and hear without ears. I come alive with wind. What am I?", a: "An echo." },
  { q: "What has keys that open no locks, space with no room, and lets you enter without going inside?", a: "A keyboard." },
  { q: "A doctor gives you 3 pills and tells you to take one every half hour. How many minutes pass from the first pill to the last?", a: "60 minutes (0 min, 30 min, 60 min)." },
  { q: "Divide 30 by 1/2 and add 10. What do you get?", a: "70 (30 ÷ 0.5 = 60, plus 10 = 70)." },
  { q: "In a drawer of 10 black socks and 10 white socks in the dark, how many socks must you pull out to guarantee a matching pair?", a: "3 socks (by the Pigeonhole Principle)." },
  { q: "How many edges does a cube have?", a: "12 edges (8 vertices, 6 faces)." },
  { q: "If a triangle has side lengths 5, 12, and 13, what kind of triangle is it?", a: "A right-angled triangle (5² + 12² = 25 + 144 = 169 = 13²)." },
  { q: "What disappears as soon as you say its name?", a: "Silence." },
  { q: "Forward I am heavy, backward I am not. What word am I?", a: "TON (spelled backward is NOT)." },
  { q: "Which month of the year has 28 days?", a: "All 12 months have at least 28 days!" },
  { q: "If 3 cats catch 3 mice in 3 minutes, how many minutes does 1 cat need to catch 1 mouse?", a: "3 minutes." },
  { q: "What 5-letter English word becomes shorter when you add two letters to it?", a: "SHORT (add 'er' to make 'shorter')." },
];

export function BrainTeasersGame() {
  const [idx, setIdx] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const item = BRAIN_TEASERS[idx];

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>
          Riddle {idx + 1} of {BRAIN_TEASERS.length}
        </span>
        <Badge variant="default">Lateral Thinking</Badge>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-6 space-y-4">
        <p className="font-serif text-lg font-semibold text-ink leading-relaxed">
          {item.q}
        </p>

        {revealed ? (
          <div className="rounded-xl bg-teal-soft p-4 text-sm text-ink">
            <strong>Answer:</strong> {item.a}
          </div>
        ) : (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setRevealed(true)}
          >
            <Eye className="h-4 w-4" />
            Reveal answer
          </Button>
        )}
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="secondary"
          size="sm"
          disabled={idx === 0}
          onClick={() => {
            setRevealed(false);
            setIdx((i) => Math.max(0, i - 1));
          }}
        >
          Previous
        </Button>
        <Button
          size="sm"
          disabled={idx === BRAIN_TEASERS.length - 1}
          onClick={() => {
            setRevealed(false);
            setIdx((i) => Math.min(BRAIN_TEASERS.length - 1, i + 1));
          }}
        >
          Next teaser
        </Button>
      </div>
    </div>
  );
}
