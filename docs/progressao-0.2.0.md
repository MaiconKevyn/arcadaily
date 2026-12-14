# Arcadaily · Clube Solar

**Relatório de design e validação · 0.1.1 → 0.2.0 · 14/12/2026**

A tela inicial agora oferece uma escolha. **Infinito** abre uma partida de três vidas que continua enquanto houver acertos. **Diário** entrega cinco circuitos iguais para todos na mesma data local. **Treino livre**, no Perfil ou no rodapé dos jogos, permite experimentar outra seleção sem alterar o histórico. As partidas pendentes da versão anterior mantêm as regras originais.

A principal aposta é que o jogador consiga responder a duas perguntas depois de cada tentativa. Onde errei? Qual marca posso superar agora? No Pulse, por exemplo, quem tocou cedo vê o desvio em milissegundos e a posição exata do marcador. Na próxima passagem pode corrigir o gesto.

## Critérios da avaliação

As notas são uma avaliação de design de 0 a 10, com o mesmo peso para os dez critérios. A nota 5 indica uma função básica, 8 indica bom desempenho nos cenários exercitados e 10 exigiria evidência adicional de uso recorrente e testes com pessoas. Os pares mostram **antes → depois**. Diversão e potencial de retenção são hipóteses. Não houve coleta de telemetria, teste A/B com público ou medição de retenção real.

| Critério | Echo | Solo | Mosaic | Prism | Pulse |
|---|---|---|---|---|---|
| Diversão | 5 → 8 | 5 → 8 | 6 → 8 | 6 → 8 | 5 → 8 |
| Desafio | 4 → 9 | 3 → 8 | 5 → 8 | 5 → 8 | 4 → 9 |
| Progressão de dificuldade | 3 → 8 | 2 → 8 | 2 → 8 | 2 → 8 | 3 → 9 |
| Rejogabilidade | 4 → 8 | 4 → 8 | 5 → 8 | 5 → 8 | 4 → 9 |
| Game feel | 5 → 8 | 5 → 8 | 6 → 8 | 6 → 8 | 6 → 9 |
| Sound design | 3 → 8 | 3 → 7 | 3 → 8 | 3 → 8 | 3 → 8 |
| Identidade visual | 8 → 9 | 8 → 9 | 8 → 9 | 8 → 9 | 8 → 9 |
| Responsividade | 7 → 8 | 7 → 8 | 6 → 8 | 7 → 8 | 7 → 8 |
| Qualidade técnica | 7 → 9 | 7 → 9 | 7 → 9 | 7 → 9 | 7 → 9 |
| Potencial de retenção | 4 → 8 | 4 → 8 | 5 → 8 | 5 → 8 | 4 → 8 |
| **Média** | **5,0 → 8,3** | **4,8 → 8,1** | **5,3 → 8,2** | **5,4 → 8,2** | **5,1 → 8,6** |

O Pulse teve o maior ganho de precisão perceptível porque cada toque agora revela direção e distância do erro. No Solo, será especialmente importante observar se os pares com miolo continuam distinguíveis em telas pequenas. Os dois quebra-cabeças ainda dependem de bancos finitos e permitem reconhecimento de estruturas após muitas partidas.

## Regras compartilhadas

- **Progressão.** No Infinito, o nível começa em 1. Um acerto sobe um nível. Um erro troca a fase, mantém o nível, zera o combo e consome uma vida. A terceira perda termina a partida. A curva tende a um limite jogável e as fases continuam sendo geradas. O jogador pode sair e retomar ou reiniciar.
- **Pontos.** Um acerto Bom vale 60, Ótimo vale 80 e Perfeito vale 100. Se N é o nível jogado, o ganho é `(base + min(100, 5 × (N − 1))) × multiplicador`. O multiplicador é `1 + min(3, piso(combo / 3))`, contando o acerto atual. O terceiro, sexto e nono acertos passam a valer ×2, ×3 e ×4. Erros dão zero. Um exemplo com três perfeitos seguidos no Infinito rende 100 + 105 + 220 = 425.
- **Progresso visível.** O placar mostra o ganho, o combo e o recorde pessoal por jogo. A tela final traz precisão, melhor sequência, perfeitos e uma meta. A meta sugere o primeiro acerto, um recorde a até 250 pontos ou o próximo múltiplo de 250. O Perfil guarda o melhor nível, pontos, combo, número de rodadas, acertos, perfeitos e partidas concluídas. A precisão final do Echo conta casas. O Perfil conta padrões completos para comparar rodadas.
- **Diário.** Sem eliminação. A seleção usa a data civil de início, inclusive na virada do dia. Uma partida concluída mantém a sequência. Uma nova tentativa prioriza estrela, depois quantidade de acertos ou soluções perfeitas e depois pontos. O Infinito e o treino não interferem. As tabelas abaixo mostram a curva do Infinito. Cada circuito diário usa uma seleção de níveis dessa curva.

