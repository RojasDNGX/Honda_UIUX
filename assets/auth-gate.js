/* ==========================================================================
   GATE DE ACESSO - Propostas de UI/UX Honda
   --------------------------------------------------------------------------
   Etapa de login fixo exigida antes de exibir o conteudo de qualquer pagina.
   Inclua no <head> de cada pagina:
     raiz:      <script src="assets/auth-gate.js"></script>
     subpagina: <script src="../assets/auth-gate.js"></script>

   IMPORTANTE: protecao no navegador (dissuasao), nao seguranca de servidor.
   O HTML continua no codigo-fonte; para blindagem real use Cloudflare Access,
   Netlify Password, Basic Auth ou repositorio privado com autenticacao.

   Para trocar as credenciais, altere AUTH.user e gere o novo AUTH.passHash:
     1) abra o console do navegador em qualquer pagina do site;
     2) rode: KTAGate.hash("honda", "NovaSenha")
     3) cole o resultado em AUTH.passHash.
   ========================================================================== */
(function () {
  "use strict";

  /* ----------------------------- CONFIGURACAO ---------------------------- */
  var AUTH = {
    user: "Hond@DNGX",
    // Hash SHA-256 da senha (com o salt abaixo). Para trocar usuario/senha:
    //   KTAGate.hash("usuario", "senha")  ->  cole o resultado em passHash.
    passHash: "0861e9d5acdd6c654a412f18777bc52308bebe789dc78a0c7155524e1de0a905",
    salt: "KTA-Honda-UIUX-2026",
    storageKey: "kta_gate_v1",
    rememberDays: 7,      // validade quando "manter conectado" marcado
    sessionHours: 12,     // validade sem marcar (fecha com o navegador)
    maxAttempts: 5,       // tentativas antes do bloqueio temporario
    lockSeconds: 30
  };

  /* ------------------------------ SHA-256 -------------------------------- */
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256Hex(message) {
    var K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
    ];
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];

    var bytes = new TextEncoder().encode(message);
    var len = bytes.length;
    var padded = Math.ceil((len + 9) / 64) * 64;
    var m = new Uint8Array(padded);
    m.set(bytes);
    m[len] = 0x80;

    var dv = new DataView(m.buffer);
    dv.setUint32(padded - 8, Math.floor((len * 8) / 0x100000000), false);
    dv.setUint32(padded - 4, (len * 8) >>> 0, false);

    var w = new Uint32Array(64);
    for (var off = 0; off < padded; off += 64) {
      var i;
      for (i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = (m[j] << 24) | (m[j + 1] << 16) | (m[j + 2] << 8) | m[j + 3];
      }
      for (i = 16; i < 64; i++) {
        var x = w[i - 15], y = w[i - 2];
        var s0 = rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3);
        var s1 = rotr(y, 17) ^ rotr(y, 19) ^ (y >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }

      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }

    var out = "";
    for (var k = 0; k < 8; k++) {
      out += ("00000000" + (H[k] >>> 0).toString(16)).slice(-8);
    }
    return out;
  }

  function digest(user, pass) {
    return sha256Hex(AUTH.salt + ":" + user + ":" + pass);
  }

  /* --------------------------- ESTADO / TOKEN ---------------------------- */
  function readRaw() {
    var raw = null;
    try { raw = localStorage.getItem(AUTH.storageKey); } catch (e) { raw = null; }
    if (!raw) {
      try { raw = sessionStorage.getItem(AUTH.storageKey); } catch (e2) { raw = null; }
    }
    return raw;
  }

  function isValid(raw) {
    if (!raw) return false;
    try {
      var t = JSON.parse(raw);
      return !!t && t.v === 1 && typeof t.exp === "number" && Date.now() < t.exp;
    } catch (e) { return false; }
  }

  function clearToken() {
    try { localStorage.removeItem(AUTH.storageKey); } catch (e) { /* ignore */ }
    try { sessionStorage.removeItem(AUTH.storageKey); } catch (e2) { /* ignore */ }
  }

  function saveToken(remember) {
    var ttl = remember ? AUTH.rememberDays * 86400000 : AUTH.sessionHours * 3600000;
    var payload = JSON.stringify({ v: 1, exp: Date.now() + ttl, u: AUTH.user });
    try {
      if (remember) {
        localStorage.setItem(AUTH.storageKey, payload);
        sessionStorage.removeItem(AUTH.storageKey);
      } else {
        sessionStorage.setItem(AUTH.storageKey, payload);
        localStorage.removeItem(AUTH.storageKey);
      }
    } catch (e) { /* storage indisponivel: sessao continua valida na aba */ }
  }

  var unlocked = isValid(readRaw());

  /* Exposicao utilitaria para gerar o hash de uma nova senha. */
  window.KTAGate = {
    hash: function (user, pass) { return digest(user, pass); },
    logout: function () { clearToken(); location.reload(); }
  };

  /* ---------------------- ESTILO DE BLOQUEIO (pre-paint) ----------------- */
  function basePath() {
    var script = document.currentScript;
    if (!script) {
      var all = document.querySelectorAll('script[src*="auth-gate.js"]');
      script = all.length ? all[all.length - 1] : null;
    }
    var src = script && script.src ? script.src : "";
    return src.replace(/auth-gate\.js(?:[?#].*)?$/, "");
  }
  var ASSET_BASE = basePath();
  var REPORT_URL = ASSET_BASE.replace(/assets\/$/, "") + "Docs/seguranca.html";

  /* ------------------------- ESTILOS (sempre injetados) -----------------
     O CSS precisa existir TAMBEM quando a pagina ja abre liberada (token
     salvo): sem ele o botao "Sair" entra sem estilo, com o SVG gigante,
     e quebra o layout de paginas cujo body usa flex/grid. */
  var CSS = [
    "#authGate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px 18px;",
    "background:radial-gradient(circle at 50% 16%,#ffffff 0%,#f4f5f7 52%,#e6e9ee 100%);",
    "font-family:-apple-system,'Segoe UI',Roboto,Arial,Helvetica,sans-serif;color:#1f1f1f;",
    "-webkit-font-smoothing:antialiased;opacity:1;transition:opacity .28s ease;}",
    "#authGate::before{content:'';position:absolute;inset:-10%;pointer-events:none;",
    "background-image:repeating-linear-gradient(-35deg,rgba(214,0,28,.05) 0px,rgba(214,0,28,.05) 2px,transparent 2px,transparent 46px);",
    "animation:agSpeed 6s linear infinite;}",
    "@keyframes agSpeed{from{transform:translateX(0)}to{transform:translateX(-130px)}}",
    "#authGate .ag-card{position:relative;width:min(420px,100%);background:#fff;border:1px solid rgba(214,0,28,.14);",
    "border-top:4px solid #D6001C;border-radius:26px;padding:36px 34px 28px;",
    "box-shadow:0 30px 70px rgba(16,24,40,.16),0 2px 6px rgba(16,24,40,.06);",
    "animation:agRise .45s cubic-bezier(.22,1,.36,1) both;}",
    "@keyframes agRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}",
    "#authGate .ag-brand{display:flex;justify-content:center;margin-bottom:22px;}",
    "#authGate .ag-brand img{height:46px;width:auto;max-width:100%;display:block;}",
    "#authGate h1{font-size:22px;font-weight:700;letter-spacing:-.2px;text-align:center;margin:0 0 8px;}",
    "#authGate .ag-sub{font-size:13px;line-height:1.5;color:#6b7280;text-align:center;margin:0 0 26px;}",
    "#authGate .ag-field{margin-bottom:16px;}",
    "#authGate label.ag-label{display:block;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;margin-bottom:7px;}",
    "#authGate input.ag-input{width:100%;box-sizing:border-box;padding:13px 15px;font-size:15px;color:#111;background:#fbfbfc;",
    "border:1.5px solid #d9dde3;border-radius:13px;outline:none;transition:border-color .18s ease,box-shadow .18s ease,background .18s ease;",
    "font-family:inherit;}",
    "#authGate input.ag-input:hover{border-color:#c3c9d2;}",
    "#authGate input.ag-input:focus{border-color:#D6001C;background:#fff;box-shadow:0 0 0 4px rgba(214,0,28,.12);}",
    "#authGate .ag-pass{position:relative;}",
    "#authGate .ag-pass input{padding-right:52px;}",
    "#authGate .ag-eye{position:absolute;top:50%;right:8px;transform:translateY(-50%);border:0;background:transparent;",
    "padding:8px;cursor:pointer;color:#9aa1ab;border-radius:9px;display:flex;align-items:center;justify-content:center;}",
    "#authGate .ag-eye:hover{color:#D6001C;background:rgba(214,0,28,.07);}",
    "#authGate .ag-eye svg{width:19px;height:19px;display:block;}",
    "#authGate .ag-remember{display:flex;align-items:center;gap:9px;font-size:12.5px;color:#4b5563;cursor:pointer;",
    "user-select:none;margin:2px 0 4px;}",
    "#authGate .ag-remember input{width:16px;height:16px;accent-color:#D6001C;cursor:pointer;margin:0;}",
    "#authGate .ag-error{min-height:20px;font-size:12.5px;font-weight:600;color:#D6001C;margin:8px 0 2px;text-align:center;}",
    "#authGate .ag-submit{width:100%;margin-top:12px;padding:15px 18px;border:0;border-radius:999px;cursor:pointer;",
    "background:linear-gradient(180deg,#e4001e,#c50019);color:#fff;font-size:15px;font-weight:700;font-family:inherit;",
    "box-shadow:0 10px 24px rgba(214,0,28,.28);transition:transform .15s ease,box-shadow .2s ease,filter .2s ease;",
    "display:flex;align-items:center;justify-content:center;gap:10px;}",
    "#authGate .ag-submit:hover{filter:brightness(1.06);box-shadow:0 14px 30px rgba(214,0,28,.34);}",
    "#authGate .ag-submit:active{transform:scale(.985);}",
    "#authGate .ag-submit[disabled]{opacity:.65;cursor:not-allowed;box-shadow:none;}",
    "#authGate .ag-submit svg{width:16px;height:16px;}",
    "#authGate .ag-foot{margin-top:22px;padding-top:16px;border-top:1px solid #eef0f3;font-size:11px;line-height:1.5;",
    "color:#9aa1ab;text-align:center;}",
    "#authGate .ag-shake{animation:agShake .4s cubic-bezier(.36,.07,.19,.97) both;}",
    "@keyframes agShake{10%,90%{transform:translateX(-2px)}20%,80%{transform:translateX(4px)}30%,50%,70%{transform:translateX(-6px)}40%,60%{transform:translateX(6px)}}",
    "@media (max-width:480px){#authGate{padding:16px 14px;}#authGate .ag-card{padding:30px 22px 24px;border-radius:22px;}}",
    "@media (prefers-reduced-motion:reduce){#authGate,#authGate .ag-card,#authGate::before{animation:none!important;transition:none!important;}}",
    "#authGateLogout{position:fixed!important;inset:auto 14px 14px auto!important;z-index:2147483646!important;display:inline-flex!important;align-items:center;gap:7px;",
    "box-sizing:border-box!important;width:auto!important;height:auto!important;min-width:0!important;max-width:none!important;margin:0!important;",
    "padding:8px 13px!important;border-radius:999px!important;border:1px solid rgba(16,24,40,.14)!important;background:rgba(255,255,255,.9)!important;",
    "color:#4b5563!important;font:600 11.5px/1 -apple-system,'Segoe UI',Roboto,Arial,sans-serif!important;letter-spacing:normal!important;",
    "text-transform:none!important;cursor:pointer;opacity:.5;",
    "box-shadow:0 4px 14px rgba(16,24,40,.1)!important;transition:opacity .2s ease,color .2s ease,border-color .2s ease;}",
    "#authGateLogout:hover{opacity:1;color:#D6001C!important;border-color:rgba(214,0,28,.35)!important;}",
    "#authGateLogout:focus-visible{outline:2px solid #D6001C;outline-offset:2px;opacity:1;}",
    "#authGateLogout svg{width:12px!important;height:12px!important;max-width:none!important;display:block!important;flex:0 0 auto;",
    "fill:none!important;stroke:currentColor!important;stroke-width:2.2!important;stroke-linecap:round!important;stroke-linejoin:round!important;}",
    "#authGateInfo{position:fixed!important;inset:auto 92px 14px auto!important;z-index:2147483646!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;",
    "box-sizing:border-box!important;width:30px!important;height:30px!important;min-width:0!important;max-width:none!important;margin:0!important;padding:0!important;",
    "border-radius:999px!important;border:1px solid rgba(16,24,40,.14)!important;background:rgba(255,255,255,.9)!important;",
    "color:#4b5563!important;text-decoration:none!important;font:700 13px/1 -apple-system,'Segoe UI',Roboto,Arial,sans-serif!important;",
    "cursor:pointer;opacity:.5;box-shadow:0 4px 14px rgba(16,24,40,.1)!important;transition:opacity .2s ease,color .2s ease,border-color .2s ease;}",
    "#authGateInfo:hover{opacity:1;color:#D6001C!important;border-color:rgba(214,0,28,.35)!important;}",
    "#authGateInfo:focus-visible{outline:2px solid #D6001C;outline-offset:2px;opacity:1;}",
    "#authGateInfo svg{width:14px!important;height:14px!important;max-width:none!important;display:block!important;flex:0 0 auto;",
    "fill:none!important;stroke:currentColor!important;stroke-width:2.2!important;stroke-linecap:round!important;stroke-linejoin:round!important;}"
  ].join("");

  var styleEl = document.createElement("style");
  styleEl.id = "authGateStyle";
  styleEl.textContent = CSS;
  (document.head || document.documentElement).appendChild(styleEl);

  if (unlocked) {
    // Conteudo liberado: apenas injeta o botao de sair quando o DOM existir.
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", addLogoutButton);
    } else {
      addLogoutButton();
    }
    return;
  }

  var lockStyle = document.createElement("style");
  lockStyle.id = "authGateLockStyle";
  // visibility (e nao display) mantem o layout calculado: graficos/canvas das
  // paginas internas nao nascem com tamanho zero atras do gate.
  lockStyle.textContent =
    "html.ag-locked,html.ag-locked body{overflow:hidden!important;height:100%!important;}" +
    "html.ag-locked body *{visibility:hidden!important;pointer-events:none!important;}" +
    "html.ag-locked #authGate,html.ag-locked #authGate *{visibility:visible!important;pointer-events:auto!important;}";
  (document.head || document.documentElement).appendChild(lockStyle);
  document.documentElement.classList.add("ag-locked");

  /* ------------------------------- UI ----------------------------------- */
  function buildGate() {
    if (document.getElementById("authGate")) return;

    var logoUrl = ASSET_BASE + "logo-honda-sf.png";

    var gate = document.createElement("div");
    gate.id = "authGate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-labelledby", "agTitle");

    gate.innerHTML =
      '<form class="ag-card" id="agForm" novalidate autocomplete="on">' +
        '<div class="ag-brand"><img id="agLogo" src="' + logoUrl + '" alt="Honda Serviços Financeiros"></div>' +
        '<h1 id="agTitle">Acesso restrito</h1>' +
        '<p class="ag-sub">Propostas de UI/UX — Honda Serviços Financeiros</p>' +
        '<div class="ag-field">' +
          '<label class="ag-label" for="agUser">Usuário</label>' +
          '<input class="ag-input" id="agUser" name="username" type="text" autocomplete="username" ' +
            'autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Digite seu usuário" required>' +
        '</div>' +
        '<div class="ag-field">' +
          '<label class="ag-label" for="agPass">Senha</label>' +
          '<div class="ag-pass">' +
            '<input class="ag-input" id="agPass" name="password" type="password" autocomplete="current-password" ' +
              'placeholder="Digite sua senha" required>' +
            '<button class="ag-eye" id="agEye" type="button" aria-label="Mostrar senha" title="Mostrar senha">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M1.5 12S5.5 5 12 5s10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z"/>' +
                '<circle cx="12" cy="12" r="3"/>' +
              '</svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<label class="ag-remember"><input type="checkbox" id="agRemember" checked> Manter conectado neste dispositivo</label>' +
        '<div class="ag-error" id="agError" role="alert" aria-live="polite"></div>' +
        '<button class="ag-submit" id="agSubmit" type="submit">' +
          '<span id="agSubmitText">Entrar</span>' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M5 12h14M13 6l6 6-6 6"/>' +
          '</svg>' +
        '</button>' +
        '<div class="ag-foot">Acesso restrito a colaboradores e parceiros autorizados.<br>' +
          'Thiago Rojas — DNGX Consultoria &amp; Sistemas®</div>' +
      '</form>';

    document.body.appendChild(gate);

    var form = gate.querySelector("#agForm");
    var userEl = gate.querySelector("#agUser");
    var passEl = gate.querySelector("#agPass");
    var eyeEl = gate.querySelector("#agEye");
    var errEl = gate.querySelector("#agError");
    var submitEl = gate.querySelector("#agSubmit");
    var submitText = gate.querySelector("#agSubmitText");
    var rememberEl = gate.querySelector("#agRemember");
    var logoEl = gate.querySelector("#agLogo");

    logoEl.addEventListener("error", function () { logoEl.style.display = "none"; });

    // Evita que atalhos globais das paginas reajam enquanto o gate esta aberto.
    ["keydown", "keyup", "keypress"].forEach(function (type) {
      gate.addEventListener(type, function (e) { e.stopPropagation(); });
    });

    eyeEl.addEventListener("click", function () {
      var show = passEl.type === "password";
      passEl.type = show ? "text" : "password";
      eyeEl.setAttribute("aria-label", show ? "Ocultar senha" : "Mostrar senha");
      eyeEl.setAttribute("title", show ? "Ocultar senha" : "Mostrar senha");
      eyeEl.style.color = show ? "#D6001C" : "";
      passEl.focus();
    });

    var attempts = 0;
    var lockedUntil = 0;
    var countdownTimer = null;

    function setError(msg) { errEl.textContent = msg || ""; }

    function shake() {
      form.classList.remove("ag-shake");
      void form.offsetWidth;
      form.classList.add("ag-shake");
      setTimeout(function () { form.classList.remove("ag-shake"); }, 450);
    }

    function lockout(seconds) {
      lockedUntil = Date.now() + seconds * 1000;
      submitEl.disabled = true;
      userEl.disabled = true;
      passEl.disabled = true;

      var tick = function () {
        var left = Math.ceil((lockedUntil - Date.now()) / 1000);
        if (left > 0) {
          setError("Muitas tentativas. Tente novamente em " + left + "s.");
        } else {
          clearInterval(countdownTimer);
          countdownTimer = null;
          submitEl.disabled = false;
          userEl.disabled = false;
          passEl.disabled = false;
          setError("");
          attempts = 0;
          passEl.focus();
        }
      };
      tick();
      countdownTimer = setInterval(tick, 1000);
    }

    function unlock() {
      var g = document.getElementById("authGate");
      if (!g) return;
      g.style.opacity = "0";
      g.style.pointerEvents = "none";
      document.documentElement.classList.remove("ag-locked");
      var ls = document.getElementById("authGateLockStyle");
      if (ls && ls.parentNode) ls.parentNode.removeChild(ls);
      setTimeout(function () {
        if (g.parentNode) g.parentNode.removeChild(g);
      }, 300);
      addLogoutButton();
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (Date.now() < lockedUntil) return;

      var user = userEl.value.trim();
      var pass = passEl.value;
      setError("");

      if (!user || !pass) {
        setError("Preencha usuário e senha.");
        shake();
        (!user ? userEl : passEl).focus();
        return;
      }

      submitEl.disabled = true;
      submitText.textContent = "Verificando...";

      // Pequeno atraso: dificulta tentativa automatizada trivial e da feedback visual.
      setTimeout(function () {
        // Usuario comparado sem diferenciar maiusculas/minusculas, mas o hash
        // usa sempre o usuario canonico (AUTH.user) para bater com o passHash.
        var ok = user.toLowerCase() === AUTH.user.toLowerCase() && digest(AUTH.user, pass) === AUTH.passHash;

        if (ok) {
          saveToken(!!rememberEl.checked);
          submitText.textContent = "Entrando...";
          unlock();
          return;
        }

        attempts += 1;
        submitEl.disabled = false;
        submitText.textContent = "Entrar";
        passEl.value = "";
        shake();

        if (attempts >= AUTH.maxAttempts) {
          lockout(AUTH.lockSeconds);
        } else {
          setError("Usuário ou senha incorretos. Tentativa " + attempts + " de " + AUTH.maxAttempts + ".");
          passEl.focus();
        }
      }, 260);
    });

    setTimeout(function () { userEl.focus(); }, 60);
  }

  /* --------------------------- BOTAO SAIR ------------------------------- */
  // Retangulo realmente visivel do controle: desconta o corte de ancestrais
  // com overflow (ex.: nos de um diagrama pannable fora da area visivel) e
  // o que esta fora da viewport.
  function visibleControlRect(el) {
    var r = el.getBoundingClientRect();
    var left = Math.max(r.left, 0), top = Math.max(r.top, 0);
    var right = Math.min(r.right, window.innerWidth), bottom = Math.min(r.bottom, window.innerHeight);
    var p = el.parentElement;
    while (p && p !== document.documentElement) {
      var cs = getComputedStyle(p);
      var pr = p.getBoundingClientRect();
      if (cs.overflowX !== "visible") { left = Math.max(left, pr.left); right = Math.min(right, pr.right); }
      if (cs.overflowY !== "visible") { top = Math.max(top, pr.top); bottom = Math.min(bottom, pr.bottom); }
      p = p.parentElement;
    }
    return { left: left, top: top, right: right, bottom: bottom, width: right - left, height: bottom - top };
  }

  function placeLogoutButton(btn) {
    // Mantem o botao no canto padrao; se houver um controle interativo da
    // pagina ocupando esse canto (ex.: FABs de feedback), sobe acima dele.
    btn.style.removeProperty("bottom");
    for (var pass = 0; pass < 8; pass++) {
      var r = btn.getBoundingClientRect();
      if (!r.width) break;
      var els = document.querySelectorAll('button,a,[role="button"],input,select,textarea');
      var highestTop = null;
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el === btn || btn.contains(el) || el.closest("#authGate") || el.id === "authGateInfo") continue;
        var cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
        var er = visibleControlRect(el);
        if (er.width < 4 || er.height < 4) continue;
        if (r.left >= er.right || r.right <= er.left || r.top >= er.bottom || r.bottom <= er.top) continue;
        if (highestTop === null || er.top < highestTop) highestTop = er.top;
      }
      if (highestTop === null) break;
      var nextBottom = Math.ceil(window.innerHeight - highestTop + 10);
      var curBottom = parseFloat(getComputedStyle(btn).bottom) || 14;
      if (nextBottom <= curBottom || nextBottom > window.innerHeight - 40) break;
      btn.style.setProperty("bottom", nextBottom + "px", "important");
    }
  }

  /* ---------------------- BOTAO (i) RELATORIO ---------------------------- */
  function placeInfoButton(infoBtn, logoutBtn) {
    if (!infoBtn || !logoutBtn || !infoBtn.isConnected) return;
    for (var pass = 0; pass < 3; pass++) {
      var lr = logoutBtn.getBoundingClientRect();
      if (!lr.width) return;
      // Encosta o (i) a esquerda do Sair, na mesma linha.
      infoBtn.style.setProperty("right", Math.ceil(window.innerWidth - lr.left + 8) + "px", "important");
      infoBtn.style.setProperty("bottom", Math.max(0, Math.round(window.innerHeight - lr.bottom)) + "px", "important");
      var ir = infoBtn.getBoundingClientRect();
      if (!ir.width) return;
      var els = document.querySelectorAll('button,a,[role="button"],input,select,textarea');
      var highestTop = null;
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (el === infoBtn || el === logoutBtn || logoutBtn.contains(el) || infoBtn.contains(el) || el.closest("#authGate")) continue;
        var cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || parseFloat(cs.opacity) === 0) continue;
        var er = visibleControlRect(el);
        if (er.width < 4 || er.height < 4) continue;
        if (ir.left >= er.right || ir.right <= er.left || ir.top >= er.bottom || ir.bottom <= er.top) continue;
        if (highestTop === null || er.top < highestTop) highestTop = er.top;
      }
      if (highestTop === null) break;
      var nextBottom = Math.ceil(window.innerHeight - highestTop + 10);
      var curBottom = Math.max(parseFloat(getComputedStyle(infoBtn).bottom) || 0, parseFloat(getComputedStyle(logoutBtn).bottom) || 0);
      if (nextBottom <= curBottom || nextBottom > window.innerHeight - 40) break;
      // Se o (i) colidir com algum controle, sobe os dois juntos.
      logoutBtn.style.setProperty("bottom", nextBottom + "px", "important");
      infoBtn.style.setProperty("bottom", nextBottom + "px", "important");
    }
  }

  function addLogoutButton() {
    if (document.getElementById("authGateLogout")) return;

    var btn = document.createElement("button");
    btn.id = "authGateLogout";
    btn.type = "button";
    btn.title = "Bloquear acesso";
    btn.setAttribute("aria-label", "Sair e bloquear acesso");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>' +
      '</svg><span>Sair</span>';
    btn.addEventListener("click", function () {
      clearToken();
      location.reload();
    });
    document.body.appendChild(btn);

    var info = document.createElement("a");
    info.id = "authGateInfo";
    info.href = REPORT_URL;
    info.target = "_blank";
    info.rel = "noopener";
    info.title = "Relatório de segurança";
    info.setAttribute("aria-label", "Abrir relatório de segurança");
    info.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
        '<circle cx="12" cy="12" r="9.2"/><path d="M12 7.7h.01"/><path d="M12 11.2v5"/>' +
      '</svg>';
    document.body.appendChild(info);

    placeLogoutButton(btn);
    placeInfoButton(info, btn);
    var reposition = function () {
      placeLogoutButton(btn);
      placeInfoButton(info, btn);
    };
    window.addEventListener("resize", reposition);
    setTimeout(reposition, 350);
    setTimeout(reposition, 1200);
  }

  /* ------------------------------ BOOT ---------------------------------- */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", buildGate);
  } else {
    buildGate();
  }
})();
