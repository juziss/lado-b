# Lado B · Handoff de design

Estante de discos social. Stack: **React + Tailwind + Framer Motion**. Desktop primeiro, responsivo.
Design de referência: canvas "Lado B" (páginas *Telas* e *Sistema e handoff*).

## Prompt sugerido para o Claude Code

> Crie o front-end do Lado B em React + Vite + TypeScript + Tailwind + Framer Motion seguindo o HANDOFF.md.
> Comece por: (1) tokens no tailwind.config e `src/styles/ladob.css`; (2) o componente `<Vinyl>` com todos os materiais;
> (3) `<Sidebar>`; (4) as telas na ordem: Landing, Login/Cadastro, Buscar, Minha estante, Detalhe do álbum,
> Amigos, Recomendação da semana, Compatibilidade. Use dados mock em `src/mocks/` (capas em `public/covers`).
> Respeite prefers-reduced-motion e alvos de toque de 44px.

## Estrutura sugerida

```
src/
  styles/ladob.css          # @font-face, papel, classes do vinil (deste pacote)
  components/
    vinyl/Vinyl.tsx         # material, format, size, color, color2, texture, cover, spinning
    vinyl/Tonearm.tsx
    layout/Sidebar.tsx
    album/AlbumCard.tsx  album/ShelfSpine.tsx  album/RatingStars.tsx
    social/OpinionCard.tsx  social/RecommendationNote.tsx  social/CompatVenn.tsx
    player/PreviewPlayer.tsx  player/MiniPlayer.tsx
    ui/Button.tsx  ui/Input.tsx  ui/Chip.tsx  ui/EmptyState.tsx  ui/Skeleton.tsx  ui/ErrorState.tsx
  pages/ Landing  Auth  Search  Shelf  Album  Friends  Weekly  Compat
  mocks/ albums.ts  friends.ts
public/ fonts/  textures/  covers/
```

## Tokens (tailwind.config.js → theme.extend)

```js
colors: {
  creme:   { 50:'#FFF7EC', 100:'#FFEAD6', 200:'#F4DCC0', 300:'#E7C8A2' },
  cafe:    { 900:'#2B140A', 800:'#3E1E0F', 700:'#562915', 500:'#7A4A30', 300:'#B08B6E' },
  laranja: { 700:'#C44C18', 500:'#EE6F34' },
  mostarda:{ 500:'#F0A224', 300:'#FFBF52' },
  vinho:   { 800:'#5E1621', 700:'#7A1F2B', 500:'#D13955' },
  rosa:    { 300:'#FCA6AF' },
  oliva:   { 800:'#3A3D1E', 700:'#4C5028', 500:'#6E7340', 300:'#A9AD6E' },
},
fontFamily: {
  display: ['Fraunces', 'Georgia', 'serif'],      // títulos; SOFT 100, WONK 1
  script:  ['Laelia', 'Fraunces', 'cursive'],     // marca e bilhetes, nunca em texto corrido
  body:    ['"Libre Franklin"', 'Arial', 'sans-serif'],
  mono:    ['"Courier Prime"', 'monospace'],      // etiquetas em caixa alta, tracking .14em
},
fontSize: {
  'display-xl': ['64px', { lineHeight: '0.95', letterSpacing: '-0.02em' }],
  'display-lg': ['44px', { lineHeight: '1' }],
  h2: ['30px', '1.1'], h3: ['22px', '1.15'],
  'body-lg': ['18px', '1.55'], body: ['16px', '1.55'], 'body-sm': ['14px', '1.45'],
  label: ['12px', { letterSpacing: '0.14em' }],
},
spacing: base 4 (4, 8, 12, 16, 24, 32, 48, 64, 96),
borderRadius: { xs:'2px', sm:'4px', md:'10px', lg:'18px', pill:'999px' },
boxShadow: {
  print: '4px 4px 0 #562915', 'print-sm': '2px 2px 0 #562915',
  sleeve: '0 1px 0 rgba(255,255,255,.5) inset, 0 14px 22px -14px rgba(43,20,10,.55)',
  disc: '0 22px 34px -18px rgba(43,20,10,.6), 0 3px 6px rgba(43,20,10,.18)',
},
transitionTimingFunction: { needle: 'cubic-bezier(.3,.7,.2,1)' },
```

