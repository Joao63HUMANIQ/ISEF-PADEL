/* Página de ranking: classificação acumulada depois de cada ronda, torneio a torneio */
(function () {
  const M = window.ISEFM, C = window.ISEFC;
  const $ = s => document.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach(k => k != null && e.append(k.nodeType ? k : document.createTextNode(k)));
    return e;
  };
  const pad = n => String(n).padStart(2, '0');
  const f1 = v => (v == null || v === '' ? '' : M.pt.format(',.2~f')(v));
  const byT = d3.group(M.ranking, r => r.torneio);
  const st = { t: M.torneios[M.torneios.length - 1].torneio, k: null };

  const rounds = t => [...new Set((byT.get(t) || []).map(r => r.apos_ronda))].sort((a, b) => a - b);
  const info = (t, k) => M.rinfo.find(r => r.torneio === t && r.ronda === k);
  const tour = t => M.torneios.find(x => x.torneio === t);

  function table(t, k) {
    const T = tour(t), keep = T.rondas_planeadas - 1;
    const rows = (byT.get(t) || []).filter(r => r.apos_ronda === k).sort((a, b) => a.rank - b.rank || b.matches - a.matches || d3.ascending(a.jogador, b.jogador));
    const prev = new Map((byT.get(t) || []).filter(r => r.apos_ronda === k - 1).map(r => [r.jogador, r.rank]));
    const ks = rounds(t).filter(x => x <= k);
    const allK = d3.range(1, T.rondas_planeadas + 1);
    const pesos = T.pesos || [];
    const tb = h('table', { class: 'tbl rank' });
    const thead = tb.createTHead();
    const w = thead.insertRow();
    w.append(h('th', { colspan: 7, class: 'wlab' }), h('th', { class: 'num wlab' }, 'Pesos'), ...allK.map((x, i) => h('th', { class: 'num w' }, M.pt.format(',.1~f')(pesos[i] ?? 1))));
    const hr = thead.insertRow();
    ['Lugar', 'Var.', 'Jogador', 'Nome curto', 'Rondas', 'Saldo (NET)', 'Pts de partida', 'Pts de liga'].forEach((l, i) => hr.append(h('th', { class: i === 2 || i === 3 ? '' : 'num' }, l)));
    allK.forEach(x => hr.append(h('th', { class: 'num' + (x > k ? ' fut' : '') }, 'R' + pad(x))));
    const body = tb.createTBody();
    rows.forEach(r => {
      const tr = body.insertRow();
      if (r.rank <= 3) tr.className = 'top' + r.rank;
      const p = prev.get(r.jogador);
      const mv = p == null ? (k > ks[0] ? 'novo' : '') : p - r.rank;
      const cell = (v, cls) => { const td = tr.insertCell(); if (v && v.nodeType) td.append(v); else td.textContent = v ?? ''; if (cls) td.className = cls; return td; };
      cell(r.rank + '.º', 'num rk');
      cell(mv === '' ? '' : mv === 'novo' ? 'novo' : mv > 0 ? '▲' + mv : mv < 0 ? '▼' + -mv : '=', 'num mv ' + (mv === 'novo' ? 'nv' : mv > 0 ? 'up' : mv < 0 ? 'dn' : 'eq'));
      cell(M.nice(r.jogador)); cell(M.short[r.jogador] || '');
      cell(String(r.rplay), 'num'); cell((r.net > 0 ? '+' : '') + r.net, 'num'); cell(f1(r.matches), 'num'); cell(f1(r.league), 'num lg');
      // ronda descartada: a de menos pontos quando já há mais rondas do que as que contam
      const pts = Object.entries(r.pontos).map(([kk, v]) => [+kk, v]);
      let drop = null;
      if (pts.length > keep) { const s = [...pts].sort((a, b) => a[1] - b[1] || b[0] - a[0]); drop = s.slice(0, pts.length - keep).map(x => x[0]); }
      allK.forEach(x => { const v = r.pontos[String(x)]; const td = cell(v == null ? '' : f1(v), 'num pt' + (x > k ? ' fut' : '')); if (drop && drop.includes(x)) { td.classList.add('drop'); td.title = 'Pior ronda: não conta para os pontos de liga'; } });
    });
    return { tb, rows, allK };
  }

  function bump(el, t, k) {
    const ks = rounds(t).filter(x => x <= k);
    const W = Math.max(320, el.clientWidth || 700);
    const data = byT.get(t) || [];
    const last = data.filter(r => r.apos_ronda === k).sort((a, b) => a.rank - b.rank);
    const top = last.slice(0, 8).map(r => r.jogador);
    const title = `Evolução do lugar no ranking, ${tour(t).torneio_nome}`;
    if (ks.length < 2) return C.message(el, W, title, 'Os 8 primeiros depois da ronda escolhida', 'É preciso pelo menos 2 rondas para mostrar a evolução.');
    const fr = C.frame(el, W, title, `Os 8 primeiros depois da ronda ${pad(k)}. Lugar 1 em cima.`);
    const maxR = d3.max(data.filter(r => r.apos_ronda <= k), r => r.rank);
    const lw = d3.max(top, j => C.tw(M.nice(j), 10)) + 34;
    const x = d3.scalePoint().domain(ks).range([34, W - lw]).padding(0.2);
    const H = Math.max(260, maxR * 22), y0 = fr.top + 8;
    const y = d3.scaleLinear().domain([1, maxR]).range([y0, y0 + H]);
    d3.range(1, maxR + 1).forEach(r => { fr.svg.append('line').attr('x1', 30).attr('x2', W - lw).attr('y1', y(r)).attr('y2', y(r)).attr('stroke', C.GRID); fr.svg.append('text').attr('x', 24).attr('y', y(r) + 4).attr('text-anchor', 'end').attr('font-size', 10).attr('fill', C.FG2).text(r); });
    ks.forEach(kk => fr.svg.append('text').attr('x', x(kk)).attr('y', y0 + H + 18).attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', C.FG2).text('R' + pad(kk)));
    const L = C.Labeler(fr, null);
    top.forEach((j, i) => {
      const pts = ks.map(kk => { const r = data.find(z => z.apos_ronda === kk && z.jogador === j); return r ? { kk, r: r.rank, lg: r.league } : null; }).filter(Boolean);
      const g = fr.svg.append('g').attr('class', 'ser').attr('data-i', i);
      g.append('path').attr('d', d3.line().x(p => x(p.kk)).y(p => y(p.r))(pts)).attr('fill', 'none').attr('stroke', C.PAL[i]).attr('stroke-width', 3);
      pts.forEach(p => g.append('circle').attr('cx', x(p.kk)).attr('cy', y(p.r)).attr('r', 5).attr('fill', C.PAL[i]).attr('stroke', '#fff').attr('stroke-width', 1.5).on('mousemove', ev => fr.T.show(ev, [M.nice(j), `Depois da R${pad(p.kk)}: ${p.r}.º, ${f1(p.lg)} pts de liga`])).on('mouseleave', () => fr.T.hide()));
      const lp = pts[pts.length - 1];
      if (lp) L.add({ text: `${lp.r}.º ${M.nice(j)}`, x: x(lp.kk) + 9, y: y(lp.r) + 4, alts: [[0, 0, 'start'], [0, 10, 'start'], [0, -8, 'start']], fill: C.FG, weight: 400 });
    });
    const yy = C.noteText(fr, y0 + H + 26, 'Passa o rato sobre um ponto para ver os pontos de liga acumulados nessa ronda.');
    C.finish(fr, yy + 4);
    return { svg: fr.svg.node(), table: [['Jogador', ...ks.map(kk => 'R' + pad(kk))], ...top.map(j => [M.nice(j), ...ks.map(kk => { const r = data.find(z => z.apos_ronda === kk && z.jogador === j); return r ? r.rank : null; })])] };
  }

  let chartOut = null;
  function render() {
    const ks = rounds(st.t);
    if (st.k == null || !ks.includes(st.k)) st.k = ks[ks.length - 1];
    const sT = $('#r-tor'), sK = $('#r-ron');
    sT.value = st.t;
    sK.replaceChildren(...ks.map(k => { const ri = info(st.t, k); return new Option(`Depois da ronda ${pad(k)}${ri && ri.data ? ' (' + ri.data.split('-').reverse().join('/') + ')' : ''}`, k); }));
    sK.value = st.k;
    const T = tour(st.t), ri = info(st.t, st.k);
    $('#r-title').textContent = `Ranking ${T.torneio_nome}, depois da ronda ${pad(st.k)}`;
    $('#r-sub').textContent = `${ri && ri.data ? M.dataLonga(ri.data) + '. ' : ''}${T.concluido || st.k < ks[ks.length - 1] ? '' : 'Torneio em curso. '}Rondas previstas: ${T.rondas_planeadas}. Contam as ${T.rondas_planeadas - 1} melhores rondas de cada jogador.`;
    const { tb } = table(st.t, st.k);
    $('#r-table').replaceChildren(tb);
    $$('#r-steps button').forEach(b => b.remove());
    ks.forEach(k => $('#r-steps').append(h('button', { type: 'button', class: 'step' + (k === st.k ? ' on' : ''), 'aria-pressed': k === st.k, onclick: () => { st.k = k; render(); } }, 'R' + pad(k))));
    chartOut = bump($('#r-chart'), st.t, st.k);
  }
  const $$ = s => [...document.querySelectorAll(s)];
  const aoa = (t, k) => { const T = tour(t); const allK = d3.range(1, T.rondas_planeadas + 1); const rows = (byT.get(t) || []).filter(r => r.apos_ronda === k).sort((a, b) => a.rank - b.rank); return [['Lugar', 'Jogador', 'Nome curto', 'Rondas', 'Saldo (NET)', 'Pts de partida', 'Pts de liga', ...allK.map(x => 'R' + pad(x))], ...rows.map(r => [r.rank, M.nice(r.jogador), M.short[r.jogador] || '', r.rplay, r.net, r.matches, r.league, ...allK.map(x => r.pontos[String(x)] ?? null)])]; };
  function exportOne() { const T = tour(st.t); C.exportXLSX(aoa(st.t, st.k), C.safeName(`Ranking ${T.torneio_nome} R${pad(st.k)}`), `Depois R${pad(st.k)}`, [['Torneio', T.torneio_nome], ['Depois da ronda', st.k], ['Regra', `Pontos de liga = soma das ${T.rondas_planeadas - 1} melhores rondas ponderadas`]]); }
  function exportAllRounds() {
    const T = tour(st.t), wb = XLSX.utils.book_new();
    rounds(st.t).forEach(k => { const a = aoa(st.t, k); const ws = XLSX.utils.aoa_to_sheet(a.map(r => r.map(v => (v == null ? '' : v)))); XLSX.utils.book_append_sheet(wb, ws, 'Depois R' + pad(k)); });
    XLSX.writeFile(wb, C.safeName(`Ranking ${T.torneio_nome} todas as rondas`) + '.xlsx');
  }

  const visible = () => { const s = document.getElementById('tab-ranking'); return s && !s.hidden; };
  let ready = false;
  window.ISEFRANK = { render: () => { if (ready) render(); } };
  document.addEventListener('DOMContentLoaded', () => {
    const sT = $('#r-tor');
    [...M.torneios].reverse().forEach(t => sT.append(new Option(t.torneio_nome + (t.concluido ? '' : ' (em curso)'), t.torneio)));
    sT.addEventListener('change', () => { st.t = sT.value; st.k = null; render(); upd(); });
    $('#r-ron').addEventListener('change', e => { st.k = +e.target.value; render(); upd(); });
    $('#r-steps').addEventListener('click', () => upd());
    const upd = () => {};
    $('#x-one').addEventListener('click', exportOne);
    $('#x-all').addEventListener('click', exportAllRounds);
    $('#x-png').addEventListener('click', () => chartOut && chartOut.svg && C.exportPNG(chartOut.svg, C.safeName($('#r-title').textContent + ' evolucao')));
    $('#x-prn').addEventListener('click', () => window.print());
    document.addEventListener('keydown', e => { if (!visible() || e.target.closest('select,input')) return; const ks = rounds(st.t); const i = ks.indexOf(st.k); if (e.key === 'ArrowLeft' && i > 0) { st.k = ks[i - 1]; render(); upd(); } if (e.key === 'ArrowRight' && i < ks.length - 1) { st.k = ks[i + 1]; render(); upd(); } });
    let rw; window.addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => visible() && render(), 200); });
    ready = true;
    if (visible()) render();
  });
})();
