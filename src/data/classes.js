export const CLASSES = [
  {
    id: "portador",
    name: "Portador",
    passive:
      "Absorve os itens necessários para vencer a mecânica. Pode gastar 1 PE para cada 5 de dano que deseja reduzir.",
  },
  {
    id: "militar",
    name: "Militar",
    passive:
      "Compra 1 carta imediatamente sempre que tirar pontos de ação da criatura.",
  },
  {
    id: "magnata",
    name: "Magnata",
    passive:
      "Pode gastar 1 PE a qualquer momento para comprar 1 carta imediatamente do baralho.",
  },
  {
    id: "jardineiro",
    name: "Jardineiro",
    passive:
      "Sempre que usar ou receber um efeito de cura, recupera +1d6 de vida extra (e pode gastar 1 PE para curar 1d6).",
  },
];

export const CLASS_BY_ID = new Map(CLASSES.map((item) => [item.id, item]));

export const DEFAULT_CLASS_ID = CLASSES[0].id;

export function getClass(classId) {
  return CLASS_BY_ID.get(classId) || CLASS_BY_ID.get(DEFAULT_CLASS_ID);
}
