import type { FormEvent } from "react";
import { HAND_SIZE, MAX_PLAYERS, MIN_PLAYERS, levelLabel, type RoomView } from "./protocol";

export const primaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#285344] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#1e4135] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#285344] disabled:cursor-not-allowed disabled:opacity-45";
export const secondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#ccd7cd] bg-white px-4 py-2.5 text-sm font-bold text-[#285344] transition hover:border-[#588471] hover:bg-[#eef6ef] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#285344] disabled:cursor-not-allowed disabled:opacity-45";
const field = "mt-2 block min-h-12 w-full rounded-xl border border-[#d6ded4] bg-[#fafbf7] px-3.5 text-base text-[#192c25] outline-none focus:border-[#3b6d58] focus:ring-2 focus:ring-[#bdd9ca]";
const shellCard = "rounded-[1.6rem] border border-[#dce1d5] bg-white p-6 shadow-[0_14px_42px_#233c2710] sm:p-8";

function ExampleCards() {
  return (
    <div className=" relative mt-8 flex h-36 items-center justify-center gap-2 sm:mt-10 sm:h-44 sm:gap-3" aria-hidden="true">
      <div className="absolute inset-x-5 bottom-3 h-12 rounded-[50%] bg-black/15 blur-xl" />
      <div className="z-10 flex h-[6.8rem] w-[4.7rem] -rotate-[11deg] flex-col items-center justify-center gap-1 rounded-2xl border border-[#baa983]/30 bg-[#f7edcf] text-[#23382d] shadow-lg sm:h-32 sm:w-[5.6rem]"><strong lang="zh-Hans" className="text-4xl font-semibold">我</strong><span className="text-sm">wǒ</span></div>
      <div className="z-20 -mt-6 flex h-[6.8rem] w-[4.7rem] rotate-3 flex-col items-center justify-center gap-1 rounded-2xl border border-[#b88054]/30 bg-[#f6c391] text-[#36251d] shadow-xl sm:h-32 sm:w-[5.6rem]"><strong lang="zh-Hans" className="text-4xl font-semibold">想</strong><span className="text-sm">xiǎng</span></div>
      <div className="z-10 flex h-[6.8rem] w-[4.7rem] rotate-[9deg] flex-col items-center justify-center gap-1 rounded-2xl border border-[#a3bf9f]/30 bg-[#d6ebc9] text-[#23382d] shadow-lg sm:h-32 sm:w-[5.6rem]"><strong lang="zh-Hans" className="text-4xl font-semibold">喝</strong><span className="text-sm">hē</span></div>
      <div className="z-10 flex h-[6.8rem] w-[4.7rem] rotate-[15deg] flex-col items-center justify-center gap-1 rounded-2xl border border-[#baa983]/30 bg-[#f7edcf] text-[#23382d] shadow-lg sm:h-32 sm:w-[5.6rem]"><strong lang="zh-Hans" className="text-4xl font-semibold">茶</strong><span className="text-sm">chá</span></div>
    </div>
  );
}

export function Entrance({
  mode, setMode, code, busy, error, enter,
}: {
  mode: "create" | "join";
  setMode: (value: "create" | "join") => void;
  code: string;
  busy: boolean;
  error: string;
  enter: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-6 px-4 pb-12 pt-7 sm:px-8 sm:pt-12 lg:grid-cols-[1.3fr_1fr] lg:gap-8 lg:pt-16">
      <section className="overflow-hidden rounded-[2rem] bg-[#234d3e] bg-[radial-gradient(ellipse_at_87%_82%,#46765b_0%,transparent_61%)] px-6 pb-7 pt-9 text-white sm:px-12 sm:pb-10 sm:pt-12">
        <div className="flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[#d9e8c8]"><span className="h-2 w-2 rounded-full bg-[#efbc86]" /> Trò chơi tiếng Trung theo đội</div>
        <h1 className="mt-6 text-[clamp(2.65rem,6.3vw,4.4rem)] font-black leading-[1.01] tracking-[-0.055em]">Ghép câu.<br /><span className="text-[#f6c391]">Cùng ghi điểm.</span></h1>
        <p className="mt-5 max-w-sm text-sm leading-relaxed text-[#e2ede5] sm:text-base">Mỗi lượt chèn một thẻ từ tiếng Trung. Câu càng dài, đội càng có thể ghi nhiều điểm.</p>
        <ExampleCards />
        <p className="text-center text-sm text-[#dbe9dd]">Ví dụ <span lang="zh-Hans" className="ml-1 font-bold tracking-widest text-white">我想喝茶</span> <span className="mx-1">·</span> Tôi muốn uống trà</p>
      </section>

      <section className={shellCard} aria-labelledby="entrance-title">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#edf2eb] p-1">
          {(["create", "join"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={mode === option} disabled={busy} onClick={() => setMode(option)}
              className="min-h-10 rounded-lg px-2.5 py-2 text-sm font-bold text-[#3f5f50] outline-offset-2 aria-pressed:bg-white aria-pressed:text-[#213d31] aria-pressed:shadow-sm">
              {option === "create" ? "Tạo phòng" : "Vào phòng"}
            </button>
          ))}
        </div>
        <h2 id="entrance-title" className="mt-7 text-2xl font-extrabold tracking-tight">{mode === "create" ? "Tạo phòng cho lớp" : "Tham gia lớp học"}</h2>
        <p className="mt-2 text-sm leading-relaxed text-[#52665b]">{mode === "create" ? "Giáo viên mở vòng chơi, chấm câu và xử lý tranh luận." : "Nhập mã phòng do giáo viên gửi."}</p>

        <form key={mode} onSubmit={enter} className="mt-6 space-y-4">
          <label className="block text-sm font-semibold">Tên hiển thị<input name="name" maxLength={30} placeholder={mode === "create" ? "Ví dụ: Cô Mai" : "Nhập tên của bạn"} autoComplete="nickname" required className={field} /></label>
          {mode === "create" ? (
            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold">Cấp từ vựng
                <select name="level" defaultValue="1" className={field}>
                  {Array.from({ length: 9 }, (_, index) => index + 1).map((level) => <option key={level} value={level}>{levelLabel(level)}</option>)}
                </select>
              </label>
              <label className="text-sm font-semibold">Thời lượng (phút)<input name="minutes" type="number" min={1} max={60} defaultValue={10} required className={field} /></label>
            </div>
          ) : (
            <label className="block text-sm font-semibold">Mã phòng
              <input name="code" defaultValue={code} autoCapitalize="characters" autoComplete="off" required minLength={6} maxLength={6} placeholder="6 ký tự" className={field + " uppercase tracking-wider"} />
            </label>
          )}
          {error && <p role="alert" className="text-sm font-medium text-[#8d382e]">{error}</p>}
          <button disabled={busy} className={primaryButton + " mt-2 w-full"} type="submit">
            {busy ? "Đang kết nối…" : mode === "create" ? "Tạo phòng" : "Vào phòng"} <span aria-hidden="true">→</span>
          </button>
        </form>
      </section>
    </div>
  );
}

