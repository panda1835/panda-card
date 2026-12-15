import { Fragment, useState } from "react";
import { primaryButton, Roster, secondaryButton } from "./lobby";
import { countSentenceCharacters, levelLabel, type Card, type Move, type RoomView } from "./protocol";

const panel = "rounded-[1.55rem] border border-[#dce1d5] bg-white p-5 sm:p-6";

function timeRemaining(room: RoomView) {
  const seconds = room.phase === "playing" && room.endsAt !== null
    ? Math.max(0, Math.ceil((room.endsAt - room.serverTime) / 1000))
    : 0;
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function WordCard({ card, active = false }: { card: Card; active?: boolean }) {
  return (
    <span className={`flex min-h-[5.6rem] w-[4.65rem] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-2 text-center shadow-sm sm:min-h-[6.1rem] sm:w-[5.35rem] ${active ? "border-[#bf7d4c] bg-[#f7cca4] text-[#433023]" : "border-[#d8d5c3] bg-[#fffaf0] text-[#233a30]"}`} title={card.meaning ?? undefined}>
      <strong lang="zh-Hans" className={card.word.length > 3 ? "text-lg leading-tight" : "text-[1.65rem] leading-tight sm:text-[1.8rem]"}>{card.word}</strong>
      <span lang="zh-Latn-pinyin" className="max-w-full text-[0.72rem] leading-tight [overflow-wrap:anywhere]">{card.pinyin}</span>
    </span>
  );
}

function Gloss({ card }: { card: Card }) {
  if (!card.meaning) return <span>Chưa có nghĩa từ điển.</span>;
  return <span lang={card.meaningLanguage}>{card.meaningLanguage === "en" && <span lang="vi">Nghĩa tiếng Anh · </span>}{card.meaning}</span>;
}

function RulePanel({ room, busy, act }: { room: RoomView; busy: boolean; act: (move: Move) => void }) {
  const decision = room.decision;
  if (!decision) return null;
  const player = room.players.find(({ id }) => id === decision.playerId)?.name;
  const labels = {
    sentence: ["Câu đang chờ chấm", "Chấp nhận và ghi điểm", "Yêu cầu sửa câu"],
    placement: ["Vị trí thẻ đang được xem xét", "Giữ thẻ", "Trả thẻ về tay"],
    draw: ["Xác nhận không có nước đi", "Cho rút một thẻ", "Yêu cầu thử lại"],
    bust: ["Kiểm tra thẻ cứu lượt", "Xác nhận mất câu", "Yêu cầu thử lại"],
  }[decision.kind];

  return (
    <section className="rounded-2xl border border-[#e7c190] bg-[#fff2df] p-4 text-[#563924] sm:p-5" aria-labelledby="ruling">
      <h2 id="ruling" className="font-bold">{labels[0]}</h2>
      <p role="status" className="mt-1 text-sm">{player} <span aria-hidden="true">·</span> Đang chờ giáo viên quyết định.</p>
      {room.host && room.reviewHand.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={decision.kind === "draw" ? "Tay bài cần kiểm tra" : "Thẻ cứu lượt cần kiểm tra"}>
          {room.reviewHand.map((card) => <li key={card.id}><WordCard card={card} /></li>)}
        </ul>
      )}
      {room.host && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={primaryButton} disabled={busy} onClick={() => act({ type: "rule", allow: true })}>{labels[1]}</button>
          <button type="button" className={secondaryButton} disabled={busy} onClick={() => act({ type: "rule", allow: false })}>{labels[2]}</button>
        </div>
      )}
    </section>
  );
}

