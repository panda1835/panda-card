export const HAND_SIZE = 6;
export const MAX_PLAYERS = 12;
export const MIN_PLAYERS = 2;
export const ROOM_CODE = /^[A-HJ-NP-Z2-9]{6}$/;

export type Settings = { level: number; minutes: number };
export type Phase = "lobby" | "playing" | "final" | "finished";
export type Card = {
  id: number;
  word: string;
  pinyin: string;
  meaning: string | null;
  meaningLanguage: "vi" | "en";
  types: string[];
  usage?: string;
};
export type Player = { id: string; name: string; cardCount: number; host: boolean };
export type Session = { code: string; token: string };
export type Decision = { kind: "sentence" | "placement" | "draw" | "bust"; playerId: string };
export type ScoredSentence = { words: string[]; points: number };
export type RoomView = {
  code: string;
  revision: number;
  serverTime: number;
  phase: Phase;
  settings: Settings;
  playerId: string;
  host: boolean;
  turnId: string | null;
  endsAt: number | null;
  score: number;
  completed: number;
  players: Player[];
  line: Card[];
  hand: Card[];
  rescue: Card | null;
  rescueInProgress: boolean;
  lastMove: { cardId: number; playerId: string } | null;
  decision: Decision | null;
  reviewHand: Card[];
  history: ScoredSentence[];
  notice: string;
};
export type Move =
  | { type: "start" | "rematch" | "draw" | "bust" | "submit" | "dispute" | "finish" }
  | { type: "insert"; cardId: number; slot: number }
  | { type: "rule"; allow: boolean };

export function levelLabel(level: number) {
  return level >= 7 ? `HSK ${level} · nhóm 7–9` : `HSK ${level}`;
}

export function countSentenceCharacters(words: readonly string[]) {
  return words.join("").match(/\p{Script=Han}/gu)?.length ?? 0;
}
