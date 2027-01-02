# Caderninho Infantil

App Android para o tablet da criança. Ele abre quando o tablet liga, mostra só os apps e sites liberados, limita o tempo por dia e pede contas de matemática. Funciona do Android 10 em diante.

## Instalar com o bloqueio firme (recomendado)

Precisa de um computador e de um cabo USB, uma vez só. Não precisa restaurar o tablet de fábrica, mas ele não pode ter **nenhuma conta** na hora de ativar. Dá para entrar de novo nas contas logo depois.

1. No tablet, em **Configurações > Contas e backup > Gerenciar contas**, remova todas as contas (Google, Samsung e outras). Antes, confira se as fotos e os arquivos estão salvos em outro lugar e se você sabe as senhas.
2. Se houver outro usuário ou uma Pasta Segura no tablet, remova também.
3. Em **Configurações > Sobre o tablet > Informações do software**, toque 7 vezes em **Número de compilação**. Depois, em **Opções do desenvolvedor**, ligue a **Depuração USB**.
4. No computador, baixe as [ferramentas do Android](https://developer.android.com/tools/releases/platform-tools) e ligue o tablet no cabo. Aceite o aviso que aparece no tablet.
5. Na pasta das ferramentas, rode:

   ```
   adb install caderninho-infantil.apk
   adb shell dpm set-device-owner app.caderninho.infantil/.Admin
   ```

   Se aparecer um erro com a palavra `accounts`, ainda há alguma conta no tablet. `adb shell dumpsys account` mostra quais.
6. Entre de novo na conta Google, instale os apps da criança, abra o **Caderninho Infantil**, crie a senha dos pais e escolha o que liberar.

Com o bloqueio firme, outro app de controle que também administre o aparelho pode não funcionar junto.

## Instalar com o bloqueio simples

Rode só o `adb install` e libere os três itens que aparecem em **Proteção**, na área dos pais. Uma criança esperta ainda pode achar uma saída.

## Esqueci a senha

Com a depuração USB ligada:

```
adb shell am broadcast -n app.caderninho.infantil/.Recuperar
```

O app pede uma senha nova. Sem a depuração USB, o único jeito é restaurar o tablet de fábrica pelos botões, com ele desligado. Por isso, deixe a depuração ligada.

## Desinstalar

Na área dos pais, toque em **Remover o bloqueio firme**. Depois desinstale como qualquer app.

## Para quem mexe no código

- `./gradlew testDebugUnitTest lintDebug assembleDebug` compila a versão de testes (precisa do Android SDK 34).
- `./gradlew assembleRelease -Passinatura=/caminho/assinatura.properties` gera a versão para instalar. O arquivo tem `arquivo`, `senha` e `nome` da chave. Ela fica fora do repositório. Sem a mesma chave, o tablet não aceita atualizações.
- `testes/tablet.py` usa o app num tablet simulado. O GitHub roda em cada pull request que mexe aqui.
