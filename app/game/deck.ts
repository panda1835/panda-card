import { randomInt } from "node:crypto";
import hsk from "./data/hsk.json";
import vietnamese from "./data/vi.json";
import { HAND_SIZE, type Card } from "./protocol";

const words = hsk as unknown as readonly (readonly [string, string, number, string | null])[];
const meanings: Partial<Record<number, string>> = vietnamese;
const baseId = (id: number) => id % words.length;
const bandFor = (level: number) => Math.min(level, 7);

type Deck = { deck: number[]; discard: number[] };
const beginnerIds = new Map(words.flatMap(([word, , band], id) => band === 1 ? [[word, id] as const] : []));
const idFor = (word: string) => {
  const id = beginnerIds.get(word);
  if (id === undefined) throw new Error(`Word missing from the HSK 1 deck: ${word}`);
  return id;
};
const subjects = new Set(["我", "你", "他", "她", "我们", "他们", "老师", "同学", "朋友", "学生", "孩子", "妈妈"].map(idFor));
const extenders = new Set(["想", "要", "会", "能", "可以", "也", "不", "了", "吗", "今天", "明天", "昨天", "现在"].map(idFor));
const pairs = [
  ["喝", "茶"], ["喝", "水"], ["喝", "牛奶"],
  ["吃", "米饭"], ["吃", "饺子"], ["吃", "苹果"], ["吃", "面包"],
  ["看", "书"], ["看", "电影"], ["看", "电视"],
  ["听", "歌"], ["听", "汉语"], ["说", "汉语"], ["说", "中文"],
  ["学", "汉语"], ["写", "汉字"], ["写", "名字"],
  ["买", "水果"], ["买", "衣服"], ["买", "手机"],
  ["去", "学校"], ["去", "超市"], ["去", "书店"], ["去", "医院"],
  ["喜欢", "猫"], ["喜欢", "狗"], ["喜欢", "包子"],
  ["有", "电脑"], ["有", "时间"], ["有", "问题"],
  ["找", "工作"], ["认识", "医生"],
].map(([verb, object]) => [idFor(verb), idFor(object)] as const);

const buildingWords = new Set([...subjects, ...extenders, ...pairs.flat()]);

function shuffle(cards: number[]) {
  for (let index = cards.length - 1; index > 0; index--) {
    const other = randomInt(index + 1);
    [cards[index], cards[other]] = [cards[other], cards[index]];
  }
  return cards;
}

export function makeDeck(level: number) {
  const band = bandFor(level);
  const deck = words.flatMap((word, id) => word[2] <= band ? [id] : []);
  // Common words can appear in multiple hands. Each copy has its own card ID.
  for (const word of buildingWords) {
    for (let copy = 1; copy <= 3; copy++) deck.push(word + copy * words.length);
  }
  return shuffle(deck);
}

export function cardWord(id: number) {
  return words[baseId(id)][0];
}

export function card(id: number): Card {
  const index = baseId(id);
  const [word, pinyin, , english] = words[index];
  return { id, word, pinyin, meaning: meanings[index] ?? english, meaningLanguage: meanings[index] ? "vi" : "en" };
}

export function drawCard(piles: Deck) {
  if (!piles.deck.length) piles.deck = shuffle(piles.discard.splice(0));
  return piles.deck.pop();
}

type Match = (id: number) => boolean;

function takeMatching(piles: Deck, matches: Match) {
  const inDeck = piles.deck.findLastIndex(matches);
  if (inDeck >= 0) return piles.deck.splice(inDeck, 1)[0];
  const inDiscard = piles.discard.findLastIndex(matches);
  return inDiscard >= 0 ? piles.discard.splice(inDiscard, 1)[0] : undefined;
}

export function refillHand(piles: Deck, hand: number[], level: number) {
  if (hand.length >= HAND_SIZE) return;
  const owned = new Set(hand.map(baseId));
  const available = new Set([...piles.deck, ...piles.discard].map(baseId));
  const take = (matches: Match) => {
    const id = takeMatching(piles, (item) => !owned.has(baseId(item)) && matches(baseId(item)));
    if (id !== undefined) {
      owned.add(baseId(id));
      hand.push(id);
    }
  };

  if (![...subjects].some((id) => owned.has(id))) take((id) => subjects.has(id));

  const hasPair = pairs.some(([verb, object]) => owned.has(verb) && owned.has(object));
  if (hand.length < HAND_SIZE && !hasPair) {
    const missing = pairs.flatMap(([verb, object]) => {
      if (owned.has(verb) && available.has(object)) return [object];
      if (owned.has(object) && available.has(verb)) return [verb];
      return [];
    });
    if (missing.length) {
      take((id) => missing.includes(id));
    } else if (hand.length <= HAND_SIZE - 3) {
      const candidates = pairs.filter(([verb, object]) => available.has(verb) && available.has(object));
      if (candidates.length) {
        const [verb, object] = candidates[randomInt(candidates.length)];
        take((id) => id === verb);
        take((id) => id === object);
      }
    }
  }

  if (hand.length < HAND_SIZE - 1 && ![...extenders].some((id) => owned.has(id))) {
    take((id) => extenders.has(id));
  }

  const band = bandFor(level);
  while (hand.length < HAND_SIZE) {
    const id = takeMatching(piles, (item) => {
      const index = baseId(item);
      return words[index][2] === band && !buildingWords.has(index) && !owned.has(index);
    }) ?? drawCard(piles);
    if (id === undefined) throw new Error("Bộ bài đã hết.");
    owned.add(baseId(id));
    hand.push(id);
  }
}
