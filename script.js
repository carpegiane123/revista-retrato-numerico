(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const $$ = (seletor, raiz) => Array.from((raiz || document).querySelectorAll(seletor));
  const SVG_NS = "http://www.w3.org/2000/svg";

  function criarSvg(nome, atributos, texto) {
    const el = document.createElementNS(SVG_NS, nome);
    Object.keys(atributos || {}).forEach((k) => el.setAttribute(k, atributos[k]));
    if (texto != null) el.textContent = texto;
    return el;
  }

  const prefereMenosMovimento = () =>
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function numero(valor, casas) {
    return Number(valor).toLocaleString("pt-BR", {
      minimumFractionDigits: casas || 0,
      maximumFractionDigits: casas || 0,
    });
  }

  function reais(valor) {
    return "R$ " + numero(Math.round(valor), 0);
  }

  function reaisCurto(valor) {
    const v = Math.round(valor);
    if (v >= 1e9) return "R$ " + numero(v / 1e9, v % 1e9 === 0 ? 0 : 1) + " bi";
    if (v >= 1e6) return "R$ " + numero(v / 1e6, v % 1e6 === 0 ? 0 : 1) + " mi";
    if (v >= 1e4) return "R$ " + numero(v / 1e3, 0) + " mil";
    if (v >= 1e3) return "R$ " + numero(v / 1e3, 1) + " mil";
    return "R$ " + v;
  }

  const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

  function mediana(lista) {
    const o = lista.slice().sort((a, b) => a - b);
    const m = Math.floor(o.length / 2);
    return o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
  }

  const media = (lista) => lista.reduce((s, x) => s + x, 0) / lista.length;

  function animar(de, para, duracao, aoMudar, aoTerminar) {
    if (prefereMenosMovimento() || duracao <= 0) {
      aoMudar(para.slice());
      if (aoTerminar) aoTerminar();
      return function () {};
    }
    const inicio = performance.now();
    let id = 0;
    function passo(agora) {
      const t = limitar((agora - inicio) / duracao, 0, 1);
      const suave = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      aoMudar(de.map((v, i) => v + (para[i] - v) * suave));
      if (t < 1) id = requestAnimationFrame(passo);
      else if (aoTerminar) aoTerminar();
    }
    id = requestAnimationFrame(passo);
    return function () { cancelAnimationFrame(id); };
  }

  const guardar = {
    ler(chave) { try { return window.localStorage.getItem(chave); } catch (e) { return null; } },
    gravar(chave, valor) { try { window.localStorage.setItem(chave, valor); } catch (e) {} },
  };

  const raiz = document.documentElement;

  function temaAtual() {
    const marcado = raiz.getAttribute("data-tema");
    if (marcado === "claro" || marcado === "escuro") return marcado;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "escuro" : "claro";
  }

  function aplicarTema(tema, salvar) {
    raiz.setAttribute("data-tema", tema);
    const cor = document.querySelector('meta[name="theme-color"]');
    if (cor) cor.setAttribute("content", tema === "escuro" ? "#1b1916" : "#f6f0e4");
    const botao = $("btn-tema");
    if (botao) botao.setAttribute("aria-pressed", String(tema === "escuro"));
    if (salvar) guardar.gravar("conta-de-gente-tema", tema);
  }

  function iniciarTema() {
    const salvo = guardar.ler("conta-de-gente-tema");
    aplicarTema(salvo === "claro" || salvo === "escuro" ? salvo : temaAtual(), false);
    const botao = $("btn-tema");
    if (botao) botao.addEventListener("click", () => aplicarTema(temaAtual() === "escuro" ? "claro" : "escuro", true));
  }

  const ESCALAS = [0.85, 0.9, 1, 1.1, 1.2, 1.3, 1.4];
  let escala = 1;

  function escalaMaisProxima(valor) {
    return ESCALAS.reduce((melhor, atual) =>
      Math.abs(atual - valor) < Math.abs(melhor - valor) ? atual : melhor
    );
  }

  function aplicarEscala(nova, salvar) {
    escala = escalaMaisProxima(nova);
    raiz.style.setProperty("--escala-fonte", String(escala));

    const idx = ESCALAS.indexOf(escala);
    const menos = $("btn-fonte-menos");
    const mais = $("btn-fonte-mais");
    const valor = $("btn-fonte-valor");

    if (menos) menos.disabled = idx <= 0;
    if (mais) mais.disabled = idx >= ESCALAS.length - 1;

    const pct = Math.round(escala * 100);
    if (valor) {
      valor.textContent = pct + "%";
      valor.disabled = pct === 100;
      valor.title = pct === 100 ? "Tamanho normal (100%)" : "Clique para voltar ao tamanho normal (100%)";
      valor.setAttribute(
        "aria-label",
        pct === 100
          ? "Tamanho da letra: 100% (normal)"
          : "Tamanho da letra: " + pct + "%. Clique para voltar a 100%"
      );
    }

    if (salvar) guardar.gravar("conta-de-gente-escala", String(escala));
  }

  function iniciarFonte() {
    const salva = parseFloat(guardar.ler("conta-de-gente-escala"));
    aplicarEscala(isFinite(salva) ? salva : 1, false);

    const menos = $("btn-fonte-menos");
    const mais = $("btn-fonte-mais");
    const valor = $("btn-fonte-valor");

    if (menos) {
      menos.addEventListener("click", () => {
        const idx = ESCALAS.indexOf(escala);
        if (idx > 0) aplicarEscala(ESCALAS[idx - 1], true);
      });
    }
    if (mais) {
      mais.addEventListener("click", () => {
        const idx = ESCALAS.indexOf(escala);
        if (idx < ESCALAS.length - 1) aplicarEscala(ESCALAS[idx + 1], true);
      });
    }
    if (valor) valor.addEventListener("click", () => aplicarEscala(1, true));
  }

  let detalhesFechados = [];
  let temaAntesImprimir = null;

  function abrirDetalhesParaImprimir() {
    detalhesFechados = $$("details").filter((d) => !d.open);
    detalhesFechados.forEach((d) => { d.open = true; });
    if (temaAntesImprimir === null) {
      temaAntesImprimir = raiz.getAttribute("data-tema") || "";
    }
    raiz.setAttribute("data-tema", "claro");
  }

  function restaurarDetalhes() {
    detalhesFechados.forEach((d) => { d.open = false; });
    detalhesFechados = [];
    if (temaAntesImprimir !== null) {
      if (temaAntesImprimir) raiz.setAttribute("data-tema", temaAntesImprimir);
      else raiz.removeAttribute("data-tema");
      temaAntesImprimir = null;
    }
  }

  function iniciarImpressao() {
    ["btn-imprimir", "btn-imprimir-rodape"].forEach((id) => {
      const b = $(id);
      if (b) b.addEventListener("click", () => window.print());
    });
    window.addEventListener("beforeprint", abrirDetalhesParaImprimir);
    window.addEventListener("afterprint", restaurarDetalhes);
    if (window.matchMedia) {
      const consulta = window.matchMedia("print");
      const aoMudar = (e) => (e.matches ? abrirDetalhesParaImprimir() : restaurarDetalhes());
      if (consulta.addEventListener) consulta.addEventListener("change", aoMudar);
      else if (consulta.addListener) consulta.addListener(aoMudar);
    }
  }

  function iniciarTopo() {
    const b = $("btn-topo");
    if (!b) return;
    b.addEventListener("click", (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: prefereMenosMovimento() ? "auto" : "smooth" });
      const alvo = $("topo");
      if (alvo) { alvo.setAttribute("tabindex", "-1"); alvo.focus({ preventScroll: true }); }
    });
  }

  function iniciarProgresso() {
    const barra = $("barra-progresso");
    let espera = false;

    function atualizar() {
      espera = false;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const pct = total > 0 ? limitar((window.scrollY / total) * 100, 0, 100) : 0;
      if (barra) {
        barra.style.setProperty("--progresso", pct.toFixed(2));
        barra.setAttribute("aria-valuenow", String(Math.round(pct)));
      }
    }
    function pedir() {
      if (!espera) { espera = true; requestAnimationFrame(atualizar); }
    }
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
    atualizar();
  }

  function iniciarMenu() {
    const menu = $("menu-secoes");
    if (!menu || !("IntersectionObserver" in window)) return;
    const links = $$("a[href^='#']", menu);
    const mapa = new Map();
    links.forEach((a) => {
      const alvo = document.getElementById(a.getAttribute("href").slice(1));
      if (alvo) mapa.set(alvo, a);
    });

    function marcar(link) {
      links.forEach((a) => {
        const ativo = a === link;
        a.classList.toggle("ativo", ativo);
        if (ativo) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
      const lista = link && link.closest("ul");
      if (lista && lista.scrollWidth > lista.clientWidth) {
        const alvoX = link.offsetLeft - lista.clientWidth / 2 + link.clientWidth / 2;
        lista.scrollTo({ left: alvoX, behavior: prefereMenosMovimento() ? "auto" : "smooth" });
      }
    }

    const visiveis = new Set();
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => { if (e.isIntersecting) visiveis.add(e.target); else visiveis.delete(e.target); });
      let melhor = null, topo = Infinity;
      visiveis.forEach((el) => {
        const t = Math.abs(el.getBoundingClientRect().top);
        if (t < topo) { topo = t; melhor = el; }
      });
      marcar(melhor ? mapa.get(melhor) : null);
    }, { rootMargin: "-20% 0px -60% 0px", threshold: 0 });

    mapa.forEach((_, alvo) => obs.observe(alvo));
  }

  const FAIXAS = ["0–4", "5–9", "10–14", "15–19", "20–24", "25–29", "30–34", "35–39", "40–44",
                  "45–49", "50–54", "55–59", "60–64", "65–69", "70–74", "75–79", "80+"];

  // Nos censos antigos (30-39, 40-49, 50-59, 60-69 e 70+), reparte os grupos decenais em faixas quinquenais aproximadas.
  function dezEmCinco(censo) {
    const [a, b, c, d, e, f, g30, g40, g50, g60, g70] = censo;
    const div = (t, p) => [t * p, t * (1 - p)];
    const faixas = [a, b, c, d, e, f]
      .concat(div(g30, 0.56), div(g40, 0.56), div(g50, 0.56), div(g60, 0.56),
              [g70 * 0.5, g70 * 0.3, g70 * 0.2]);
    const soma = faixas.reduce((s, x) => s + x, 0);
    return faixas.map((x) => (x / soma) * 100);
  }

  const PIRAMIDE = {
    anos: [1950, 1980, 2000, 2022, 2040],
    // Censos 1950, 1980, 2000: Anuário Estatístico do Brasil 2024, tab. 2.1.1.1 (milhares, ambos os sexos).
    1950: dezEmCinco([8370.9, 7015.5, 6308.6, 5502.3, 4991.1, 4132.3, 6286.1, 4365.4, 2650.3, 1451.5, 753.9]),
    1980: dezEmCinco([16423.7, 14773.7, 14263.3, 13576.0, 11513.2, 9442.2, 14039.1, 10377.3, 7250.1, 4474.5, 2741.5]),
    2000: dezEmCinco([16375.7, 16542.3, 17348.1, 17939.8, 16141.5, 13849.7, 25290.5, 19268.2, 12507.3, 8182.0, 6354.0]),
    // Censo 2022: 0-14 (19,8%), 15-64 (69,3%), 65+ (10,9%), mediana ~35 anos.
    2022: [5.9, 6.5, 7.4, 6.8, 7.1, 7.5, 8.1, 8.3, 8.2, 7.1, 6.0, 5.3, 4.9, 3.8, 2.8, 1.9, 2.4],
    // Projeção 2040 (IBGE rev. 2024): 60+ = 25,1%, 70+ = 11,5%, 80+ = 4,2%; base 0-14 estimada em 15,5%.
    2040: [4.9, 5.2, 5.4, 5.6, 5.8, 6.2, 6.7, 7.1, 7.4, 7.3, 6.9, 6.4, 7.3, 6.3, 4.3, 3.0, 4.2],
  };

  // Razão de sexo aproximada (homens por 100 mulheres) ancorada no Censo 2022.
  const RAZAO_SEXO = [103.5, 103.2, 102.8, 102, 100.5, 98, 96, 95, 94, 92.5, 91, 88.5, 86, 82, 77, 70, 58];

  function dividirPorSexo(pct) {
    const h = [], m = [];
    pct.forEach((p, i) => {
      const r = RAZAO_SEXO[i];
      h.push((p * r) / (100 + r));
      m.push((p * 100) / (100 + r));
    });
    return { h, m };
  }

  function indicadoresPiramide(pct) {
    const jovens = pct[0] + pct[1] + pct[2];
    const idosos = pct[13] + pct[14] + pct[15] + pct[16];
    let acum = 0, med = 80;
    for (let i = 0; i < pct.length; i++) {
      if (acum + pct[i] >= 50) { med = i * 5 + ((50 - acum) / pct[i]) * 5; break; }
      acum += pct[i];
    }
    return { jovens, idosos, mediana: med };
  }

  const TEXTOS_PIRAMIDE = {
    1950: "Em 1950, o perfil apresenta base muito aberta e vértice estreito: mais de quatro em cada dez brasileiros tinham até 14 anos.",
    1980: "Em 1980, a base continua ampla, mas perde ímpeto nas primeiras idades com a queda gradual da fecundidade.",
    2000: "Em 2000, o estreitamento infantil e o avanço das coortes jovens alargam a faixa intermediária, aproximando o desenho de uma coluna.",
    2022: "No Censo 2022, predomina o contorno de barril: pela primeira vez, crianças e adolescentes de 0 a 14 anos somam menos de 20% do país.",
    2040: "Na projeção para 2040, o topo concentra parcela bem maior da população e a base segue encolhendo com a redução dos nascimentos.",
  };

  function iniciarPiramide() {
    const svg = $("pir-svg"), slider = $("pir-ano");
    if (!svg || !slider) return;

    const centro = 320, vao = 26;
    const topoY = 38, passoY = 20.5, altBarra = 17;
    const escalaX = 31;
    const xHomem = centro - vao, xMulher = centro + vao;

    $$(".pir-fixo", svg).forEach((n) => n.remove());
    const fixo = criarSvg("g", { class: "pir-fixo", "aria-hidden": "true" });
    svg.appendChild(fixo);

    [2, 4, 6, 8].forEach((p) => {
      const dx = p * escalaX;
      const yBase = topoY + FAIXAS.length * passoY;
      [xHomem - dx, xMulher + dx].forEach((x) => {
        fixo.appendChild(criarSvg("line", { class: "pir-eixo", x1: x, x2: x, y1: topoY - 4, y2: yBase, "stroke-dasharray": "2 4" }));
        fixo.appendChild(criarSvg("text", { class: "pir-rotulo", x: x, y: yBase + 16, "text-anchor": "middle" }, p + "%"));
      });
    });
    fixo.appendChild(criarSvg("text", { class: "pir-lado pir-lado--homem", x: xHomem, y: 20, "text-anchor": "end" }, "Homens"));
    fixo.appendChild(criarSvg("text", { class: "pir-lado pir-lado--mulher", x: xMulher, y: 20, "text-anchor": "start" }, "Mulheres"));

    const barrasH = [], barrasM = [];
    const grupo = criarSvg("g", { class: "pir-barras" });
    svg.appendChild(grupo);
    FAIXAS.forEach((faixa, i) => {
      const y = topoY + (FAIXAS.length - 1 - i) * passoY;
      const h = criarSvg("rect", { class: "pir-barra--homem", x: xHomem, y: y, width: 0, height: altBarra, rx: 2 });
      const m = criarSvg("rect", { class: "pir-barra--mulher", x: xMulher, y: y, width: 0, height: altBarra, rx: 2 });
      h.appendChild(criarSvg("title", {}, ""));
      m.appendChild(criarSvg("title", {}, ""));
      grupo.appendChild(h); grupo.appendChild(m);
      barrasH.push(h); barrasM.push(m);
      fixo.appendChild(criarSvg("text", { class: "pir-rotulo", x: centro, y: y + altBarra - 4, "text-anchor": "middle" }, faixa));
    });

    let indiceAtual = parseInt(slider.value, 10);
    let valoresAtuais = null;
    let cancelar = function () {};
    let timer = null;

    function valoresDoAno(indice) {
      const ano = PIRAMIDE.anos[indice];
      const { h, m } = dividirPorSexo(PIRAMIDE[ano]);
      return h.concat(m);
    }

    function desenhar(valores, indice) {
      for (let i = 0; i < FAIXAS.length; i++) {
        const w = valores[i] * escalaX, wm = valores[FAIXAS.length + i] * escalaX;
        barrasH[i].setAttribute("width", w.toFixed(2));
        barrasH[i].setAttribute("x", (xHomem - w).toFixed(2));
        barrasM[i].setAttribute("width", wm.toFixed(2));
      }
      if (indice != null) {
        const ano = PIRAMIDE.anos[indice];
        const alvo = valoresDoAno(indice);
        for (let i = 0; i < FAIXAS.length; i++) {
          barrasH[i].firstChild.textContent = "Homens, " + FAIXAS[i] + " anos: " + numero(alvo[i], 1) + "% da população";
          barrasM[i].firstChild.textContent = "Mulheres, " + FAIXAS[i] + " anos: " + numero(alvo[FAIXAS.length + i], 1) + "% da população";
        }
        svg.setAttribute("aria-label", "Pirâmide etária do Brasil em " + ano);
      }
    }

    function atualizarTextos(indice) {
      const ano = PIRAMIDE.anos[indice];
      const ind = indicadoresPiramide(PIRAMIDE[ano]);
      const rotulo = ano === 2040 ? "2040 (projeção)" : String(ano);
      const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
      set("pir-ano-texto", rotulo);
      set("pir-formato", TEXTOS_PIRAMIDE[ano]);
      set("pir-jovens", numero(ind.jovens, 1) + "%");
      set("pir-idosos", numero(ind.idosos, 1) + "%");
      set("pir-mediana", "cerca de " + Math.round(ind.mediana) + " anos");
      slider.setAttribute("aria-valuetext", rotulo);
    }

    function irPara(indice, duracao) {
      cancelar();
      indiceAtual = indice;
      slider.value = String(indice);
      atualizarTextos(indice);
      const alvo = valoresDoAno(indice);
      if (!valoresAtuais) valoresAtuais = alvo.map(() => 0);
      cancelar = animar(valoresAtuais, alvo, duracao, (v) => { valoresAtuais = v; desenhar(v, null); }, () => {
        valoresAtuais = alvo; desenhar(alvo, indice);
      });
    }

    const botaoPlay = $("pir-play");
    function parar() {
      if (timer) { clearInterval(timer); timer = null; }
      if (botaoPlay) {
        botaoPlay.textContent = "Tocar animação";
        botaoPlay.classList.remove("tocando");
        botaoPlay.setAttribute("aria-pressed", "false");
      }
    }
    function tocar() {
      if (!botaoPlay) return;
      botaoPlay.textContent = "Pausar";
      botaoPlay.classList.add("tocando");
      botaoPlay.setAttribute("aria-pressed", "true");
      if (indiceAtual >= PIRAMIDE.anos.length - 1) irPara(0, 500);
      timer = setInterval(() => {
        if (indiceAtual >= PIRAMIDE.anos.length - 1) { parar(); return; }
        irPara(indiceAtual + 1, 1200);
      }, 2200);
    }

    slider.addEventListener("input", () => { parar(); irPara(parseInt(slider.value, 10), 450); });
    if (botaoPlay) {
      botaoPlay.setAttribute("aria-pressed", "false");
      botaoPlay.addEventListener("click", () => (timer ? parar() : tocar()));
    }

    irPara(indiceAtual, 700);
  }

  function iniciarPosicao() {
    const campo = $("pos-idade");
    if (!campo) return;
    const TOTAL_2022_MILHOES = 203.1;
    const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };

    function distribuicao(pct, idade) {
      const i = Math.min(Math.floor(idade / 5), pct.length - 1);
      const antes = pct.slice(0, i).reduce((s, x) => s + x, 0);
      let mesma, novos;
      if (i === pct.length - 1) {
        mesma = pct[i] / 25;
        novos = antes + mesma * limitar(idade - 80, 0, 24);
      } else {
        mesma = pct[i] / 5;
        novos = antes + mesma * (idade % 5);
      }
      const velhos = Math.max(0, 100 - novos - mesma);
      return { novos, mesma, velhos };
    }

    function atualizar() {
      const idade = Math.floor(Number(campo.value));
      if (campo.value === "" || !isFinite(idade) || idade < 0 || idade > 110) {
        set("pos-novos", "—"); set("pos-velhos", "—"); set("pos-mesma", "—");
        set("pos-texto", "Informe uma idade entre 0 e 110 anos para calcular as faixas aproximadas.");
        return;
      }

      const d22 = distribuicao(PIRAMIDE[2022], idade);
      const d80 = distribuicao(PIRAMIDE[1980], idade);
      const milhoes = (d22.mesma / 100) * TOTAL_2022_MILHOES;

      set("pos-novos", "cerca de " + numero(d22.novos, 0) + "%");
      set("pos-velhos", "cerca de " + numero(d22.velhos, 0) + "%");
      set("pos-mesma",
        numero(milhoes, 1) + (milhoes < 2 ? " milhão" : " milhões") +
        " (" + numero(d22.mesma, 1) + "%)");

      const posicao = idade === 35
        ? "exatamente na idade mediana nacional"
        : (idade > 35 ? "acima" : "abaixo") + " da idade mediana nacional";

      set("pos-texto",
        "Com " + idade + (idade === 1 ? " ano" : " anos") + ", você fica " + posicao +
        " de 2022 (35 anos). Em 1980, quem tinha essa mesma idade encontrava cerca de " +
        numero(d80.novos, 0) + "% da população mais jovem; em 2022, essa parcela passou para cerca de " +
        numero(d22.novos, 0) + "%.");
    }

    campo.addEventListener("input", atualizar);
    atualizar();
  }

  function iniciarSala() {
    const palco = $("sala-palco");
    if (!palco) return;

    const base = (palco.getAttribute("data-rendas") || "")
      .split(",").map((x) => parseFloat(x)).filter((x) => isFinite(x) && x >= 0);
    if (!base.length) return;

    const campo = $("bil-renda"), deslizante = $("bil-renda-range");
    let convidado = null;

    const RENDA_PADRAO = 1000000;
    const MIN = deslizante ? parseFloat(deslizante.getAttribute("data-min")) || 1000 : 1000;
    const MAX = deslizante ? parseFloat(deslizante.getAttribute("data-max")) || 1e10 : 1e10;

    // Escala logarítmica no slider para comportar de R$ 1 mil a R$ 10 bilhões.
    const deslizanteParaValor = (p) => MIN * Math.pow(MAX / MIN, p / 100);
    const valorParaDeslizante = (v) => (Math.log(limitar(v, MIN, MAX) / MIN) / Math.log(MAX / MIN)) * 100;

    function arredondar(v) {
      if (v < 100) return Math.round(v);
      const potencia = Math.pow(10, Math.floor(Math.log10(v)) - 1);
      return Math.round(v / potencia) * potencia;
    }

    function rendaDoCampo() {
      const v = campo ? parseFloat(campo.value) : RENDA_PADRAO;
      return isFinite(v) && v >= 0 ? v : RENDA_PADRAO;
    }

    function desenhar() {
      const todos = convidado == null ? base : base.concat([convidado]);
      const maior = Math.max.apply(null, todos);
      palco.innerHTML = "";
      todos.forEach((renda, i) => {
        const ehConvidado = convidado != null && i === todos.length - 1;
        const pessoa = document.createElement("div");
        pessoa.className = "sala__pessoa";
        const barra = document.createElement("div");
        barra.className = "sala__barra" + (ehConvidado ? " sala__barra--convidado" : "");
        barra.style.setProperty("--h", String(maior > 0 ? (renda / maior) * 100 : 0));
        barra.title = (ehConvidado ? "Convidado: " : "Trabalhador " + (i + 1) + ": ") + reais(renda) + " por mês";
        const valor = document.createElement("div");
        valor.className = "sala__valor";
        valor.textContent = (ehConvidado ? "convidado " : "") + reaisCurto(renda).replace("R$ ", "");
        pessoa.appendChild(barra); pessoa.appendChild(valor);
        palco.appendChild(pessoa);
      });
      palco.setAttribute("aria-label",
        "Barras mostrando a renda de cada pessoa na sala. " +
        (convidado == null ? "Há " + base.length + " trabalhadores." :
          "Há " + base.length + " trabalhadores e um convidado que ganha " + reais(convidado) + " por mês."));

      const mediaAgora = media(todos), medianaAgora = mediana(todos);
      const mediaAntes = media(base), medianaAntes = mediana(base);
      const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
      set("sala-media", reais(mediaAgora));
      set("sala-mediana", reais(medianaAgora));

      if (convidado == null) {
        set("sala-texto", "Com apenas os " + base.length + " trabalhadores, média (" + reais(mediaAntes) +
          ") e mediana (" + reais(medianaAntes) + ") coincidem porque a distribuição é simétrica.");
      } else {
        const vezesMedia = mediaAgora / mediaAntes;
        const subiuMediana = medianaAgora - medianaAntes;
        set("sala-texto",
          "Com o décimo primeiro integrante, a média salta de " + reais(mediaAntes) + " para " + reais(mediaAgora) +
          " (" + numero(vezesMedia, vezesMedia >= 10 ? 0 : 1) + " vezes maior), patamar distante dos dez salários iniciais. " +
          "A mediana passa de " + reais(medianaAntes) + " para " + reais(medianaAgora) +
          (subiuMediana > 0 ? " (alta de apenas " + reais(subiuMediana) + ")." : " (sem alteração)."));
      }
    }

    function doCampoParaDeslizante() {
      if (deslizante) deslizante.value = String(Math.round(valorParaDeslizante(rendaDoCampo())));
    }
    if (campo) {
      campo.addEventListener("input", () => { doCampoParaDeslizante(); if (convidado != null) { convidado = rendaDoCampo(); desenhar(); } });
    }
    if (deslizante) {
      deslizante.addEventListener("input", () => {
        const v = arredondar(deslizanteParaValor(parseFloat(deslizante.value)));
        if (campo) campo.value = String(v);
        if (convidado != null) { convidado = v; desenhar(); }
      });
    }

    const entrar = $("bil-entrar"), sair = $("bil-sair"), reiniciar = $("sala-reiniciar");
    if (entrar) entrar.addEventListener("click", () => { convidado = rendaDoCampo(); desenhar(); });
    if (sair) sair.addEventListener("click", () => { convidado = null; desenhar(); });
    if (reiniciar) reiniciar.addEventListener("click", () => {
      convidado = null;
      if (campo) campo.value = String(RENDA_PADRAO);
      doCampoParaDeslizante();
      desenhar();
    });

    doCampoParaDeslizante();
    desenhar();
  }

  // Modelo via curva de Lorenz L(p) = p^k, com k = (1 + G) / (1 - G).
  function iniciarBolo() {
    const palco = $("bolo-palco"), slider = $("gini-slider");
    if (!palco || !slider) return;
    const n = parseInt(palco.getAttribute("data-fatias"), 10) || 10;
    const ESCALA_MAX_FATIA = 0.65;

    function fatias(gini) {
      const g = limitar(gini, 0, 0.95);
      const k = (1 + g) / (1 - g);
      const L = (p) => Math.pow(p, k);
      const lista = [];
      for (let i = 1; i <= n; i++) lista.push(L(i / n) - L((i - 1) / n));
      return lista;
    }

    function desenhar(gini) {
      const lista = fatias(gini);
      if (palco.children.length !== n) {
        palco.innerHTML = "";
        for (let i = 0; i < n; i++) {
          const c = document.createElement("div"); c.className = "bolo__crianca";
          const f = document.createElement("div"); f.className = "bolo__fatia";
          const r = document.createElement("div"); r.className = "bolo__rotulo";
          c.appendChild(f); c.appendChild(r); palco.appendChild(c);
        }
      }
      lista.forEach((fatia, i) => {
        const c = palco.children[i];
        c.firstChild.style.setProperty("--h", String(limitar((fatia / ESCALA_MAX_FATIA) * 100, 0, 100)));
        c.lastChild.textContent = numero(fatia * 100, fatia * 100 < 10 ? 1 : 0) + "%";
        c.firstChild.title = "Criança " + (i + 1) + " recebe " + numero(fatia * 100, 1) + "% do bolo";
      });

      const menor = lista[0], maior = lista[n - 1];
      const razao = menor > 0 ? maior / menor : Infinity;
      palco.setAttribute("aria-label", "Dez crianças e a fatia de bolo que cada uma recebe, da que recebe menos para a que recebe mais. Gini " + numero(gini, 2));

      const valor = $("gini-valor"); if (valor) valor.textContent = numero(gini, 2);
      const texto = $("gini-texto");
      if (texto) {
        if (gini < 0.01) {
          texto.textContent = "Com Gini 0, todas as dez parcelas são idênticas (" + numero(menor * 100, 0) + "% cada), situação teórica de igualdade absoluta.";
        } else {
          texto.textContent = "Com Gini " + numero(gini, 2) + ", a maior parcela concentra " + numero(maior * 100, 0) +
            "% do bolo, contra " + numero(menor * 100, 1) + "% na menor — " +
            (isFinite(razao) && razao < 1000 ? "uma razão de " + numero(razao, razao >= 10 ? 0 : 1) + " vezes entre extremos. " : "uma assimetria extrema. ") +
            "Modelo esquemático baseado em uma curva teórica de concentração.";
        }
      }
    }

    slider.addEventListener("input", () => desenhar(parseFloat(slider.value)));
    $$(".gini-preset").forEach((b) => {
      b.addEventListener("click", () => {
        slider.value = b.getAttribute("data-gini");
        desenhar(parseFloat(slider.value));
      });
    });
    desenhar(parseFloat(slider.value));
  }

  function iniciarIdh() {
    const s = $("idh-saude"), e = $("idh-educacao"), r = $("idh-renda");
    if (!s || !e || !r) return;

    function faixa(v) {
      if (v >= 0.8) return "Muito alto";
      if (v >= 0.7) return "Alto";
      if (v >= 0.55) return "Médio";
      return "Baixo";
    }

    function atualizar() {
      const vs = parseFloat(s.value), ve = parseFloat(e.value), vr = parseFloat(r.value);
      const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
      set("idh-saude-saida", numero(vs, 2));
      set("idh-educacao-saida", numero(ve, 2));
      set("idh-renda-saida", numero(vr, 2));

      const geometrica = Math.cbrt(vs * ve * vr);
      const aritmetica = (vs + ve + vr) / 3;
      set("idh-resultado", numero(geometrica, 3));
      set("idh-aritmetica", numero(aritmetica, 3));
      set("idh-faixa", faixa(geometrica));

      const dif = aritmetica - geometrica;
      const nomes = [["saúde", vs], ["educação", ve], ["renda", vr]].sort((a, b) => a[1] - b[1]);
      let txt;
      if (dif < 0.0005) {
        txt = "Com notas equilibradas, média geométrica e média aritmética coincidem.";
      } else {
        txt = "A média aritmética daria " + numero(aritmetica, 3) + ", mas a média geométrica cai para " + numero(geometrica, 3) +
          " (" + numero(dif, 3) + " abaixo). A menor nota (" + nomes[0][0] + ", " + numero(nomes[0][1], 2) +
          ") puxa o índice final para baixo e impede que outra área compense o déficit.";
      }
      set("idh-texto", txt);
    }

    [s, e, r].forEach((el) => el.addEventListener("input", atualizar));
    $$(".idh-preset").forEach((b) => {
      b.addEventListener("click", () => {
        s.value = b.getAttribute("data-s");
        e.value = b.getAttribute("data-e");
        r.value = b.getAttribute("data-r");
        atualizar();
      });
    });
    atualizar();
  }

  function iniciarEixo() {
    const svg = $("eixo-svg"), slider = $("eixo-minimo");
    if (!svg || !slider) return;

    const A = parseFloat(svg.getAttribute("data-a")), B = parseFloat(svg.getAttribute("data-b"));
    const rotA = svg.getAttribute("data-rotulo-a") || "A", rotB = svg.getAttribute("data-rotulo-b") || "B";
    if (!isFinite(A) || !isFinite(B)) return;

    const esq = 78, dir = 610, topo = 34, base = 298;
    const TOPO_ESCALA = Math.ceil(Math.max(A, B) * 20 + 1) / 20;
    const botao = $("eixo-alternar");
    const MINIMO_MANIPULADO = 0.5;
    let cancelar = function () {};

    function desenhar(minimo) {
      while (svg.lastChild && svg.lastChild.nodeName !== "desc") svg.removeChild(svg.lastChild);

      const altura = base - topo;
      const teto = minimo > 0.0001 ? Math.max(A, B) + Math.max(0.004, Math.max(A, B) - minimo) * 0.3 : TOPO_ESCALA;
      const casas = teto - minimo < 0.1 ? 3 : 2;
      const yDe = (v) => base - ((v - minimo) / (teto - minimo)) * altura;
      const g = criarSvg("g", {});
      svg.appendChild(g);

      const ticks = 5;
      for (let i = 0; i <= ticks; i++) {
        const v = minimo + ((teto - minimo) * i) / ticks;
        const y = yDe(v);
        g.appendChild(criarSvg("line", { class: "grafico-grade", x1: esq, x2: dir, y1: y, y2: y }));
        g.appendChild(criarSvg("text", { class: "grafico-rotulo", x: esq - 10, y: y + 4, "text-anchor": "end" }, numero(v, casas)));
      }
      g.appendChild(criarSvg("line", { class: "grafico-eixo", x1: esq, x2: esq, y1: topo, y2: base }));
      g.appendChild(criarSvg("line", { class: "grafico-eixo", x1: esq, x2: dir, y1: base, y2: base }));

      const largura = 120;
      const dados = [
        { v: A, rot: rotA, cx: esq + (dir - esq) * 0.3, classe: "grafico-barra grafico-barra--a" },
        { v: B, rot: rotB, cx: esq + (dir - esq) * 0.7, classe: "grafico-barra grafico-barra--b" },
      ];
      dados.forEach((d) => {
        const y = yDe(Math.max(d.v, minimo));
        const h = Math.max(0, base - y);
        g.appendChild(criarSvg("rect", { class: d.classe, x: d.cx - largura / 2, y: y, width: largura, height: h }));
        g.appendChild(criarSvg("text", { class: "grafico-valor", x: d.cx, y: Math.min(y - 8, base - 6), "text-anchor": "middle" }, numero(d.v, 3)));
        g.appendChild(criarSvg("text", { class: "grafico-rotulo", x: d.cx, y: base + 24, "text-anchor": "middle" }, d.rot));
      });

      if (minimo > 0.0001) {
        const zig = "M " + (esq - 8) + " " + (base - 18) + " l 8 -6 l 8 12 l 8 -12 l 8 6";
        g.appendChild(criarSvg("path", { class: "grafico-corte", d: zig }));
        g.appendChild(criarSvg("text", { class: "grafico-rotulo", x: esq + 6, y: topo - 12, fill: "currentColor" }, "⚠ régua cortada: começa em " + numero(minimo, 2)));
      }

      const fator = A - minimo > 0.0001 ? A / (A - minimo) : Infinity;
      const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
      set("eixo-minimo-saida", numero(minimo, 2));
      set("eixo-fator", isFinite(fator) ? numero(fator, fator >= 10 ? 0 : 1) + " ×" : "enorme");
      slider.setAttribute("aria-valuetext", "a régua começa em " + numero(minimo, 2));
      if (botao) botao.setAttribute("aria-pressed", String(minimo > 0.0001));

      const queda = ((A - B) / A) * 100;
      let manchete, texto;
      if (minimo < 0.02) {
        manchete = "Manchete compatível com a escala: “Desigualdade cai um pouco”.";
        texto = "Com origem no zero, o comprimento das colunas preserva a variação real de " + numero(queda, 1) + "% (de " + numero(A, 3) + " para " + numero(B, 3) + ").";
      } else if (fator < 5) {
        manchete = "Manchete compatível com a escala: “Desigualdade cai”.";
        texto = "Com o eixo iniciado em " + numero(minimo, 2) + ", a mesma queda de " + numero(queda, 1) + "% passa a ocupar proporção cerca de " + numero(fator, 1) + " vezes maior.";
      } else {
        manchete = "Manchete compatível com a escala: “Desigualdade despenca!”.";
        texto = "Os valores de " + rotA + " e " + rotB + " não mudaram, mas cortar a base em " + numero(minimo, 2) +
          " reduz a segunda coluna e amplia a queda de " + numero(queda, 1) + "% em cerca de " + numero(fator, 0) + " vezes.";
      }
      set("eixo-manchete", manchete);
      set("eixo-texto", texto);
    }

    slider.addEventListener("input", () => { cancelar(); desenhar(parseFloat(slider.value)); });
    if (botao) {
      botao.addEventListener("click", () => {
        const de = parseFloat(slider.value);
        const para = de > 0.0001 ? 0 : MINIMO_MANIPULADO;
        cancelar();
        cancelar = animar([de], [para], 500, (v) => { slider.value = String(v[0]); desenhar(v[0]); }, () => {
          slider.value = String(para); desenhar(para);
        });
      });
    }
    desenhar(parseFloat(slider.value));
  }

  function iniciarDesenhos() {
    const svg = $("pict-svg"), slider = $("pict-fator");
    if (!svg || !slider) return;
    const radios = $$('input[name="pict-modo"]');

    const lado = 60, base = 270;

    function modoAtual() {
      const marcado = radios.find((r) => r.checked);
      return marcado ? marcado.value : "proporcional";
    }

    function desenhar() {
      while (svg.lastChild && svg.lastChild.nodeName !== "desc") svg.removeChild(svg.lastChild);
      const f = parseFloat(slider.value);
      const modo = modoAtual();

      const larguraNovo = modo === "proporcional" ? lado * f : lado;
      const alturaNovo = lado * f;
      const areaVezes = (larguraNovo * alturaNovo) / (lado * lado);

      const g = criarSvg("g", {});
      svg.appendChild(g);
      g.appendChild(criarSvg("line", { class: "grafico-eixo", x1: 30, x2: 610, y1: base, y2: base }));

      const x1 = 130, x2 = 330;
      g.appendChild(criarSvg("rect", { class: "pict-forma pict-forma--original", x: x1, y: base - lado, width: lado, height: lado, rx: 4 }));
      g.appendChild(criarSvg("rect", { class: "pict-forma pict-forma--novo", x: x2, y: base - alturaNovo, width: larguraNovo, height: alturaNovo, rx: 4 }));
      g.appendChild(criarSvg("text", { class: "pict-rotulo", x: x1 + lado / 2, y: base + 20, "text-anchor": "middle" }, "valor real: 1"));
      g.appendChild(criarSvg("text", { class: "pict-rotulo", x: x2 + larguraNovo / 2, y: base + 20, "text-anchor": "middle" }, "valor real: " + numero(f, f % 1 ? 1 : 0)));

      const set = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
      set("pict-fator-saida", numero(f, f % 1 ? 1 : 0));
      set("pict-area", numero(areaVezes, areaVezes % 1 ? 1 : 0) + (areaVezes === 1 ? " vez" : " vezes"));

      const fTxt = numero(f, f % 1 ? 1 : 0);
      if (f === 1) {
        set("pict-texto", "Na razão 1 para 1, as duas figuras têm exatamente a mesma área.");
      } else if (modo === "altura") {
        set("pict-texto", "O valor cresceu " + fTxt + " vezes e apenas a altura acompanhou essa escala, mantendo a área proporcional (" + fTxt + " vezes maior).");
      } else {
        set("pict-texto", "O valor subiu " + fTxt + " vezes, mas altura e largura foram multiplicadas juntas: a área ocupada saltou para " +
          numero(areaVezes, areaVezes % 1 ? 1 : 0) + " vezes o tamanho original.");
      }
      svg.setAttribute("aria-label", "Dois quadrados: o original e outro com área " + numero(areaVezes, 1) + " vezes maior");
    }

    slider.addEventListener("input", desenhar);
    radios.forEach((r) => r.addEventListener("change", desenhar));
    desenhar();
  }

  function iniciarChecklist() {
    const caixas = $$('.checklist input[type="checkbox"]');
    if (!caixas.length) return;
    const barra = $("check-progresso"), texto = $("check-texto");

    function atualizar() {
      const marcadas = caixas.filter((c) => c.checked).length;
      const total = caixas.length;
      if (barra) {
        barra.max = total; barra.value = marcadas;
        barra.textContent = marcadas + " de " + total;
      }
      if (texto) {
        if (marcadas === 0) texto.textContent = "Você marcou 0 das " + total + " perguntas. Use esta lista sempre que um número chamar atenção.";
        else if (marcadas < total) texto.textContent = "Você marcou " + marcadas + " de " + total + " perguntas.";
        else texto.textContent = "Você marcou todas as " + total + " checagens desta lista.";
      }
    }
    caixas.forEach((c) => c.addEventListener("change", atualizar));
    atualizar();
  }

  function iniciarQuiz() {
    const form = $("quiz");
    if (!form) return;
    const perguntas = $$(".quiz-pergunta", form);
    const botao = $("quiz-corrigir"), resultado = $("quiz-resultado");

    function limpar(p) {
      p.classList.remove("correta", "errada");
      $$("label", p).forEach((l) => l.classList.remove("correta", "errada"));
    }

    perguntas.forEach((p) => $$('input[type="radio"]', p).forEach((r) => r.addEventListener("change", () => limpar(p))));

    function corrigir() {
      let acertos = 0, semResposta = 0;
      perguntas.forEach((p) => {
        limpar(p);
        const certa = p.getAttribute("data-correta");
        const marcada = $$('input[type="radio"]', p).find((r) => r.checked);
        if (!marcada) { semResposta++; return; }
        const rotuloMarcado = marcada.closest("label");
        if (marcada.value === certa) {
          acertos++;
          p.classList.add("correta");
          if (rotuloMarcado) rotuloMarcado.classList.add("correta");
        } else {
          p.classList.add("errada");
          if (rotuloMarcado) rotuloMarcado.classList.add("errada");
          const certo = $$('input[type="radio"]', p).find((r) => r.value === certa);
          if (certo && certo.closest("label")) certo.closest("label").classList.add("correta");
        }
        const detalhe = p.querySelector(".resposta-detalhe");
        if (detalhe) detalhe.open = true;
      });

      const total = perguntas.length;
      if (!resultado) return;
      if (semResposta === total) {
        resultado.textContent = "Selecione uma alternativa em cada questão antes de corrigir.";
      } else if (semResposta > 0) {
        resultado.textContent = "Você acertou " + acertos + " de " + (total - semResposta) + " respondidas. " + (semResposta === 1 ? "Falta 1 questão sem resposta." : "Faltam " + semResposta + " questões sem resposta.");
      } else if (acertos === total) {
        resultado.textContent = "Você acertou " + acertos + " de " + total + " questões.";
      } else if (acertos === 0) {
        resultado.textContent = "Você acertou 0 de " + total + ". Confira as justificativas abertas abaixo de cada questão e tente novamente.";
      } else {
        resultado.textContent = "Você acertou " + acertos + " de " + total + ". Veja as explicações das questões erradas e tente novamente.";
      }
    }

    if (botao) botao.addEventListener("click", corrigir);
    form.addEventListener("submit", (e) => { e.preventDefault(); corrigir(); });
  }

  function iniciarCartas() {
    const form = $("form-cartas");
    const grupo = $("cartas-estrelas");
    if (!form || !grupo) return;

    const WEB3FORMS_CHAVE = "6c94aa68-180a-4853-9063-f5aa2adab3b3";
    const CHAVE_LOCAL = "conta-de-gente-cartas-v1";

    const estrelas = $$(".estrela", grupo);
    const notaTexto = $("cartas-nota-texto");
    const campoNome = $("cartas-nome");
    const campoTexto = $("cartas-texto");
    const btnEnviar = $("cartas-enviar");
    const aviso = $("cartas-aviso");
    const mural = $("cartas-mural");
    const listaEl = $("cartas-lista");
    const btnLimpar = $("cartas-limpar");

    const LEGENDA = {
      1: "1 de 5 estrelas — Precisa melhorar",
      2: "2 de 5 estrelas — Regular",
      3: "3 de 5 estrelas — Boa edição",
      4: "4 de 5 estrelas — Muito boa",
      5: "5 de 5 estrelas — Excelente",
    };

    let notaAtual = 0;

    function lerSalvas() {
      try {
        const bruto = localStorage.getItem(CHAVE_LOCAL);
        const dados = bruto ? JSON.parse(bruto) : [];
        return Array.isArray(dados) ? dados : [];
      } catch (e) {
        return [];
      }
    }

    function salvar(lista) {
      try { localStorage.setItem(CHAVE_LOCAL, JSON.stringify(lista)); } catch (e) {}
    }

    let cartas = lerSalvas();

    function pintar(qtd, classe) {
      estrelas.forEach((btn, i) => {
        const ligar = i < qtd;
        if (classe === "preview") {
          btn.classList.toggle("preview", ligar);
        } else {
          btn.classList.remove("preview");
          btn.classList.toggle("ativa", ligar);
          btn.setAttribute("aria-pressed", i + 1 === qtd ? "true" : "false");
        }
      });
    }

    estrelas.forEach((btn) => {
      const valor = Number(btn.getAttribute("data-nota"));
      btn.addEventListener("mouseenter", () => pintar(valor, "preview"));
      btn.addEventListener("click", () => {
        notaAtual = valor;
        pintar(notaAtual, "ativa");
        if (notaTexto) notaTexto.textContent = LEGENDA[notaAtual] || "";
        if (aviso) aviso.textContent = "";
      });
    });

    grupo.addEventListener("mouseleave", () => {
      estrelas.forEach((b) => b.classList.remove("preview"));
    });

    function renderizar() {
      if (!mural || !listaEl) return;
      listaEl.textContent = "";
      if (cartas.length === 0) {
        mural.hidden = true;
        return;
      }
      mural.hidden = false;
      cartas.forEach((item) => {
        const li = document.createElement("li");
        li.className = "carta";

        const topo = document.createElement("div");
        topo.className = "carta__topo";

        const meta = document.createElement("span");
        meta.className = "carta__meta";
        const strong = document.createElement("strong");
        strong.textContent = item.nome;
        meta.appendChild(strong);
        meta.appendChild(document.createTextNode(" · " + item.data));

        const est = document.createElement("span");
        est.className = "carta__estrelas";
        est.setAttribute("aria-label", item.nota + " de 5 estrelas");
        est.textContent = "★".repeat(item.nota) + "☆".repeat(5 - item.nota);

        topo.appendChild(meta);
        topo.appendChild(est);
        li.appendChild(topo);

        if (item.texto) {
          const p = document.createElement("p");
          p.className = "carta__texto";
          p.textContent = item.texto;
          li.appendChild(p);
        }
        listaEl.appendChild(li);
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!notaAtual) {
        if (aviso) aviso.textContent = "Selecione de 1 a 5 estrelas antes de enviar.";
        return;
      }

      const nome = (campoNome && campoNome.value.trim().slice(0, 60)) || "Leitor(a) anônimo(a)";
      const texto = campoTexto ? campoTexto.value.trim().slice(0, 500) : "";

      if (btnEnviar) {
        btnEnviar.disabled = true;
        btnEnviar.textContent = "Enviando...";
      }
      if (aviso) aviso.textContent = "Enviando avaliação...";

      try {
        const resposta = await fetch("https://api.web3forms.com/submit", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          body: JSON.stringify({
            access_key: WEB3FORMS_CHAVE,
            subject: "Nova avaliação na revista Conta de Gente (" + notaAtual + "/5)",
            from_name: "Revista Conta de Gente",
            Nome: nome,
            Nota: notaAtual + " de 5 estrelas",
            Sugestao: texto || "(Sem comentário escrito)",
          }),
        });

        const dados = await resposta.json();
        if (!resposta.ok || !dados.success) {
          throw new Error(dados.message || "Falha no envio");
        }

        cartas.unshift({
          nota: notaAtual,
          nome: nome,
          texto: texto,
          data: new Date().toLocaleDateString("pt-BR"),
        });
        salvar(cartas);
        renderizar();

        notaAtual = 0;
        pintar(0, "ativa");
        if (notaTexto) notaTexto.textContent = "Clique em uma estrela para dar sua nota.";
        if (campoNome) campoNome.value = "";
        if (campoTexto) campoTexto.value = "";
        if (aviso) aviso.textContent = "Avaliação registrada e enviada para a equipe.";
      } catch (erro) {
        if (aviso) aviso.textContent = "Não foi possível enviar agora. Verifique sua conexão e tente novamente.";
      } finally {
        if (btnEnviar) {
          btnEnviar.disabled = false;
          btnEnviar.textContent = "Enviar avaliação";
        }
      }
    });

    if (btnLimpar) {
      btnLimpar.addEventListener("click", () => {
        cartas = [];
        try { localStorage.removeItem(CHAVE_LOCAL); } catch (e) {}
        renderizar();
        if (aviso) aviso.textContent = "Registros deste navegador removidos.";
      });
    }

    renderizar();
  }

  function iniciar() {
    [
      iniciarTema, iniciarFonte, iniciarImpressao, iniciarTopo,
      iniciarProgresso, iniciarMenu,
      iniciarPiramide, iniciarPosicao, iniciarSala, iniciarBolo, iniciarIdh, iniciarEixo, iniciarDesenhos,
      iniciarChecklist, iniciarQuiz, iniciarCartas,
    ].forEach((funcao) => {
      try { funcao(); } catch (erro) {
        if (window.console) console.error("[Conta de Gente] Erro em " + funcao.name + ":", erro);
      }
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
