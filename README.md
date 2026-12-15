# Ghép Câu

A cooperative Mandarin card game for Vietnamese-speaking classes. One teacher hosts a room, shares its link or six-character code, and marks the students' work. The room supports 2–12 students plus the teacher. Room settings offer HSK 1–9 and a timer of 1–60 minutes, with 10 minutes selected by default.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000 to create a room. Browser sessions can resume after refreshing the same tab.

### Deploy on Vercel

1. Connect an [Upstash Redis database](https://upstash.com/docs/redis/howto/vercelintegration) to the project through the Vercel Marketplace.
2. In the Vercel project settings, check that `KV_REST_API_URL` and `KV_REST_API_TOKEN` are available to the deployment environment you use. If you connected a database manually, you can use `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` instead. Keep the write token server-side.
3. Deploy the updated code or redeploy after changing the environment variables. Open the deployed site and create a new room. Vercel Functions share room state through Redis.

For a self-hosted Node server, run `npm run build` and `npm start`. Without Redis credentials the app uses a writable room directory, `.game-rooms/` by default or the path in `GHEP_CAU_ROOM_DIR`. The file store supports one Node process. Rooms created in the local file store stay there when you switch to Redis.

## Play

- Deal each student six private cards from one deck. The opening deal combines a subject, a matching verb and object, a grammar word, a measure word, and other vocabulary from the selected HSK band when available. Common grammar and measure words have extra copies.
- On each turn, the active student inserts one card in any slot in the line. Any student can submit the line between turns. An accepted phrase or sentence earns one point for each Chinese character it contains. The teacher decides placement disputes and approves a rescue draw after inspecting the active player's hand.
- Replace each card played from a student's hand immediately. A rescue card is separate from the six-card hand. A successful rescue placement uses that extra card without another draw.
- If the player cannot place their one rescue card, the teacher can confirm the loss of that line. Banked points and the list of scored sentences stay. A new round starts a new list. Older saved rounds can recover only the most recent result that was stored.
- At time expiry, resolve pending rulings and any rescue already drawn, then submit the final line or end the round.

## Data

The deck contains the selected HSK vocabulary and earlier levels. The HSK 3.0 syllabus has one shared advanced vocabulary band for selections 7, 8 and 9. Data files are kept separately for attribution and licensing.

- `app/game/data/hsk.json` keeps the simplified headword, pinyin, band and English gloss from [hsk3-vocabulary by Yujay, version 2026.11.7](https://hanzidrill.com/open-data), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The bundled deck includes all 11,000 entries from the main vocabulary list.
- `app/game/data/hsk-types.json` keeps the part-of-speech labels from the same dataset in the same order. It lets the game prioritize grammar words and measure words in deals and show Vietnamese word-type labels when a student selects a card.
- `app/game/data/vi.json` matches those entries by simplified headword and pinyin to up to two glosses from [CVDICT by Phong Phan](https://github.com/ph0ngp/CVDICT), derived from [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), CEDICT © 1997, 1998 Paul Andrew Denisowski. The extracted, shortened gloss data is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Cards with no matching Vietnamese gloss display the English gloss when available.
