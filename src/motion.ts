export type MotionResult = "win" | "lose" | "draw";
export type MotionShell = "enter" | "exit" | "switch";

export type MotionFrame = {
  lands: string[];
  captures: string[];
  result: MotionResult | null;
  shell: MotionShell | null;
  reject: boolean;
};

type Side = "black" | "white";
type Piece = { id: string; row: number; col: number };
type MotionState = {
  board?: Array<Side | null>;
  pieces?: Piece[];
};

export function emptyMotion(): MotionFrame {
  return { lands: [], captures: [], result: null, shell: null, reject: false };
}

function asState(value: unknown): MotionState | null {
  if (!value || typeof value !== "object") return null;
  return value as MotionState;
}

function chessLandingKeys(before: unknown, after: unknown) {
  const earlier = (before as { game?: { board?: Array<{ type: string; side: string } | null> } }).game?.board ?? [];
  const later = (after as { game?: { board?: Array<{ type: string; side: string } | null> } }).game?.board ?? [];
  const keys: string[] = [];
  const count = Math.max(earlier.length, later.length);
  for (let index = 0; index < count; index += 1) {
    const was = earlier[index];
    const now = later[index];
    if (!now) continue;
    if (!was || was.type !== now.type || was.side !== now.side) keys.push(`${Math.floor(index / 8)},${index % 8}`);
  }
  return keys;
}

function newStoneKeys(before: Array<Side | null> | undefined, after: Array<Side | null> | undefined, size: number) {
  const prev = before ?? [];
  const next = after ?? [];
  const keys: string[] = [];
  const count = Math.max(prev.length, next.length);
  for (let index = 0; index < count; index += 1) {
    if (!prev[index] && next[index]) keys.push(`${Math.floor(index / size)},${index % size}`);
  }
  return keys;
}

function vanishedStoneKeys(before: Array<Side | null> | undefined, after: Array<Side | null> | undefined, size: number) {
  const prev = before ?? [];
  const next = after ?? [];
  const keys: string[] = [];
  const count = Math.max(prev.length, next.length);
  for (let index = 0; index < count; index += 1) {
    if (prev[index] && prev[index] !== next[index]) keys.push(`${Math.floor(index / size)},${index % size}`);
  }
  return keys;
}

function chessCaptureKeys(before: unknown, after: unknown) {
  const earlier = (before as { game?: { board?: Array<{ type: string; side: string } | null> } }).game?.board ?? [];
  const later = (after as { game?: { board?: Array<{ type: string; side: string } | null> } }).game?.board ?? [];
  const keys: string[] = [];
  const count = Math.max(earlier.length, later.length);
  for (let index = 0; index < count; index += 1) {
    const was = earlier[index];
    const now = later[index];
    if (!was) continue;
    if (!now || was.type !== now.type || was.side !== now.side) keys.push(`${Math.floor(index / 8)},${index % 8}`);
  }
  return keys;
}

/** Squares that lost a piece: a capture, a flip, or the square a piece just left. */
export function captureKeys(gameId: string, before: unknown, after: unknown) {
  const prev = asState(before);
  const next = asState(after);
  if (!prev || !next) return [];
  if (gameId === "go") return vanishedStoneKeys(prev.board, next.board, 9);
  if (gameId === "reversi") return vanishedStoneKeys(prev.board, next.board, 8);
  if (gameId === "xiangqi" || gameId === "jungle") {
    const later = new Set((next.pieces ?? []).map((piece) => piece.id));
    return (prev.pieces ?? []).filter((piece) => !later.has(piece.id)).map((piece) => `${piece.row},${piece.col}`);
  }
  if (gameId === "chess") return chessCaptureKeys(before, after);
  if (gameId === "jump") {
    const beforePieces = (prev as { pieces?: Record<string, Side> }).pieces ?? {};
    const afterPieces = (next as { pieces?: Record<string, Side> }).pieces ?? {};
    return Object.keys(beforePieces).filter((key) => beforePieces[key] !== afterPieces[key]);
  }
  return [];
}

export function landingKeys(gameId: string, before: unknown, after: unknown) {
  const prev = asState(before);
  const next = asState(after);
  if (!prev || !next) return [];
  if (gameId === "gomoku") return newStoneKeys(prev.board, next.board, 15);
  if (gameId === "go") return newStoneKeys(prev.board, next.board, 9);
  if (gameId === "reversi") return newStoneKeys(prev.board, next.board, 8);
  if (gameId === "xiangqi" || gameId === "jungle") {
    const earlier = new Map((prev.pieces ?? []).map((piece) => [piece.id, `${piece.row},${piece.col}`]));
    const keys: string[] = [];
    for (const piece of next.pieces ?? []) {
      const spot = earlier.get(piece.id);
      if (spot && spot !== `${piece.row},${piece.col}`) keys.push(`${piece.row},${piece.col}`);
    }
    return keys;
  }
  if (gameId === "chess") return chessLandingKeys(before, after);
  if (gameId === "jump") {
    const beforePieces = (prev as { pieces?: Record<string, Side> }).pieces ?? {};
    const afterPieces = (next as { pieces?: Record<string, Side> }).pieces ?? {};
    return Object.keys(afterPieces).filter((key) => beforePieces[key] !== afterPieces[key]);
  }
  return [];
}

export function motionClassName(immersive: boolean, frame: MotionFrame) {
  const parts = [immersive ? "app-shell is-immersive" : "app-shell"];
  if (frame.shell) parts.push(`motion-${frame.shell}`);
  if (frame.result) parts.push(`motion-${frame.result}`);
  if (frame.reject) parts.push("motion-reject");
  if (frame.lands.length > 0) parts.push("motion-land");
  if ((frame.captures ?? []).length > 0) parts.push("motion-capture");
  return parts.join(" ");
}
