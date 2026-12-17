# Segurança implementada — Firestore + Firebase Auth anônimo + App Check

**Projeto:** Propostas de UI/UX — Honda Serviços Financeiros
**Data:** 17/12/2026
**Repositório:** `RojasDNGX/Honda_UIUX` (GitHub Pages)
**Status:** implementado e publicado — **App Check ativo e Enforce aplicado no Cloud Firestore** (Google Cloud Fraud Defense / reCAPTCHA Enterprise; commit `fd4c522`)

---

## Resumo

Camada de proteção **gratuita** para o "banco simples" de feedbacks/lotes
(projeto Firebase `honda-uiux-kta`, migrado em 17/12/2026; o antigo
`honda-uiux-feedback` tinha dados importados para este), sem mudar nada visual nem o fluxo do
site. A única alteração nas telas existentes foi um bloco invisível de
inicialização nas duas páginas de feedback (Auth anônimo + App Check), porque o
Firebase exige isso no cliente.

---

## 1. O que foi adicionado

| Arquivo | Conteúdo |
|---|---|
| `firestore.rules` (novo, raiz) | Regras do Firestore: exige sessão autenticada para ler/criar/apagar; valida campos e tamanhos; proíbe `update`; fecha todas as outras coleções por padrão. |
| `BiometriaAssDigital/biometria-remake.html` | Login anônimo antes dos listeners (`iniciarNuvem` / `anexarListenersNuvem`) + hook do App Check. |
| `BiometriaAssDigital/pesquisa-satisfacao.html` | Mesmo padrão (`prepararAcesso`) + hook do App Check. |
| `BiometriaAssDigital/SEGURANCA.md` (novo) | Guia passo a passo, ordem de ativação, teste de fumaça e rollback. |
| `Docs/seguranca.html` (novo) | Página online do relatório de segurança (mesmo layout do PDF), protegida pelo gate e aberta pelo botão **(i)** ao lado do **Sair**. |
| `Docs/Relatorio-Seguranca-Honda.pdf` | Versão em PDF do relatório de segurança. |
| `Docs/seguranca-implementacao.md` (este arquivo) | Resumo da implementação e da validação. |

- `APP_CHECK_SITE_KEY` está preenchida nas duas páginas com a chave do Google
  Cloud Fraud Defense (reCAPTCHA Enterprise) do projeto `honda-uiux-kta`.
- Se o login anônimo falhar ou o SDK não carregar, as páginas continuam como
  estavam (fallback). Publicar o código **antes** das regras não quebra nada.
- Nenhum dado existente precisa ser migrado.

---

## 2. O que passa a ser bloqueado

- Leitura, escrita e exclusão diretas via REST/API sem login → `403 PERMISSION_DENIED`.
- Leitura, escrita e exclusão via REST com login anônimo, mas **sem token válido do
  App Check** → `403 PERMISSION_DENIED` (Enforce ativo no Cloud Firestore).
- Documentos fora do formato esperado e campos extras.
- Qualquer coleção além de `bio_feedbacks`, `bio_nomes` e `sat_lotes`.

---

## 3. Validação realizada

- Sintaxe dos scripts das duas páginas: OK.
- Simulação do SDK em navegador headless:
  - `signInAnonymously` ocorre **antes** de qualquer `onSnapshot`;
  - se o auth falhar ou não existir, há fallback sem erros;
  - App Check ativa com `ReCaptchaEnterpriseProvider` e a chave, na ordem correta;
  - zero erros de JS.
- Gate de login revalidado nas 14 páginas carregando o SDK real do Firebase.
- Regras publicadas e validadas via REST (sem login `403`; com login anônimo leitura e
  criação em `bio_nomes`/`bio_feedbacks`/`sat_lotes` `200`; update e coleção extra `403`).
- App Check no site público real:
  - `enterprise.js` carregado com a chave, troca de token `200`, `getToken()` OK;
  - requisições do Firestore saem com header `x-firebase-appcheck`;
  - leitura de 4 feedbacks / 3 nomes / `sat_lotes` sem erros de JS.
- Enforce do Cloud Firestore validado após ativação:
  - site público lê e grava via SDK em `bio_feedbacks` e `sat_lotes` (docs de teste
    criados e apagados; contagens finais 3 nomes / 4 feedbacks / 0 lotes);
  - REST com login anônimo e **sem** App Check → `403 Missing or insufficient permissions`;
  - REST só com App Check (sem login) → `403`;
  - REST com login + App Check inválido → `403`;
  - REST com login + App Check válido → `200`;
  - login anônimo no Authentication continua funcionando (sem Enforce no Auth).