## Echo · memória espacial

**Diagnóstico e problema.** Na 0.1.1, a grade 4×4 mostrava 3, 4 e 5 luzes por três segundos em cada rodada. Acertar 10 de 12 casas já esgotava o objetivo. A apresentação e o retorno de uma pausa podiam mostrar novamente o padrão inteiro.

**Referências.** A [Memory Matrix da Lumosity](https://help.lumosity.com/hc/en-us/articles/12819233072919-Memory-Matrix) altera o número de alvos com o desempenho e recompensa a reprodução completa. O [Simon Optix](https://instructions.hasbro.com/en-us/instruction/simon-optix-game) combina sinais de luz e som em sequências crescentes. Aqui a memória é espacial, as casas podem ser tocadas em qualquer ordem e o som marca a mudança para a resposta.

**Mecânica e curva.** Com `x = N − 1`, o lado é `min(7, 4 + piso(x/5))`, a quantidade é `min(12, 3 + piso(x/2))` e o tempo de exibição é `1650 + 1550 exp(−x/16)` ms, arredondado. A geração sorteia casas sem reposição. Com `d = min(1, x/16)`, a prioridade aleatória de uma vizinha recebe mais `0,52(1 − d)`, e a de uma casa distante recebe mais `0,31d`. A vantagem muda de agrupamento para dispersão. O teto de sete colunas limita a redução das áreas de toque.

| Nível | Grade | Casas | Exposição | Bônus até |
|---|---|---|---|---|
| 1 | 4×4 | 3 | 3,200 s | 3,48 s |
| 6 | 5×5 | 5 | 2,784 s | 5,00 s |
| 11 | 6×6 | 8 | 2,480 s | 7,28 s |
| 16 | 7×7 | 10 | 2,257 s | 8,80 s |
| 20 | 7×7 | 12 | 2,123 s | 10,32 s |
| 50 | 7×7 | 12 | 1,722 s | 10,32 s |

**Pontuação.** O tempo de resposta para Perfeito é `1200 + 760 × casas` ms. Acertar o padrão após essa janela vale Ótimo. A resposta pode continuar sem pressa. Um padrão incompleto perde uma vida no Infinito. O circuito diário usa os níveis 1, 2, 4, 5, 7 e 9 e exige cinco padrões completos para a estrela.

**Som e sensação.** Voz senoidal em 392 Hz com segundo parcial levemente deslocado. A dupla de notas descendentes marca o momento de tocar. Casas selecionadas brilham em azul. Ao final, as corretas ficam verdes, os enganos vermelhos e as esquecidas ganham contorno. A barra do bônus se esgota sem bloquear o tabuleiro.

**Plano executado e testes.** Gerar índices únicos em `difficulty.js`, separar memorização e resposta em `app.js`, congelar o relógio na pausa e persistir as escolhas. Testamos 7×7 no nível 22, resposta lenta valendo 80, perda de vida, retomada, repetição do diário e conservação de uma seleção antiga. O limite de tela merece uma rodada de testes com pessoas de mãos diferentes.

## Solo · busca visual

**Diagnóstico e problema.** Eram cinco grades de nove símbolos, sem pressão de tempo. A regra antiga de um exemplar único mais pares não preenche 16 ou 36 posições. Um segundo exemplar sem par tornaria o resultado ambíguo.

**Referências.** Em [Lost in Migration](https://help.lumosity.com/hc/en-us/articles/12756402479767-Lost-in-Migration), a direção do alvo compete com distrações. [Odd One Out: Spot the Tile](https://play.google.com/store/apps/details?id=com.fadongkwon.odd_one_out) varia propriedades visuais e separa marcas de desempenho. O Solo explora o contorno e a presença de miolo, o que mantém uma pista independente da cor.

**Mecânica e curva.** O lado é `s = min(6, 3 + piso(x/5))`. Há `t = teto(s²/2)` tipos. Usamos dez silhuetas, cada qual com uma variante de miolo, totalizando vinte símbolos. O número de duplas de tipos semelhantes é `min(piso(t/2), max(t − 10, piso(x/3)))`. Há exatamente um exemplar único. Nas grades pares, um dos demais tipos aparece três vezes. Os restantes aparecem duas. O tempo é `2900 + 2700 exp(−x/16) + 190s²` ms. A grade maior recebe mais segundos, mas o tempo por casa cai.

| Nível | Grade | Duplas semelhantes | Tempo total | ms por casa |
|---|---|---|---|---|
| 1 | 3×3 | 0 | 7,310 s | 812 |
| 4 | 3×3 | 1 | 6,848 s | 761 |
| 6 | 4×4 | 1 | 7,915 s | 495 |
| 11 | 5×5 | 3 | 9,095 s | 364 |
| 16 | 6×6 | 8 | 10,797 s | 300 |
| 50 | 6×6 | 9 | 9,866 s | 274 |

**Pontuação.** Um acerto com mais de 66% do tempo restante é Perfeito, acima de 33% é Ótimo e os demais são Bons. Erro ou tempo esgotado consome uma vida no Infinito. Seis acertos em oito grades rendem a estrela diária nos níveis 1, 2, 4, 5, 6, 8, 10 e 12.

**Som e sensação.** Toque triangular agudo de 523,25 Hz, curto e com pouca cauda. A casa correta se destaca mesmo no erro, para permitir que o jogador confira o par que confundiu. O miolo claro com borda escura reforça a diferença entre silhuetas iguais.

**Plano executado e testes.** Separar o sorteio do conjunto, as multiplicidades e a ordem, desenhar vetores locais e associar a barra ao relógio ativo. Verificamos a unicidade nas quatro dimensões, pausa, expiração, combo de três acertos, salvamento e grade 6×6 de nível 22. O salto para 36 símbolos merece avaliação de esforço visual antes de ampliar o limite.

## Mosaic · encaixe e planejamento

**Diagnóstico e problema.** Um único 4×4 com quatro peças fechava o dia. Havia encaixes geométricos válidos que impediam a conclusão, sem aviso. O jogador descobria isso várias jogadas depois e precisava reconstituir o erro.

**Referências.** [Blockudoku](https://apps.apple.com/us/app/blockudoku-block-puzzle-game/id1452227871) combina organização espacial, sequências e desafios diários. A entrevista com os criadores do [áudio de Monument Valley 3](https://www.asoundeffect.com/monument-valley-3-game-audio/) mostra como ataques físicos e camadas tonais se complementam em objetos móveis. Mantivemos a lógica de cobertura exata e usamos o encaixe como unidade de resposta tátil.

**Mecânica e curva.** Até N = 6 são quatro peças em 4×4. Do 7 ao 13 são cinco peças em 5×5. Do 14 em diante são seis peças em 5×5. O orçamento é `peças + max(1, 5 − piso(x/4))`. A dificuldade também depende de quantos encaixes iniciais parecem possíveis. Em cada banco os tabuleiros são ordenados pela soma desses encaixes. Para um banco de tamanho B, o índice é `piso(B × (0,76d + 0,24u))`, com u sorteado em [0,1). A densidade d cresce a partir da primeira fase da faixa, dividindo o deslocamento por 6, 6 ou 10 e limitando a 1. O aumento de área reinicia a densidade para suavizar a transição.

| Nível | Grade | Peças | Limite | Encaixes iniciais médios |
|---|---|---|---|---|
| 1 | 4×4 | 4 | 9 | 14,8 |
| 6 | 4×4 | 4 | 8 | 23,1 |
| 9 | 5×5 | 5 | 8 | 32,7 |
| 11 | 5×5 | 5 | 8 | 37,6 |
| 16 | 5×5 | 6 | 8 | 50,0 |
| 30 | 5×5 | 6 | 7 | 65,1 |

**Pontuação.** A solução sem dica e sem recolocar peças é Perfeita. Uma colocação extra vale Ótimo. As demais soluções, ou as que usaram dica, valem Bom. Encaixe inválido não cobra jogada. Desfazer devolve a peça sem devolver o movimento. Ao esgotar o orçamento sem resolver, perde-se uma vida. No diário, são necessárias duas soluções perfeitas entre os níveis 1, 5 e 9.

**Som e sensação.** Pulso triangular em 261,63 Hz, com ataque seco e segundo parcial inarmônico para sugerir madeira. O arraste tem sombra e prévia de ocupação. É possível tocar na peça e depois no destino. O encaixe produz uma pequena expansão e o botão de desfazer é destacado quando a posição impede o restante da solução.

**Plano executado e testes.** Generalizar máscaras de ocupação para 25 casas, ordenar peças por restrição e gerar 120 grades para cada um dos dois novos tamanhos de conjunto. `solutions` interrompe a busca após a segunda solução na geração e a primeira no auxílio. Foram conferidos os 240 tabuleiros, a rotação, a reflexão, o arraste, a âncora, o desfazer, a dica, o fim por excesso de jogadas e a restauração após duas colocações. As médias da tabela usam 300 sementes por nível e medem opções iniciais, uma aproximação da dificuldade percebida.

## Prism · percursos de luz

**Diagnóstico e problema.** O jogo anterior terminava após um único percurso. A inspeção dos 365 originais encontrou 116 desafios de dois giros, 127 de três e 122 de quatro. Não havia uma sequência pedagógica. Um número fixo de giros também poderia induzir uma estratégia mecânica de inverter tudo.

**Referências.** [Laser, da Infinity Games](https://play.google.com/store/apps/details?id=com.tapanywhere.laseroverload) mostra como deixar o trajeto legível, combinar sons suaves com vibração e permitir o raciocínio sem um cronômetro. A opção aqui é preservar o tempo de planejamento, exigir duas estrelas mais tarde e limitar os giros só no Infinito.

**Mecânica e curva.** Mantivemos a malha 5×5 para que os espelhos continuem fáceis de tocar. Há seis espelhos e uma estrela até o nível 9. A partir do 10 aparecem oito espelhos e duas estrelas. A distância da solução em inversões é `g = min(6, 1 + piso(x/3))`. Escolhemos g espelhos distintos da solução verificada e os invertemos. O orçamento é `g + max(1, 6 − piso(x/5))`. Um giro equivocado normalmente exige outro para ser corrigido. Quando sobra só uma jogada, já é preciso acertar a seleção de espelhos.

| Nível | Espelhos | Estrelas | Mínimo | Limite |
|---|---|---|---|---|
| 1 | 6 | 1 | 1 | 7 |
| 6 | 6 | 1 | 2 | 7 |
| 9 | 6 | 1 | 3 | 8 |
| 11 | 8 | 2 | 4 | 8 |
| 16 | 8 | 2 | 6 | 9 |
| 30 | 8 | 2 | 6 | 7 |

**Pontuação.** Resolver no mínimo e sem dica vale Perfeito. Como os espelhos são binários e a solução é única, giros extras ocorrem aos pares. Corrigir uma inversão errada em dois giros extras vale Ótimo. As demais soluções ou o uso de dica valem Bom. São duas soluções perfeitas entre os níveis 1, 6 e 11 para a estrela diária.

**Som e sensação.** Seno em 493,88 Hz com componente próxima do terceiro harmônico e cauda mais longa. O giro responde imediatamente, a linha acompanha o caminho e cada estrela acende de forma independente. A dica sinaliza um espelho divergente sem executar o movimento.

**Plano executado e testes.** Estender o traçado para duas estrelas, detectar ciclos por célula e direção e testar todas as 256 orientações de cada uma das 160 novas grades. Cada uma tem uma solução. Uma falha detectada no primeiro teste de interface carregava a orientação do tabuleiro legado na primeira fase nova. Corrigimos a inicialização e passamos a testar também os bits da sessão. A partida anterior da v0.1.1 foi retomada e encerrada em três giros no APK assinado.

## Pulse · precisão temporal

**Diagnóstico e problema.** A versão anterior resolvia dez passagens com pontuação binária. Tocar quase fora da faixa ou exatamente no centro rendia o mesmo. A dificuldade variava sem um sentido de progressão e o jogador não conseguia distinguir antecipação de atraso.

**Referências.** [Duet](https://apps.apple.com/us/app/duet-game/id634235735) combina controle preciso, música, desafios e sobrevivência. [Shrink](https://play.google.com/store/apps/details?id=com.oliapplab.shrinkfocusgame) recompensa proximidade do alvo e sequências. O Pulse mantém a leitura linear de uma única passada e explicita o desvio em relação ao centro.

**Mecânica e curva.** A largura percentual é `w = 8,5 + 22,5 exp(−x/13)`. O tempo de travessia é `T = 1260 + 340 exp(−max(0, N − 9)/18)` ms. A janela útil é `T × w/100`. Nas primeiras nove fases apenas a largura reduz a tolerância. Cada trio embaralha três regiões. O centro varia de 29 a 41%, 50 a 60% ou 68 a 80%. O início da passagem é previsível e a posição da próxima faixa varia.

| Nível | Faixa | Travessia | Janela | Acertos simulados σ 100 ms | σ 50 ms | σ 100 ms com velocidade fixa |
|---|---|---|---|---|---|---|
| 1 | 31,0% | 1600 ms | 496 ms | 98,6% | 100,0% | 98,6% |
| 6 | 23,8% | 1600 ms | 381 ms | 94,4% | 100,0% | 94,4% |
| 9 | 20,7% | 1600 ms | 331 ms | 90,1% | 99,9% | 90,1% |
| 16 | 15,6% | 1490 ms | 232 ms | 75,2% | 97,9% | 78,7% |
| 30 | 10,9% | 1366 ms | 149 ms | 54,2% | 86,4% | 61,6% |
| 50 | 9,0% | 1295 ms | 117 ms | 44,1% | 75,5% | 52,9% |

**Teste de balanceamento.** Em `scripts/balance.js`, as mesmas 10 mil amostras normais centradas em zero modelam duas dispersões hipotéticas dos toques. Com σ = 100 ms, a aceleração reduz a taxa calculada em 3,5 pontos percentuais no nível 16 e 8,8 no 50. Isso justifica testar primeiro uma aceleração tardia e moderada, com a largura como controle principal. A simulação ignora antecipação sistemática, fadiga e latência física. Não estima a taxa de sucesso de pessoas reais.

**Pontuação.** A distância ao centro dividida pela meia largura define a precisão. Até 0,24 dá Perfeito, até 0,59 dá Ótimo e até 1 dá Bom. Fora da faixa ou sem toque é erro. O diário usa doze fases com níveis `1 + piso(1,5i)`, para i de 0 a 11, e exige nove acertos.

**Som e sensação.** Voz triangular de 329,63 Hz. A seleção tem ataque curto. O centro dourado, a iluminação do botão e a cadência ascendente distinguem o Perfeito. O texto indica quantos milissegundos antes ou depois do centro ocorreu o toque. A próxima passagem parte automaticamente após a leitura do resultado.

**Plano executado e testes.** Usar o instante de pressão do dedo e relógio monotônico, separar cálculo e desenho, mover o marcador com transformação por quadro e cancelar o ciclo na pausa. Conferimos os dois lados de cada faixa, limites inclusivos, expiração, combo e suspensão. A rodada final atingiu 12/12 no Chrome e no WebView emulado, com comandos automatizados. Em uma execução anterior, o WebView registrou 11/12. O menor intervalo teórico de acerto tende a 107,1 ms.

## Arquitetura, som e desempenho

A implementação mantém a WebView local, o pacote Android e o certificado da 0.1.1. A distribuição usa APK universal com código 3. O manifesto não pede acesso à internet. A data local e o armazenamento do aparelho são suficientes para jogar. Sem sincronização, desinstalar ou limpar os dados remove o progresso.

| Responsabilidade | Implementação e extensão |
|---|---|
| Dificuldade e progressão | `difficulty.js` reúne parâmetros, função por nível, fases diárias e sorteio por semente. A semente da partida e o índice da rodada reconstroem a fase sem salvar o tabuleiro inteiro. |
| Pontuação, recordes e sessão | `session.js` cria, recupera, prepara e resolve uma rodada. O registro por jogo é atualizado antes da animação final. Uma partida diária e uma infinita podem coexistir por jogo. |
| Geração e seleção | `scripts/generate-puzzles.js` cria bancos verificados. `puzzles.js` calcula encaixes. `engine.js` conserva calendário, geometria e leitura das partidas de 0.1.1. |
| Apresentação e animação | `games.js` desenha os tabuleiros. `app.js` cancela eventos agendados na troca de tela, pausa ou perda de foco. `style.css` e `burst` em `feedback.js` coordenam transições e partículas. |
| Som e vibração | `feedback.js` centraliza timbre, eventos e dois controles separados. A ponte de `MainActivity.java` respeita as configurações do Android e usa retorno de confirmação ou rejeição a partir da API 30. |

**Ordem técnica adotada.** Preservar o contrato de armazenamento, separar as curvas, verificar os bancos, integrar modo e placar, ligar o retorno sensorial, testar as sessões, validar a atualização assinada e só então publicar. Para um sexto jogo, o caminho é cadastrar o título e a ilustração, definir uma curva e um circuito, retornar uma fase reproduzível, desenhar os controles e converter o resultado para as quatro classificações compartilhadas. Ainda há uma ramificação de controle por jogo na interface.

**Som offline.** A [entrevista sobre Monument Valley 3](https://www.asoundeffect.com/monument-valley-3-game-audio/) inspira a combinação de uma voz principal com um ataque complementar e variação curta. Os treze eventos em cada timbre são botão, seleção, início, passagem à resposta, acerto, perfeito, erro, combo, nível, conclusão, recorde, vitória e derrota. Os motivos são originais, sintetizados localmente. A seleção alterna quatro alturas. O combo e o nível transpõem os acertos dentro de limites. O erro desce de tom. O marco de nível toca a cada cinco níveis e a sequência de recorde fica reservada para ultrapassar a melhor marca e para o encerramento.

**Resposta tátil e visual.** Seguimos os [princípios de háptica do Android](https://developer.android.com/develop/ui/views/haptics/haptics-principles) para diferenciar interação comum e confirmação sem produzir uma vibração longa por toque. O app filtra eventos separados por menos de 48 ms. Sons usam um contexto reaproveitado com preferência por latência interativa. A pontuação cresce momentaneamente, o erro desloca o tabuleiro em três pixels, o combo solta até doze partículas e o recorde usa 22. Animações decorativas respeitam a preferência de movimento reduzido. O marcador e os relógios continuam funcionais. O painel de pausa escurece o tabuleiro.

## Validação reproduzível

| Verificação | Evidência e limite |
|---|---|
| Regras e geração | `npm test` executa 12 testes, incluindo 7.300 desafios legados, 23.360 fases diárias novas ao longo de 730 datas e 25.000 amostras do Infinito em 50 níveis de cinco jogos. A enumeração de soluções é completa nos bancos de puzzles. As sequências geradas usam amostragem. |
| Jogabilidade | `tests/smoke.js` conclui os cinco circuitos diários. `tests/endless.js` testa pontuação, saída, retomada, perda de três vidas, reinício e persistência em cada jogo. Ambos foram executados no Chrome offline e no WebView de teste em Android 15 emulado sem rede. O navegador também resolve as grades avançadas no nível 22. |
| Tempo e entrada | `tests/lifecycle.js` verifica arraste, desfazer, ano bissexto, troca de data, retomada e pausa do Pulse. `tests/timing.js` verifica pausa e resposta lenta no Echo, expiração do Solo e do Pulse e combo ×2. |
| Telas | `tests/layout.js` confere controles, cortes e sobreposições no nível 24 em 320×568, 360×640, 393×852, 430×932 e 768×1024. O Echo 7×7 oferece cerca de 39 e 44 pixels CSS por casa nas duas menores larguras. A orientação Android é retrato. |
| Efeitos | `tests/feedback.js` renderiza 65 combinações em 48 kHz. Pico absoluto de 0,121 e início do sinal em até 2,21 ms no áudio sintetizado. Verifica também a independência e persistência de som e vibração. A latência até o alto-falante e a intensidade física não são medidas por esse teste. |
| Atualização | Instalação do APK assinado sobre a 0.1.1 sem limpar dados. Verificação da sequência, estrela do Solo, partida antiga do Prism e abertura em modo avião. A variante de depuração usa pacote separado. |

Na raiz, `npm ci` e `npm run test:all` executam a suíte local com Node.js 22 ou superior e Chrome. `node scripts/balance.js` imprime as tabelas de sensibilidade em CSV. O README descreve a execução no Android.

**Próxima validação com jogadores.** Observar sem instruções extras a primeira partida e repetir após um intervalo. Anotar por jogo o nível da primeira perda, o tempo até o reinício, a causa percebida do erro e o interesse em outra partida. Separar iniciantes e pessoas habituadas a puzzles. Testar vibração, latência e fadiga sonora em aparelhos físicos com e sem fones. Medir retorno no dia seguinte e após uma semana somente com consentimento. Esses dados devem orientar os próximos ajustes, especialmente a densidade do Solo 6×6 e a tolerância do Pulse.
