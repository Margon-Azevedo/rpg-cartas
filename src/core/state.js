import { CARD_BY_ID, TOTAL_CARDS } from "../data/cards.js";
import { CLASS_BY_ID } from "../data/classes.js";

export const STATE_VERSION = 1;

function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateState(raw) {
  if (!isPlainObject(raw)) return null;
  if (raw.version !== STATE_VERSION) return null;

  const playerCount = Number(raw.playerCount);
  if (!Number.isInteger(playerCount) || playerCount < 1 || playerCount > 4) {
    return null;
  }

  if (!Array.isArray(raw.players) || raw.players.length !== playerCount) {
    return null;
  }

  if (!Array.isArray(raw.deck)) return null;
  if (new Set(raw.deck).size !== raw.deck.length) return null;
  if (!raw.deck.every((cardId) => CARD_BY_ID.has(cardId))) return null;

  const state = {
    version: STATE_VERSION,
    playerCount,
    players: [],
    deck: raw.deck.slice(),
    uid: Number.isInteger(raw.uid) ? raw.uid : 0,
  };

  const seenPlayerIds = new Set();
  const seenUids = new Set();
  const normalHandCardIds = [];

  for (const rawPlayer of raw.players) {
    if (!isPlainObject(rawPlayer)) return null;
    if (typeof rawPlayer.id !== "string" || !rawPlayer.id) return null;
    if (seenPlayerIds.has(rawPlayer.id)) return null;
    seenPlayerIds.add(rawPlayer.id);

    if (!CLASS_BY_ID.has(rawPlayer.classId)) return null;
    if (!Array.isArray(rawPlayer.hand)) return null;

    const player = {
      id: rawPlayer.id,
      name:
        typeof rawPlayer.name === "string" && rawPlayer.name.trim()
          ? rawPlayer.name.trim().slice(0, 40)
          : `Jogador ${state.players.length + 1}`,
      classId: rawPlayer.classId,
      hand: [],
      irimeUses:
        Number.isInteger(rawPlayer.irimeUses) && rawPlayer.irimeUses >= 0
          ? rawPlayer.irimeUses
          : 0,
      usedThisRound:
        Number.isInteger(rawPlayer.usedThisRound) &&
        rawPlayer.usedThisRound >= 0
          ? rawPlayer.usedThisRound
          : 0,
    };

    for (const rawInstance of rawPlayer.hand) {
      if (!isPlainObject(rawInstance)) return null;
      if (!Number.isInteger(rawInstance.uid) || rawInstance.uid <= 0) {
        return null;
      }
      if (seenUids.has(rawInstance.uid)) return null;
      seenUids.add(rawInstance.uid);

      if (!CARD_BY_ID.has(rawInstance.cardId)) return null;
      if (typeof rawInstance.kept !== "boolean") return null;
      if (typeof rawInstance.copied !== "boolean") return null;
      if (
        rawInstance.source !== null &&
        typeof rawInstance.source !== "string"
      ) {
        return null;
      }

      if (!rawInstance.copied) normalHandCardIds.push(rawInstance.cardId);

      player.hand.push({
        uid: rawInstance.uid,
        cardId: rawInstance.cardId,
        kept: rawInstance.kept,
        copied: rawInstance.copied,
        source: rawInstance.source ?? null,
      });
    }

    state.players.push(player);
  }

  const allNormalIds = [...state.deck, ...normalHandCardIds];
  if (allNormalIds.length !== TOTAL_CARDS) return null;
  if (new Set(allNormalIds).size !== TOTAL_CARDS) return null;

  const maxUid = seenUids.size > 0 ? Math.max(...seenUids) : 0;
  state.uid = Math.max(state.uid, maxUid);

  return state;
}