export function Roster({ room }: { room: RoomView }) {
  return (
    <ol className="space-y-2">
      {room.players.map((player) => (
        <li key={player.id} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${room.turnId === player.id ? "bg-[#e3efe0]" : "bg-[#f7f8f3]"}`}>
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#dce9dc] text-sm font-bold text-[#285344]">{Array.from(player.name)[0].toLocaleUpperCase("vi")}</span>
          <div className="min-w-0 flex-1">
            <p className="break-words text-sm font-semibold">{player.name}{room.playerId === player.id && <span className="font-normal text-[#516557]"> (Bạn)</span>}</p>
            <p className="text-xs text-[#52665b]">{player.host ? "Giáo viên" : "Người chơi"}{room.turnId === player.id && " · Đang chơi"}</p>
          </div>
          {!player.host && room.phase !== "lobby" && <span className="shrink-0 text-xs font-medium text-[#52665b]">{player.cardCount} thẻ</span>}
        </li>
      ))}
    </ol>
  );
}

export function Lobby({ room, busy, copy, copied, start }: { room: RoomView; busy: boolean; copy: () => void; copied: boolean; start: () => void }) {
  const playerCount = room.players.filter((player) => !player.host).length;
  return (
    <div className="mx-auto grid max-w-5xl items-start gap-5 px-4 pb-10 pt-7 sm:px-8 sm:pt-12 md:grid-cols-[1.2fr_1fr]">
      <section className="rounded-[1.7rem] bg-[#234d3e] p-7 text-white sm:p-9">
        <p className="text-sm font-semibold text-[#d9e8d7]">{levelLabel(room.settings.level)} <span className="mx-1">·</span> {room.settings.minutes} phút <span className="mx-1">·</span> {HAND_SIZE} thẻ/người</p>
        <h1 className="mt-4 text-4xl font-extrabold tracking-tight">Phòng chờ</h1>
        <p className="mt-5 text-sm text-[#e0ebde]">Mã phòng</p>
        <p className="mt-1 font-mono text-3xl font-bold tracking-[0.2em] text-[#f6c391]">{room.code}</p>
        <button type="button" onClick={copy} className="mt-4 min-h-11 rounded-xl border border-white/40 px-4 text-sm font-semibold transition hover:bg-white/10">{copied ? "Đã sao chép liên kết" : "Sao chép liên kết mời"}</button>
        {room.host ? (
          <div className="mt-8 border-t border-white/25 pt-6">
            <button type="button" disabled={busy || playerCount < MIN_PLAYERS} onClick={start} className="min-h-11 rounded-xl bg-[#f6c391] px-5 text-sm font-bold text-[#283328] transition hover:bg-[#ffdaab] disabled:cursor-not-allowed disabled:opacity-45">Bắt đầu vòng chơi <span aria-hidden="true">→</span></button>
            {playerCount < MIN_PLAYERS && <p className="mt-3 text-sm text-[#e0ebde]">Cần ít nhất {MIN_PLAYERS} học viên để bắt đầu.</p>}
          </div>
        ) : <p className="mt-7 text-sm text-[#e0ebde]">Đang chờ giáo viên bắt đầu vòng.</p>}
      </section>
      <section className={shellCard}>
        <h2 className="mb-4 flex items-center justify-between gap-2 text-lg font-bold">Người trong phòng <span className="rounded-full bg-[#eaf1e8] px-3 py-1 text-xs text-[#285344]">{playerCount}/{MAX_PLAYERS} học viên</span></h2>
        <Roster room={room} />
      </section>
    </div>
  );
}
