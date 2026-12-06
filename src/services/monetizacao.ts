/**
 * Ponto de extensão da monetização.
 * A v1 não mostra anúncio, não cobra e não abre loja.
 * A próxima versão pode implementar estes métodos sem mexer na simulação:
 * - anúncio recompensado que dobra as moedas da partida
 * - loja de skins cosméticas
 * - versão paga sem anúncios (Microsoft Store / Play), apontando para cá
 */
export interface RewardedAdResult {
  recompensaDobrada: boolean;
}

export const monetizacao = {
  async anuncioRecompensado(): Promise<RewardedAdResult> {
    return { recompensaDobrada: false };
  },
  abrirLoja(): void {
    /* vazio de propósito na v1 */
  },
};
