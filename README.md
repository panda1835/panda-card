# Ghép Câu

A cooperative Mandarin card game for Vietnamese-speaking classes. One teacher hosts a room, shares its link or six-character code, and marks the students' work. The room supports 2–12 students plus the teacher. Room settings offer HSK 1–9 and a timer of 1–60 minutes, with 10 minutes selected by default.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000 to create a room. To play across networks, run `npm run build` and `npm start` on a reachable Node server and share the URL for that server. Run one app process with a persistent, writable room directory. It defaults to `.game-rooms/` and can be set with `GHEP_CAU_ROOM_DIR`. Browser sessions can resume after refreshing the same tab. The room state is saved on the server.

## Play

- Deal each student six private cards from one deck. The opening deal combines a subject, a matching verb and object, a word that can extend the sentence, and vocabulary from the selected HSK band. Common words have extra copies, and refills use open slots to replace useful combinations where possible.
- On each turn, the active student inserts one card in any slot in the line. Any student can submit the line between turns. An accepted phrase or sentence scores one point per word card. The teacher decides placement disputes and approves a rescue draw after inspecting the active player's hand.
- If the player cannot place their one rescue card, the teacher can confirm the loss of that line. Banked points stay. Clear the line and refill hands to six after each score or loss.
- At time expiry, resolve pending rulings and any rescue already drawn, then submit the final line or end the round.

## Data

The deck contains the selected HSK vocabulary and earlier levels. The HSK 3.0 syllabus has one shared advanced vocabulary band for selections 7, 8 and 9. The two data files are kept separately for attribution and licensing.

- `app/game/data/hsk.json` keeps the simplified headword, pinyin, band and English gloss from [hsk3-vocabulary by Yujay, version 2026.11.7](https://hanzidrill.com/open-data), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The bundled deck includes all 11,000 entries from the main vocabulary list.
- `app/game/data/vi.json` matches those entries by simplified headword and pinyin to up to two glosses from [CVDICT by Phong Phan](https://github.com/ph0ngp/CVDICT), derived from [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict), CEDICT © 1997, 1998 Paul Andrew Denisowski. The extracted, shortened gloss data is distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Cards with no matching Vietnamese gloss display the English gloss when available.
