// ================================================================
// BINGO DA SEGURANÇA — CodeDog
// ================================================================

// ===== 1. AS 25 PALAVRAS =====
// Para trocar uma palavra, é só editar aqui. Mantenha 25 itens.
const PALAVRAS = [
  "Segurança", "Integridade", "APR", "Cuidado Ativo", "DDS",
  "Procedimento", "#SouPrevencionista", "EPI", "Prevenção", "Padrinho de Segurança",
  "Organização", "EPC", "Conscientização", "Recusa ao Trabalho", "CIPA",
  "Permissão de Trabalho", "Trabalho em Altura", "Espaço Confinado", "NR-10", "Bloqueio e Etiquetagem",
  "Perigo", "Risco", "Quase Acidente", "Sinalização", "Ergonomia"
];

const CHAVE = "bingo-seguranca";   // nome usado para salvar no navegador
const TEMPO_GIRO = 1100;           // duração do "suspense" em milissegundos

// ===== 2. ESTADO DO JOGO =====
let sorteadas = carregar();        // palavras que já saíram, na ordem
let sorteando = false;             // trava para não sortear duas ao mesmo tempo

// ===== 3. ELEMENTOS DA PÁGINA =====
const elBola = document.getElementById("bola");
const elNumero = document.getElementById("numero");
const elRotulo = document.getElementById("rotulo");
const elPalavra = document.getElementById("palavra");
const elBarra = document.getElementById("barra");
const elContador = document.getElementById("contador");
const elLista = document.getElementById("lista");
const btnSortear = document.getElementById("btnSortear");
const btnDesfazer = document.getElementById("btnDesfazer");
const btnReiniciar = document.getElementById("btnReiniciar");
const btnTela = document.getElementById("btnTela");

document.getElementById("total").textContent = PALAVRAS.length;

// ===== 4. SORTEIO =====
function restantes() {
  // devolve só as palavras que ainda NÃO saíram
  return PALAVRAS.filter((p) => !sorteadas.includes(p));
}

function sortear() {
  const sobra = restantes();
  if (sorteando || sobra.length === 0) return;

  sorteando = true;
  atualizarBotoes();
  elBola.classList.add("girando");
  elPalavra.classList.remove("revelada");
  elRotulo.textContent = "Sorteando...";

  // Respeita quem desativou animações no sistema: sorteia na hora
  const semAnimacao = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // "Embaralha" palavras aleatórias na tela para criar suspense
  const giro = setInterval(() => {
    elPalavra.textContent = PALAVRAS[Math.floor(Math.random() * PALAVRAS.length)];
    elNumero.textContent = String(Math.floor(Math.random() * 99) + 1);
    ajustarFonte();
  }, 80);

  setTimeout(() => {
    clearInterval(giro);
    elBola.classList.remove("girando");

    // A escolha de verdade: uma palavra aleatória entre as que sobraram
    const escolhida = sobra[Math.floor(Math.random() * sobra.length)];
    sorteadas.push(escolhida);
    salvar();

    sorteando = false;
    desenhar(true);
  }, semAnimacao ? 0 : TEMPO_GIRO);
}

function desfazer() {
  if (sorteando || sorteadas.length === 0) return;
  sorteadas.pop();                 // tira a última que saiu
  salvar();
  desenhar(false);
}

// Reiniciar pede um segundo clique para confirmar (evita acidente no meio do DDS)
let timerConfirmar;
function reiniciar() {
  if (sorteando) return;

  if (btnReiniciar.classList.contains("confirmar")) {
    clearTimeout(timerConfirmar);
    voltarBotaoReiniciar();
    sorteadas = [];
    salvar();
    desenhar(false);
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

// ===== 5. DESENHAR A TELA =====
function desenhar(novaPalavra) {
  const qtd = sorteadas.length;
  const total = PALAVRAS.length;
  const ultima = sorteadas[qtd - 1];

  // Bola: número da rodada com 2 dígitos (01, 02...)
  elNumero.textContent = qtd ? String(qtd).padStart(2, "0") : "?";

  // Cartela
  if (qtd === 0) {
    elRotulo.textContent = "Pressione Enter para começar";
    elPalavra.textContent = "Prontos?";
  } else if (qtd === total) {
    elRotulo.textContent = "Bingo! Todas as palavras saíram — a última foi:";
    elPalavra.textContent = ultima;
  } else {
    elRotulo.textContent = `Palavra nº ${qtd}`;
    elPalavra.textContent = ultima;
  }

  // Reinicia a animação de "surgir" (remove, força o navegador a recalcular, adiciona)
  elPalavra.classList.remove("revelada");
  if (novaPalavra) {
    void elPalavra.offsetWidth;
    elPalavra.classList.add("revelada");
  }

  // Progresso
  elContador.textContent = `${qtd} de ${total}`;
  elBarra.style.width = `${(qtd / total) * 100}%`;

  // Painel lateral: 25 casas, preenchidas na ordem em que saíram
  elLista.innerHTML = PALAVRAS.map((_, i) => {
    const palavra = sorteadas[i];
    const n = String(i + 1).padStart(2, "0");
    if (!palavra) return `<li class="casa"><b>${n}</b>—</li>`;
    const classe = i === qtd - 1 ? "casa cheia ultima" : "casa cheia";
    return `<li class="${classe}"><b>${n}</b>${palavra}</li>`;
  }).join("");

  atualizarBotoes();
  ajustarFonte();
}

function atualizarBotoes() {
  btnSortear.disabled = sorteando || restantes().length === 0;
  btnDesfazer.disabled = sorteando || sorteadas.length === 0;
  btnReiniciar.disabled = sorteando;
}

// Diminui a fonte da palavra até ela caber na cartela (no máximo 2 linhas)
function ajustarFonte() {
  let tamanho = 140;
  elPalavra.style.fontSize = tamanho + "px";

  const passou = () =>
    elPalavra.scrollWidth > elPalavra.clientWidth ||          // estourou na largura
    elPalavra.offsetHeight > tamanho * 1.02 * 2.1;            // passou de 2 linhas

  while (passou() && tamanho > 20) {
    tamanho -= 4;
    elPalavra.style.fontSize = tamanho + "px";
  }
}

// ===== 6. TELA CHEIA =====
function telaCheia() {
  try {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen();
    }
  } catch (erro) {
    // alguns navegadores bloqueiam tela cheia; o jogo continua normal
  }
}

// ===== 7. SALVAR NO NAVEGADOR (não perde o jogo se a página recarregar) =====
function salvar() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(sorteadas));
  } catch (erro) { /* navegador sem permissão de salvar: ignora */ }
}

function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE));
    // só aceita palavras que existem na lista atual
    return Array.isArray(salvo) ? salvo.filter((p) => PALAVRAS.includes(p)) : [];
  } catch (erro) {
    return [];
  }
}

// ===== 8. EVENTOS =====
btnSortear.addEventListener("click", sortear);
btnDesfazer.addEventListener("click", desfazer);
btnReiniciar.addEventListener("click", reiniciar);
btnTela.addEventListener("click", telaCheia);

document.addEventListener("keydown", (evento) => {
  if (evento.repeat) return;               // ignora tecla segurada
  if (evento.key === "Enter") {
    evento.preventDefault();               // evita "clicar" no botão que estiver em foco
    sortear();
  } else if (evento.key === "f" || evento.key === "F") {
    telaCheia();
  }
});

window.addEventListener("resize", ajustarFonte);
document.fonts.ready.then(ajustarFonte);   // reajusta quando as fontes do Google chegarem

// ===== 9. INÍCIO =====
desenhar(false);
