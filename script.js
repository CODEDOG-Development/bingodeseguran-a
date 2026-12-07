// ================================================================
// BINGO SIPATMA — CodeDog
// Depende de confete.js e globo.js (carregados antes no index.html)
// ================================================================

// ===== 1. AS 60 PALAVRAS, EM 3 CATEGORIAS =====
// Como no bingo de verdade (B-I-N-G-O), cada categoria tem sua faixa de números:
// Segurança do Trabalho = bolas 1 a 20 · Meio Ambiente = 21 a 40 · Saúde = 41 a 60
const CATEGORIAS = [
  {
    nome: "Segurança do Trabalho",
    palavras: [
      "EPI", "EPC", "Prevenção", "DDS", "APR",
      "CIPA", "Brigada", "Extintor", "Sinalização", "Inspeção",
      "Treinamento", "Risco", "Capacete", "Luvas", "Corrimão",
      "Emergência", "Rota de fuga", "Permissão de trabalho", "Proteção coletiva", "Direção defensiva",
    ],
  },
  {
    nome: "Meio Ambiente",
    palavras: [
      "Reciclagem", "Sustentabilidade", "Coleta seletiva", "Resíduos", "Água",
      "Energia", "Reutilização", "Biodiversidade", "Solo", "Fauna",
      "Flora", "Preservação", "Compostagem", "Consumo consciente", "Poluição",
      "Economia de água", "Descarte correto", "Meio ambiente", "Recursos naturais", "Redução de resíduos",
    ],
  },
  {
    nome: "Saúde",
    palavras: [
      "Ergonomia", "Hidratação", "Vacinação", "Saúde mental", "Alimentação",
      "Sono", "Higiene", "Alongamento", "Bem-estar", "ASO",
      "PCMSO", "Primeiros socorros", "Postura", "Pausa ativa", "Atividade física",
      "Autocuidado", "Proteção auditiva", "Saúde ocupacional", "Qualidade de vida", "Exame periódico",
    ],
  },
];

// flatMap "achata" as 3 listas numa só, na ordem: PALAVRAS = ["EPI", "EPC", ... "Exame periódico"]
const PALAVRAS = CATEGORIAS.flatMap((cat) => cat.palavras);

const CHAVE = "bingo-sipatma-60";   // chave nova: não mistura com o jogo antigo de 25
const numeroDe = (palavra) => PALAVRAS.indexOf(palavra) + 1;
// 0, 1 ou 2: em qual categoria a palavra está
const categoriaDe = (palavra) => CATEGORIAS.findIndex((cat) => cat.palavras.includes(palavra));

// ===== 2. ESTADO =====
let sorteadas = carregar();
let sorteando = false;

// ===== 3. ELEMENTOS =====
const $ = (id) => document.getElementById(id);   // atalho para não repetir getElementById
const elPalco = $("palco"), elBola = $("bola"), elNumero = $("numero");
const elCartela = $("cartela"), elRotulo = $("rotulo"), elPalavra = $("palavra");
const elBarra = $("barra"), elContador = $("contador"), elGrupos = $("grupos");
const elCategoria = $("categoria");
const elNoGlobo = $("noGlobo"), elTitulo = $("titulo"), elAviso = $("aviso");
const btnSortear = $("btnSortear"), btnDesfazer = $("btnDesfazer");
const btnReiniciar = $("btnReiniciar"), btnTela = $("btnTela");

// os totais da tela vêm da lista, nunca escritos "na mão"
$("total").textContent = PALAVRAS.length;
$("totalProgresso").textContent = PALAVRAS.length;

// ===== 4. FERRAMENTAS =====
// "typeof ... === 'function'" confere se o arquivo foi carregado.
// Se globo.js ou confete.js faltar (nome errado, pasta errada), o bingo
// continua funcionando sem aquele efeito, em vez de travar tudo.
const globo = typeof criarGlobo === "function" ? criarGlobo($("globo"), PALAVRAS.length) : globoReserva();
const confete = typeof criarConfete === "function" ? criarConfete($("confete")) : { estourar() {}, chuva() {} };

