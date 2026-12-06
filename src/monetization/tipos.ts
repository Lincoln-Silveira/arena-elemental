export interface PacoteCristais {
  id: "punhado" | "bolsa" | "bau" | "tesouro";
  nome: string;
  cristais: number;
  /** Preço de exemplo. O pagamento real está desligado. */
  preco: string;
}

export const PACOTES: readonly PacoteCristais[] = [
  { id: "punhado", nome: "Punhado", cristais: 80, preco: "R$ 4,90" },
  { id: "bolsa", nome: "Bolsa", cristais: 250, preco: "R$ 12,90" },
  { id: "bau", nome: "Baú", cristais: 700, preco: "R$ 29,90" },
  { id: "tesouro", nome: "Tesouro", cristais: 2000, preco: "R$ 69,90" },
];

export interface ResultadoCompra {
  liberado: false;
  aviso: string;
}

/**
 * Ponto único para plugar depois Google Play Billing, Microsoft Store ou pagamento web.
 * Na v0.3.0 nenhuma compra é cobrada e nenhum SDK entra no projeto.
 */
export interface Pagamentos {
  comprarPacote(id: PacoteCristais["id"]): Promise<ResultadoCompra>;
}
