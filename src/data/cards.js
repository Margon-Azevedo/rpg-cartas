export const CARDS = [
  {
    id: 1,
    name: "Se esconder",
    character: "Carta da Lívia",
    type: "Ação",
    description:
      "Pode realizar 2 ações: Em vista (despista com risco de penalidade) ou Fora de vista (imune a localização neste turno).",
  },
  {
    id: 2,
    name: "Fuga",
    character: "Leopoldo",
    type: "Ação",
    description:
      "O agente realiza um teste de atletismo se distanciando da criatura.",
  },
  {
    id: 3,
    name: "Bloquear",
    character: "Carta Pietra",
    type: "Reação",
    description:
      "Caso a criatura ataque o agente, reduz em 2d8 o dano tomado.",
    effect: "dice",
    dice: "2d8",
  },
  {
    id: 4,
    name: "Esquivar",
    character: "Carta Alfred",
    type: "Reação",
    description:
      "Caso a criatura ataque o agente, ele aumenta em +10 sua defesa.",
  },
  {
    id: 5,
    name: "Contra-atacar",
    character: "Carta Akabe",
    type: "Reação",
    description:
      "Caso a criatura ataque, role um Clash; se ganhar, evita o ataque e a criatura perde 1 ação na próxima rodada.",
  },
  {
    id: 6,
    name: "Atacar",
    character: "Carta Lee",
    type: "Ação",
    description:
      "O agente realiza um ataque na criatura tirando 1 de seus pontos de ação.",
  },
  {
    id: 7,
    name: "Troca de lugar",
    character: "Roberto",
    type: "Ação",
    description: "2 Agentes trocam de lugar com um ritual de energia.",
  },
  {
    id: 8,
    name: "Enganar",
    character: "Maurício",
    type: "Ação",
    description:
      "Realiza um teste de enganação tentando redirecionar a criatura para outra direção.",
  },
  {
    id: 9,
    name: "Atrair",
    character: "James",
    type: "Ação",
    description:
      "Realiza um teste para atrair a criatura para um local ou para você.",
  },
  {
    id: 10,
    name: "Revelação",
    character: "Simon",
    type: "Ação",
    description: "Recebe uma dica da ação da criatura nesta rodada.",
  },
  {
    id: 11,
    name: "Compre 2",
    character: "Lorenzo",
    type: "Ação",
    description: "Compre 2 cartas imediatamente.",
    effect: "draw2",
  },
  {
    id: 12,
    name: "Sincronia",
    character: "Antônio",
    type: "Ação",
    description:
      "Os agentes podem usar as cartas uns dos outros neste turno (escolha qualquer carta).",
    effect: "sincronia",
  },
  {
    id: 13,
    name: "Procurar",
    character: "Carta Lia",
    type: "Ação",
    description:
      "Realize um teste de investigação para encontrar a localização de um dos livros.",
  },
  {
    id: 14,
    name: "Localizar",
    character: "Laura",
    type: "Ação",
    description:
      "Recebe automaticamente a localização de um dos livros.",
  },
  {
    id: 15,
    name: "Teleporte arriscado",
    character: "Genevieve",
    type: "Ação",
    description:
      "Recebe um livro instantaneamente, porém a criatura recebe +3 pontos na próxima rodada.",
  },
  {
    id: 16,
    name: "Empenho",
    character: "Bethany",
    type: "Ação",
    description: "Recebe +5 em qualquer teste nessa rodada.",
  },
  {
    id: 17,
    name: "Nem a pau",
    character: "FLYNN",
    type: "Ação",
    description:
      "Impede que a criatura realize uma ação nível 3 nesta rodada.",
  },
  {
    id: 18,
    name: "Cura rápida",
    character: "Philippe",
    type: "Ação",
    description: "Cura 3d6 de vida de ambos os jogadores.",
    effect: "dice",
    dice: "3d6",
  },
  {
    id: 19,
    name: "Joker",
    character: "Augusto",
    type: "Ação",
    description:
      "Copie uma carta do outro jogador (selecione qualquer carta do jogo).",
    effect: "joker",
  },
  {
    id: 20,
    name: "Golpe crítico",
    character: "Criança perdida",
    type: "Ação",
    description:
      "Ataque crítico: criatura perde 2 ações, mas você não age nesta rodada (pode apenas reagir).",
  },
  {
    id: 21,
    name: "Irime",
    character: "Irime",
    type: "Ação",
    description:
      "Caso essa carta seja usada 3 vezes no mesmo turno, a criatura perde uma habilidade permanentemente.",
    effect: "irime",
  },
  {
    id: 22,
    name: "Meriel",
    character: "Meriel",
    type: "Ação",
    description:
      "O jogador faz um teste de intimidação para tentar afastar a criatura.",
  },
  {
    id: 23,
    name: "Raziel",
    character: "Raziel",
    type: "Ação",
    description:
      "Realiza um ataque, fazendo a criatura perder 1 ponto e restaurando 2d8 de vida.",
    effect: "dice",
    dice: "2d8",
  },
  {
    id: 24,
    name: "Bog-da",
    character: "Bog-da",
    type: "Ação",
    description: "Permite que o agente se teleporte para um local em vista.",
  },
  {
    id: 25,
    name: "Aldebrand",
    character: "Aldebrand",
    type: "Reação",
    description:
      "Ao zerar a vida, use essa carta para recuperar 1 de vida.",
  },
  {
    id: 26,
    name: "Ruth",
    character: "Ruth",
    type: "Ação",
    description:
      "Fica intangível, porém descarta todas as cartas (essa carta só pode ser usada como carta inicial).",
    effect: "ruth",
  },
  {
    id: 27,
    name: "Sarafiel",
    character: "Sarafiel",
    type: "Ação",
    description:
      "Jogue 1d4: caso resultado par, controle a rodada da criatura; caso ímpar, ela fica com a sua.",
    effect: "dice",
    dice: "1d4",
    diceOutcome: "evenOdd",
  },
  {
    id: 28,
    name: "Lub dub",
    character: "Lub dub",
    type: "Ação / Reação",
    description:
      "Pode bloquear uma habilidade da criatura por 1 rodada.",
  },
  {
    id: 29,
    name: "Linus",
    character: "Linus",
    type: "Ação",
    description:
      "Planta uma armadilha que prende a criatura no local por 1 rodada.",
  },
  {
    id: 30,
    name: "Hebert",
    character: "Hebert",
    type: "Ação",
    description:
      "Ao usar a carta do Hebert, o jogador tem direito de fazer uma pergunta simples ao mestre (apenas 1 carta do Hebert pode ser usada por turno).",
  },
];

export const CARD_BY_ID = new Map(CARDS.map((card) => [card.id, card]));

export const CARD_IDS = CARDS.map((card) => card.id);

export const TOTAL_CARDS = CARDS.length;

export function getCard(cardId) {
  return CARD_BY_ID.get(cardId) || null;
}