// Globo "de mentira": mesmos comandos, sem desenho nem física
function globoReserva() {
  console.warn("globo.js não carregou: confira se o arquivo está na mesma pasta do index.html");
  let qtd = 0;
  return {
    encher(numeros) { qtd = numeros.length; },
    agitar() {},
    tirar() { qtd--; return null; },     // null = "não sei onde a bola estava"
    devolver() { qtd++; },
    quantidade() { return qtd; },
  };
}

// Promessa que termina depois de "ms" milissegundos → permite usar "await esperar(500)"
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));

// true se a pessoa NÃO pediu "reduzir movimento" no sistema
const comMovimento = () => !matchMedia("(prefers-reduced-motion: reduce)").matches;

// Centro e tamanho de um elemento na tela
function caixa(el) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
}

// ===== 5. SORTEIO (a sequência inteira, passo a passo, com async/await) =====
function restantes() {
  return PALAVRAS.filter((p) => !sorteadas.includes(p));
}

async function sortear() {
  const sobra = restantes();
  if (sorteando || sobra.length === 0) return;
  sorteando = true;                       // trava ANTES de qualquer espera

  // try/finally: aconteça o que acontecer no meio (até um erro),
  // o "finally" sempre destrava os botões no fim
  try {
    await rodada(sobra);
  } catch (erro) {
    console.error("Erro durante o sorteio:", erro);
    elPalavra.classList.remove("suspense", "apagar");
    desenharTudo();                       // mostra o estado certo, sem animação
  } finally {
    document.body.classList.remove("sorteando");
    elPalco.classList.remove("ativo");
    globo.agitar(false);
    sorteando = false;
    atualizarBotoes();
  }
  if (restantes().length === 0) comemorarFim(comMovimento());
}

async function rodada(sobra) {
  const animar = comMovimento();

  // Passo 1 — clima de suspense: globo acelera, luzes correm, borda gira
  atualizarBotoes();
  document.body.classList.add("sorteando");
  elPalco.classList.add("ativo");
  elBola.classList.add("vazia");
  elRotulo.textContent = "Girando o globo...";
  elCategoria.hidden = true;
  elPalavra.classList.add("apagar");
  globo.agitar(true);
  await esperar(animar ? 350 : 0);
  elPalavra.classList.remove("apagar");
  elPalavra.textContent = "???";
  elPalavra.classList.add("suspense");
  ajustarFonte();
  await esperar(animar ? 1500 : 0);

  // Passo 2 — a escolha de verdade, e a bola sai do globo
  const escolhida = sobra[Math.floor(Math.random() * sobra.length)];
  const numero = numeroDe(escolhida);
  sorteadas.push(escolhida);
  salvar();
  const origem = globo.tirar(numero);
  globo.agitar(false);
  atualizarGlobo();
  if (animar && origem) await voar(origem.x, origem.y, origem.raio * 2, elBola, numero, 950);

  // Passo 3 — a bola pousa e a cartela vira mostrando a palavra
  elNumero.textContent = numero;
  elBola.classList.remove("vazia");
  if (animar) quicarBola();
  elRotulo.textContent = `Palavra nº ${sorteadas.length}`;
  mostrarCategoria(escolhida, animar);
  elPalavra.classList.remove("suspense");
  mostrarPalavra(escolhida, animar);
  if (animar) {
    virarCartela();
    await esperar(250);
    const c = caixa(elCartela);
    confete.estourar(c.x, c.y, 90);
  }
  atualizarProgresso(animar);

  // Passo 4 — uma minibola voa da bola grande até o grupo certo no painel
  desenharLista(animar);
  if (animar) {
    await esperar(700);
    const chip = elGrupos.querySelector(".chip.chegando");
    chip.scrollIntoView({ block: "nearest", behavior: "smooth" });   // se a lista rolou, traz o chip à vista
    await esperar(300);
    await voarAte(caixa(elBola), chip.querySelector("i"), numero);
    chip.classList.remove("chegando");
    chip.classList.add("entrou");
  }
}

