# Arcadaily · Clube Solar

Aplicativo Android offline com cinco jogos. A interface em português usa uma WebView local e o mesmo código roda no navegador. O aplicativo não pede permissão de internet, login ou serviços externos. Sons sintetizados, ilustrações, fonte Fredoka e calendário ficam no pacote.

## Instalar com o Obtainium

No [Obtainium](https://github.com/ImranR98/Obtainium), abra **Adicionar app** e cole o endereço do repositório no campo de origem.

```text
https://github.com/MaiconKevyn/arcadaily
```

Confirme a origem **GitHub**, adicione o Arcadaily e selecione **Instalar**. Cada versão estável tem um único APK universal. Também é possível [baixar o APK diretamente](https://github.com/MaiconKevyn/arcadaily/releases/latest).

Use Android 8 ou superior com Android System WebView atualizado (Chromium 105 ou superior). O pacote oficial é `com.maiconkevyn.arcadaily`.

**Se você instalou o APK de teste 0.1.0**, ele usava o mesmo identificador com uma assinatura diferente. Para instalar a versão oficial nesse caso, é preciso remover o APK de teste. Isso apaga o histórico local. As próximas atualizações oficiais usam a mesma chave da versão 0.1.1.

## Como jogar

Na tela inicial, escolha **Infinito** ou **Diário**. A seta volta ao menu e mantém as partidas dos dois modos separadas. Toque em **Perfil** para ver as estatísticas por jogo, configurar som e vibração ou entrar no **Treino livre**. O treino não altera recordes nem histórico.

No **Infinito**, cada acerto avança um nível e cada erro custa uma das três vidas. O multiplicador cresce a cada três acertos seguidos, até ×4. O recorde é salvo durante a partida. Nos quebra-cabeças há um limite de jogadas e uma dica por fase.

No **Diário**, termine o circuito para registrar o dia. A estrela depende do desempenho.

| Jogo | Objetivo | Estrela |
| --- | --- | --- |
| Echo | Memorize as casas e reproduza o padrão em qualquer ordem. A rapidez rende bônus. | 5 de 6 padrões completos |
| Solo | Encontre o único símbolo que aparece uma vez antes que o tempo acabe. Os demais formam pares ou trios. | 6 de 8 |
| Mosaic | Arraste as peças ou selecione uma e toque no destino do bloco marcado. Evite as casas com ×. | 2 de 3 tabuleiros sem recolocações ou dicas |
| Prism | Acenda todas as estrelas e chegue ao portal verde. | 2 de 3 soluções no mínimo de giros, sem dicas |
| Pulse | Inicie e toque quando o marcador atravessar a faixa verde. O centro dourado vale mais. | 9 de 12 |

[Leia o relatório de design, balanceamento e validação da versão 0.2.0](docs/progressao-0.2.0.md).

A data local decide o desafio. Uma partida que atravessa a meia-noite pertence ao dia em que começou. Concluir qualquer jogo do dia conta para a sequência, mesmo sem estrela. Repetir uma partida mantém a melhor marca. O histórico é local e não há sincronização. Limpar os dados ou remover o aplicativo pode apagar o progresso.

## Android

Para desenvolver, use JDK 17, Android SDK 36, Build Tools 35.0.0 e configure ANDROID_HOME. O Gradle Wrapper está incluído. A primeira compilação pode precisar baixar dependências. A partida offline não depende do ambiente de desenvolvimento.

```sh
./gradlew assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

A variante de teste usa `com.maiconkevyn.arcadaily.debug` e pode coexistir com o app oficial.

### Publicar uma atualização

1. Aumente `versionCode` e atualize `versionName` em `app/build.gradle`. Use a mesma versão em `package.json`, `package-lock.json` e no perfil em `app/src/main/assets/app.js`.
2. Execute os testes abaixo. Com Node.js 22 ou superior e a chave original disponível, rode `./scripts/release-android.sh`. O script assina o APK localmente e confere o pacote, a versão, as permissões e o certificado público de `scripts/release-cert.sha256`.
3. Teste a instalação sobre a versão anterior com `adb install -r build/Arcadaily-<versão>.apk`, substituindo `<versão>` pelo número da versão. Confira o histórico após reabrir o app.
4. Envie o commit e a tag `v<versão>` ao GitHub. Crie uma release estável, marque-a como a mais recente e anexe somente o APK assinado de `build/`.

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
- `games.js` monta os tabuleiros. `app.js` gerencia eventos, tempo e persistência. `feedback.js` gera som, vibração e partículas. `style.css` mantém a identidade do Clube Solar. As ilustrações do menu são recortes da arte aprovada com controles independentes.
- `MainActivity.java` carrega somente arquivos embarcados com AndroidX WebKit. A depuração do WebView só está habilitada na variante de teste.
- `npm run test:all` valida fases, gera a prévia e roda os testes de interface offline. `scripts/balance.js` simula curvas e produz CSV. Para repetir a validação Android em uma instalação de teste limpa, encaminhe a porta de depuração do WebView para uma porta local, defina `ARC_CDP` com a URL local e execute `node tests/smoke.js` e `node tests/endless.js` nessa ordem. Os testes registram progresso.
