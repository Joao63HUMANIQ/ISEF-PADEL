/* Modelo de dados: preparação, filtros, métricas, dimensões e modelo de Bradley-Terry */
(function () {
  const M = (window.ISEFM = {});
  const D = window.ISEF_DATA;
  const pt = d3.formatLocale({ decimal: ',', thousands: ' ', grouping: [3], currency: ['', ' €'] });
  M.pt = pt;
  M.fInt = pt.format(',d');
  M.fPct = pt.format('.0%');
  M.fPct1 = pt.format('.1%');
  M.fDec = pt.format(',.1f');
  M.fDec2 = pt.format(',.2f');
  M.MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  M.ESTACOES = ['Inverno', 'Primavera', 'Verão', 'Outono'];
  M.FORMATOS = ['Duplas fixas, 1 volta', 'Duplas fixas, 2 voltas', 'Duplas fixas com fase final', 'Duplas rotativas (americano)'];
  M.COMPS = ['Dois destros', 'Destro + canhoto', 'Dois canhotos'];

  M.lat = {}; M.short = {};
  D.jogadores.forEach(j => { M.lat[j.jogador] = j.lateralidade; M.short[j.jogador] = j.nome_curto; });
  M.jogadores = D.jogadores.map(j => j.jogador).sort(d3.ascending);
  M.torneios = [...D.torneios].sort((a, b) => d3.ascending(a.torneio, b.torneio));
  M.tName = {}; M.torneios.forEach(t => (M.tName[t.torneio] = t.torneio_nome));
  const L = n => M.lat[n] || 'Destro';
  M.comp = (x, y) => { const c = (L(x) === 'Canhoto') + (L(y) === 'Canhoto'); return M.COMPS[c]; };
  M.pairName = (x, y) => [M.short[x] || x, M.short[y] || y].sort().join(' + ');
  M.nice = n => (n || '').toLowerCase().replace(/(^|\s|-)(\p{L})/gu, (a, b, c) => b + c.toUpperCase());

  // Uma linha por jogador por partida
  M.parts = [];
  D.partidas.forEach(m => {
    const ga = +m.ga, gb = +m.gb, wa = +m.vence_a;
    const id = m.data + '#' + m.n;
    [[m.a1, m.a2, m.b1, m.b2, ga, gb, wa, m.elo_a1, m.elo_a2], [m.b1, m.b2, m.a1, m.a2, gb, ga, 1 - wa, m.elo_b1, m.elo_b2]].forEach(([p1, p2, o1, o2, gf, gc, w, e1, e2]) => {
      [[p1, p2, e1], [p2, p1, e2]].forEach(([me, pa, e]) => {
        M.parts.push({ id, torneio: m.torneio, torneio_nome: m.torneio_nome, ano: String(m.ano), mes: +m.mes, data: m.data, n: +m.n, ronda: +m.ronda,
          estacao: m.estacao, formato: m.formato, fase: m.fase, jogador: me, parceiro: pa, adv: M.pairName(o1, o2), dupla: M.pairName(me, pa),
          comp: M.comp(me, pa), lat: L(me), gf, gc, w, elo: +e });
      });
    });
  });
  M.rondas = D.rondas.map(r => ({ ...r, ano: String(r.ano), mes: +r.mes, lat: L(r.jogador) }));
  M.classif = D.classificacao.map(s => ({ ...s, ano: String(s.ano), lat: L(s.jogador), concluido: s.concluido === true }));
  M.matches = D.partidas.map(m => ({ ...m, ano: String(m.ano), id: m.data + '#' + m.n }));
  M.rinfo = (D.rondas_info || []).map(r => ({ ...r, ano: String(r.ano) }));
  M.ranking = D.ranking || [];
  M.MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  M.DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  M.dataLonga = d => { if (!d) return 'sem data'; const [y, m, dd] = d.split('-').map(Number); const wd = new Date(Date.UTC(y, m - 1, dd)).getUTCDay(); return `${M.DIAS[wd]}, ${dd} ${M.MESES[m - 1]} ${y}`; };

  // ---------- Filtros ----------
  M.F = { de: M.torneios[0].torneio, ate: M.torneios[M.torneios.length - 1].torneio, ano: '', estacoes: new Set(), formatos: new Set(), lat: '', comp: '', minp: 10, jogadores: null };
  M.resetF = () => { Object.assign(M.F, { de: M.torneios[0].torneio, ate: M.torneios[M.torneios.length - 1].torneio, ano: '', estacoes: new Set(), formatos: new Set(), lat: '', comp: '', minp: 10, jogadores: null }); M._cache = null; };
  const passT = (r, lv) => {
    const F = M.F;
    if (r.torneio < F.de || r.torneio > F.ate) return false;
    if (F.ano && String(r.ano) !== F.ano) return false;
    if (lv !== 's') {
      if (F.estacoes.size && !F.estacoes.has(r.estacao)) return false;
      if (F.formatos.size && !F.formatos.has(r.formato)) return false;
    }
    return true;
  };
  M.fKey = () => JSON.stringify({ ...M.F, estacoes: [...M.F.estacoes], formatos: [...M.F.formatos], jogadores: M.F.jogadores ? [...M.F.jogadores] : null });
  M.get = function () {
    const k = M.fKey();
    if (M._cache && M._cache.k === k) return M._cache;
    const F = M.F, sel = F.jogadores;
    let parts = M.parts.filter(r => passT(r, 'p') && (!F.lat || r.lat === F.lat) && (!F.comp || r.comp === F.comp) && (!sel || sel.has(r.jogador)));
    const cnt = d3.rollup(parts, v => v.length, r => r.jogador);
    const elig = new Set([...cnt].filter(([, v]) => v >= F.minp).map(([j]) => j));
    parts = parts.filter(r => elig.has(r.jogador));
    const rr = M.rondas.filter(r => passT(r, 'r') && (!F.lat || r.lat === F.lat) && (!sel || sel.has(r.jogador)) && elig.has(r.jogador));
    const ss = M.classif.filter(r => passT(r, 's') && (!F.lat || r.lat === F.lat) && (!sel || sel.has(r.jogador)) && elig.has(r.jogador));
    const matches = M.matches.filter(m => passT(m, 'p'));
    M._cache = { k, parts, rr, ss, matches, elig };
    return M._cache;
  };
  M.fResumo = function () {
    const F = M.F, b = [];
    const t0 = M.torneios[0].torneio, t1 = M.torneios[M.torneios.length - 1].torneio;
    if (F.de !== t0 || F.ate !== t1) b.push(`${M.tName[F.de]} a ${M.tName[F.ate]}`); else b.push('Todos os torneios');
    if (F.ano) b.push(F.ano);
    if (F.estacoes.size) b.push([...F.estacoes].join('/'));
    if (F.formatos.size) b.push([...F.formatos].join('/'));
    if (F.lat) b.push(F.lat === 'Canhoto' ? 'Canhotos' : 'Destros');
    if (F.comp) b.push(F.comp);
    if (F.jogadores) b.push(`${F.jogadores.size} jogadores escolhidos`);
    if (F.minp) b.push(`mín. ${F.minp} partidas`);
    return b.join(' · ');
  };

  // ---------- Métricas ----------
  const mean = a => (a.length ? d3.mean(a) : null);
  /* Cada dupla conta uma vez por partida: evita contar a mesma vitória duas vezes quando se agrupa por algo que não é o jogador */
  const PA = v => { const seen = new Set(), out = []; for (const r of v) { const k = r.id + '|' + r.dupla; if (!seen.has(k)) { seen.add(k); out.push(r); } } return out; };
  M.MET = {
    partidas: { l: 'Partidas jogadas', g: 'Partidas', lv: 'p', agg: v => new Set(v.map(r => r.id)).size, fmt: 'int', add: true },
    vitorias: { l: 'Partidas ganhas', g: 'Partidas', lv: 'p', agg: v => d3.sum(PA(v), r => r.w), fmt: 'int', add: true },
    derrotas: { l: 'Partidas perdidas', g: 'Partidas', lv: 'p', agg: v => d3.sum(PA(v), r => 1 - r.w), fmt: 'int', add: true, low: true },
    pct_vit: { l: '% partidas ganhas', g: 'Partidas', lv: 'p', agg: v => { const a = PA(v); return a.length ? d3.sum(a, r => r.w) / a.length : null; }, fmt: 'pct', dom: [0, 1] },
    games_g: { l: 'Jogos (games) ganhos', g: 'Jogos', lv: 'p', agg: v => d3.sum(PA(v), r => r.gf), fmt: 'int', add: true },
    games_p: { l: 'Jogos (games) perdidos', g: 'Jogos', lv: 'p', agg: v => d3.sum(PA(v), r => r.gc), fmt: 'int', add: true, low: true },
    saldo: { l: 'Saldo de jogos (games)', g: 'Jogos', lv: 'p', agg: v => d3.sum(PA(v), r => r.gf - r.gc), fmt: 'int', add: true, signed: true },
    saldo_pp: { l: 'Saldo de jogos por partida', g: 'Jogos', lv: 'p', agg: v => { const a = PA(v); return a.length ? d3.sum(a, r => r.gf - r.gc) / a.length : null; }, fmt: 'dec', signed: true },
    pct_games: { l: '% jogos (games) ganhos', g: 'Jogos', lv: 'p', agg: v => { const a = PA(v); const g = d3.sum(a, r => r.gf + r.gc); return g ? d3.sum(a, r => r.gf) / g : null; }, fmt: 'pct', dom: [0, 1] },
    elo: { l: 'Rating Elo (último)', g: 'Rating', lv: 'p', agg: v => { if (!v.length) return null; const g = d3.rollup(v, a => d3.greatest(a, (x, y) => d3.ascending(x.data, y.data) || d3.ascending(x.n, y.n)).elo, r => r.jogador); return d3.mean([...g.values()]); }, fmt: 'int0' },
    rondas: { l: 'Rondas jogadas', g: 'Rondas', lv: 'r', agg: v => v.length, fmt: 'int', add: true },
    rondas_g: { l: 'Rondas ganhas (1.º lugar)', g: 'Rondas', lv: 'r', agg: v => d3.sum(v, r => +r.venceu_ronda), fmt: 'int', add: true },
    pct_rondas: { l: '% rondas ganhas', g: 'Rondas', lv: 'r', agg: v => (v.length ? d3.sum(v, r => +r.venceu_ronda) / v.length : null), fmt: 'pct', dom: [0, 1] },
    pos_media: { l: 'Posição relativa média na ronda', g: 'Rondas', lv: 'r', agg: v => mean(v.map(r => +r.pos_norm)), fmt: 'pct', dom: [0, 1] },
    liga: { l: 'Pontos de liga (ponderados)', g: 'Rondas', lv: 'r', agg: v => d3.sum(v, r => +r.pontos_liga_pond), fmt: 'dec', add: true },
    liga_pr: { l: 'Pontos de liga por ronda', g: 'Rondas', lv: 'r', agg: v => (v.length ? d3.sum(v, r => +r.pontos_liga_pond) / v.length : null), fmt: 'dec2' },
    torneios: { l: 'Torneios jogados', g: 'Torneios', lv: 's', agg: v => v.length, fmt: 'int', add: true },
    tor_g: { l: 'Torneios ganhos', g: 'Torneios', lv: 's', agg: v => v.filter(r => r.concluido && +r.classificacao === 1).length, fmt: 'int', add: true },
    tor_p: { l: 'Torneios não ganhos', g: 'Torneios', lv: 's', agg: v => v.filter(r => r.concluido && +r.classificacao !== 1).length, fmt: 'int', add: true, low: true },
    podios: { l: 'Pódios (top 3)', g: 'Torneios', lv: 's', agg: v => v.filter(r => r.concluido && +r.classificacao <= 3).length, fmt: 'int', add: true },
    class_media: { l: 'Classificação final média', g: 'Torneios', lv: 's', agg: v => mean(v.filter(r => r.concluido).map(r => +r.classificacao)), fmt: 'dec', low: true },
    class_melhor: { l: 'Melhor classificação final', g: 'Torneios', lv: 's', agg: v => d3.min(v.filter(r => r.concluido), r => +r.classificacao) ?? null, fmt: 'int', low: true }
  };
  M.fmt = (m, v) => {
    if (v == null || Number.isNaN(v)) return '';
    const f = { int: M.fInt, int0: x => M.fInt(Math.round(x)), pct: M.fPct, dec: M.fDec, dec2: M.fDec2 }[m.fmt];
    const s = f(v);
    return m.signed && v > 0 ? '+' + s : s;
  };
  M.tick = m => (m.fmt === 'pct' ? M.fPct : m.fmt === 'dec' || m.fmt === 'dec2' ? pt.format(',.1~f') : M.fInt);

  // ---------- Dimensões ----------
  M.DIM = {
    ano: { l: 'Ano', lv: 'prs', k: r => String(r.ano), ord: true },
    torneio: { l: 'Torneio', lv: 'prs', k: r => r.torneio, lab: k => M.tName[k] || k, ord: true },
    mes: { l: 'Mês', lv: 'pr', k: r => r.data.slice(0, 7), lab: k => M.MESES[+k.slice(5) - 1] + ' ' + k.slice(2, 4), ord: true },
    estacao: { l: 'Estação', lv: 'pr', k: r => r.estacao, order: M.ESTACOES },
    data: { l: 'Ronda (data)', lv: 'pr', k: r => r.data, lab: k => +k.slice(8) + ' ' + M.MESES[+k.slice(5, 7) - 1] + ' ' + k.slice(2, 4), ord: true },
    jogador: { l: 'Jogador', lv: 'prs', k: r => r.jogador, lab: k => M.nice(k) },
    lat: { l: 'Lateralidade', lv: 'prs', k: r => r.lat },
    formato: { l: 'Tipo de competição', lv: 'pr', k: r => r.formato, order: M.FORMATOS },
    dupla: { l: 'Dupla', lv: 'p', k: r => r.dupla },
    comp: { l: 'Composição da dupla', lv: 'p', k: r => r.comp, order: M.COMPS },
    parceiro: { l: 'Parceiro', lv: 'p', k: r => r.parceiro, lab: k => M.nice(k) },
    resultado: { l: 'Resultado', lv: 'p', k: r => (r.w ? 'Vitória' : 'Derrota'), order: ['Vitória', 'Derrota'] }
  };
  M.rowsFor = (G, m) => (m.lv === 'p' ? G.parts : m.lv === 'r' ? G.rr : G.ss);

  /* Pivot: devolve categorias (xs), séries (ss) e valores para até 3 métricas */
  M.pivot = function (cfg) {
    const G = M.get();
    const mets = [cfg.m1, cfg.m2, cfg.m3].filter(Boolean).map(k => M.MET[k]);
    const m = mets[0], dx = M.DIM[cfg.x], ds = cfg.s ? M.DIM[cfg.s] : null;
    for (const mm of mets) {
      if (!dx.lv.includes(mm.lv)) return { err: `A métrica "${mm.l}" não pode ser repartida por "${dx.l}". Escolhe outra dimensão no eixo.` };
      if (ds && !ds.lv.includes(mm.lv)) return { err: `A métrica "${mm.l}" não pode ser repartida em séries por "${ds.l}".` };
    }
    if (ds && ds === dx) return { err: 'Escolhe dimensões diferentes para o eixo e para as séries.' };
    const rows = M.rowsFor(G, m);
    if (!rows.length) return { err: 'Sem dados para os filtros escolhidos.' };
    const lab = (d, k) => (d.lab ? d.lab(k) : k);
    const tot = new Map(d3.rollups(rows, m.agg, dx.k));
    let xs = [...tot.keys()];
    const sortNat = d => (d.order ? (a, b) => d.order.indexOf(a) - d.order.indexOf(b) : d3.ascending);
    const sortMode = cfg.sort || 'auto';
    if (sortMode === 'nat' || (sortMode === 'auto' && (dx.ord || dx.order))) xs.sort(sortNat(dx));
    else if (sortMode === 'asc') xs.sort((a, b) => d3.ascending(tot.get(a), tot.get(b)));
    else xs.sort((a, b) => (m.low && sortMode === 'auto' ? d3.ascending(tot.get(a), tot.get(b)) : d3.descending(tot.get(a), tot.get(b))));
    if (cfg.topx && +cfg.topx > 0 && xs.length > +cfg.topx) xs = xs.slice(0, +cfg.topx);
    let ss = ['__t'];
    if (ds) {
      const cnt = d3.rollups(rows, v => v.length, ds.k).sort((a, b) => b[1] - a[1]);
      ss = cnt.map(c => c[0]);
    }
    const vals = mets.map(mm => {
      const rws = M.rowsFor(G, mm), mp = new Map();
      if (ds) d3.rollups(rws, mm.agg, dx.k, ds.k).forEach(([x, arr]) => arr.forEach(([s, v]) => mp.set(x + '\u0001' + s, v)));
      else d3.rollups(rws, mm.agg, dx.k).forEach(([x, v]) => mp.set(x + '\u0001__t', v));
      return mp;
    });
    const totals = mets.map(mm => new Map(d3.rollups(M.rowsFor(G, mm), mm.agg, dx.k)));
    const get = (i, x, s) => { const v = vals[i].get(x + '\u0001' + s); return v == null || Number.isNaN(v) ? null : v; };
    return {
      mets, m, dx, ds, cfg,
      xs: xs.map(k => ({ k, l: lab(dx, k) })),
      ssAll: ss.map(k => ({ k, l: k === '__t' ? m.l : lab(ds, k) })),
      get: (x, s, i = 0) => get(i, x, s),
      total: (x, i = 0) => { const v = totals[i].get(x); return v == null || Number.isNaN(v) ? null : v; },
      sortNatS: ds ? sortNat(ds) : null
    };
  };

  // ---------- Bradley-Terry ----------
  M.fitBT = function (matches) {
    if (M._btK === matches) return M._bt;
    const s = new Map();
    matches.forEach(m => [m.a1, m.a2, m.b1, m.b2].forEach(k => { if (!s.has(k)) s.set(k, 0); }));
    const lam = 1.0;
    for (let it = 0; it < 80; it++) {
      const g = new Map(), h = new Map();
      s.forEach((v, k) => { g.set(k, -lam * v); h.set(k, lam); });
      matches.forEach(m => {
        const d = s.get(m.a1) + s.get(m.a2) - s.get(m.b1) - s.get(m.b2);
        const p = 1 / (1 + Math.exp(-d)), r = +m.vence_a - p, w = p * (1 - p);
        [m.a1, m.a2].forEach(k => { g.set(k, g.get(k) + r); h.set(k, h.get(k) + w); });
        [m.b1, m.b2].forEach(k => { g.set(k, g.get(k) - r); h.set(k, h.get(k) + w); });
      });
      let mx = 0;
      s.forEach((v, k) => { const st = (0.9 * g.get(k)) / h.get(k); mx = Math.max(mx, Math.abs(st)); s.set(k, v + st); });
      const mu = d3.mean([...s.values()]);
      s.forEach((v, k) => s.set(k, v - mu));
      if (mx < 1e-6) break;
    }
    M._btK = matches; M._bt = s;
    return s;
  };
  M.prob = (s, a1, a2, b1, b2) => { const g = k => s.get(k) || 0; return 1 / (1 + Math.exp(-(g(a1) + g(a2) - g(b1) - g(b2)))); };
  M.wilson = (k, n) => { if (!n) return [0, 0]; const z = 1.96, p = k / n, d = 1 + (z * z) / n, c = p + (z * z) / (2 * n), e = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)); return [(c - e) / d, (c + e) / d]; };

  M.pairs = function (opts = {}) {
    const G = M.get(), F = M.F, s = M.fitBT(G.matches), map = new Map();
    G.matches.forEach(m => {
      [[m.a1, m.a2, m.b1, m.b2, +m.vence_a, +m.ga, +m.gb], [m.b1, m.b2, m.a1, m.a2, 1 - m.vence_a, +m.gb, +m.ga]].forEach(([p1, p2, o1, o2, w, gf, gc]) => {
        const k = M.pairName(p1, p2);
        if (!map.has(k)) map.set(k, { k, p1, p2, comp: M.comp(p1, p2), n: 0, w: 0, exp: 0, gf: 0, gc: 0 });
        const o = map.get(k); o.n++; o.w += w; o.gf += gf; o.gc += gc; o.exp += M.prob(s, p1, p2, o1, o2);
      });
    });
    const sel = F.jogadores;
    return [...map.values()].filter(o => {
      if (opts.ignoreFilters) return true;
      if (F.comp && o.comp !== F.comp) return false;
      if (F.lat && M.lat[o.p1] !== F.lat && M.lat[o.p2] !== F.lat) return false;
      if (sel && !(sel.has(o.p1) || sel.has(o.p2))) return false;
      return true;
    }).map(o => ({ ...o, real: o.w / o.n, esp: o.exp / o.n, dif: o.w / o.n - o.exp / o.n, sg: o.gf - o.gc,
      teo: 1 / (1 + Math.exp(-((s.get(o.p1) || 0) + (s.get(o.p2) || 0)))), ci: M.wilson(o.w, o.n) }));
  };
})();