---

## 4. O que foi feito no Firebase Console (17/12/2026)

Checklist da ordem de ativação — **todos os itens concluídos**:

1. **Authentication → Sign-in method → Anonymous → Ativar.** *(feito)*
2. GitHub Pages publicado e confirmado. *(feito)*
3. **Firestore Database → Rules** → backup das regras antigas guardado → `firestore.rules`
   colado e publicado. *(feito)*
4. **App Check** (Google Cloud Fraud Defense / reCAPTCHA Enterprise):
   - chave Web (score-based) criada no projeto `honda-uiux-kta`, domínio `rojasdngx.github.io`, sem `localhost`; *(feito)*
   - app Web registrado no App Check com o provedor Fraud Defense / reCAPTCHA Enterprise e TTL 1h; *(feito)*
   - `APP_CHECK_SITE_KEY` preenchida nas duas páginas e publicada (commit `fd4c522`); *(feito)*
   - requisições verificadas confirmadas em App Check → APIs; *(feito)*
   - **Enforce** aplicado no Cloud Firestore (somente nele; Authentication sem Enforce). *(feito)*

> Para reverter o Enforce: App Check → APIs → Cloud Firestore → desaplicar.

---

## 5. Teste de fumaça após publicar

1. Abra `BiometriaAssDigital/biometria-remake.html` pela URL pública, abra o
   painel de feedback, salve um nome e registre um feedback. Recarregue e
   confirme que apareceu para todos.
2. Abra `BiometriaAssDigital/pesquisa-satisfacao.html`, importe uma planilha e
   confirme que o lote foi para a nuvem.
3. Abra o console do navegador e confirme que não há erro `permission-denied`.
4. Teste externo (deve falhar): uma requisição REST ao Firestore sem token de
   autenticação ou sem token do App Check deve retornar `403 PERMISSION_DENIED`.

---

## 6. Observações

- **Antes de publicar as regras**, confira se o projeto não usa outra coleção
  além de `bio_feedbacks`, `bio_nomes` e `sat_lotes` — a regra final
  `match /{document=**}` fecha o resto.
- Login anônimo sozinho é fraco (qualquer um com a config pública consegue um
  token). O App Check com Enforce é o que eleva de verdade a barreira: sem um token
  válido emitido pelo App Check, o Firestore nega a requisição.
- O **Enforce está ativo apenas no Cloud Firestore**; o Authentication permanece
  sem Enforce para não impactar o login anônimo (e não protege dados por si só).
- Para saber **quem** escreve e restringir exclusão a administradores, o próximo
  passo é login real (e-mail/senha ou Google) — só fazer se quiserem.
- `BiometriaAssDigital/pesquisa-satisfacao.html` já tinha alterações não
  commitadas (modal de upload/Firebase) antes deste trabalho; elas foram
  preservadas. O diff grande desse arquivo é o trabalho anterior + as ~30 linhas
  novas.
- Mudanças commitadas e publicadas no branch `main` (ver histórico git).

---

## 7. Ambientes locais para validação

Com o servidor local ativo em `http://localhost:8000`:

| O quê | URL |
|---|---|
| Página inicial (gate de acesso) | http://localhost:8000/ |
| Biometria / Ass. Digital (remake) | http://localhost:8000/BiometriaAssDigital/biometria-remake.html |
| Pesquisa de Satisfação | http://localhost:8000/BiometriaAssDigital/pesquisa-satisfacao.html |
| Painel KTA | http://localhost:8000/PainelKTA/painel.html |
| Este documento (via servidor) | http://localhost:8000/Docs/seguranca-implementacao.md |

- **Gate de acesso:** usuário `Hond@DNGX` — senha: a definida no chat (não
  gravada em arquivo por segurança).
- O servidor é apenas local (`python -m http.server 8000`), não expõe o site
  para a rede externa.
- Sem acesso ao Firebase Console a partir daqui: as etapas do item 4 precisam
  ser feitas manualmente no console.

---

## Arquivos envolvidos neste trabalho

```
firestore.rules                              (novo)
BiometriaAssDigital/SEGURANCA.md             (novo)
Docs/seguranca-implementacao.md              (novo — este documento)
assets/auth-gate.js                          (novo — gate de login das 14 páginas)
BiometriaAssDigital/biometria-remake.html    (gate + auth anônimo + App Check)
BiometriaAssDigital/pesquisa-satisfacao.html (gate + auth anônimo + App Check)
index.html + 12 subpáginas                   (1 linha do gate no <head>)
```
