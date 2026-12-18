/* Separador "Resultados": pesquisa e mostra os resultados de cada ronda, no formato da folha de ronda */
(function () {
  const M = window.ISEFM, C = window.ISEFC;
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach(k => k != null && e.append(k.nodeType ? k : document.createTextNode(k)));
    return e;
  };
  const opt = (v, l) => new Option(l, v);
  const S = n => M.short[n] || n;
  const pad = n => String(n).padStart(2, '0');

  // partidas e pontos agrupados por ronda
  const key = (t, k) => t + '#' + k;
  const byRound = d3.group(M.matches, m => key(m.torneio, m.ronda));
  const ptsRound = d3.group(M.rondas, r => key(r.torneio, r.ronda));
  const rankAfter = d3.group(M.ranking, r => key(r.torneio, r.apos_ronda));

  function roundRows(ri) {
    const ms = (byRound.get(key(ri.torneio, ri.ronda)) || []).slice().sort((a, b) => a.n - b.n);
    return ms.map(m => ({
      tidA: m.ta, a: `${S(m.a1)}-${S(m.a2)}`, tidB: m.tb, b: `${S(m.b1)}-${S(m.b2)}`, ga: +m.ga, gb: +m.gb, pa: m.pa, pb: m.pb,
      campo: m.campo || '', hi: m.hi || '', hf: m.hf || '', fase: m.fase || '', desc: m.descansa || '', wa: +m.vence_a === 1,
      jog: [m.a1, m.a2, m.b1, m.b2]
    }));
  }
  function standings(ri, rows) {
    // por dupla nas rondas de duplas fixas, por jogador nas rotativas
    const rot = ri.formato.startsWith('Duplas rotativas');
    const map = new Map();
    const add = (k, gf, gc, w, p) => { if (!map.has(k)) map.set(k, { k, pj: 0, v: 0, d: 0, gf: 0, gc: 0, pts: 0 }); const o = map.get(k); o.pj++; o.v += w; o.d += 1 - w; o.gf += gf; o.gc += gc; o.pts += +p || 0; };
    rows.forEach(r => {
      if (rot) { r.jog.slice(0, 2).forEach(j => add(S(j), r.ga, r.gb, r.wa ? 1 : 0, r.pa)); r.jog.slice(2).forEach(j => add(S(j), r.gb, r.ga, r.wa ? 0 : 1, r.pb)); }
      else { add(r.a, r.ga, r.gb, r.wa ? 1 : 0, r.pa); add(r.b, r.gb, r.ga, r.wa ? 0 : 1, r.pb); }
    });
    const lp = new Map((ptsRound.get(key(ri.torneio, ri.ronda)) || []).map(p => [S(p.jogador), p]));
    const out = [...map.values()].map(o => {
      const names = rot ? [o.k] : o.k.split('-');
      const p = lp.get(names[0]);
      return { ...o, sg: o.gf - o.gc, liga: p ? +p.pontos_liga : null, ligaP: p ? +p.pontos_liga_pond : null };
    });
    out.sort((a, b) => (b.liga ?? -1) - (a.liga ?? -1) || b.pts - a.pts || b.sg - a.sg);
    return { rot, rows: out };
  }

  function mount(host) {
    const el = h('div', { class: 'res' });
    const f = { ano: '', mes: '', data: '', estacao: '', torneio: '', ronda: '', q: '' };
    const sel = (k, label) => { const s = h('select', { 'aria-label': label }); s.addEventListener('change', () => { f[k] = s.value; if (k !== 'data') f.data = ''; update(); }); return [h('label', { class: 'fg' }, h('span', {}, label), s), s]; };
    const [lAno, sAno] = sel('ano', 'Ano'), [lMes, sMes] = sel('mes', 'Mês'), [lData, sData] = sel('data', 'Dia (data)'), [lEst, sEst] = sel('estacao', 'Estação'), [lTor, sTor] = sel('torneio', 'Torneio'), [lRon, sRon] = sel('ronda', 'Ronda');
    const q = h('input', { type: 'search', placeholder: 'Ex.: Morais', 'aria-label': 'Jogador' });
    q.addEventListener('input', () => { f.q = q.value.trim().toLowerCase(); update(); });
    const reset = h('button', { type: 'button', class: 'btn', onclick: () => { Object.keys(f).forEach(k => (f[k] = '')); q.value = ''; update(); } }, 'Limpar');
    const xls = h('button', { type: 'button', class: 'btn', onclick: () => exportAll() }, 'Excel dos resultados filtrados');
    const prn = h('button', { type: 'button', class: 'btn', onclick: () => window.print() }, 'Imprimir');
    const count = h('p', { class: 'note' });
    const list = h('div', { class: 'rlist' });
    const more = h('button', { type: 'button', class: 'btn add', hidden: true, onclick: () => { shown += 8; draw(); } }, 'Mostrar mais rondas');
    el.append(
      h('div', { class: 'rbar' }, lAno, lMes, lData, lEst, lTor, lRon, h('label', { class: 'fg' }, h('span', {}, 'Jogador'), q), h('div', { class: 'rbtns' }, reset, xls, prn)),
      count, list, more
    );
    host.append(el);
    let cur = [], shown = 8;

    function fillSel(s, values, cur, all) { const v = s.value; s.replaceChildren(opt('', all), ...values.map(([k, l]) => opt(k, l))); s.value = values.some(([k]) => String(k) === String(cur)) ? cur : ''; return s.value; }
    function match(ri, skip) {
      if (skip !== 'ano' && f.ano && ri.ano !== f.ano) return false;
      if (skip !== 'mes' && f.mes && String(ri.mes) !== f.mes) return false;
      if (skip !== 'estacao' && f.estacao && ri.estacao !== f.estacao) return false;
      if (skip !== 'torneio' && f.torneio && ri.torneio !== f.torneio) return false;
      if (skip !== 'ronda' && f.ronda && String(ri.ronda) !== f.ronda) return false;
      if (skip !== 'data' && f.data && ri.data !== f.data) return false;
      return true;
    }
    function update() {
      if (!el.offsetParent) { P.dirty = true; return; }
      P.dirty = false;
      const R = M.rinfo.filter(r => r.data);
      f.ano = fillSel(sAno, [...new Set(R.filter(r => match(r, 'ano')).map(r => r.ano))].sort().map(a => [a, a]), f.ano, 'Todos');
      f.mes = fillSel(sMes, [...new Set(R.filter(r => match(r, 'mes')).map(r => r.mes))].sort((a, b) => a - b).map(m => [m, M.MESES[m - 1]]), f.mes, 'Todos');
      f.estacao = fillSel(sEst, M.ESTACOES.filter(e => R.some(r => match(r, 'estacao') && r.estacao === e)).map(e => [e, e]), f.estacao, 'Todas');
      f.torneio = fillSel(sTor, M.torneios.filter(t => R.some(r => match(r, 'torneio') && r.torneio === t.torneio)).map(t => [t.torneio, t.torneio_nome]), f.torneio, 'Todos');
      f.ronda = fillSel(sRon, [...new Set(R.filter(r => match(r, 'ronda')).map(r => r.ronda))].sort((a, b) => a - b).map(k => [k, 'Ronda ' + pad(k)]), f.ronda, 'Todas');
      f.data = fillSel(sData, [...new Set(R.filter(r => match(r, 'data')).map(r => r.data))].sort().reverse().map(d => [d, d.split('-').reverse().join('/')]), f.data, 'Todos');
      cur = R.filter(r => match(r)).sort((a, b) => d3.descending(a.data, b.data) || b.ronda - a.ronda);
      if (f.q) cur = cur.filter(ri => roundRows(ri).some(r => r.jog.some(j => j.toLowerCase().includes(f.q) || S(j).toLowerCase().includes(f.q))));
      shown = 8; draw();
    }
    function draw() {
      const nm = d3.sum(cur, r => r.n_partidas);
      count.textContent = cur.length ? `${cur.length} ronda${cur.length > 1 ? 's' : ''}, ${M.fInt(nm)} partidas. Mais recente primeiro.` : 'Nenhuma ronda com estes filtros.';
      list.replaceChildren(...cur.slice(0, shown).map(card));
      more.hidden = cur.length <= shown;
    }
    function card(ri) {
      const rows = roundRows(ri);
      const head = h('div', { class: 'rhead' },
        h('div', {}, h('h3', { class: 'ttl' }, `${ri.torneio_nome} · Ronda ${pad(ri.ronda)}`), h('p', { class: 'sub' }, `${M.dataLonga(ri.data)} · ${ri.estacao}${ri.formato ? ' · ' + ri.formato : ''}${ri.peso && +ri.peso !== 1 ? ' · peso ' + M.pt.format(',.1~f')(ri.peso) : ''}`)),
        rows.length ? h('button', { type: 'button', class: 'btn sm', onclick: () => exportRound(ri) }, 'Excel') : null);
      const box = h('article', { class: 'panel rcard' }, head);
      if (!rows.length) {
        box.append(h('p', { class: 'note' }, ri.com_pontos ? 'Ronda sem resultados válidos: os jogos ficaram todos registados 6-6 e cada jogador presente recebeu 1 ponto de liga.' : 'Ronda sem resultados registados na folha.'));
        return box;
      }
      const hasT = rows.some(r => r.hi), hasC = rows.some(r => r.campo), hasF = rows.some(r => r.fase), hasD = rows.some(r => r.desc);
      const qn = f.q;
      const hl = (txt) => { const s = h('span', {}, txt); if (qn && txt.toLowerCase().includes(qn)) s.className = 'hit'; return s; };
      const t = h('table', { class: 'tbl rtbl' });
      const th = t.createTHead().insertRow();
      ['#TID', 'Dupla A', 'v.s.', '#TID', 'Dupla B', 'Jogos A', 'Jogos B', 'Pts A', 'Pts B', ...(hasC ? ['Campo'] : []), ...(hasT ? ['Início', 'Fim'] : []), ...(hasF ? ['Fase'] : []), ...(hasD ? ['Descansa'] : [])].forEach((l, i) => th.append(h('th', { class: i >= 5 && i <= 8 ? 'num' : '' }, l)));
      const tb = t.createTBody();
      let prevC = null;
      rows.forEach(r => {
        const tr = tb.insertRow();
        if (prevC && r.campo && r.campo !== prevC) tr.className = 'sep';
        prevC = r.campo;
        const c = (v, cls) => { const td = tr.insertCell(); if (v && v.nodeType) td.append(v); else td.textContent = v ?? ''; if (cls) td.className = cls; return td; };
        c(r.tidA, 'tid'); c(hl(r.a), r.wa ? 'win right' : 'right'); c('v.s.', 'vs'); c(r.tidB, 'tid'); c(hl(r.b), r.wa ? '' : 'win');
        c(String(r.ga), 'num score' + (r.wa ? ' w' : '')); c(String(r.gb), 'num score' + (r.wa ? '' : ' w')); c(String(r.pa ?? ''), 'num'); c(String(r.pb ?? ''), 'num');
        if (hasC) c(r.campo); if (hasT) { c(r.hi); c(r.hf); } if (hasF) c(r.fase); if (hasD) c(r.desc);
      });
      box.append(h('div', { class: 'tw' }, t));
      if (ri.descansam) box.append(h('div', { class: 'rest' }, h('b', {}, 'Descansam'), h('pre', {}, ri.descansam)));
      // classificação da ronda
      const st = standings(ri, rows);
      const t2 = h('table', { class: 'tbl rtbl small' });
      const h2 = t2.createTHead().insertRow();
      [st.rot ? 'Jogador' : 'Dupla', 'Partidas', 'V', 'D', 'Jogos +', 'Jogos −', 'Saldo', 'Pts de partida', 'Pts de liga', ...(+ri.peso !== 1 ? ['Pts de liga ponderados'] : [])].forEach((l, i) => h2.append(h('th', { class: i ? 'num' : '' }, l)));
      const b2 = t2.createTBody();
      st.rows.forEach((o, i) => { const tr = b2.insertRow(); if (i === 0) tr.className = 'first'; [o.k, o.pj, o.v, o.d, o.gf, o.gc, (o.sg > 0 ? '+' : '') + o.sg, M.pt.format(',.1~f')(o.pts), o.liga == null ? '' : M.pt.format(',.1~f')(o.liga), ...(+ri.peso !== 1 ? [o.ligaP == null ? '' : M.pt.format(',.1~f')(o.ligaP)] : [])].forEach((v, j) => { const td = tr.insertCell(); td.textContent = v; if (j) td.className = 'num'; }); });
      box.append(h('details', { class: 'rclass', open: cur.length <= 2 }, h('summary', {}, 'Classificação da ronda'), h('div', { class: 'tw' }, t2),
        h('p', { class: 'note' }, 'Pontos de liga: os da folha Players & Classification para esta ronda. Nas rondas com fase final, os jogos da fase final entram nas colunas de jogos mas a folha só conta a fase de grupos no saldo oficial.')));
      return box;
    }
    const aoaRound = ri => roundRows(ri).map(r => [ri.torneio_nome, ri.ronda, ri.data, ri.estacao, ri.formato, r.tidA, r.a, r.tidB, r.b, r.ga, r.gb, r.pa, r.pb, r.campo, r.hi, r.hf, r.fase, r.desc]);
    const HEAD = ['Torneio', 'Ronda', 'Data', 'Estação', 'Tipo de competição', '#TID A', 'Dupla A', '#TID B', 'Dupla B', 'Jogos A', 'Jogos B', 'Pts A', 'Pts B', 'Campo', 'Início', 'Fim', 'Fase', 'Descansa'];
    const filt = () => [['Filtros', Object.entries(f).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'nenhum'], ['Gerado', new Date().toLocaleString('pt-PT')]];
    function exportRound(ri) { C.exportXLSX([HEAD, ...aoaRound(ri)], C.safeName(`Resultados ${ri.torneio_nome} Ronda ${pad(ri.ronda)}`), 'Resultados', filt()); }
    function exportAll() { C.exportXLSX([HEAD, ...cur.flatMap(aoaRound)], 'Resultados_filtrados', 'Resultados', filt()); }
    const P = { el, update, dirty: true };
    return P;
  }
  window.ISEFRES = { mount };
})();
