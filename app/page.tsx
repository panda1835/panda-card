import { Suspense } from "react";
import { GameApp } from "./game/game-app";

export default function Home() {
  return (
    <Suspense fallback={<main className="p-8 text-center">Đang tải bàn chơi…</main>}>
      <GameApp />
    </Suspense>
  );
}