Semântica: fundo `creme-100` com textura de papel, superfície `creme-50`, texto `cafe-700`/`cafe-900`,
acento `laranja-700`, foco `mostarda-500` (anel 3px), erro `vinho-700`, sucesso `oliva-500`.

Google Fonts: `Fraunces:ital,opsz,wght,SOFT,WONK@0,9..144,300..900,0..100,0..1;1,9..144,300..900,0..100,0..1`,
`Libre Franklin:ital,wght@0,400..800;1,400..800`, `Courier Prime:wght@400;700`.

## `<Vinyl>`: camadas

```
.vinyl (aspect-square, rounded-full, width = size × escala do formato)
  shadow                         shadow-disc; colorida nos translúcidos
  disc        (gira)             material + máscara do furo
    img textura                  splatter / marble / picture
    wobble                       conic sutil: a rotação "lê" no preto
    grooves                      repeating-radial-gradient + 3 faixas entre músicas
  liquid      (não gira)         só liquid-filled: líquido + glitter animado
  label       (gira)             capa do álbum, furo mascarado
  sheen       (fixo)             conic-gradient; ângulo = --sheen (ponteiro)
  rim
```

| formato | escala | selo (raio) | furo (raio) | rpm |
|---|---|---|---|---|
| 12" | 1 | 33% | 2,4% | 33⅓ (1,8 s/volta) |
| 10" | 0,833 | 40% | 2,8% | 33⅓ |
| 7"  | 0,583 | 50% | 21% | 45 (1,33 s/volta) |

Materiais: `black`, `translucent` (cor com alfa, mostra o que está atrás), `splatter`, `marble`,
`half` (linear-gradient 50/50, ângulo configurável), `liquid` (líquido + glitter que escorre sozinho),
`picture` (imagem é o disco). O CSS completo está em `styles/ladob.css`.

## Movimento (Framer Motion)

- **Girar e parar no ponto exato**: `useMotionValue` + `useAnimationFrame` somando `dt * 0.2` graus (33⅓ rpm) só quando `playing`. Não use `animate={{ rotate: 360 }}` com repeat, porque ele volta ao zero ao pausar.
- **Brilho**: `useSpring` no ângulo `--sheen`, alimentado por `onPointerMove`.
- **Braço**: `rotate: down ? 2 : -18`, `transition: { duration: .9, ease: [.3,.7,.2,1] }`.
- **Landing**: grade 30×16 de mini vinis. O ponteiro acende células num raio de ~2,2 (com ruído). Entrada com spring rápido e atraso `dist × 40ms`; apaga depois de 900 a 1400 ms e volta a ponto (escala 0,14) em 0,9 s. Sem ponteiro por 2,5 s, um caminho Lissajous anima sozinho.
- **Lombadas**: hover desliza 8px; a ativa fica 18px para fora com sombra impressa.
- **Estante**: lombada abre de 38px para 214px mostrando a capa.
- `prefers-reduced-motion`: discos param, só opacidade e cor mudam.

## Responsivo

- ≥ 1280px: menu 264px fixo à esquerda.
- 768 a 1279px: trilho recolhido de 92px (lombadas só com ícone), botão para expandir.
- < 768px: menu em gaveta; grades com 2 colunas; Venn com `scale()`.

## Acessibilidade

Alvos de 44px; `aria-current="page"` na lombada ativa; `aria-pressed` em favoritar, filtros e seguir;
estrelas como botões com rótulo "N estrelas"; barra da prévia com `role="progressbar"`;
discos decorativos com `aria-hidden`; contraste de texto 4,5:1 (creme sobre vinho/café, café sobre creme).

## Estados

Vazio (estante sem discos), carregando (skeleton + vinil girando "Baixando a agulha…"),
erro ("A agulha pulou.", disco riscado, botão tentar de novo), prévia tocando e pausada (mini player).

## Dados

- Prévias de 30 s: APIs como a do Deezer e a do iTunes Search trazem preview por faixa. Verifique os termos.
- Cor dominante: extrair da capa no cliente e escurecer até o creme ter 4,5:1 sobre ela.
- Compatibilidade: média ponderada de artistas em comum, gêneros (interseção mínima) e proximidade de notas.
- Álbuns, artistas e capas do design são fictícios.
