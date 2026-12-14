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

Abra um jogo na tela inicial. A seta volta ao menu e mantém a partida diária em andamento. O botão de pausa permite reiniciar ou consultar as regras. Toque em **Desafio do dia** ou abra **Perfil → Treino livre** para jogar sem afetar o histórico.

| Jogo | Objetivo | Estrela |
| --- | --- | --- |
| Echo | Memorizar as casas por três segundos e reproduzir o padrão em qualquer ordem | 10 de 12 |
| Solo | Encontrar a única forma sem par | 4 de 5 |
| Mosaic | Encaixar as quatro peças nas casas livres. Arraste ou selecione a peça e toque na posição do primeiro bloco destacado | 4 colocações, sem desfazer |
| Prism | Girar espelhos até o raio atravessar a estrela e sair pelo portal verde | Número mínimo de giros |
| Pulse | Tocar quando o marcador branco cruzar a faixa verde | 7 de 10 |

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
npm test
npm run preview
npm run test:ui
node tests/lifecycle.js
```

- `app/src/main/assets/engine.js` contém as regras, a pontuação e a seleção diária. Os testes enumeram os 64 estados de espelhos e os encaixes legais de cada tabuleiro.
- `boards.js` guarda 365 conjuntos verificados, com origem em 01/01/2027 e variações determinísticas para dias anteriores e posteriores. Pode haver repetição em ciclos futuros. Os jogos não dependem do relógio de um servidor.
- `games.js` monta os tabuleiros. `app.js` gerencia eventos, tempo, áudio e persistência. `style.css` preserva a direção artística do Clube Solar.
- As ilustrações da tela inicial são regiões da arte aprovada, com controles independentes. Os tabuleiros são construídos com elementos HTML, CSS e SVG.
- `MainActivity.java` carrega somente arquivos embarcados usando AndroidX WebKit. A interface de depuração está disponível apenas na variante de debug.
- `tests/smoke.js` joga as cinco partidas da prévia. Para executar no emulador de teste, use ARC_CDP com a porta local encaminhada para o WebView do aplicativo em uma instalação de teste limpa. O teste grava progresso local.
