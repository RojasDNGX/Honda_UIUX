# Segurança gratuita — Firestore + Firebase Auth anônimo + App Check

Camada de proteção para o "banco simples" de feedbacks/lotes (projeto Firebase
`honda-uiux-kta`, migrado em 17/12/2026 do antigo `honda-uiux-feedback`). **Não muda nada visual** e é gratuito nos planos atuais
(Firebase Spark + Google Cloud Fraud Defense / reCAPTCHA Enterprise).

## O que foi adicionado

| Arquivo | O que faz |
|---|---|
| `firestore.rules` (raiz) | Regras do Firestore: só sessão autenticada lê/escreve/apaga; valida formato e tamanho dos documentos; fecha qualquer outra coleção. |
| `BiometriaAssDigital/biometria-remake.html` | Carrega `firebase-auth-compat` + `firebase-app-check-compat`; faz login anônimo antes de anexar os listeners (`iniciarNuvem` / `anexarListenersNuvem`); ativa App Check com `ReCaptchaEnterpriseProvider` usando `APP_CHECK_SITE_KEY`. |
| `BiometriaAssDigital/pesquisa-satisfacao.html` | Mesmo padrão (`prepararAcesso`); login anônimo antes de abrir `sat_lotes`/`bio_feedbacks`. |
| `Docs/seguranca.html` | Página online deste relatório (mesmo layout do PDF), protegida pelo gate; aberta pelo botão **(i)** ao lado do **Sair**. |

- `APP_CHECK_SITE_KEY` está preenchida nas duas páginas com a chave do Google
  Cloud Fraud Defense (reCAPTCHA Enterprise) do projeto `honda-uiux-kta`.
- O gate injeta o botão **Sair** e o ícone **(i)** (abre `Docs/seguranca.html` em
  nova aba) no canto inferior direito de todas as páginas, sem sobrepor controles
  (inclusive quando há FABs ou barras fixas na página).
- Se o provedor anônimo estiver desabilitado ou o SDK de auth não carregar, as
  páginas continuam funcionando como antes (fallback) e caem em modo local/offline
  se as regras novas já estiverem publicadas.
- Nenhum dado existente precisa ser migrado.

## Ordem de ativação (importante)

### 1. Ativar login anônimo
Firebase Console → **Authentication** → **Sign-in method** → **Anonymous** → **Ativar** → Salvar.

> Faça isso antes das regras: os documentos passam a exigir `request.auth != null`.

### 2. Publicar o código deste repositório (GitHub Pages)
O código novo funciona tanto com as regras antigas (abertas) quanto com as novas.
Confirme que o GitHub Pages atualizou (leva ~1 min) antes do passo 3.

### 3. Publicar as regras do Firestore
Firebase Console → **Firestore Database** → aba **Rules** → **faça um backup do
conteúdo atual** → cole todo o `firestore.rules` deste repositório → **Publish**.

- A regra final `match /{document=**}` **fecha todas as outras coleções**. Se o
  projeto tiver outra coleção além de `bio_feedbacks`, `bio_nomes` e `sat_lotes`,
  adicione uma regra para ela antes de publicar.
- Os campos aceitos na criação são exatamente os que o app envia
  (`telaChave`, `tela`, `nome`, `texto`, `data` / `nome`, `data` / `lote`, `criadoEm`)
  e `data`/`criadoEm` precisa ser `serverTimestamp()` (o app já envia assim).
- `update` fica proibido; `delete` exige sessão autenticada.

### 4. App Check (ativo — Google Cloud Fraud Defense / reCAPTCHA Enterprise)
O App Check atesta que a requisição veio do site real, e não de um script com a
config pública copiada. No Console atual o provedor é o **Google Cloud Fraud
Defense (reCAPTCHA Enterprise)** — o antigo reCAPTCHA v3 foi descontinuado.

