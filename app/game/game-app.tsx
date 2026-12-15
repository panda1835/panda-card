"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Entrance, Lobby } from "./lobby";
import { ROOM_CODE, type Move, type RoomView, type Session } from "./protocol";
import { GameTable } from "./table";

type RoomReply = { room: RoomView; session?: Session };
const sessionKey = (code: string) => `ghep-cau:${code}`;

function savedSession(code: string): Session | null {
  if (!ROOM_CODE.test(code)) return null;
  try {
    const token = window.sessionStorage.getItem(sessionKey(code));
    return token ? { code, token } : null;
  } catch {
    return null;
  }
}

class RequestError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

async function roomRequest(path: string, options: { token?: string; body?: object; signal?: AbortSignal } = {}): Promise<RoomReply> {
  const headers = new Headers();
  if (options.token) headers.set("Authorization", `Bearer ${options.token}`);
  if (options.body) headers.set("Content-Type", "application/json");
  const response = await fetch("/api/room" + path, {
    method: options.body ? "POST" : "GET",
    headers,
    body: options.body && JSON.stringify(options.body),
    signal: options.signal,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new RequestError(data.error || "Không kết nối được với phòng.", response.status);
  return data;
}

function reportError(error: unknown) {
  return error instanceof RequestError ? error.message : "Không kết nối được với máy chủ. Hãy thử lại.";
}

function newest(current: RoomView | null, next: RoomView) {
  if (current?.code === next.code) {
    if (current.revision > next.revision || (current.revision === next.revision && current.serverTime > next.serverTime)) return current;
  }
  return next;
}

export function GameApp() {
  const params = useSearchParams();
  const inviteCode = (params.get("room") ?? "").trim().toUpperCase();
  const [mode, setMode] = useState<"create" | "join">();
  const [session, setSession] = useState<Session | null>(null);
  const [room, setRoom] = useState<RoomView | null>(null);
  const [error, setError] = useState("");
  const [connectionLost, setConnectionLost] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [rejoin, setRejoin] = useState(true);
  const entranceMode = mode ?? (inviteCode ? "join" : "create");

  useEffect(() => {
    const current = session ?? (rejoin ? savedSession(inviteCode) : null);
    if (!current) return;
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout>;
    async function refresh(active: Session) {
      try {
        const data = await roomRequest(`?code=${active.code}`, { token: active.token, signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!session) setSession(active);
        setRoom((previous) => newest(previous, data.room));
        setConnectionLost(false);
      } catch (failure) {
        if (controller.signal.aborted) return;
        if (failure instanceof RequestError && (failure.status === 401 || failure.status === 404)) {
          try { window.sessionStorage.removeItem(sessionKey(active.code)); } catch { /* Storage is optional. */ }
          setSession(null);
          setRoom(null);
          setConnectionLost(false);
          setError(failure.message);
          return;
        }
        setConnectionLost(true);
      }
      retry = setTimeout(() => void refresh(active), 1100);
    }
    void refresh(current);
    return () => { controller.abort(); clearTimeout(retry); };
  }, [inviteCode, rejoin, session]);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const name = String(form.get("name")).trim();
    setError("");
    setConnectionLost(false);
    setBusy(true);
    try {
      const code = String(form.get("code") ?? "").trim().toUpperCase();
      const data = await roomRequest("", entranceMode === "create"
        ? { body: { type: "create", name, level: Number(form.get("level")), minutes: Number(form.get("minutes")) } }
        : { body: { type: "join", name, code }, token: savedSession(code)?.token });
      if (!data.session) throw new Error("Missing session");
      const active = data.session;
      try { window.sessionStorage.setItem(sessionKey(active.code), active.token); } catch { /* Play still works in this tab. */ }
      setSession(active);
      setRoom(data.room);
      const url = new URL(window.location.href);
      url.searchParams.set("room", active.code);
      window.history.replaceState(null, "", url);
    } catch (failure) {
      setError(reportError(failure));
    } finally {
      setBusy(false);
    }
  }

  async function act(move: Move) {
    if (!session || !room || busy) return;
    setError("");
    setBusy(true);
    try {
      const data = await roomRequest("", {
        token: session.token,
        body: { ...move, code: session.code, revision: room.revision },
      });
      setRoom((previous) => newest(previous, data.room));
    } catch (failure) {
      setError(reportError(failure));
    } finally {
      setBusy(false);
    }
  }

  async function copyInvite() {
    if (!room) return;
    const url = new URL(window.location.href);
    url.searchParams.set("room", room.code);
    try {
      await navigator.clipboard.writeText(url.href);
      setCopied(true);
    } catch {
      setError("Không sao chép được liên kết. Bạn có thể chia sẻ mã phòng.");
    }
  }

  function backHome() {
    setRejoin(false);
    setSession(null);
    setRoom(null);
    setError("");
    setConnectionLost(false);
    setCopied(false);
    setMode(undefined);
    const url = new URL(window.location.href);
    url.searchParams.delete("room");
    window.history.replaceState(null, "", url);
  }

  return (
    <>
      <header className="border-b border-[#dce1d5] bg-[#fcfbf6]">
        <div className="mx-auto flex min-h-[4.45rem] max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span lang="zh-Hans" aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-xl bg-[#285344] text-lg font-bold text-[#fbebce]">句</span>
            <span className="text-lg font-extrabold tracking-tight">Ghép Câu</span>
          </div>
          {room ? (
            <button type="button" onClick={backHome} disabled={busy} className="min-h-10 rounded-lg px-2 text-sm font-semibold text-[#405f50] hover:bg-[#edf2eb]">Về trang đầu</button>
          ) : <span className="rounded-full bg-[#e8efe4] px-3 py-1.5 text-xs font-bold text-[#3c5a4b]">Từ vựng HSK 1–9</span>}
        </div>
      </header>

      {((error && room) || connectionLost) && (
        <div className="mx-auto mt-4 max-w-6xl px-4 sm:px-8">
          <p role="alert" className="rounded-xl border border-[#ebc7ac] bg-[#fff2df] px-4 py-3 text-sm text-[#7a412c]">{error || "Mất kết nối với phòng. Đang thử kết nối lại…"}</p>
        </div>
      )}

      {!room ? (
        <main><Entrance mode={entranceMode} setMode={(value) => { setMode(value); setError(""); }} code={inviteCode} busy={busy} error={error} enter={enter} /></main>
      ) : room.phase === "lobby" ? (
        <main><Lobby room={room} busy={busy} copy={copyInvite} copied={copied} start={() => void act({ type: "start" })} /></main>
      ) : (
        <GameTable room={room} busy={busy} act={(move) => void act(move)} />
      )}

      <footer className="mx-auto max-w-6xl border-t border-[#dce1d5] px-4 py-5 text-xs text-[#52665b] sm:px-8">
        Từ vựng HSK 3.0: <a className="underline underline-offset-2" href="https://hanzidrill.com/open-data">HanziDrill (CC BY 4.0)</a> <span aria-hidden="true">·</span> Nghĩa tiếng Việt: <a className="underline underline-offset-2" href="https://github.com/ph0ngp/CVDICT">CVDICT (CC BY-SA 4.0)</a>
      </footer>
    </>
  );
}
