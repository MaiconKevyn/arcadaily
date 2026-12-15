# Arcadaily

## Entrega automática para o Obtainium

Ao concluir uma solicitação que muda o app Android, teste e publique uma versão estável no GitHub **sem pedir outra confirmação**. Isso vale para jogabilidade, regras, balanceamento, interface, arte, som, persistência, desempenho, permissões, dependências e correções que mudem o APK. Faça uma entrega por conjunto de alterações concluído. Respeite instruções explícitas do usuário para manter o trabalho local, adiar a publicação ou fazer somente uma análise.

Para mudanças exclusivas de documentação, testes e ferramentas de desenvolvimento ou publicação, valide o que mudou e mantenha a versão do app. Não crie release vazia. Não publique propostas de design ainda em discussão.

## Antes da entrega

1. Confira `git status --short --branch`, o diff e o destino de `origin`. Trabalhe no repositório `MaiconKevyn/arcadaily` e publique pela `main`. Preserve mudanças preexistentes e mantenha arquivos locais, chaves, senhas e APKs fora do Git.
2. Teste a experiência afetada, incluindo uso offline, retorno ao jogo e telas pequenas. Atualize os testes das regras ou dos controles alterados. No caso de migrações, preserve o histórico, os recordes e as partidas salvas em `arcadaily.v1`. Verifique também a abertura de partidas da versão pública anterior.
3. Revise os arquivos e adicione ao índice somente os caminhos desta entrega com `git add -- <arquivos>`. Confira `git diff --cached` e os commits locais ainda não enviados. Deixe o script incrementar a versão e criar o commit de release. Se houver outros trabalhos locais, isole a entrega sem descartar, esconder ou publicar o trabalho alheio.
4. Execute `./scripts/publish-release.sh patch --message "Resumo breve da alteração em português"`. Substitua o resumo pelo que mudou para o jogador. Use `patch` para correções e ajustes visuais ou de balanceamento, `minor` para novos jogos, modos e funcionalidades e `major` para um grande marco de produto. Não pule os testes nem crie uma segunda versão manualmente.

## Critérios de publicação

- O script usa uma cópia do índice revisado, atualiza o número no Android, npm e Perfil, executa a suíte offline e assina com a chave de produção original. A assinatura segue local no Mac. Nunca gere uma chave substituta ou altere o pacote `com.maiconkevyn.arcadaily` para contornar um erro.
- O teste Android inicia um AVD temporário e isolado. O padrão local é `Monk_Galaxy`. Se necessário, configure `ARCADAILY_AVD` com um AVD de teste compatível e sem Arcadaily instalado. Nunca limpe dados de um aparelho ou emulador do usuário para aprovar uma atualização.
- A atualização assinada deve preservar o resultado salvo na versão pública. O Diário e o Infinito devem passar no WebView de teste. Se alguma etapa falhar, corrija a causa e execute o fluxo de novo. Uma falha de infraestrutura deve ser relatada com a etapa e o estado real da entrega.
- O script envia a branch e a tag `vX.Y.Z`, publica um único APK universal em uma release estável marcada como Latest e verifica o download público. Não force o push, mova tags ou substitua o APK de uma release publicada.
- Se a conexão falhar após o commit de release, preserve `build/Arcadaily-X.Y.Z.apk` e use `./scripts/publish-release.sh --resume`. Se a entrega já estiver publicada, use `./scripts/publish-release.sh --verify`. Em mudanças na automação, rode `python3 -B tests/test_publish.py` e, quando o fluxo de distribuição mudar, `./scripts/publish-release.sh --dry-run`.
- Responda em português com versão, commit, testes realizados, limitações, link da release e situação da verificação pública. A origem do Obtainium é sempre `https://github.com/MaiconKevyn/arcadaily`. Distinga a conferência do APK público de uma instalação realmente feita pelo Obtainium.

## Padrões de qualidade do app e dos jogos

Estas diretrizes valem para todos os jogos atuais e futuros do Arcadaily (Clube Solar). Refine os jogos existentes até cumprirem este padrão antes de adicionar novos.

### 1. Identidade visual, arte e variação
- **Coesão Clube Solar:** Todos os cards do menu inicial e elementos de destaque devem compartilhar a mesma direção de arte tátil 3D acolhedora (pôr do sol mediterrâneo, creme/pêssego, laranja solar, tipografia Fredoka). Evite recortar sprites de mockups estáticos com proporção distorcida (`background-size` não proporcional) ou misturar cards 3D com placeholders planos de CSS.
- **Assets leves e otimizados:** Use imagens dedicadas por jogo/elemento em WebP otimizado (ou SVG vetorial multicamada quando escalável), mantendo o APK enxuto e nítido em telas de 320 px a tablets. Atualize `assets.md` sempre que adicionar ou substituir artes.
- **Variação visual nos jogos:** Jogos baseados em símbolos, cartas ou peças (ex.: Memória, Solo, Mosaic) não devem depender de um único conjunto visual monótono. Ofereça baralhos/temas rotativos ou selecionáveis e garanta distinção clara por **forma + cor + detalhe interno** (acessibilidade para daltonismo e legibilidade em grades densas como 6×6 e 7×7).
- **Geometria e contraste:** Em SVGs compostos (ex.: miolos, marcadores de âncora, rótulos), posicione detalhes no centro visual real de cada silhueta (nunca em coordenadas genéricas que vazam de formas assimétricas como lua ou triângulo) e garanta contraste mínimo legível em peças claras e escuras.

