import { randomInt, randomUUID } from "node:crypto";
import { card, cardWord, drawCard, makeDeck, refillHand } from "./deck";
import { getRoomStore } from "./room-store";
import { countSentenceCharacters, HAND_SIZE, MAX_PLAYERS, MIN_PLAYERS, ROOM_CODE, type Card, type Decision, type Move, type Phase, type RoomView, type ScoredSentence, type Settings } from "./protocol";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

type Member = { id: string; token: string; name: string; hand: number[] };
type Room = {
  version: 3;
  code: string;
  settings: Settings;
  members: Member[];
  revision: number;
  phase: Phase;
  turn: number;
  endsAt: number | null;
  deck: number[];
  discard: number[];
  line: number[];
  rescue: number | null;
  lastMove: { cardId: number; playerId: string; rescue: boolean; replacementId?: number } | null;
  decision: Decision | null;
  score: number;
  completed: number;
  history: ScoredSentence[];
  notice: string;
};
type LegacyRoom = Omit<Room, "version" | "history"> & {
  version?: 1 | 2;
  result?: { words: string[]; points: number | null } | null;
};

export class GameError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

function requireRule(condition: unknown, message: string, status = 400): asserts condition {
  if (!condition) throw new GameError(message, status);
}

function migrateRoom(saved: Room | LegacyRoom): Room {
  if (saved.version === 3) return saved;
  const { result, ...previous } = saved;
  const history = result && result.points !== null ? [{ words: result.words, points: result.points }] : [];
  const room: Room = { ...previous, version: 3, history };
  if (saved.version !== 2) {
    // Earlier rounds gave the host a hand and a turn. Keep their scored points and the shared line.
    const host = room.members[0];
    room.discard.push(...host.hand.splice(0));
    if (room.turn === 0) {
      room.turn = 1;
      if (room.rescue !== null) room.discard.push(room.rescue);
      room.rescue = null;
    }
    if (room.lastMove?.playerId === host.id) room.lastMove = null;
    if (room.decision?.playerId === host.id && room.decision.kind !== "sentence") room.decision = null;
  }
  if (room.phase === "playing" || room.phase === "final") {
    for (const member of room.members.slice(1)) {
      const previousSize = member.hand.length;
      refillHand(room, member.hand, room.settings.level);
      if (room.lastMove?.playerId === member.id && !room.lastMove.rescue && member.hand.length > previousSize) {
        room.lastMove.replacementId = member.hand.at(-1);
      }
    }
  }
  room.revision++;
  return room;
}

async function withRoom<T>(code: string, change: (room: Room) => T): Promise<T> {
  requireRule(ROOM_CODE.test(code), "Mã phòng không hợp lệ.");
  const store = getRoomStore();
  for (let attempt = 0; attempt < 5; attempt++) {
    const previous = await store.read(code);
    requireRule(previous !== null, "Không tìm thấy phòng.", 404);
    const saved = JSON.parse(previous) as Room | LegacyRoom;
    const revision = saved.revision;
    const room = migrateRoom(saved);
    const result = change(room);
    if (room.revision === revision || await store.write(code, previous, JSON.stringify(room))) {
      return result;
    }
  }
  throw new GameError("Bàn chơi vừa thay đổi. Hãy thử lại.", 409);
}

function memberByToken(room: Room, token: string) {
  const member = room.members.find((participant) => participant.token === token);
  requireRule(member, "Phiên tham gia không hợp lệ. Hãy vào lại phòng.", 401);
  return member;
}

function makeMember(name: string): Member {
  return { id: randomUUID(), token: randomUUID(), name, hand: [] };
}

function refill(room: Room) {
  for (const member of room.members.slice(1)) {
    refillHand(room, member.hand, room.settings.level);
  }
}

function clearLine(room: Room) {
  room.discard.push(...room.line);
  if (room.rescue !== null) room.discard.push(room.rescue);
  room.line = [];
  room.rescue = null;
  room.lastMove = null;
  room.decision = null;
  if (room.phase === "final") {
    room.phase = "finished";
  }
}

function synchronizeClock(room: Room, now: number) {
  if (room.phase !== "playing" || room.endsAt === null || now < room.endsAt) return;
  if (room.decision?.kind === "draw") room.decision = null;
  room.phase = room.line.length || room.rescue !== null ? "final" : "finished";
  room.notice = room.phase === "final" ? "Hết giờ. Đội có thể gửi câu cuối để chấm." : "Đã hết giờ.";
  room.revision++;
}

function nextTurn(room: Room) {
  room.turn = room.turn + 1 < room.members.length ? room.turn + 1 : 1;
}

function loseLine(room: Room, notice: string) {
  room.notice = notice;
  nextTurn(room);
  clearLine(room);
}

