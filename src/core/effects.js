import { discardAllHand, drawCards, getPlayer } from "./deck.js";

export function rollDice(notation, rng = Math.random) {
  const match = /^(\d+)d(\d+)$/i.exec(String(notation).trim());
  if (!match) return { rolls: [], total: 0 };

  const count = Math.max(1, Number(match[1]));
  const sides = Math.max(1, Number(match[2]));
  const rolls = Array.from(
    { length: count },
    () => 1 + Math.floor(rng() * sides),
  );
  const total = rolls.reduce((sum, value) => sum + value, 0);

  return { rolls, total };
}

export function resolveEffect(state, playerId, card, { rng = Math.random } = {}) {
  switch (card.effect) {
    case "draw2": {
      const result = drawCards(state, playerId, 2, rng);
      return {
        type: "draw",
        message:
          result.drawn.length > 0
            ? `Compre 2: ${result.drawn.length} carta(s) comprada(s).`
            : "Compre 2: o monte está vazio.",
      };
    }

    case "irime": {
      const player = getPlayer(state, playerId);
      if (!player) return { type: "info", message: "Jogador não encontrado." };

      player.irimeUses += 1;
      const uses = player.irimeUses;
      return {
        type: uses >= 3 ? "warning" : "info",
        message:
          uses >= 3
            ? `Irime usada ${uses} vezes nesta rodada. A criatura perde uma habilidade permanentemente!`
            : `Irime usada ${uses} vez(es) nesta rodada.`,
      };
    }

    case "ruth": {
      const count = discardAllHand(state, playerId, rng);
      return {
        type: "warning",
        message: `Ruth descartou ${count} carta(s) da mão.`,
      };
    }

    case "dice": {
      const roll = rollDice(card.dice, rng);
      if (roll.rolls.length === 0) {
        return {
          type: "warning",
          message: `${card.name}: notação de dados inválida (${card.dice || "vazia"}).`,
        };
      }

      let message = `${card.name}: ${card.dice} = [${roll.rolls.join(", ")}] (total ${roll.total}).`;

      if (card.diceOutcome === "evenOdd") {
        message +=
          roll.total % 2 === 0
            ? " Par: você controla a rodada da criatura."
            : " Ímpar: a criatura fica com a sua rodada.";
      }

      return { type: "dice", message };
    }

    case "sincronia":
    case "joker":
      return { type: "picker", picker: card.effect };

    default:
      return {
        type: "info",
        message: `${card.name}: aplique o efeito na mesa.`,
      };
  }
}
