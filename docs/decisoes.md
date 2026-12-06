# Decisões

## Por que Phaser, Capacitor e Tauri

A partida é uma grade de 120×120 que muda doze vezes por segundo, com toque, mouse e tela cheia no celular e no computador. O **Phaser 3** entrega o laço de jogo, o canvas em alta frequência, o filtro de pixel (sem borrar a célula) e o redimensionamento da tela. A simulação não depende dele: mora em `src/sim` e pode rodar em teste, sem navegador.

O **Vite** gera um site estático, com TypeScript e com `base` relativa (`./`). O `dist/` funciona na raiz de um domínio e também num subcaminho.

**Capacitor 8** empacota esse mesmo `dist/` num WebView Android, sem reescrever a partida. O app se chama Arena Elemental e o id é `com.arenaelemental.jogo`. O projeto está em `android/`. Ícone e splash saem da paleta do jogo (`scripts/generate-brand.mjs`). O workflow Release gera um APK de debug, um APK release e um AAB. A assinatura de release usa uma keystore criada na hora do CI, com senha escrita no workflow de propósito: é chave de teste, não entra no repositório e não serve para a Play.

**Tauri 2** empacota a mesma web para Windows, macOS e Linux. O projeto está em `src-tauri/`. O mesmo workflow Release, em três runners, gera NSIS e MSI, deb e AppImage, e dmg. O caminho da Microsoft Store (MSIX) fica documentado no README e não é executado aqui.

Unity ou Godot ficaram de fora: para uma grade que cabe num canvas e que precisa nascer primeiro na web, eles pesam mais do que ajudam. React sozinho também daria, mas o laço, o toque e a escala já vêm resolvidos no Phaser, e a regra do jogo continua isolada.

## Simulação

- Grade 120×120, 12 ticks por segundo, partida de 60 segundos (720 ticks).
- Cada célula olha os oito vizinhos. Vizinho ortogonal pesa 1; diagonal pesa 0,62.
- Vazio é ocupado pelo material com mais pressão, se a liderança for clara, com chance própria do material.
- Na fronteira, quem vence converte. Empate não converte: os dois só disputam o vazio.
- Células de surto e de habilidade ficam travadas por alguns ticks, para o gesto aparecer antes da fronteira comer tudo.
- A arena nasce com uma moldura morta e **fecha quatro vezes** (aos 16 s, 30 s, 44 s e 54 s), engolindo anéis de 8, 8, 10 e 12 células. O miolo final é pequeno de propósito.
- A inteligência também solta surtos e habilidades. A espera entre ações cai ao longo da partida: começa mais lenta e termina quase no ritmo da energia. Isso é a dificuldade crescente.
- A partida acaba no tempo, quando só resta um material, ou quando o humano é eliminado.
- Determinismo: a mesma semente e a mesma sequência de ações nos mesmos ticks produzem a mesma grade. O gerador é um mulberry32. O desenho não entra nessa conta.

Os quatro do cartaz nascem nos cantos. O jogador fica sempre embaixo, à esquerda, para a primeira partida ser legível. No desafio diário a semente da data embaralha quem cai em cada canto, e todo mundo recebe o mesmo embaralhamento.

## Regras de interação

Quatro materiais não cabem no triângulo clássico (água apaga lava, lava derrete gelo, gelo congela água) sem alguém vencer duas vezes ou perder duas. Por isso o ciclo é de quatro: cada um vence um, perde para um e empata com o oposto.

| Material | Vence | Perde para | Empata com |
| --- | --- | --- | --- |
| Água | Lava | Ácido | Gelo |
O ciclo dos quatro primeiros continua: Água apaga Lava, Lava derrete Gelo, Gelo cristaliza Ácido, Ácido corrói Água. Lava empata com Ácido. Água empata com Gelo na conversão direta, mas o choque pode virar neve.

Os oito de escolha têm personalidade nos números: Água e Raio espalham, Gelo, Areia e Metal seguram, Ácido corrói, Lava agride, Planta brota. A lista completa de quem vence quem está em `src/sim/rules.ts`.

## Por que o modo Jogar é uma corrente

Clicar num ponto e esperar a simulação era pouco. Na 0.3.0 o jogador arrasta para apontar a corrente: a expansão do material dele prefere aquela direção. Um toque curto continua soltando o surto, e cada elemento tem duas habilidades. A partida dura 75 segundos e a arena fecha quatro vezes para forçar o encontro. A inteligência também aponta a corrente para quem ela vence. Tremor, partículas, câmera lenta na eliminação e a tela de resultado com jogar de novo fecham o ciclo curto.

## Reações

Quando dois elementos se encostam, uma reação pode nascer um terceiro material, com regra e estatística próprias. Isso muda a partida: a fronteira deixa de ser só “um come o outro”.