// ===== 6. ANIMAÇÕES COM A WEB ANIMATIONS API (element.animate) =====

// Cria uma bola "de voo" que sai de (x, y) com tamanho "tam" e pousa em cima de "destino"
function voar(x, y, tam, destino, numero, duracao) {
  const alvo = caixa(destino);
  const voo = criarBolaDeVoo(alvo, numero);

  // Tudo em transform (translate/scale/rotate): é o que o navegador anima mais liso
  const dx = x - alvo.x, dy = y - alvo.y;           // de onde sai, relativo ao destino
  const pico = Math.min(y, alvo.y) - 140 - alvo.y;   // ponto mais alto do arco
  const s0 = tam / alvo.w;                           // tamanho inicial (pequena, como no globo)

  const anim = voo.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${s0}) rotate(0deg)` },
      { transform: `translate(${dx * 0.45}px, ${pico}px) scale(${s0 * 1.8}) rotate(-260deg)`, offset: 0.45 },
      { transform: "translate(0, 0) scale(1) rotate(-720deg)" },
    ],
    { duration: duracao, easing: "cubic-bezier(.45, 0, .25, 1)" }
  );
  // .finished é uma Promise: o "await" espera a animação terminar
  return anim.finished.then(() => voo.remove());
}

// Minibola: sai da bola grande e encolhe até a casa da lista
function voarAte(origem, elDestino, numero) {
  const alvo = caixa(elDestino);
  const voo = criarBolaDeVoo(alvo, numero);
  const dx = origem.x - alvo.x, dy = origem.y - alvo.y;
  const s0 = origem.w / alvo.w;

  const anim = voo.animate(
    [
      { transform: `translate(${dx}px, ${dy}px) scale(${s0})` },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 80}px) scale(${s0 * 0.7})`, offset: 0.5 },
      { transform: "translate(0, 0) scale(1)" },
    ],
    { duration: 650, easing: "cubic-bezier(.6, 0, .3, 1)" }
  );
  return anim.finished.then(() => voo.remove());
}

function criarBolaDeVoo(alvo, numero) {
  const voo = document.createElement("div");
  voo.className = "bola-voo";
  voo.style.width = voo.style.height = `${alvo.w}px`;
  voo.style.left = `${alvo.x - alvo.w / 2}px`;
  voo.style.top = `${alvo.y - alvo.w / 2}px`;
  voo.innerHTML = `<span class="bola-miolo" style="font-size:${alvo.w * 0.3}px">${numero}</span>`;
  document.body.append(voo);
  return voo;
}

// "Squash & stretch": amassa ao bater, estica ao subir, assenta
function quicarBola() {
  elBola.animate(
    [
      { transform: "scale(1.3, .7)" },
      { transform: "scale(.85, 1.15) translateY(-14px)" },
      { transform: "scale(1.05, .95)" },
      { transform: "scale(1)" },
    ],
    { duration: 600, easing: "ease-out" }
  );
}

// Giro 3D da cartela (perspective dá a profundidade)
function virarCartela() {
  elCartela.animate(
    [
      { transform: "perspective(1000px) rotate(-1.2deg) rotateY(-95deg)", opacity: 0.4 },
      { transform: "perspective(1000px) rotate(-1.2deg) rotateY(12deg)", offset: 0.7 },
      { transform: "perspective(1000px) rotate(-1.2deg) rotateY(0deg)", opacity: 1 },
    ],
    { duration: 750, easing: "cubic-bezier(.2, .9, .3, 1)" }
  );
}

