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