export function GameTable({ room, busy, act }: { room: RoomView; busy: boolean; act: (move: Move) => void }) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const yourTurn = room.turnId === room.playerId;
  const activePlayer = room.players.find(({ id }) => id === room.turnId);
  const locked = busy || Boolean(room.decision);
  const playing = room.phase === "playing";
  const final = room.phase === "final";
  const finished = room.phase === "finished";
  const selected = room.rescue ?? room.hand.find(({ id }) => id === selectedId);
  const canInsert = Boolean(selected) && yourTurn && (playing || room.rescue !== null) && !locked;
  const canSubmit = !finished && room.line.length > 0 && !room.rescueInProgress;
  const canDispute = !finished && Boolean(room.lastMove) && !room.rescueInProgress;
  const sentencePoints = countSentenceCharacters(room.line.map((card) => card.word));

  function slot(position: number) {
    if (!canInsert || !selected) return <span aria-hidden="true" className="w-2 shrink-0" />;
    return (
      <button type="button" className="group flex min-h-20 min-w-8 shrink-0 items-center justify-center rounded-lg border border-dashed border-[#8cb09a] bg-[#315c4d] text-xl font-semibold text-white transition hover:border-[#f6c391] hover:bg-[#f6c391] hover:text-[#263e33] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        aria-label={`Chèn ${selected.word} ở vị trí ${position + 1}`}
        onClick={() => { setSelectedId(null); act({ type: "insert", cardId: selected.id, slot: position }); }}>
        <span aria-hidden="true">+</span>
      </button>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 pb-12 pt-6 sm:px-8 sm:pt-9">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-[#4b6657]">{levelLabel(room.settings.level)} <span className="mx-1">·</span> Phòng {room.code}</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">{finished ? "Kết quả vòng chơi" : "Bàn ghép câu"}</h1>
        </div>
        <div className="flex gap-2">
          <div className="min-w-23 rounded-xl border border-[#dce1d5] bg-white px-4 py-2.5">
            <p className="text-xs font-semibold text-[#52665b]">Điểm đội</p>
            <p className="text-2xl font-extrabold tabular-nums">{room.score}</p>
          </div>
          <div className="min-w-23 rounded-xl bg-[#e2eee0] px-4 py-2.5">
            <p className="text-xs font-semibold text-[#435e4e]">{finished ? "Câu đã ghi" : "Thời gian"}</p>
            <p className="text-2xl font-extrabold tabular-nums">{finished ? room.completed : timeRemaining(room)}</p>
          </div>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-4">
          {finished ? (
            <section className="rounded-[1.65rem] bg-[#234d3e] p-7 text-white sm:p-10">
              <h2 className="text-3xl font-extrabold tracking-tight">Đội ghi {room.score} điểm</h2>
              <p className="mt-2 text-[#dceadd]">{room.completed} câu được chấp nhận.</p>
              {room.host && <button type="button" className="mt-6 min-h-11 rounded-xl bg-[#f6c391] px-5 text-sm font-bold text-[#283328] hover:bg-[#ffdaab] disabled:opacity-45" disabled={busy} onClick={() => act({ type: "rematch" })}>Chơi vòng mới <span aria-hidden="true">→</span></button>}
            </section>
          ) : (
            <>
              <section aria-labelledby="shared-line" className="rounded-[1.65rem] bg-[#234d3e] px-4 py-5 text-white sm:px-6 sm:py-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 id="shared-line" className="text-lg font-bold">Câu của cả đội</h2>
                  <span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#e5efdf]">{sentencePoints} điểm nếu được duyệt</span>
                </div>
                <div className="flex min-h-32 flex-wrap items-center gap-y-2.5 rounded-2xl border border-dashed border-[#82a992] bg-[#1c4436] p-3 sm:p-4">
                  {slot(0)}
                  {room.line.map((card, index) => (
                    <Fragment key={card.id}>
                      <WordCard card={card} active={card.id === room.lastMove?.cardId} />
                      {slot(index + 1)}
                    </Fragment>
                  ))}
                  {!room.line.length && <p className="px-2 text-sm text-[#e0ebde]">{canInsert ? "Chọn dấu + để đặt thẻ đầu tiên." : "Chưa có thẻ nào trên bàn."}</p>}
                </div>
                <p role="status" className="mt-4 text-sm leading-relaxed text-[#e0ebde]">{room.notice}</p>
              </section>

              <RulePanel room={room} busy={busy} act={act} />

              {room.host && !room.decision && (
                <section className={panel} aria-labelledby="teacher">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="teacher" className="text-lg font-bold">Chấm câu</h2>
                    {activePlayer && <span className="rounded-full bg-[#e4efe2] px-3 py-1 text-xs font-semibold text-[#315b48]">Lượt của {activePlayer.name}</span>}
                  </div>
                  <p className="mt-1 text-sm text-[#52665b]">{final ? "Đội có thể gửi câu cuối để bạn chấm." : "Các yêu cầu chấm câu và xử lý lượt sẽ hiện ở đây."}</p>
                  {final && !room.rescueInProgress && <button className={secondaryButton + " mt-4"} type="button" disabled={locked} onClick={() => act({ type: "finish" })}>Kết thúc vòng</button>}
                </section>
              )}
              {!room.host && (
                <section className={panel} aria-labelledby="hand">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="hand" className="text-lg font-bold">Tay bài của bạn</h2>
                    {activePlayer && <span className="rounded-full bg-[#e4efe2] px-3 py-1 text-xs font-semibold text-[#315b48]">{yourTurn ? "Lượt của bạn" : `Lượt của ${activePlayer.name}`}</span>}
                  </div>
                  <p className="mt-1 text-sm text-[#52665b]">
                    {room.rescue ? "Chọn một vị trí có dấu + để chèn thẻ vừa rút." : final ? "Hết giờ. Cả đội còn một lần gửi câu cuối." : yourTurn ? "Chọn một thẻ, rồi chọn vị trí có dấu + trên bàn." : "Bạn có thể xem nghĩa thẻ trong khi chờ."}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-2.5" aria-label="Thẻ trong tay">
                    {room.hand.map((card) => (
                      <li key={card.id}>
                        <button type="button" disabled={Boolean(room.rescue)} aria-pressed={card.id === selected?.id} onClick={() => setSelectedId(card.id)} className="block rounded-xl outline-offset-3 transition enabled:hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-[#285344] disabled:opacity-55">
                          <WordCard card={card} active={card.id === selected?.id} />
                        </button>
                      </li>
                    ))}
                  </ul>
                  {room.rescue && (
                    <div className="mt-4 flex items-center gap-3">
                      <WordCard card={room.rescue} active />
                      <span className="text-sm font-semibold text-[#735035]">Thẻ cứu lượt</span>
                    </div>
                  )}
                  {selected && (
                    <div className="mt-3 break-words text-sm text-[#41584a]">
                      <div className="flex flex-wrap items-center gap-2">
                        <strong lang="zh-Hans">{selected.word}</strong>
                        {selected.types.map((type) => <span key={type} className="rounded-full bg-[#e4efe2] px-2 py-0.5 text-xs font-medium text-[#315b48]">{type}</span>)}
                        <Gloss card={selected} />
                      </div>
                      {selected.usage && <p className="mt-1.5">{selected.usage}</p>}
                    </div>
                  )}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {canSubmit && <button className={primaryButton} type="button" disabled={locked} onClick={() => act({ type: "submit" })}>{final ? "Gửi câu cuối" : "Gửi câu để ghi điểm"}</button>}
                    {yourTurn && playing && !room.rescueInProgress && <button className={secondaryButton} type="button" disabled={locked} onClick={() => act({ type: "draw" })}>Báo bí · xin rút 1 thẻ</button>}
                    {room.rescue && <button className={secondaryButton} type="button" disabled={locked} onClick={() => act({ type: "bust" })}>Không chèn được thẻ này</button>}
                    {canDispute && <button className={secondaryButton} type="button" disabled={locked} onClick={() => act({ type: "dispute" })}>Hỏi giáo viên về thẻ vừa đặt</button>}
                  </div>
                </section>
              )}
            </>
          )}

          <section className={panel} aria-labelledby="sentence-history">
            <h2 id="sentence-history" className="text-lg font-bold">Các câu đã ghi điểm</h2>
            {room.history.length ? (
              <ol className="mt-3 divide-y divide-[#dce1d5]">
                {room.history.map(({ words, points }, index) => (
                  <li key={index} className="flex items-start justify-between gap-3 py-3">
                    <p lang="zh-Hans" className="min-w-0 break-words text-lg font-semibold">{words.join("")}</p>
                    <span className="shrink-0 rounded-full bg-[#e4efe2] px-3 py-1 text-xs font-bold text-[#285344]">+{points} điểm</span>
                  </li>
                ))}
              </ol>
            ) : <p className="mt-2 text-sm text-[#52665b]">Chưa có câu nào trong lịch sử.</p>}
            {room.completed > room.history.length && <p className="mt-2 text-sm text-[#52665b]">Các câu trước khi có lịch sử vẫn được tính vào điểm đội.</p>}
          </section>
        </div>

        <aside className={panel}>
          <h2 className="mb-3 font-bold">Người trong phòng</h2>
          <Roster room={room} />
          <details className="mt-5 border-t border-[#dce1d5] pt-4 text-sm text-[#465f50]">
            <summary className="cursor-pointer font-bold text-[#263e33]">Luật chơi</summary>
            <ul className="mt-3 list-disc space-y-2 pl-4 leading-relaxed">
              <li>Chèn một thẻ vào bất kỳ vị trí nào trong câu.</li>
              <li>Mỗi chữ Hán được tính một điểm khi giáo viên duyệt câu.</li>
              <li>Khi bí, giáo viên có thể cho bạn rút một thẻ. Nếu thẻ đó cũng không chèn được, đội mất điểm của câu này.</li>
              <li>Sau khi đánh một thẻ từ tay bài, bạn rút thẻ thay thế để giữ đủ sáu thẻ.</li>
            </ul>
          </details>
        </aside>
      </div>
    </main>
  );
}
