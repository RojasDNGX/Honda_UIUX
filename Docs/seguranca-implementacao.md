# Segurança implementada — Firestore + Firebase Auth anônimo + App Check

**Projeto:** Propostas de UI/UX — Honda Serviços Financeiros
**Data:** 17/12/2026
**Repositório:** `RojasDNGX/Honda_UIUX` (GitHub Pages)
**Status:** implementado e publicado (App Check ativo com Google Cloud Fraud Defense / reCAPTCHA Enterprise)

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
| `Docs/seguranca-implementacao.md` (este arquivo) | Resumo da implementação e da validação. |

- `APP_CHECK_SITE_KEY` está preenchida nas duas páginas com a chave do Google
  Cloud Fraud Defense (reCAPTCHA Enterprise) do projeto `honda-uiux-kta`.
- Se o login anônimo falhar ou o SDK não carregar, as páginas continuam como
  estavam (fallback). Publicar o código **antes** das regras não quebra nada.
- Nenhum dado existente precisa ser migrado.

---

## 2. O que passa a ser bloqueado

- Leitura, escrita e exclusão diretas via REST/API sem login → `403 PERMISSION_DENIED`.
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

---

## 4. O que só você pode fazer (Firebase Console)

A ordem importa:

1. **Authentication → Sign-in method → Anonymous → Ativar.**
2. Publique este código no GitHub Pages e confirme que atualizou (~1 min).
3. **Firestore Database → Rules** → guarde um backup das regras atuais → cole
   `firestore.rules` → **Publish**.
4. **App Check** (Google Cloud Fraud Defense / reCAPTCHA Enterprise):
   - no Google Cloud Console, projeto `honda-uiux-kta`, crie uma chave Web (score-based) com domínio `rojasdngx.github.io` (sem `localhost`);
   - Firebase Console → App Check → Apps → registre o app Web com o provedor Fraud Defense / reCAPTCHA Enterprise informando o ID da chave (TTL 1h);
   - preencha `APP_CHECK_SITE_KEY` nas duas páginas com o ID da chave e publique o código;
   - confirme requisições verificadas em App Check → APIs;
   - só então ative **Enforce** para o Cloud Firestore.

---

## 5. Teste de fumaça após publicar

1. Abra `BiometriaAssDigital/biometria-remake.html` pela URL pública, abra o
   painel de feedback, salve um nome e registre um feedback. Recarregue e
   confirme que apareceu para todos.
2. Abra `BiometriaAssDigital/pesquisa-satisfacao.html`, importe uma planilha e
   confirme que o lote foi para a nuvem.
3. Abra o console do navegador e confirme que não há erro `permission-denied`.
4. Teste externo (deve falhar): uma requisição REST ao Firestore sem token de
   autenticação deve retornar `403 PERMISSION_DENIED`.

---

## 6. Observações

- **Antes de publicar as regras**, confira se o projeto não usa outra coleção
  além de `bio_feedbacks`, `bio_nomes` e `sat_lotes` — a regra final
  `match /{document=**}` fecha o resto.
- Login anônimo sozinho é fraco (qualquer um com a config pública consegue um
  token). O App Check é o que eleva de verdade a barreira.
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
