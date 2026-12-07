// ================================================================
// CONFETE — sistema de partículas num canvas que cobre a tela toda
// ----------------------------------------------------------------
// Cada papelzinho é um objeto com posição, velocidade e rotação.
// A cada quadro: aplica gravidade e resistência do ar, move, desenha
// e remove os que já "morreram". O laço só roda enquanto houver
// confete na tela — sem confete, o canvas fica parado (economiza CPU).
// ================================================================

function criarConfete(canvas) {
  const ctx = canvas.getContext("2d");
  // cores lidas do style.css: verde, verde claro, marinho e branco
  const estilo = getComputedStyle(document.documentElement);
  const CORES = ["--verde", "--verde-claro", "--marinho", "--branco", "--verde"].map((nome) => estilo.getPropertyValue(nome).trim());
  let pedacos = [];
  let rodando = false;
  let ultimoTempo = 0;

  function medir() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", medir);
  medir();

  function criarPedaco(x, y, vx, vy) {
    return {
      x, y, vx, vy,
      w: 6 + Math.random() * 6,
      h: 10 + Math.random() * 8,
      rot: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 12,
      giro: Math.random() * Math.PI * 2,   // usado para o efeito de "virar" no ar
      cor: CORES[Math.floor(Math.random() * CORES.length)],
      vida: 2.2 + Math.random() * 1.5,     // segundos até sumir
    };
  }

  function loop(agora) {
    const dt = Math.min((agora - ultimoTempo) / 1000, 1 / 30);
    ultimoTempo = agora;
    ctx.clearRect(0, 0, innerWidth, innerHeight);

    for (const p of pedacos) {
      p.vy += 900 * dt;           // gravidade (px/s²)
      p.vx *= 1 - 1.6 * dt;       // resistência do ar
      p.vy *= 1 - 1.6 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vRot * dt;
      p.giro += 8 * dt;
      p.vida -= dt;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.giro));   // achata e estica = papel girando
      ctx.globalAlpha = Math.min(1, p.vida);
      ctx.fillStyle = p.cor;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    // mantém só os que ainda estão vivos e dentro da tela
    pedacos = pedacos.filter((p) => p.vida > 0 && p.y < innerHeight + 40);

    if (pedacos.length) requestAnimationFrame(loop);
    else rodando = false;
  }

  function iniciar() {
    if (rodando) return;
    rodando = true;
    ultimoTempo = performance.now();
    requestAnimationFrame(loop);
  }

  return {
    // explosão a partir de um ponto (x, y)
    estourar(x, y, quantidade = 80) {
      for (let i = 0; i < quantidade; i++) {
        const angulo = Math.random() * Math.PI * 2;
        const forca = 250 + Math.random() * 650;
        pedacos.push(criarPedaco(x, y, Math.cos(angulo) * forca, Math.sin(angulo) * forca - 300));
      }
      iniciar();
    },
    // chuva caindo do topo da tela inteira (para o final do jogo)
    chuva(quantidade = 220) {
      for (let i = 0; i < quantidade; i++) {
        const p = criarPedaco(Math.random() * innerWidth, -20 - Math.random() * innerHeight * 0.6, (Math.random() - 0.5) * 200, 0);
        p.vida = 4 + Math.random() * 2;
        pedacos.push(p);
      }
      iniciar();
    },
  };
}
