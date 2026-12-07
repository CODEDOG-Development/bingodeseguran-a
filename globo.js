// ================================================================
// GLOBO DE BINGO — física simples de bolas dentro de um círculo
// ----------------------------------------------------------------
// Ideia central: toda a física é calculada num "mundo" onde o globo
// tem raio 1 e o centro é (0, 0). Só na hora de desenhar a gente
// multiplica pelo tamanho real do canvas. Assim, se a tela mudar de
// tamanho, as bolas continuam no mesmo lugar.
// ================================================================

function criarGlobo(canvas, total = 25) {
  const ctx = canvas.getContext("2d");

  // ----- Constantes da física (unidades do "mundo") -----
  // Tamanho da bola em relação ao globo, calculado pelo TOTAL de bolas:
  // as bolas juntas ocupam ~40% da área do globo (área ∝ raio², por isso a raiz).
  // 25 bolas → 0.126 · 60 bolas → 0.082. Nunca passa de 0.14.
  const RAIO_BOLA = Math.min(0.14, Math.sqrt(0.4 / total));
  const GRAVIDADE = 3.2;      // puxa as bolas para baixo
  const QUIQUE_PAREDE = 0.45; // 0 = não quica, 1 = quica sem perder força
  const QUIQUE_BOLA = 0.6;
  const ATRITO = 0.08;        // quanto a parede "arrasta" a bola ao girar

  // ----- Cores: lidas das variáveis do style.css (um lugar só para trocar) -----
  const estilo = getComputedStyle(document.documentElement);
  const lerCor = (nome) => estilo.getPropertyValue(nome).trim();
  const VERDE = lerCor("--verde"), VERDE_ESCURO = lerCor("--verde-escuro");
  const BRANCO = lerCor("--branco"), MARINHO = lerCor("--marinho");
  const MARINHO_CLARO = lerCor("--marinho-claro");
  const CORES = [VERDE, BRANCO, VERDE_ESCURO];   // as bolas alternam entre estas

  // ----- Estado -----
  let bolas = [];             // { n, x, y, vx, vy, ang }
  let giro = 0;               // ângulo atual da grade do globo
  let velGiro = 0.6;          // velocidade de giro (radianos por segundo)
  let agitando = false;
  let largura = 0, altura = 0, escala = 0, cx = 0, cy = 0;
  let ultimoTempo = performance.now();

  // ----- Medidas: ajusta o canvas à tela (nítido em telas retina) -----
  function medir() {
    const caixa = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    largura = caixa.width;
    altura = caixa.height;
    canvas.width = Math.round(largura * dpr);
    canvas.height = Math.round(altura * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // a partir daqui desenhamos em "px de CSS"
    escala = Math.min(largura, altura * 0.88) * 0.46; // raio do globo em px
    cx = largura / 2;
    cy = escala + 10;
  }

  // ----- Cria uma bola no alto do globo, com um empurrãozinho aleatório -----
  function novaBola(n, i = 0) {
    return {
      n,
      // espalha as bolas pela metade de cima, para não nascerem todas no mesmo ponto
      x: (Math.random() - 0.5) * 1.1,
      y: -0.8 + Math.random() * 0.7,
      vx: (Math.random() - 0.5) * 2,
      vy: Math.random(),
      ang: Math.random() * Math.PI * 2,
    };
  }

  // ----- Um passo da física -----
  function passo(dt) {
    const limite = 1 - RAIO_BOLA; // o centro da bola não pode passar daqui

    for (const b of bolas) {
      // 1) forças: gravidade e, se agitando, "sopros" aleatórios para cima
      b.vy += GRAVIDADE * dt;
      if (agitando) {
        b.vx += (Math.random() - 0.5) * 60 * dt;
        b.vy += (Math.random() - 0.62) * 60 * dt;
      }

      // 2) movimento
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.ang += b.vx * dt * 4; // a bola "rola" conforme anda de lado

      // 3) colisão com a parede circular
      const dist = Math.hypot(b.x, b.y);
      if (dist > limite) {
        const nx = b.x / dist, ny = b.y / dist;   // direção para fora (normal)
        b.x = nx * limite;                          // empurra de volta para dentro
        b.y = ny * limite;
        const vn = b.vx * nx + b.vy * ny;           // velocidade indo contra a parede
        if (vn > 0) {
          b.vx -= (1 + QUIQUE_PAREDE) * vn * nx;    // reflete (quica)
          b.vy -= (1 + QUIQUE_PAREDE) * vn * ny;
        }
        // a parede girando arrasta a bola junto (tangente = normal girada 90°)
        const tx = -ny, ty = nx;
        const vt = b.vx * tx + b.vy * ty;
        const alvo = velGiro * limite;
        b.vx += (alvo - vt) * ATRITO * tx;
        b.vy += (alvo - vt) * ATRITO * ty;
      }
    }

    // 4) colisão entre bolas (compara cada par uma única vez)
    const minimo = RAIO_BOLA * 2;
    for (let i = 0; i < bolas.length; i++) {
      for (let j = i + 1; j < bolas.length; j++) {
        const a = bolas[i], c = bolas[j];
        const dx = c.x - a.x, dy = c.y - a.y;
        const dist = Math.hypot(dx, dy);
        if (dist === 0 || dist >= minimo) continue;

        const nx = dx / dist, ny = dy / dist;
        const sobra = (minimo - dist) / 2;   // separa metade para cada lado
        a.x -= nx * sobra; a.y -= ny * sobra;
        c.x += nx * sobra; c.y += ny * sobra;

        const rv = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rv < 0) {                         // só se estão se aproximando
          const impulso = -(1 + QUIQUE_BOLA) * rv / 2;
          a.vx -= impulso * nx; a.vy -= impulso * ny;
          c.vx += impulso * nx; c.vy += impulso * ny;
        }
      }
    }
  }

  // ----- Desenho -----
  function desenhar() {
    ctx.clearRect(0, 0, largura, altura);
    const R = escala;

    // Suporte (pé do globo)
    ctx.fillStyle = MARINHO_CLARO;
    ctx.beginPath();
    ctx.moveTo(cx - R * 0.35, cy + R * 0.9);
    ctx.lineTo(cx + R * 0.35, cy + R * 0.9);
    ctx.lineTo(cx + R * 0.6, cy + R * 1.18);
    ctx.lineTo(cx - R * 0.6, cy + R * 1.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = VERDE;
    ctx.fillRect(cx - R * 0.7, cy + R * 1.16, R * 1.4, R * 0.08);

    // Fundo do globo (vidro escuro)
    const fundo = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.4, R * 0.1, cx, cy, R);
    fundo.addColorStop(0, "rgba(108, 179, 29, .22)");
    fundo.addColorStop(1, "rgba(8, 11, 24, .9)");
    ctx.fillStyle = fundo;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Bolas
    for (const b of bolas) desenharBola(cx + b.x * R, cy + b.y * R, RAIO_BOLA * R, b);

    // Grade giratória (arames)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(giro);
    ctx.strokeStyle = "rgba(255, 255, 255, .28)";
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.ellipse(0, 0, R, R * 0.28, 0, 0, Math.PI * 2); // anel "em perspectiva"
      ctx.stroke();
    }
    ctx.restore();

    // Aro e eixo
    ctx.lineWidth = 6;
    ctx.strokeStyle = BRANCO;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = VERDE;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();

    // Reflexo do vidro
    ctx.strokeStyle = "rgba(255, 255, 255, .35)";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.82, Math.PI * 1.1, Math.PI * 1.4);
    ctx.stroke();
  }

  function desenharBola(x, y, r, b) {
    const cor = CORES[b.n % CORES.length];
    // gradiente radial com a luz no alto à esquerda = volume
    const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, "#ffffff");   // ponto de luz
    g.addColorStop(0.25, cor);
    g.addColorStop(1, "#111");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // miolo com o número, girando junto com a bola
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(b.ang);
    ctx.fillStyle = BRANCO;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = MARINHO;
    ctx.font = `700 ${Math.round(r * 0.7)}px Oswald, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(b.n, 0, r * 0.04);
    ctx.restore();
  }

  // ----- Laço de animação (requestAnimationFrame ≈ 60 vezes por segundo) -----
  function loop(agora) {
    // dt = segundos desde o último quadro; limitado para não "explodir" após trocar de aba
    const dt = Math.min((agora - ultimoTempo) / 1000, 1 / 30);
    ultimoTempo = agora;

    // a velocidade do giro acelera/desacelera suavemente até o alvo
    const alvoGiro = agitando ? 7 : 0.6;
    velGiro += (alvoGiro - velGiro) * Math.min(1, dt * 3);
    giro += velGiro * dt;

    passo(dt / 2); // dois passos menores = física mais estável
    passo(dt / 2);
    desenhar();
    requestAnimationFrame(loop);
  }

  // ----- Começo -----
  new ResizeObserver(medir).observe(canvas);
  medir();
  requestAnimationFrame(loop);

  // ----- O que o resto do jogo pode usar (a "API" do globo) -----
  return {
    // enche o globo com estes números
    encher(numeros) {
      bolas = numeros.map((n, i) => novaBola(n, i));
    },
    // liga/desliga o "sopro" que mistura as bolas
    agitar(ligado) {
      agitando = ligado;
    },
    // tira a bola n do globo e devolve onde ela estava na tela
    tirar(n) {
      const caixa = canvas.getBoundingClientRect();
      const i = bolas.findIndex((b) => b.n === n);
      const b = i >= 0 ? bolas.splice(i, 1)[0] : { x: 0, y: 0 };
      return {
        x: caixa.left + cx + b.x * escala,
        y: caixa.top + cy + b.y * escala,
        raio: RAIO_BOLA * escala,
      };
    },
    // devolve a bola n para dentro do globo (usado no "Desfazer")
    devolver(n) {
      bolas.push(novaBola(n));
    },
    quantidade() {
      return bolas.length;
    },
  };
}
