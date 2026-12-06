import "@fontsource/outfit/400.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/800.css";
import "@fontsource/chakra-petch/600.css";
import "@fontsource/chakra-petch/700.css";
import "./styles.css";
import Phaser from "phaser";
import { App } from "./app/App";
import { ArenaScene } from "./render/ArenaScene";
import { monetizacao } from "./services/monetizacao";

async function main(): Promise<void> {
  await document.fonts.ready;
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: "palco",
    backgroundColor: "#05070e",
    pixelArt: true,
    banner: false,
    audio: { noAudio: true },
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: window.innerWidth,
      height: window.innerHeight,
    },
    scene: [ArenaScene],
    input: { activePointers: 2 },
  });

  game.events.once("arena-pronta", (scene: ArenaScene) => {
    // A loja não abre na v1. O método continua aqui para skins e a versão paga.
    void monetizacao.abrirLoja;
    const app = new App(scene);
    app.start();
  });

  if (import.meta.env.PROD && "serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => undefined);
    });
  }
}

void main();