// Número que "conta" até o valor novo
function contar(el, de, ate, duracao = 500) {
  const inicio = performance.now();
  function quadro(agora) {
    const t = Math.min(1, (agora - inicio) / duracao);
    const suave = 1 - Math.pow(1 - t, 3);    // easeOutCubic: rápido no começo, devagar no fim
    el.textContent = Math.round(de + (ate - de) * suave);
    if (t < 1) requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}

function comemorarFim(animar) {
  elRotulo.textContent = "BINGO! Todas as palavras saíram — a última foi:";
  elTitulo.classList.add("festa");
  if (animar) confete.chuva(260);
}

// ===== 7. DESENHAR A TELA =====

// Quebra a palavra em letras, cada uma com seu --i (posição) para a cascata
function mostrarPalavra(texto, animar) {
  let i = 0;
  elPalavra.innerHTML = texto
    .split(" ")
    .map((parte) => `<span class="pedaco">${[...parte].map((c) => `<span class="letra" style="--i:${i++}">${c}</span>`).join("")}</span>`)
    .join(" ");
  elPalavra.classList.remove("revelar");
  // mede ANTES de animar: letras giradas/deslocadas "enganam" a medida de tamanho
  ajustarFonte();
  if (animar) {
    void elPalavra.offsetWidth;          // força o navegador a "esquecer" a animação anterior
    elPalavra.classList.add("revelar");
  }
}

function atualizarProgresso(animar) {
  const qtd = sorteadas.length;
  const anterior = Number(elContador.textContent) || 0;
  if (animar) contar(elContador, anterior, qtd);
  else elContador.textContent = qtd;
  elBarra.style.width = `${(qtd / PALAVRAS.length) * 100}%`;
}

// Etiqueta colorida com a categoria, acima da palavra
function mostrarCategoria(palavra, animar) {
  const c = categoriaDe(palavra);
  elCategoria.textContent = CATEGORIAS[c].nome;
  elCategoria.className = `tag cat-${c}`;   // troca todas as classes de uma vez
  elCategoria.hidden = false;
  if (animar) elCategoria.classList.add("revelar");
}

// Painel: um grupo por categoria, com as palavras que já saíram (na ordem do sorteio)
function desenharLista(animar) {
  const ultima = sorteadas[sorteadas.length - 1];

  elGrupos.innerHTML = CATEGORIAS.map((cat, c) => {
    const saidas = sorteadas.filter((p) => categoriaDe(p) === c);

    const chips = saidas.map((p) => {
      let classe = `chip cat-${c}`;
      if (p === ultima) classe += animar ? " ultima chegando" : " ultima";
      return `<li class="${classe}"><i>${numeroDe(p)}</i>${p}</li>`;
    }).join("");

    return `
      <section class="grupo cat-${c}">
        <h3>${cat.nome} <b>${saidas.length}/${cat.palavras.length}</b></h3>
        <ul class="chips">${chips || '<li class="vazio">Nenhuma ainda</li>'}</ul>
      </section>`;
  }).join("");
}

// Desenha tudo sem animação (início, desfazer, reiniciar)
function desenharTudo() {
  const qtd = sorteadas.length;
  const ultima = sorteadas[qtd - 1];
  elTitulo.classList.remove("festa");
  elBola.classList.toggle("vazia", qtd === 0);
  elNumero.textContent = qtd ? numeroDe(ultima) : "?";

  if (qtd === 0) {
    elRotulo.textContent = "Pressione Enter para começar";
    elCategoria.hidden = true;
    mostrarPalavra("Prontos?", false);
  } else {
    elRotulo.textContent = `Palavra nº ${qtd}`;
    mostrarCategoria(ultima, false);
    mostrarPalavra(ultima, false);
  }
  if (qtd === PALAVRAS.length) comemorarFim(false);

  atualizarGlobo();
  atualizarProgresso(false);
  desenharLista(false);
  atualizarBotoes();
}

// "1 bola" no singular, "2 bolas" no plural
function atualizarGlobo() {
  const qtd = globo.quantidade();
  elNoGlobo.textContent = qtd;
  $("noGloboTexto").textContent = qtd === 1 ? "bola" : "bolas";
}

function atualizarBotoes() {
  btnSortear.disabled = sorteando || restantes().length === 0;
  btnDesfazer.disabled = sorteando || sorteadas.length === 0;
  btnReiniciar.disabled = sorteando;
}

// Diminui a fonte até a palavra caber na cartela (no máximo 2 linhas)
function ajustarFonte() {
  let tamanho = 130;
  elPalavra.style.fontSize = tamanho + "px";
  const passou = () =>
    elPalavra.scrollWidth > elPalavra.clientWidth ||
    elPalavra.scrollHeight > tamanho * 1.05 * 2.2;
  while (passou() && tamanho > 20) {
    tamanho -= 4;
    elPalavra.style.fontSize = tamanho + "px";
  }
}

// ===== 8. DESFAZER E REINICIAR =====
function desfazer() {
  if (sorteando || sorteadas.length === 0) return;
  const tirada = sorteadas.pop();
  globo.devolver(numeroDe(tirada));   // a bola volta para o globo
  salvar();
  desenharTudo();
}

let timerConfirmar;
function reiniciar() {
  if (sorteando) return;
  if (btnReiniciar.classList.contains("confirmar")) {
    clearTimeout(timerConfirmar);
    voltarBotaoReiniciar();
    sorteadas = [];
    salvar();
    globo.encher(PALAVRAS.map((_, i) => i + 1));   // todas as bolas caem de volta
    desenharTudo();
    return;
  }
  btnReiniciar.classList.add("confirmar");
  btnReiniciar.textContent = "Confirmar?";
  timerConfirmar = setTimeout(voltarBotaoReiniciar, 3000);
}

function voltarBotaoReiniciar() {
  btnReiniciar.classList.remove("confirmar");
  btnReiniciar.textContent = "Reiniciar";
}

// ===== 9. TELA CHEIA =====
// Alguns navegadores ainda usam o nome antigo com prefixo "webkit" (Safari)
async function telaCheia() {
  const raiz = document.documentElement;
  const emTelaCheia = document.fullscreenElement || document.webkitFullscreenElement;
  const entrar = raiz.requestFullscreen || raiz.webkitRequestFullscreen;
  const sair = document.exitFullscreen || document.webkitExitFullscreen;

  try {
    if (emTelaCheia) await sair.call(document);
    else if (entrar) await entrar.call(raiz);   // .call(raiz) = "rode isto como se fosse raiz.requestFullscreen()"
    else throw new Error("sem suporte");
  } catch (erro) {
    avisar("Este navegador bloqueou a tela cheia. Use F11 (ou abra a página fora da janela do Claude).");
  }
}

let timerAviso;
function avisar(texto) {
  elAviso.textContent = texto;
  elAviso.classList.add("visivel");
  clearTimeout(timerAviso);
  timerAviso = setTimeout(() => elAviso.classList.remove("visivel"), 4000);
}

// ===== 10. SALVAR NO NAVEGADOR =====
function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(sorteadas)); } catch (erro) {}
}

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    return Array.isArray(salvo) ? salvo.filter((p) => PALAVRAS.includes(p)) : [];
  } catch (erro) {
    return [];
  }
}

// ===== 11. EVENTOS =====
btnSortear.addEventListener("click", sortear);
btnDesfazer.addEventListener("click", desfazer);
btnReiniciar.addEventListener("click", reiniciar);
btnTela.addEventListener("click", telaCheia);

document.addEventListener("keydown", (evento) => {
  if (evento.repeat) return;
  if (evento.key === "Enter") {
    evento.preventDefault();
    sortear();
  } else if (evento.key === "f" || evento.key === "F") {
    telaCheia();
  }
});

addEventListener("resize", ajustarFonte);
document.fonts.ready.then(ajustarFonte);

// ===== 12. INÍCIO =====
// o globo começa só com as bolas que ainda não saíram
globo.encher(restantes().map(numeroDe));
desenharTudo();
