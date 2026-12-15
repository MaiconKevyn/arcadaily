# Arcadaily · Clube Solar

Aplicativo Android offline com sete jogos. A interface em português usa uma WebView local e o mesmo código roda no navegador. O aplicativo não pede permissão de internet, login ou serviços externos. Sons sintetizados, ilustrações, fonte Fredoka e calendário ficam no pacote.

## Instalar com o Obtainium

No [Obtainium](https://github.com/ImranR98/Obtainium), abra **Adicionar app** e cole o endereço do repositório no campo de origem.

```text
https://github.com/MaiconKevyn/arcadaily
```

Confirme a origem **GitHub**, adicione o Arcadaily e selecione **Instalar**. Cada versão estável tem um único APK universal. Também é possível [baixar o APK diretamente](https://github.com/MaiconKevyn/arcadaily/releases/latest).

Use Android 8 ou superior com Android System WebView atualizado (Chromium 105 ou superior). O pacote oficial é `com.maiconkevyn.arcadaily`.

**Se você instalou o APK de teste 0.1.0**, ele usava o mesmo identificador com uma assinatura diferente. Para instalar a versão oficial nesse caso, é preciso remover o APK de teste. Isso apaga o histórico local. As próximas atualizações oficiais usam a mesma chave da versão 0.1.1.

## Como jogar

Na tela inicial, escolha **Infinito** ou **Diário**. No **Diário**, acompanhe a edição do dia (`#N`), o jogo em destaque, as estrelas conquistadas (`X/7`), o **calendário mensal** no Histórico e copie o resumo em emojis sem spoilers para compartilhar. A seta volta ao menu e mantém as partidas dos dois modos separadas. Toque em **Perfil** para ver as estatísticas por jogo (incluindo distribuição 1–6 do Palavra), configurar som e vibração ou entrar no **Treino livre**. O treino não altera recordes nem histórico.

No **Infinito** e no **Treino livre**, cada jogo oferece personalização de dificuldade pelo botão de ajustes no rodapé ou na pausa (*Relaxado*, *Clássico* e *Mestre*, além de opções próprias de cada gênero). Cada acerto avança um nível e cada erro custa uma das três vidas. O multiplicador cresce a cada três acertos seguidos, até ×4. O recorde do perfil Clássico e os recordes por dificuldade ficam salvos localmente. Nos quebra-cabeças há um limite de jogadas e uma dica por fase.

No **Diário**, termine o circuito para registrar o dia. A estrela depende do desempenho.

| Jogo | Objetivo | Estrela |
| --- | --- | --- |
| Memória | Encontre os 11 pares. Quem acerta joga novamente. | Vença o bot ou termine sozinho com até 11 erros |
| Palavra | Descubra uma palavra brasileira de cinco letras em até seis tentativas. | Acerte a palavra |
| Echo | Memorize as casas e reproduza o padrão em qualquer ordem. A rapidez rende bônus. | 5 de 6 padrões completos |
| Solo | Encontre o único símbolo que aparece uma vez antes que o tempo acabe. Os demais formam pares ou trios. | 6 de 8 |
| Mosaic | Arraste as peças ou selecione uma e toque no destino do bloco marcado. Evite as casas com ×. | 2 de 3 tabuleiros sem recolocações ou dicas |
| Prism | Acenda todas as estrelas e chegue ao portal verde. | 2 de 3 soluções no mínimo de giros, sem dicas |
| Pulse | Inicie e toque quando o marcador atravessar a faixa verde. O centro dourado vale mais. | 9 de 12 |

### Memória

Escolha **Fácil**, **Médio** ou **Difícil** e toque em **Jogar contra o bot**, ou jogue **Sozinho**. No Infinito e no Treino livre você também pode escolher o tamanho da mesa (**12, 16, 22 ou 24 cartas**), alternar entre quatro baralhos ilustrados (**Solar, Frutas, Oceano e Cosmos**), ativar uma **prévia inicial de 2 segundos** ou disputar em **2 Jogadores (local)** no mesmo aparelho. Cada par vale um ponto, mantém a vez e acumula combo ao vivo no placar.

### Encontre a palavra

Toque em **Palavra**. Digite sem acentos, usando C para Ç; as palavras acertadas exibem os acentos automaticamente na grade. O teclado acompanha as pistas. A dica revela uma posição diretamente na casa ativa e reduz a pontuação, mantendo a possibilidade de estrela. Nos ajustes você pode ativar o **Modo Difícil**, que exige reutilizar todas as pistas verdes e amarelas já descobertas. O sorteio do Infinito é independente do ciclo diário para nunca revelar palavras dos próximos dias.

O jogo usa 714 respostas selecionadas e uma [lista maior de palpites em português brasileiro](assets.md#palavras). O Diário segue um ciclo sem repetição dentro desse conjunto. O Infinito muda a palavra a cada rodada. Os dois modos salvam até o palpite em edição.

[Leia o relatório de design, balanceamento e validação da versão 0.2.0](docs/progressao-0.2.0.md).

A data local decide o desafio. Uma partida que atravessa a meia-noite pertence ao dia em que começou. Concluir qualquer jogo do dia conta para a sequência, mesmo sem estrela. Repetir uma partida mantém a melhor marca. O histórico é local e não há sincronização. Limpar os dados ou remover o aplicativo pode apagar o progresso.

## Android

Para desenvolver, use JDK 17, Android SDK 36, Build Tools 35.0.0 e configure ANDROID_HOME. O Gradle Wrapper está incluído. A primeira compilação pode precisar baixar dependências. A partida offline não depende do ambiente de desenvolvimento.

```sh
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

A variante de teste usa `com.maiconkevyn.arcadaily.debug` e pode coexistir com o app oficial.

### Publicação automática para o Obtainium

O [AGENTS.md](AGENTS.md) orienta o Codex a executar o publicador local ao concluir mudanças no app. A chave permanece no Mac. O fluxo é iniciado pelo agente ou pelo comando abaixo. Um push feito fora desse fluxo, por si só, não dispara uma publicação.

Prepare o Mac com Git, GitHub CLI autenticado com acesso de escrita a este repositório, Python 3.10+, curl, lsof, Node.js 22+, npm, Chrome, JDK 17, Android SDK 36, Build Tools 35.0.0, Platform Tools e Android Emulator. O SDK pode estar em `ANDROID_HOME`, `ANDROID_SDK_ROOT` ou `~/Library/Android/sdk`. Use um AVD de teste Android 15 em retrato, com WebView atualizado e sem Arcadaily instalado. O padrão é `Monk_Galaxy`. Para escolher outro, configure `ARCADAILY_AVD`.

Na `main`, revise os commits locais, adicione somente os arquivos da entrega ao índice e confira `git diff --cached`. Exemplo para uma correção no Echo, após preparar os arquivos correspondentes.

```sh
./scripts/publish-release.sh patch --message "Corrige a retomada do Echo após pausar"
```

| Comando ou opção | Resultado |
| --- | --- |
| `patch` | Correção ou ajuste. Exemplo de 0.2.0 para 0.2.1. |
| `minor` | Nova funcionalidade ou jogo. Exemplo de 0.2.0 para 0.3.0. |
| `major` | Marco principal. Exemplo de 0.2.0 para 1.0.0. |
| `./scripts/publish-release.sh --dry-run` | Simula a próxima versão, mesmo sem mudança no app. Roda testes, assinatura e atualização em uma cópia temporária. Não cria commit, tag ou release. |
| `./scripts/publish-release.sh --verify` | Baixa o APK público da última versão e confere integridade, manifesto e assinatura. |
| `./scripts/publish-release.sh --resume` | Retoma a publicação do commit de release atual com o mesmo APK após falha no envio. |

O publicador compara o índice com a última tag pública. Mudanças restritas à documentação, testes e ferramentas dispensam uma nova release. Se houver arquivos fora do índice ou outra entrega em execução, o script interrompe a operação. A versão anterior deve estar disponível no GitHub e sua tag deve existir localmente. Em clones incompletos, busque o histórico e as tags antes de publicar.

1. Valida a origem, o APK público e as versões atuais. Incrementa o código Android em uma unidade e sincroniza a versão no Gradle, npm, lockfile e Perfil em uma cópia do índice.
2. Instala as dependências de teste com `npm ci`, executa `npm run test:all`, compila a variante de depuração e assina a de produção com [release-android.sh](scripts/release-android.sh).
3. Em uma sessão temporária do emulador sem rede, conclui o Solo no APK público e instala o candidato por cima. Confere o histórico e joga os circuitos diários e o Infinito na variante de depuração.
4. Confere novamente o índice, cria o commit, envia a branch e a tag de forma atômica e prepara um rascunho no GitHub. Só publica após validar o nome, a quantidade e o SHA-256 dos anexos. Baixa novamente o APK público da versão mais recente para conferir a entrega.

Se o processo parar após criar o commit, mantenha o APK original em `build/` e o checkout limpo para `--resume`. A retomada verifica o hash registrado no commit. Um arquivo divergente exige investigação. Para testar o publicador sem escrever no GitHub, execute `python3 -B tests/test_publish.py`. Os testes usam um repositório Git descartável e simulam as operações da API.

O script usa um arquivo PKCS#12 externo ao repositório e a senha das Chaves do macOS. Em outro ambiente, informe `ARCADAILY_KEYSTORE` e `ARCADAILY_KEYSTORE_PASSWORD` por um gerenciador de segredos. Mantenha um backup seguro da chave e da senha. Nunca envie esses dados ao Git.

## Navegador e validação

Node.js 22 ou superior, npm e Google Chrome. A prévia em build/Arcadaily.html é autônoma e funciona sem servidor. O armazenamento do navegador fica separado do Android.

```sh
npm ci
npm run test:all
node scripts/balance.js
```

- Em `app/src/main/assets/`, `engine.js` cuida de calendário, geometria e compatibilidade com a versão 0.1.1. `session.js` controla partidas, pontuação e estatísticas. `difficulty.js` define curvas e seleção de fases.
- `boards.js` preserva os 365 conjuntos anteriores. `banks.js` contém os novos tabuleiros validados. Para reproduzir a geração, use `node scripts/generate-puzzles.js`. Rode os testes antes de publicar qualquer mudança de parâmetros.
- `duels.js` define as regras da Memória e de Palavra. `table.js` controla os turnos, as animações e o teclado. O vocabulário fica em `words-pt-BR.js` e `guesses-pt-BR.js`.
- `games.js` monta os tabuleiros. `app.js` gerencia eventos, tempo e persistência. `feedback.js` gera som, vibração e partículas. `style.css` mantém a identidade do Clube Solar. As ilustrações do menu são recortes da arte aprovada com controles independentes.
- `MainActivity.java` carrega somente arquivos embarcados com AndroidX WebKit. A depuração do WebView só está habilitada na variante de teste.
- `npm run test:all` valida fases, gera a prévia e roda os testes de interface offline. `scripts/balance.js` simula curvas e produz CSV. Para repetir a validação Android em uma instalação de teste limpa, encaminhe a porta de depuração do WebView para uma porta local, defina `ARC_CDP` com a URL local e execute `node tests/smoke.js` e `node tests/endless.js` nessa ordem. Os testes registram progresso.
