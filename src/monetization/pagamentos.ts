import type { PacoteCristais, Pagamentos, ResultadoCompra } from "./tipos";

const AVISO = "Em breve. O pagamento real ainda não está ligado. Cristais não viram dinheiro.";

export const pagamentos: Pagamentos = {
  comprarPacote(_id: PacoteCristais["id"]): Promise<ResultadoCompra> {
    return Promise.resolve({ liberado: false, aviso: AVISO });
  },
};