1. No Google Cloud Console (<https://console.cloud.google.com/security/recaptcha>),
   com o projeto `honda-uiux-kta` selecionado, crie uma chave **Web** (score-based):
   domínio `rojasdngx.github.io`, verificação de domínio ativada, sem challenges e
   sem "apenas testes". Não adicione `localhost` na chave de produção.
2. Firebase Console → **App Check** → **Apps** → registre o app Web com o provedor
   **Fraud Defense (reCAPTCHA Enterprise)** informando o ID da chave (TTL padrão 1h).
3. Nas duas páginas, preencha `var APP_CHECK_SITE_KEY = "<id-da-chave>";` e publique.
4. Abra o site, use o painel de feedback e confirme em **App Check → APIs** que
   aparecem requisições verificadas do Cloud Firestore.
5. Só então: **App Check → APIs → Cloud Firestore → Enforce**.

> Enforce antes de a chave estar publicada bloqueia todas as requisições do site.
> O SDK usa `firebase.appCheck.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY)`.

**Status (17/12/2026):** chave Web criada no projeto `honda-uiux-kta` (domínio
`rojasdngx.github.io`), app Web registrado no App Check com TTL de 1h,
`APP_CHECK_SITE_KEY` publicada nas duas páginas e **Enforce ativo apenas no Cloud
Firestore**. O Authentication continua sem Enforce para não afetar o login anônimo.

Validado no site público depois do Enforce:
- requisições do Firestore feitas pelo SDK saem com o header `x-firebase-appcheck`
  e são aceitas (leitura e gravação em `bio_feedbacks`, `bio_nomes` e `sat_lotes`);
- REST com login anônimo **sem** App Check → `403 PERMISSION_DENIED`;
- REST só com App Check (sem login) → `403`;
- REST com login + App Check inválido → `403`;
- REST com login + App Check válido → `200`.

## Teste de fumaça após publicar

1. Abra `BiometriaAssDigital/biometria-remake.html` pela URL pública, abra o painel
   de feedback, salve um nome e registre um feedback. Recarregue e confirme que
   apareceu para todos.
2. Abra `BiometriaAssDigital/pesquisa-satisfacao.html`, importe uma planilha e
   confirme que o lote foi para a nuvem.
3. Abra o console do navegador e confirme que não há erro `permission-denied`.
4. Teste externo (deve falhar): uma requisição REST ao Firestore sem token de
   autenticação ou sem token do App Check deve retornar `403 PERMISSION_DENIED`.

## Limites desta camada (leia)

- **Login anônimo** exige apenas a config pública para ser obtido por qualquer
  pessoa que rode o SDK. Ele bloqueia acesso direto/ingênuo à API, mas não um
  atacante determinado.
- **App Check** eleva bastante a barreira (precisa executar o app e passar pela
  avaliação do Fraud Defense/reCAPTCHA), mas não é autenticação de pessoa.
- Para saber **quem** escreveu/apagou e restringir exclusão a administradores, o
  próximo passo é login real (e-mail/senha ou Google) + regras por UID/admin.
  Isso exige uma pequena tela de login administrativo — só fazer se quiserem.

## Rollback

- **Regras**: cole de volta o backup feito no passo 3 e publique.
- **Enforce do App Check**: Firebase Console → App Check → APIs → Cloud Firestore
  → desaplicar (Unenforce). O site continua funcionando porque já envia o token;
  sem o Enforce, porém, scripts externos com login anônimo tornam-se aceitos de novo.
- **Código**: os scripts de auth/App Check são aditivos; remover os `<script>` e as
  chamadas `signInAnonymously` volta ao comportamento anterior (com as regras
  antigas). Com as regras novas, o site ficaria em modo local/offline.

## Validação já executada

- Sintaxe dos scripts embutidos nas duas páginas: OK.
- Simulação do SDK Firebase (mock em navegador headless):
  - `signInAnonymously` é chamado antes de qualquer `onSnapshot`;
  - listeners só são anexados depois do login;
  - se o login anônimo falhar ou o SDK de auth não existir, há fallback sem erros;
  - App Check ativa com `ReCaptchaEnterpriseProvider` + chave, na ordem correta.
- Gate de acesso revalidado nas 14 páginas com o SDK real carregado.
- Regras publicadas e validadas via REST (sem login `403`; com login anônimo leitura
  e criação em `bio_nomes`/`bio_feedbacks`/`sat_lotes` `200`; update e coleção extra `403`).
- App Check publicado e validado no site público real: script do reCAPTCHA Enterprise
  carregado, `exchangeRecaptchaEnterpriseToken` `200`, `getToken()` retornando token
  e header `x-firebase-appcheck` presente nas requisições do Firestore.
- Enforce do Cloud Firestore validado após ativação: SDK do site lê/grava normalmente;
  REST sem App Check (mesmo com login anônimo) `403`; REST com login + App Check
  válido `200`; nenhum documento de teste residual (3 nomes, 4 feedbacks, 0 lotes).