### 2. Personalização de dificuldade e progressão
- **Diário justo, Infinito e Treino personalizáveis:** O **Diário** deve permanecer determinístico, igual para todos na mesma data local e com regras transparentes. No **Infinito** e no **Treino livre**, todo jogo deve oferecer personalização clara de dificuldade (ex.: perfis *Relaxado / Clássico / Mestre* ou ajustes próprios do gênero, como Modo Difícil no Palavra e tamanho de grade/bot na Memória), sempre salvando a preferência do jogador e separando ou identificando recordes quando a dificuldade altera a pontuação justa.
- **Curva pedagógica e legível:** Cada erro deve responder imediatamente a duas perguntas: *onde errei?* e *como melhorar na próxima tentativa?*. Mudanças de dificuldade devem escalar uma dimensão por vez antes de combinar pressões (ex.: tamanho/precisão primeiro, velocidade depois).
- **Sem spoilers entre modos:** O sorteio do Infinito e do Treino nunca deve percorrer a mesma sequência determinística do calendário Diário (ex.: palavras futuras do Diário não podem aparecer em ordem no Infinito).

### 3. Desafio Diário com identidade própria
- **Experiência editorial diária:** O Diário deve ter identidade própria e distinta do Infinito: número da edição (`#N`), data local, progresso do dia (`X/7`), estrelas conquistadas e celebração especial ao completar todos os jogos do dia ("Dia Perfeito" / selo diário).
- **Histórico em calendário e compartilhamento sem spoilers:** O Histórico deve facilitar a visualização da consistência mensal (calendário/marcos de sequência) e toda conclusão diária deve permitir copiar/compartilhar um resumo compacto em emojis sem revelar respostas (padrão Termo/NYT/LinkedIn), funcionando 100% offline via área de transferência.
- **Integridade da data local:** Uma partida iniciada antes da meia-noite pertence ao dia em que começou; a virada do dia deve atualizar o lobby imediatamente após fechar qualquer modal ou retomar o app.

### 4. Animações, feedback tátil e áudio
- **Game feel consistente:** Toda ação relevante do jogador precisa de resposta visual, sonora e háptica imediata e proporcional (micro-escala ao tocar, flip 3D em cartas/letras, fluxo luminoso no Prism, encaixe com peso no Mosaic, onda de precisão no Pulse, destaque do alvo correto no erro).
- **HUD vivo durante a partida:** Pontuação, combo, metas parciais e progresso devem atualizar em tempo real durante partidas longas (não ficar congelados em zero até o fim da rodada).
- **Respeito a `prefers-reduced-motion`:** Toda animação decorativa deve respeitar `prefers-reduced-motion: reduce`, preservando intactos cronômetros, marcadores de precisão e estados finais.
- **Áudio e bateria:** Use Web Audio local sem dependências externas, respeite os toggles independentes de Som e Vibração, suspenda o `AudioContext` em segundo plano e filtre eventos hápticos muito próximos (< 48 ms).

### 5. Prevenção de bugs, pausa, persistência e acessibilidade
- **Anti-trapaça e pausa limpa:** Ao pausar ou perder foco (`arcPause` / `visibilitychange`), congele imediatamente timers, animações de jogada do bot e barras de bônus (preservando o percentual restante exato ao retomar). O fundo da pausa deve ocultar completamente tabuleiros de memória/busca (nunca deixar pistas visíveis por trás de backdrop translúcido) e nunca renderizar a próxima rodada antes de o jogador retomar.
- **Toque preciso no celular:** Em arraste de peças (`pointermove`), a prévia no tabuleiro e o alvo de soltura devem corresponder à posição visual do elemento flutuante, não ficar deslocados em relação ao dedo.
- **Estado defensivo e retrocompatível:** Toda leitura de `arcadaily.v1` deve normalizar campos ausentes/nulos sem quebrar, preservar histórico e partidas de versões anteriores e nunca mutar `state.mode` sem persistir ou quando o usuário cancela um modal.
- **Cliques durante transições:** Botões de utilidade (Som, Início, Pausa) nunca devem ser sequestrados por transições de fim de rodada (`feedback` / `ending` / `tableEnd`).
- **Invariantes e cobertura de testes:** Todo novo recurso, dificuldade ou correção de bug exige testes automatizados (regras puras em `node --test`, fluxo UI/pausa/retomada/virada de dia em Playwright e verificação de layout sem corte/sobreposição de 320×568 a 768×1024).