| Encontro | Nasce | O que muda |
| --- | --- | --- |
| Lava + Água | Obsidiana | Barreira lenta, quase não anda |
| Água + Gelo | Neve | Abafa a água |
| Ácido + Metal | Ferrugem | Continua comendo o metal |
| Lava + Areia | Vidro | Muro que o raio estilhaça |
| Raio + Água | Vapor | Nuvem rápida e frágil |
| Planta + Lava | Cinzas | Sufoca planta e lava |

A primeira vez de cada reação paga cristais. A tela Reações descobertas guarda a coleção neste aparelho.

## Economia de Cristais

Uma moeda só, os Cristais, salva no aparelho. Não vira dinheiro e não é aposta com dinheiro real. A tela Ajuda diz isso.

Ganhos: vitória e participação no Jogar, bônus diário de 15, bônus do Desafio Diário e 30 a 40 cristais por reação nova. Se o saldo chega a zero, entra uma recarga grátis de 25 para a pessoa não travar.

Gastos: apostas, com multiplicador visível (quem é mais frágil paga mais). A aposta dupla cobre dois elementos e paga menos. Depois do resultado dá para ir à próxima rodada com um toque. Também compram os derivados já descobertos, três paletas e duas molduras. Os preços ficam um pouco acima do que uma partida rende, para a loja continuar desejável.

A loja mostra quatro pacotes de exemplo: Punhado (R$ 4,90), Bolsa (R$ 12,90), Baú (R$ 29,90) e Tesouro (R$ 69,90). O botão abre “em breve”. A interface está em `src/monetization/` para um dia receber Google Play Billing, Microsoft Store ou pagamento web. Nenhum SDK e nenhuma chave entram nesta versão.

## Hospedagem

O site permanente é o Worker da Cloudflare chamado `arena-elemental`, no domínio arenaelemental.com. `npm run build:worker` gera `worker/worker.js` e `worker/deploy-code.js` a partir do `dist/`. Esses dois arquivos gerados ficam fora do git. O script não guarda token nem conta.

### Habilidades

Cada material tem duas, com custo de energia e recarga.

- Lava: Erupção (disco) e Rio (linha).
- Água: Onda (linha larga) e Maré (disco).
- Gelo: Muralha (parede que segura a fronteira) e Nevasca (disco).
- Ácido: Corrosão (linha que fura um pouco quem resiste) e Poça (disco).
- Fogo: Labareda (linha larga) e Estopim (linha fina).
- Areia: Duna (parede) e Tempestade (disco).
- Metal: Blindagem (bloco que demora a cair) e Lança (linha).

O surto é um disco curto, perto do seu território, e crava as células por um instante. Contra quem você vence, pinta. Contra empate, pinta na maioria das vezes. Contra quem você perde, só um pouco — senão o surto apagaria o ciclo.

## Aposta e desafio

A aposta usa sempre Lava, Água, Gelo e Ácido, que é o gancho do vídeo. A cota é 2× para qualquer um. Empate devolve a aposta. Não há dinheiro real.

O desafio diário usa a data civil de Brasília (UTC−3, sem horário de verão). A semente é o hash de `arena-elemental-diario-AAAA-MM-DD`. Ela fixa o mapa, os cantos, o material de quem joga e o comportamento da inteligência se as jogadas forem as mesmas. O texto de compartilhar segue o formato:

`Arena Elemental – Desafio 15/11: venci com 62% de Lava 🔥`

Se não houve vitória, a frase troca “venci” por “fiquei”. O botão usa a Web Share API e, se o aparelho recusar, copia o texto. Se a cópia também falhar, o texto aparece na tela.

## Desenho e som

A grade inteira é pintada num canvas de 120×120 e ampliada com filtro de pixel. Não há um sprite por célula. O brilho de cada célula sai de um hash da posição, então o bloco do mesmo material não fica chapado. Lava e fogo ainda piscam de leve.

O som é gerado no WebAudio (oscilador e ruído). Não há amostra de terceiro. Dá para silenciar, e a escolha fica salva.

## Monetização (não está ligada)

Não há anúncio nem compra nesta versão. O arquivo `src/services/monetizacao.ts` é o gancho:

- `anuncioRecompensado()` hoje devolve “não dobrou”. Quando existir anúncio recompensado de verdade, a mesma chamada pode dobrar as moedas da partida sem mudar a simulação.
- `abrirLoja()` está vazio. Cabe aqui uma loja de skins cosméticas, que não mudam regra nenhuma.

Opções para uma versão seguinte, sem fazer nenhuma delas agora:

1. Anúncio recompensado para dobrar as moedas de uma partida.
2. Skins cosméticas (outras paletas do mesmo material).
3. Versão paga sem anúncios, na Microsoft Store (pelo Tauri) e na Play (pelo Capacitor), para quem quiser o jogo limpo.

As moedas de agora são só do jogo.

## Fora desta entrega

Multiplayer online, contas, login, ranking global, loja de verdade e anúncio real. O CI de todo push continua em lint, teste e build web. Os instaladores de Android e de computador saem só no workflow Release (tag `v*` ou disparo manual) e não são enviados à Play nem à Microsoft Store.