function view(room: Room, member: Member): RoomView {
  const host = room.members[0] === member;
  const active = room.members[room.turn];
  const turnVisible = room.phase === "playing" || room.rescue !== null;
  const decision = room.decision;
  let reviewHand: Card[] = [];
  if (host && decision?.kind === "draw" && active) reviewHand = active.hand.map(card);
  if (host && decision?.kind === "bust" && room.rescue !== null) reviewHand = [card(room.rescue)];

  return {
    code: room.code,
    revision: room.revision,
    serverTime: Date.now(),
    phase: room.phase,
    settings: room.settings,
    playerId: member.id,
    host,
    turnId: turnVisible ? active?.id ?? null : null,
    endsAt: room.endsAt,
    score: room.score,
    completed: room.completed,
    players: room.members.map((entry, index) => ({
      id: entry.id, name: entry.name, cardCount: entry.hand.length, host: index === 0,
    })),
    line: room.line.map(card),
    hand: member.hand.map(card),
    rescue: member === active && room.rescue !== null ? card(room.rescue) : null,
    rescueInProgress: room.rescue !== null,
    lastMove: room.lastMove && { cardId: room.lastMove.cardId, playerId: room.lastMove.playerId },
    decision,
    reviewHand,
    history: room.history,
    notice: room.notice,
  };
}

export async function createRoom(name: string, settings: Settings) {
  const store = getRoomStore();
  const host = makeMember(name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join("");
    const room: Room = {
      version: 3, code, settings, members: [host], revision: 0, phase: "lobby", turn: 1, endsAt: null,
      deck: [], discard: [], line: [], rescue: null, lastMove: null, decision: null,
      score: 0, completed: 0, history: [], notice: "Chia sẻ mã phòng để mời người chơi.",
    };
    if (await store.write(code, null, JSON.stringify(room))) {
      return { session: { code, token: host.token }, room: view(room, host) };
    }
  }
  throw new GameError("Chưa tạo được mã phòng. Hãy thử lại.", 503);
}

export function joinRoom(code: string, name: string, token: string) {
  return withRoom(code, (room) => {
    const existing = room.members.find((member) => member.token === token);
    if (existing) {
      synchronizeClock(room, Date.now());
      return { session: { code, token }, room: view(room, existing) };
    }
    requireRule(room.phase === "lobby", "Vòng chơi đã bắt đầu.", 409);
    requireRule(room.members.length - 1 < MAX_PLAYERS, "Phòng đã đủ người chơi.", 409);
    requireRule(!room.members.some((member) => member.name.toLocaleLowerCase("vi") === name.toLocaleLowerCase("vi")), "Tên này đã có người dùng trong phòng.", 409);
    const member = makeMember(name);
    room.members.push(member);
    room.revision++;
    return { session: { code, token: member.token }, room: view(room, member) };
  });
}

export function getRoom(code: string, token: string) {
  return withRoom(code, (room) => {
    const member = memberByToken(room, token);
    synchronizeClock(room, Date.now());
    return view(room, member);
  });
}

function startRound(room: Room) {
  requireRule(room.members.length - 1 >= MIN_PLAYERS, "Cần ít nhất hai học viên để bắt đầu.");
  room.deck = makeDeck(room.settings.level);
  room.members.forEach((member) => { member.hand = []; });
  room.discard = [];
  room.line = [];
  room.rescue = null;
  room.lastMove = null;
  room.decision = null;
  room.history = [];
  room.turn = 1;
  room.score = 0;
  room.completed = 0;
  refill(room);
  room.phase = "playing";
  room.endsAt = Date.now() + room.settings.minutes * 60_000;
  room.notice = "Vòng chơi đã bắt đầu.";
}

function ruleOnDecision(room: Room, allow: boolean) {
  const decision = room.decision;
  requireRule(decision, "Hiện không có yêu cầu cần xử lý.");
  room.decision = null;

  switch (decision.kind) {
    case "sentence":
      if (allow) {
        const words = room.line.map(cardWord);
        const points = countSentenceCharacters(words);
        room.score += points;
        room.completed++;
        room.history.push({ words, points });
        room.notice = `Câu được chấp nhận. Đội nhận ${points} điểm.`;
        clearLine(room);
      } else {
        room.notice = "Giáo viên yêu cầu sửa câu.";
        if (room.phase === "final") room.phase = "finished";
      }
      return;
    case "draw":
      if (!allow) {
        room.notice = "Giáo viên yêu cầu thử một nước đi từ tay bài.";
      } else {
        const drawn = drawCard(room);
        if (drawn === undefined) {
          loseLine(room, "Bộ bài đã hết. Đội mất câu này.");
        } else {
          room.rescue = drawn;
          room.notice = "Người chơi đã rút một thẻ cứu lượt.";
        }
      }
      return;
    case "bust":
      if (allow) {
        loseLine(room, "Đội mất câu này. Các điểm đã ghi vẫn được giữ.");
      } else {
        room.notice = "Giáo viên yêu cầu thử chèn thẻ vừa rút.";
      }
      return;
    case "placement": {
      const lastMove = room.lastMove;
      requireRule(lastMove, "Không có thẻ nào để xét.");
      if (allow) {
        room.lastMove = null;
        room.notice = "Giáo viên xác nhận vị trí thẻ hợp lệ.";
        return;
      }
      room.turn = room.members.findIndex((member) => member.id === lastMove.playerId);
      if (lastMove.rescue) {
        room.rescue = lastMove.cardId;
      } else {
        const hand = room.members[room.turn].hand;
        const replacementIndex = lastMove.replacementId === undefined ? -1 : hand.indexOf(lastMove.replacementId);
        if (replacementIndex >= 0) {
          room.discard.push(...hand.splice(replacementIndex, 1, lastMove.cardId));
        } else {
          requireRule(hand.length < HAND_SIZE, "Không tìm thấy thẻ đã rút thay thế.");
          hand.push(lastMove.cardId);
        }
      }
      room.line = room.line.filter((id) => id !== lastMove.cardId);
      room.lastMove = null;
      room.notice = "Giáo viên trả thẻ về cho người vừa đặt.";
      if (room.phase === "final" && room.rescue === null && !room.line.length) room.phase = "finished";
    }
  }
}

