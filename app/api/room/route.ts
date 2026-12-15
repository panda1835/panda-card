import { createRoom, GameError, getRoom, joinRoom, playMove } from "../../game/rooms";
import { RoomStorageError } from "../../game/room-store";
import type { Move } from "../../game/protocol";

function json(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

function fail(error: unknown) {
  if (error instanceof GameError) return json({ error: error.message }, error.status);
  if (error instanceof RoomStorageError) {
    console.error(error.detail);
    return json({ error: error.message }, 503);
  }
  console.error(error);
  return json({ error: "Máy chủ gặp sự cố. Hãy thử lại." }, 500);
}

function token(request: Request) {
  const authorization = request.headers.get("authorization");
  return authorization?.startsWith("Bearer ") ? authorization.slice(7) : "";
}

function name(value: unknown) {
  if (typeof value !== "string" || value.trim().length < 1 || value.trim().length > 30) {
    throw new GameError("Nhập tên từ 1 đến 30 ký tự.");
  }
  return value.trim();
}

function moveFrom(body: Record<string, unknown>): Move {
  switch (body.type) {
    case "start":
    case "rematch":
    case "draw":
    case "bust":
    case "submit":
    case "dispute":
    case "finish":
      return { type: body.type };
    case "insert":
      if (typeof body.cardId === "number" && Number.isInteger(body.cardId) && typeof body.slot === "number" && Number.isInteger(body.slot)) {
        return { type: body.type, cardId: body.cardId, slot: body.slot };
      }
      break;
    case "rule":
      if (typeof body.allow === "boolean") return { type: body.type, allow: body.allow };
      break;
  }
  throw new GameError("Thao tác không hợp lệ.");
}

export async function GET(request: Request) {
  try {
    const code = new URL(request.url).searchParams.get("code") ?? "";
    return json({ room: await getRoom(code, token(request)) });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) throw new GameError("Yêu cầu không hợp lệ.");
    if (body.type === "create") {
      const { level, minutes } = body;
      if (!Number.isInteger(level) || level < 1 || level > 9 || !Number.isInteger(minutes) || minutes < 1 || minutes > 60) {
        throw new GameError("Chọn cấp HSK 1–9 và thời lượng 1–60 phút.");
      }
      return json(await createRoom(name(body.name), { level, minutes }), 201);
    }
    if (typeof body.code !== "string") throw new GameError("Cần có mã phòng.");
    if (body.type === "join") return json(await joinRoom(body.code, name(body.name), token(request)));
    if (!Number.isInteger(body.revision)) throw new GameError("Thiếu phiên bản của bàn chơi.");
    return json({ room: await playMove(body.code, token(request), body.revision, moveFrom(body)) });
  } catch (error) {
    return fail(error);
  }
}
