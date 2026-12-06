# Créditos

Arena Elemental é um jogo original. A arte da arena, os ícones, o manifesto e os efeitos sonoros foram feitos para este projeto. Não há personagem, marca ou asset de terceiro.

## Arte

As células são desenhadas no código, a partir da paleta de cada material. Os ícones do PWA (`public/favicon.png`, `public/icon-192.png`, `public/icon-512.png`) saem do script `scripts/generate-icons.mjs`, também original. O ícone e a splash do Android, e o ícone do aplicativo de computador, saem de `scripts/generate-brand.mjs` e do comando `tauri icon`, a partir da mesma paleta. Nada foi copiado da capa do episódio: ela serviu só de referência de cor, de enquadramento e de tipografia.

## Som

Os efeitos e as duas trilhas saem do WebAudio nos arquivos `src/services/audio.ts` e `src/services/musica.ts`: onda e ruído sintetizados na hora. Não foi usado pacote de amostras, inclusive não foi usado o Kenney nem qualquer biblioteca CC0 de áudio.

## Fontes

- [Outfit](https://fonts.google.com/specimen/Outfit), de Rodrigo Fuenzalida. Licença SIL Open Font License 1.1. Empacotada por [@fontsource/outfit](https://fontsource.org/fonts/outfit).
- [Chakra Petch](https://fonts.google.com/specimen/Chakra+Petch), de Cadson Demak. Licença SIL Open Font License 1.1. Empacotada por [@fontsource/chakra-petch](https://fontsource.org/fonts/chakra-petch).

Os arquivos de licença acompanham esses pacotes em `node_modules` depois do `npm install`.

## Programas

- [Phaser 3](https://phaser.io/), licença MIT.
- [Vite](https://vite.dev/), [TypeScript](https://www.typescriptlang.org/) e [Vitest](https://vitest.dev/), com as licenças dos próprios pacotes.
- ESLint, para o CI.

Nenhum desses programas entra na arte nem no som do jogo.