function insertCard(room: Room, member: Member, cardId: number, slot: number) {
  requireRule(slot >= 0 && slot <= room.line.length, "Vị trí chèn không còn hợp lệ.");
  const rescue = room.rescue !== null;
  let replacementId: number | undefined;
  if (rescue) {
    requireRule(room.rescue === cardId, "Chỉ được chèn thẻ vừa rút.");
    room.rescue = null;
  } else {
    const index = member.hand.indexOf(cardId);
    requireRule(index >= 0, "Thẻ này không có trong tay bạn.");
    requireRule(room.deck.length || room.discard.length, "Bộ bài đã hết. Hãy gửi câu hiện tại để chấm.");
    member.hand.splice(index, 1);
    refillHand(room, member.hand, room.settings.level, cardId);
    replacementId = member.hand.pop();
    requireRule(replacementId !== undefined, "Bộ bài đã hết.");
    member.hand.splice(index, 0, replacementId);
  }
  room.line.splice(slot, 0, cardId);
  room.lastMove = { cardId, playerId: member.id, rescue, replacementId };
  room.notice = `${member.name} đã chèn một thẻ.`;
  nextTurn(room);
}

function applyMove(room: Room, member: Member, move: Move) {
  const host = room.members[0] === member;
  if (move.type === "start" || move.type === "rematch") {
    requireRule(host, "Chỉ giáo viên có thể bắt đầu.", 403);
    requireRule(room.phase === (move.type === "start" ? "lobby" : "finished"), "Vòng chơi chưa sẵn sàng.");
    startRound(room);
    return;
  }
  requireRule(room.phase === "playing" || room.phase === "final", "Vòng chơi không còn diễn ra.");
  if (move.type === "rule") {
    requireRule(host, "Chỉ giáo viên có thể đưa ra phán quyết.", 403);
    ruleOnDecision(room, move.allow);
    return;
  }
  if (move.type === "finish") {
    requireRule(host && room.phase === "final" && room.rescue === null && !room.decision, "Chưa thể kết thúc vòng.");
    room.phase = "finished";
    room.notice = "Vòng chơi đã kết thúc.";
    return;
  }
  requireRule(!host, "Giáo viên chỉ chấm điểm và xử lý yêu cầu.", 403);
  requireRule(!room.decision, "Đang chờ giáo viên xử lý.");
  const active = room.members[room.turn] === member;
  switch (move.type) {
    case "insert":
      requireRule(active && (room.phase === "playing" || room.rescue !== null), "Bây giờ bạn không thể chèn thẻ.");
      insertCard(room, member, move.cardId, move.slot);
      return;
    case "draw":
      requireRule(active && room.phase === "playing" && room.rescue === null, "Bây giờ bạn không thể rút thẻ.");
      room.decision = { kind: "draw", playerId: member.id };
      return;
    case "bust":
      requireRule(active && room.rescue !== null, "Bạn chưa rút thẻ cứu lượt.");
      room.decision = { kind: "bust", playerId: member.id };
      return;
    case "submit":
      requireRule(room.line.length && room.rescue === null, "Cần có một câu trên bàn và hoàn tất lượt cứu.");
      room.decision = { kind: "sentence", playerId: member.id };
      return;
    case "dispute":
      requireRule(room.lastMove && room.rescue === null, "Hiện không có vị trí thẻ nào để xem xét.");
      room.decision = { kind: "placement", playerId: room.lastMove.playerId };
      return;
  }
}

export function playMove(code: string, token: string, revision: number, move: Move) {
  return withRoom(code, (room) => {
    const member = memberByToken(room, token);
    synchronizeClock(room, Date.now());
    requireRule(revision === room.revision, "Bàn chơi vừa thay đổi. Hãy thử lại.", 409);
    applyMove(room, member, move);
    room.revision++;
    return view(room, member);
  });
}
