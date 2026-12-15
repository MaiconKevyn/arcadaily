# Arte do Clube Solar

A identidade visual do Clube Solar usa ilustrações 3D táteis individuais em WebP otimizado (`art/card-*.webp` e `art/sunset.webp`) para todos os sete jogos e o cabeçalho panorâmico, mantendo proporção íntegra em qualquer tela sem recortes distorcidos. As cinco artes originais (*Echo, Solo, Mosaic, Prism, Pulse*) preservam as ilustrações da proposta 4 aprovada (limpas e sem textos ou botões embutidos), e as artes 3D de **Memória** e **Palavra** foram geradas na mesma paleta, iluminação quente mediterrânea e acabamento tátil suave. A fonte Fredoka é redistribuída com sua licença OFL. Os controles, selos, calendário e tabuleiros são vetoriais locais.

## Memória e Palavra (artes 3D dos cards)

- **card-memoria.webp:** Três cartas 3D arredondadas em leque suave (verso laranja com estrela dourada, verso azul-oceano com brilho e frente creme com coração coral 3D) sobre fundo creme quente uniforme (`#f9e8d0`), sem textos ou botões.
- **card-palavra.webp:** Três blocos de letras 3D táteis arredondados em verde-turquesa (`S`), âmbar dourado (`O`) e coral (`L`) com relevo creme sobre fundo creme quente uniforme (`#f9e8d0`), sem textos extras ou botões.

## Baralhos e formas internas

A **Memória** conta com quatro baralhos vetoriais multicamada locais (*Clube Solar, Frutas, Oceano e Cosmos*, com 12 figuras cada), e o **Solo** conta com três conjuntos temáticos (*Clássico, Praia e Cosmos*) com centróides ajustados por silhueta. Todas as animações respeitam `prefers-reduced-motion` e os timbres são sintetizados localmente via Web Audio.

O ícone do Android e o cenário sem texto foram gerados com a ferramenta de imagens integrada ao Codex, usando a proposta 4 como referência. Estes foram os pedidos finais.

## Ícone

Create the single square full-bleed production Android launcher icon artwork, using the exact mascot in this reference as its subject. The orange rounded five-pointed star with premium off-white over-ear headphones and glossy black sunglasses, no mouth and no limbs, same delightful warm detailed 3D soft material and curved body, slightly leaning, centered and iconic. All five tips and the headphones must fit inside the center 72% of the canvas width and 72% height to leave room for Android cropping to circular icon. Rich apricot-gold sunset with peach sand and orange-red horizon at the base, gentle luminous rim light, simple smooth backdrop, beautiful directional shadows. Highly legible at small sizes. No UI, no lettering, no type, no logos, no rounded rectangle background, no frame. Square edge-to-edge with background color reaching right out to all four corners.

## Cenário

Create a production landscape 2:1 panoramic illustration. Extract and reconstruct ONLY the top background banner of this approved home screen. It must be the beautiful Mediterranean sunset scene with the exact same star. Keep the original details, lighting, colors and composition, just erase ALL typography, controls, panels and numbers. The orange star with cool black sunglasses and cream headphones without mouth or arms lies in the sand reclining at the RIGHT side of the image, the star occupies the rightmost 34% of width and bottom 54% of height, completely visible. The sun low centered over shimmering orange water, peach pink sky upper third, same small distant hills and villas in right background, umbrella canopy peeking in at far left edge, peach sand across bottom. Keep the left center clear and warmly illuminated for future overlay text. Do NOT include any letters, brand, glass of juice, numbers, other characters or UI. This is only a beautiful full bleed 3D background landscape art asset, extra wide. Match the original closely.

## Memória e Palavra

O leque de cartas, os blocos SOL, as figuras das cartas e os teclados são desenhados com CSS e SVG locais. A animação parte de uma pilha central e respeita a preferência por movimento reduzido. Os timbres são sintetizados com Web Audio. As gravações de referência não fazem parte do pacote.

## Palavras

A lista de palpites em `guesses-pt-BR.js` é uma adaptação de [br-utf8.txt, IME-USP](https://users.ime.usp.br/~pf/dicios/), preparada por Paulo Feofiloff a partir do dicionário br.ispell de Ricardo Ueda Karpischek, sob [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.pt-br). Para gerar o arquivo, execute `node scripts/prepare-words.js /caminho/br-utf8.txt`. O script confere a versão do arquivo, seleciona entradas em minúsculas com cinco letras, remove os diacríticos, converte para maiúsculas e elimina duplicatas. A lista pode conter lacunas. As respostas do jogo são selecionadas à parte, preservam a ortografia e também são aceitas como palpites.
