/* Interface: filtros, separadores, painéis configuráveis, tabelas e exportações */
(function () {
  const M = window.ISEFM, C = window.ISEFC;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'class') e.className = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'text') e.textContent = v; else e.setAttribute(k, v === true ? '' : v); });
    kids.flat().forEach(k => k != null && e.append(k.nodeType ? k : document.createTextNode(k)));
    return e;
  };
  const opt = (v, l, sel) => { const o = new Option(l, v); if (sel) o.selected = true; return o; };

  // ================= Filtros =================
  function buildFilters() {
    const box = $('#filtros');
    const tSel = (key) => { const s = h('select', { 'aria-label': key === 'de' ? 'Torneio inicial' : 'Torneio final' }); M.torneios.forEach(t => s.append(opt(t.torneio, t.torneio_nome + (t.concluido ? '' : ' (em curso)'), M.F[key] === t.torneio))); s.addEventListener('change', () => { M.F[key] = s.value; if (M.F.de > M.F.ate) { M.F[key === 'de' ? 'ate' : 'de'] = s.value; syncFilters(); } changed(); }); s.dataset.f = key; return s; };
    const simple = (key, label, opts) => { const s = h('select', { 'aria-label': label }); opts.forEach(([v, l]) => s.append(opt(v, l, String(M.F[key]) === String(v)))); s.dataset.f = key; s.addEventListener('change', () => { M.F[key] = key === 'minp' ? +s.value : s.value; changed(); }); return s; };
    const multi = (key, label, values) => {
      const d = h('details', { class: 'multi' }, h('summary', { class: 'btn' }, h('span', { 'data-ms': key }, 'Todas')));
      const list = h('div', { class: 'pop' });
      values.forEach(v => { const c = h('input', { type: 'checkbox', value: v }); c.addEventListener('change', () => { c.checked ? M.F[key].add(v) : M.F[key].delete(v); changed(); }); list.append(h('label', {}, c, ' ' + v)); });
      d.append(list); d.dataset.f = key;
      return d;
    };
    const grp = (label, el) => h('label', { class: 'fg' }, h('span', {}, label), el);
    const pl = h('details', { class: 'multi', id: 'f-jog' }, h('summary', { class: 'btn' }, h('span', { 'data-ms': 'jogadores' }, 'Todos')));
    const plist = h('div', { class: 'pop' });
    const search = h('input', { type: 'search', placeholder: 'Procurar jogador', class: 'search' });
    const allBtn = h('button', { type: 'button', class: 'link', onclick: () => { M.F.jogadores = null; syncFilters(); changed(); } }, 'Todos');
    const noneBtn = h('button', { type: 'button', class: 'link', onclick: () => { M.F.jogadores = new Set(); syncFilters(); changed(); } }, 'Nenhum');
    plist.append(search, h('div', { class: 'row' }, allBtn, noneBtn));
    M.jogadores.forEach(j => {
      const c = h('input', { type: 'checkbox', value: j, checked: true });
      c.addEventListener('change', () => { if (!M.F.jogadores) M.F.jogadores = new Set(M.jogadores); c.checked ? M.F.jogadores.add(j) : M.F.jogadores.delete(j); if (M.F.jogadores.size === M.jogadores.length) M.F.jogadores = null; changed(); syncFilters(); });
      plist.append(h('label', { 'data-name': j.toLowerCase() }, c, ` ${M.nice(j)} `, h('small', {}, M.lat[j] === 'Canhoto' ? 'canhoto' : '')));
    });
    search.addEventListener('input', () => { const q = search.value.toLowerCase(); $$('label[data-name]', plist).forEach(l => (l.hidden = q && !l.dataset.name.includes(q))); });
    pl.append(plist);
    box.append(
      grp('De', tSel('de')), grp('Até', tSel('ate')),
      grp('Ano', simple('ano', 'Ano', [['', 'Todos'], ['2025', '2025'], ['2026', '2026']])),
      grp('Estação', multi('estacoes', 'Estação', M.ESTACOES)),
      grp('Tipo de competição', multi('formatos', 'Tipo de competição', M.FORMATOS)),
      grp('Lateralidade do jogador', simple('lat', 'Lateralidade', [['', 'Todos'], ['Destro', 'Destros'], ['Canhoto', 'Canhotos']])),
      grp('Composição da dupla', simple('comp', 'Composição da dupla', [['', 'Todas'], ...M.COMPS.map(c => [c, c])])),
      grp('Mín. partidas por jogador', simple('minp', 'Mínimo de partidas', [[0, 'Sem mínimo'], [10, '10'], [30, '30'], [60, '60'], [100, '100']])),
      grp('Jogadores', pl),
      h('button', { type: 'button', class: 'btn reset', onclick: () => { M.resetF(); syncFilters(); changed(); } }, 'Limpar filtros')
    );
    document.addEventListener('click', e => { $$('details.multi[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }); });
  }
  function syncFilters() {
    $$('#filtros select[data-f]').forEach(s => (s.value = String(M.F[s.dataset.f])));
    $$('#filtros details[data-f]').forEach(d => { const set = M.F[d.dataset.f]; $$('input', d).forEach(c => (c.checked = set.has(c.value))); });
    $$('#f-jog input[type=checkbox]').forEach(c => (c.checked = !M.F.jogadores || M.F.jogadores.has(c.value)));
    const lab = (k, set, all) => { const e = $(`[data-ms="${k}"]`); if (e) e.textContent = !set || set.size === 0 ? (k === 'jogadores' ? (set ? 'Nenhum' : 'Todos') : 'Todas') : set.size === all ? 'Todos' : set.size === 1 ? [...set][0] : `${set.size} escolhidos`; };
    lab('estacoes', M.F.estacoes, 4); lab('formatos', M.F.formatos, 4);
    const ej = $('[data-ms="jogadores"]'); if (ej) ej.textContent = !M.F.jogadores ? 'Todos' : `${M.F.jogadores.size} de ${M.jogadores.length}`;
    $('#f-resumo').textContent = M.fResumo();
  }
  let tmr;
  function changed() { syncFilters(); clearTimeout(tmr); tmr = setTimeout(renderVisible, 30); }

  // ================= Painéis =================
  const METOPTS = () => { const g = d3.groups(Object.entries(M.MET), ([, m]) => m.g); return g.map(([gn, arr]) => { const og = document.createElement('optgroup'); og.label = gn; arr.forEach(([k, m]) => og.append(opt(k, m.l))); return og; }); };
  const TYPEOPTS = () => d3.groups(C.TYPES, t => t.g).map(([gn, arr]) => { const og = document.createElement('optgroup'); og.label = gn; arr.forEach(t => og.append(opt(t.id, t.l))); return og; });
  const DIMOPTS = (none) => [...(none ? [opt('', 'Nenhuma')] : []), ...Object.entries(M.DIM).map(([k, d]) => opt(k, d.l))];
  const panels = [];

  function title(cfg) {
    const t = C.T[cfg.type], m1 = M.MET[cfg.m1], m2 = M.MET[cfg.m2], m3 = M.MET[cfg.m3], dx = M.DIM[cfg.x], ds = cfg.s ? M.DIM[cfg.s] : null;
    const por = `por ${dx.l.toLowerCase()}`;
    const serie = t.multi && ds ? ` e ${ds.l.toLowerCase()}` : '';
    switch (cfg.type) {
      case 'tabela_detalhe': return 'Detalhe das partidas';
      case 'radar': return `Perfil por ${dx.l.toLowerCase()} em ${C.RADAR_METS.length} métricas`;
      case 'ranking': return `Evolução do ranking ${ds ? 'de ' + ds.l.toLowerCase() : ''} em ${m1.l.toLowerCase()}, ${por}`;
      case 'dispersao': return `${m2.l} vs ${m1.l.toLowerCase()}, ${por}`;
      case 'bolhas': return `${m2.l} vs ${m1.l.toLowerCase()} (tamanho: ${m3.l.toLowerCase()}), ${por}`;
      case 'combo1': case 'combo2': return `${m1.l} e ${m2.l.toLowerCase()} ${por}`;
      case 'tabela_resumo': return `Resumo ${por}${ds ? ' e ' + ds.l.toLowerCase() + ': ' + m1.l.toLowerCase() : ': ' + [m1, m2, m3].filter(Boolean).map(m => m.l.toLowerCase()).join(', ')}`;
      default: return `${m1.l} ${por}${serie}${/_100/.test(cfg.type) ? ' (distribuição %)' : ''}`;
    }
  }

  function makePanel(host, cfg0, opts = {}) {
    const cfg = Object.assign({ type: 'col', m1: 'pct_vit', m2: 'partidas', m3: 'saldo', x: 'jogador', s: '', sort: 'auto', topx: '0', tops: '8', labels: true }, cfg0);
    const el = h('article', { class: 'panel' + (cfg.wide ? ' wide' : '') });
    const sel = (k, label, kids) => { const s = h('select', { 'aria-label': label }); s.append(...kids); s.value = String(cfg[k]); s.addEventListener('change', () => { cfg[k] = s.value; update(); }); return h('label', { class: 'fg', 'data-k': k }, h('span', {}, label), s); };
    const ctrls = h('div', { class: 'ctrls' },
      sel('type', 'Tipo de gráfico', TYPEOPTS()),
      sel('m1', 'Métrica', METOPTS()),
      sel('m2', 'Métrica 2', METOPTS()),
      sel('m3', 'Métrica 3', METOPTS()),
      sel('x', 'Eixo / categorias', DIMOPTS(false)),
      sel('s', 'Séries', DIMOPTS(true)),
      sel('sort', 'Ordenar', [opt('auto', 'Automático'), opt('desc', 'Maior para menor'), opt('asc', 'Menor para maior'), opt('nat', 'Ordem natural')]),
      sel('topx', 'Categorias', [opt('0', 'Todas'), opt('5', 'Top 5'), opt('10', 'Top 10'), opt('15', 'Top 15'), opt('20', 'Top 20')]),
      sel('tops', 'Máx. séries', [opt('3', '3'), opt('4', '4'), opt('5', '5'), opt('6', '6'), opt('8', '8')])
    );
    const lab = h('input', { type: 'checkbox', checked: cfg.labels });
    lab.addEventListener('change', () => { cfg.labels = lab.checked; update(); });
    const acts = h('div', { class: 'acts' },
      h('label', { class: 'chk' }, lab, ' Valores'),
      h('button', { type: 'button', class: 'btn sm', title: 'Exportar imagem PNG', onclick: () => out.svg ? C.exportPNG(out.svg, C.safeName(title(cfg))) : null }, 'PNG'),
      h('button', { type: 'button', class: 'btn sm', title: 'Exportar imagem vetorial SVG', onclick: () => out.svg ? C.exportSVG(out.svg, C.safeName(title(cfg))) : null }, 'SVG'),
      h('button', { type: 'button', class: 'btn sm', title: 'Exportar dados para Excel', onclick: () => out.table && C.exportXLSX(out.table, C.safeName(title(cfg)), 'Dados', metaSheet(title(cfg))) }, 'Excel'),
      opts.removable ? h('button', { type: 'button', class: 'btn sm', title: 'Remover gráfico', onclick: () => { el.remove(); panels.splice(panels.indexOf(P), 1); } }, '×') : null
    );
    const toggle = h('button', { type: 'button', class: 'btn sm cfg', 'aria-expanded': 'false', onclick: () => { const o = ctrls.classList.toggle('open'); toggle.setAttribute('aria-expanded', o); } }, 'Configurar');
    const head = h('div', { class: 'ph' }, toggle, acts);
    const body = h('div', { class: 'pb' });
    el.append(head, ctrls, body);
    host.append(el);
    let out = {};
    function vis() {
      const t = C.T[cfg.type];
      const show = (k, on) => { const e = $(`[data-k="${k}"]`, ctrls); if (e) e.hidden = !on; };
      show('m1', !t.radar && !t.detail); show('m2', t.m2 || cfg.type === 'tabela_resumo'); show('m3', t.m3 || cfg.type === 'tabela_resumo');
      show('x', !t.detail); show('s', (t.multi || cfg.type === 'tabela_resumo') && !t.detail); show('sort', !t.detail); show('topx', !t.detail); show('tops', t.multi || t.radar);
      $('[data-k="m1"] span', ctrls).textContent = t.m2 ? (cfg.type.startsWith('combo') ? 'Métrica (colunas)' : 'Métrica eixo X') : 'Métrica';
      $('[data-k="m2"] span', ctrls).textContent = cfg.type.startsWith('combo') ? 'Métrica (linha)' : t.m2 ? 'Métrica eixo Y' : 'Métrica 2 (opcional)';
      $('[data-k="m3"] span', ctrls).textContent = t.m3 ? 'Métrica (tamanho)' : 'Métrica 3 (opcional)';
      lab.parentElement.hidden = !!t.table;
      $$('button', acts).forEach(b => { if (b.textContent === 'PNG' || b.textContent === 'SVG') b.hidden = !!t.table; });
    }
    function update() {
      vis();
      if (!el.offsetParent) { P.dirty = true; return; }
      P.dirty = false;
      const t = C.T[cfg.type];
      const W = Math.max(300, body.clientWidth || 600);
      if (t.table) { out = t.detail ? detailTable(body, cfg) : summaryTable(body, cfg); return; }
      const mets = { m1: cfg.m1, m2: t.m2 ? cfg.m2 : null, m3: t.m3 ? cfg.m3 : null };
      if (cfg.type.startsWith('combo')) mets.m2 = cfg.m2;
      const pv = M.pivot({ ...mets, x: cfg.x, s: t.multi ? cfg.s : '', sort: cfg.sort, topx: cfg.topx });
      if (t.needS && !cfg.s && !pv.err) { out = C.message(body, W, title(cfg), M.fResumo(), 'Este gráfico precisa de uma dimensão em "Séries" (ex.: jogador).'); return; }
      out = C.render(body, pv, cfg.type, { W, title: title(cfg), subtitle: `${M.fResumo()} · ${C.T[cfg.type].l}`, labels: cfg.labels, tops: cfg.tops, H: cfg.H });
    }
    const P = { el, cfg, update, dirty: true };
    panels.push(P);
    vis();
    return P;
  }
  function metaSheet(t) { return [['Título', t], ['Filtros', M.fResumo()], ['Gerado', new Date().toLocaleString('pt-PT')], ['Fonte', 'Padel & Friends: ficheiros Excel dos torneios ISEF Padel (jan 2025 a dez 2026)']]; }

  // ---------- sinalizadores de cor ----------
  function flagger(values, low) {
    const v = values.filter(x => x != null && isFinite(x));
    if (v.length < 3) return () => '';
    const mu = d3.mean(v), sd = d3.deviation(v) || 0;
    return x => { if (x == null || !sd) return ''; const z = (x - mu) / sd * (low ? -1 : 1); return z >= 0.5 ? 'good' : z <= -0.5 ? 'bad' : 'mid'; };
  }
  function flagCell(td, cls) { if (!cls) return; td.classList.add('f-' + cls); td.prepend(h('span', { class: 'dot', 'aria-hidden': 'true' })); td.title = { good: 'Acima da média do grupo', mid: 'Perto da média', bad: 'Abaixo da média do grupo' }[cls]; }

  function sortableTable(cols, rows, opts = {}) {
    // cols: [{l, k, fmt, num, flag, low}] ; rows: objects
    const t = h('table', { class: 'tbl' });
    const thead = t.createTHead().insertRow();
    let sk = opts.sort || null, dir = opts.dir || -1;
    const flags = {};
    cols.forEach(c => { if (c.flag) flags[c.k] = flagger(rows.map(r => r[c.k]), c.low); });
    const tb = t.createTBody();
    const draw = () => {
      const rs = [...rows];
      if (sk) rs.sort((a, b) => { const va = a[sk], vb = b[sk]; if (va == null) return 1; if (vb == null) return -1; return dir * (typeof va === 'string' ? va.localeCompare(vb, 'pt') : va - vb); });
      tb.replaceChildren();
      rs.slice(0, opts.max || 5000).forEach(r => { const tr = tb.insertRow(); cols.forEach(c => { const td = tr.insertCell(); const v = r[c.k]; td.textContent = c.fmt ? c.fmt(v, r) : v ?? ''; if (c.num) td.className = 'num'; if (c.flag) flagCell(td, flags[c.k](v)); if (c.cls) { const cl = c.cls(v, r); if (cl) td.classList.add(cl); } }); });
      $$('th', thead).forEach((th, i) => th.setAttribute('aria-sort', cols[i].k === sk ? (dir > 0 ? 'ascending' : 'descending') : 'none'));
    };
    cols.forEach(c => { const th = h('th', { tabindex: 0, class: c.num ? 'num' : '' }, c.l); const go = () => { if (sk === c.k) dir = -dir; else { sk = c.k; dir = c.num ? -1 : 1; } draw(); }; th.addEventListener('click', go); th.addEventListener('keydown', e => e.key === 'Enter' && go()); thead.append(th); });
    draw();
    return t;
  }
  const legendFlags = () => h('p', { class: 'note' }, h('span', { class: 'dot f-good-i' }), ' acima da média do grupo  ', h('span', { class: 'dot f-mid-i' }), ' perto da média  ', h('span', { class: 'dot f-bad-i' }), ' abaixo da média (meio desvio-padrão para cada lado; nas métricas em que menos é melhor, a leitura inverte).');

  function summaryTable(body, cfg) {
    body.replaceChildren();
    const ttl = title(cfg);
    body.append(h('h3', { class: 'ttl' }, ttl), h('p', { class: 'sub' }, M.fResumo()));
    let cols, rows, aoa;
    if (cfg.s) {
      const pv = M.pivot({ m1: cfg.m1, x: cfg.x, s: cfg.s, sort: cfg.sort, topx: cfg.topx });
      if (pv.err) { body.append(h('p', { class: 'note' }, pv.err)); return { table: [[pv.err]] }; }
      const ss = pv.sortNatS && (pv.ds.ord || pv.ds.order) ? [...pv.ssAll].sort((a, b) => pv.sortNatS(a.k, b.k)) : pv.ssAll;
      cols = [{ l: pv.dx.l, k: '_x' }, ...ss.map((s, i) => ({ l: s.l, k: 's' + i, num: true, fmt: v => M.fmt(pv.m, v), flag: true, low: pv.m.low })), { l: 'Total', k: '_t', num: true, fmt: v => M.fmt(pv.m, v), flag: true, low: pv.m.low }];
      rows = pv.xs.map(x => { const r = { _x: x.l, _t: pv.total(x.k) }; ss.forEach((s, i) => (r['s' + i] = pv.get(x.k, s.k))); return r; });
    } else {
      const ks = [cfg.m1, cfg.m2, cfg.m3].filter((k, i, a) => k && a.indexOf(k) === i);
      const pv = M.pivot({ m1: ks[0], m2: ks[1], m3: ks[2], x: cfg.x, sort: cfg.sort, topx: cfg.topx });
      if (pv.err) { body.append(h('p', { class: 'note' }, pv.err)); return { table: [[pv.err]] }; }
      cols = [{ l: pv.dx.l, k: '_x' }, ...pv.mets.map((m, i) => ({ l: m.l, k: 'm' + i, num: true, fmt: v => M.fmt(m, v), flag: true, low: m.low }))];
      rows = pv.xs.map(x => { const r = { _x: x.l }; pv.mets.forEach((m, i) => (r['m' + i] = pv.total(x.k, i))); return r; });
    }
    aoa = [cols.map(c => c.l), ...rows.map(r => cols.map(c => r[c.k] ?? null))];
    body.append(h('div', { class: 'tw' }, sortableTable(cols, rows)), legendFlags());
    return { table: aoa };
  }

  function detailTable(body, cfg) {
    const G = M.get();
    const ids = new Set(G.parts.map(p => p.id));
    const ms = G.matches.filter(m => ids.has(m.id));
    const N = n => M.short[n] || n;
    const rows = ms.map(m => ({ data: m.data, torneio: m.torneio_nome, ronda: +m.ronda, formato: m.formato, fase: m.fase, da: M.pairName(m.a1, m.a2), ga: +m.ga, gb: +m.gb, db: M.pairName(m.b1, m.b2), venc: +m.vence_a ? M.pairName(m.a1, m.a2) : M.pairName(m.b1, m.b2), dif: Math.abs(m.ga - m.gb), q: [m.a1, m.a2, m.b1, m.b2].join(' ').toLowerCase() + ' ' + [N(m.a1), N(m.a2), N(m.b1), N(m.b2)].join(' ').toLowerCase() }));
    body.replaceChildren();
    body.append(h('h3', { class: 'ttl' }, 'Detalhe das partidas'), h('p', { class: 'sub' }, `${M.fResumo()} · ${M.fInt(rows.length)} partidas`));
    const search = h('input', { type: 'search', class: 'search', placeholder: 'Filtrar por jogador (ex.: Morais)' });
    const holder = h('div', { class: 'tw tall' });
    const cols = [
      { l: 'Data', k: 'data', fmt: v => v.split('-').reverse().join('/') }, { l: 'Torneio', k: 'torneio' }, { l: 'Ronda', k: 'ronda', num: true }, { l: 'Tipo de competição', k: 'formato' }, { l: 'Fase', k: 'fase' },
      { l: 'Dupla A', k: 'da', cls: (v, r) => (r.venc === v ? 'win' : '') }, { l: 'Jogos A', k: 'ga', num: true }, { l: 'Jogos B', k: 'gb', num: true }, { l: 'Dupla B', k: 'db', cls: (v, r) => (r.venc === v ? 'win' : '') },
      { l: 'Diferença', k: 'dif', num: true, cls: v => (v >= 5 ? 'f-bad-t' : v <= 1 ? 'f-mid-t' : '') }
    ];
    let cur = rows;
    const draw = () => { const q = search.value.toLowerCase().trim(); cur = q ? rows.filter(r => r.q.includes(q)) : rows; holder.replaceChildren(sortableTable(cols, cur, { sort: 'data', dir: -1, max: 400 })); if (cur.length > 400) holder.append(h('p', { class: 'note' }, `A mostrar 400 de ${cur.length}. O Excel exporta todas.`)); };
    search.addEventListener('input', draw);
    body.append(search, holder, h('p', { class: 'note' }, 'A dupla vencedora aparece a negrito. Diferença: amarelo = partida renhida (1 jogo ou menos), vermelho = 5 ou mais jogos de diferença.'));
    draw();
    const P = { table: null };
    Object.defineProperty(P, 'table', { get: () => [cols.map(c => c.l).concat(['Vencedor']), ...cur.map(r => [r.data, r.torneio, r.ronda, r.formato, r.fase, r.da, r.ga, r.gb, r.db, r.dif, r.venc])] });
    return P;
  }

  // ================= Painéis especiais =================
  // ---- Duplas ----
  function pairsPanel(host) {
    const el = h('article', { class: 'panel wide' });
    const st = { min: 5, type: 'disp', labels: true };
    const s1 = h('select', { 'aria-label': 'Mínimo de partidas da dupla' }, ...[3, 5, 10, 15, 20].map(v => opt(v, v + ' partidas', v === 5)));
    const s2 = h('select', { 'aria-label': 'Tipo de gráfico' }, opt('disp', 'Dispersão real vs esperada', true), opt('barras', 'Barras real vs esperada'), opt('dif', 'Barras da sinergia'), opt('bolhas', 'Bolhas: força teórica vs real (tamanho = partidas)'));
    const lab = h('input', { type: 'checkbox', checked: true });
    let out = {}, tbl = [];
    const chart = h('div', { class: 'pb' }), tbox = h('div', {});
    const ttl = () => ({ disp: 'Duplas: % de vitórias real vs esperada pelo nível individual', barras: 'Duplas: % de vitórias real e esperada', dif: 'Duplas: sinergia (real menos esperada, em pontos percentuais)', bolhas: 'Duplas: força teórica vs dupla média e % real' })[st.type];
    el.append(
      h('div', { class: 'ph' }, h('div', { class: 'ctrls open inline' }, h('label', { class: 'fg' }, h('span', {}, 'Mín. partidas'), s1), h('label', { class: 'fg' }, h('span', {}, 'Gráfico'), s2)),
        h('div', { class: 'acts' }, h('label', { class: 'chk' }, lab, ' Valores'), h('button', { class: 'btn sm', type: 'button', onclick: () => out.svg && C.exportPNG(out.svg, C.safeName(ttl())) }, 'PNG'), h('button', { class: 'btn sm', type: 'button', onclick: () => out.svg && C.exportSVG(out.svg, C.safeName(ttl())) }, 'SVG'))),
      chart,
      h('div', { class: 'ph' }, h('h3', { class: 'ttl' }, 'Tabela das duplas'), h('div', { class: 'acts' }, h('button', { class: 'btn sm', type: 'button', onclick: () => C.exportXLSX(tbl, 'Duplas_real_vs_esperada', 'Duplas', metaSheet('Duplas: probabilidade real vs teórica')) }, 'Excel'))),
      tbox
    );
    [s1, s2].forEach(s => s.addEventListener('change', () => { st.min = +s1.value; st.type = s2.value; update(); }));
    lab.addEventListener('change', () => { st.labels = lab.checked; update(); });
    host.append(el);
    function update() {
      if (!el.offsetParent) { P.dirty = true; return; }
      P.dirty = false;
      const ps = M.pairs().filter(o => o.n >= st.min);
      const W = Math.max(300, chart.clientWidth || 600);
      if (!ps.length) { out = C.message(chart, W, ttl(), M.fResumo(), 'Nenhuma dupla com partidas suficientes para estes filtros.'); tbox.replaceChildren(); tbl = [['Sem dados']]; return; }
      out = drawPairs(chart, ps, st, W, ttl());
      const cols = [
        { l: 'Dupla', k: 'k' }, { l: 'Composição', k: 'comp' }, { l: 'Partidas', k: 'n', num: true }, { l: 'Vitórias', k: 'w', num: true },
        { l: '% real', k: 'real', num: true, fmt: M.fPct, flag: true }, { l: 'IC 95%', k: 'ci', fmt: v => `${M.fPct(v[0])} a ${M.fPct(v[1])}` },
        { l: '% esperada', k: 'esp', num: true, fmt: M.fPct }, { l: 'Sinergia (pp)', k: 'dif', num: true, fmt: v => (v >= 0 ? '+' : '') + M.fDec(v * 100), cls: v => (v >= 0.1 ? 'f-good-t' : v <= -0.1 ? 'f-bad-t' : '') },
        { l: 'Vs dupla média', k: 'teo', num: true, fmt: M.fPct, flag: true }, { l: 'Saldo de jogos', k: 'sg', num: true, fmt: v => (v > 0 ? '+' : '') + M.fInt(v), flag: true }
      ];
      tbox.replaceChildren(h('div', { class: 'tw tall' }, sortableTable(cols, ps, { sort: 'n', dir: -1 })), legendFlags(), h('p', { class: 'note' }, 'Sinergia: verde a partir de +10 pp, vermelho a partir de −10 pp. Com poucas partidas o intervalo de confiança é largo, por isso lê a sinergia com cuidado nas duplas com menos de 10 jogos juntos.'));
      tbl = [['Dupla', 'Composição', 'Partidas', 'Vitórias', '% real', 'IC 95% mín', 'IC 95% máx', '% esperada', 'Sinergia (pp)', '% vs dupla média', 'Saldo de jogos'], ...ps.map(o => [o.k, o.comp, o.n, o.w, o.real, o.ci[0], o.ci[1], o.esp, o.dif * 100, o.teo, o.sg])];
    }
    const P = { el, update, dirty: true };
    panels.push(P);
  }
  function drawPairs(el, ps, st, W, ttl) {
    const fr = C.frame(el, W, ttl, `${M.fResumo()} · duplas com pelo menos ${st.min} partidas`);
    const compCol = { 'Dois destros': C.PAL[0], 'Destro + canhoto': C.PAL[1], 'Dois canhotos': C.PAL[2] };
    const tipL = o => [o.k, `${o.comp} · ${o.n} partidas, ${o.w} vitórias`, `Real ${M.fPct(o.real)} (IC 95% ${M.fPct(o.ci[0])} a ${M.fPct(o.ci[1])})`, `Esperada ${M.fPct(o.esp)} · vs dupla média ${M.fPct(o.teo)}`, `Sinergia ${o.dif >= 0 ? '+' : ''}${M.fDec(o.dif * 100)} pp`];
    const table = [['Dupla', '% real', '% esperada', 'Sinergia (pp)', 'Partidas']].concat(ps.map(o => [o.k, o.real, o.esp, o.dif * 100, o.n]));
    let yy;
    if (st.type === 'disp' || st.type === 'bolhas') {
      const H = Math.min(480, Math.max(320, W * 0.6)), top = fr.top + 8, ml = 46, mr = 14, yBase = top + H - 36;
      const xk = st.type === 'disp' ? 'esp' : 'teo';
      const x = d3.scaleLinear().domain([0, 1]).range([ml, W - mr]), y = d3.scaleLinear().domain([0, 1]).range([yBase, top]);
      const pm = { fmt: 'pct' };
      C.gridY(fr, y, ml, W - mr, pm); C.gridX(fr, x, top, yBase, pm);
      fr.svg.append('line').attr('x1', x(0)).attr('y1', y(0)).attr('x2', x(1)).attr('y2', y(1)).attr('stroke', C.AXIS).attr('stroke-dasharray', '5 4');
      fr.svg.append('text').attr('x', W - mr).attr('y', yBase + 28).attr('text-anchor', 'end').attr('font-size', 11).attr('fill', C.FG2).text((st.type === 'disp' ? 'Probabilidade esperada contra os adversários reais' : 'Probabilidade teórica contra uma dupla média') + ' →');
      fr.svg.append('text').attr('transform', `translate(10,${(top + yBase) / 2}) rotate(-90)`).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', C.FG2).text('% real de vitórias →');
      const r = d3.scaleSqrt().domain([0, d3.max(ps, o => o.n)]).range([3, st.type === 'bolhas' ? 22 : 13]);
      const LB = C.Labeler(fr, [ml, top, W - mr, yBase]);
      const sorted = [...ps].sort((a, b) => b.n - a.n);
      sorted.forEach(o => { const rr = Math.max(4, r(o.n)); fr.svg.append('circle').attr('cx', x(o[xk])).attr('cy', y(o.real)).attr('r', rr).attr('fill', compCol[o.comp]).attr('fill-opacity', 0.7).attr('stroke', '#fff').attr('stroke-width', 1.5).on('mousemove', ev => fr.T.show(ev, tipL(o))).on('mouseleave', () => fr.T.hide()); LB.block(x(o[xk]) - 3, y(o.real) - 3, x(o[xk]) + 3, y(o.real) + 3); });
      if (st.labels) [...ps].sort((a, b) => Math.abs(b.real - b[xk]) * Math.sqrt(b.n) - Math.abs(a.real - a[xk]) * Math.sqrt(a.n)).forEach(o => { const rr = Math.max(4, r(o.n)); LB.add({ text: o.k, x: x(o[xk]), y: y(o.real), alts: [[rr + 3, 4, 'start'], [-rr - 3, 4, 'end'], [0, -rr - 3, 'middle'], [0, rr + 11, 'middle']] }); });
      yy = yBase + 36;
      yy = C.legend(fr, Object.entries(compCol).map(([l, c]) => ({ l, c, shape: 'dot' })), yy);
      yy = C.noteText(fr, yy, `Acima da diagonal: a dupla ganha mais do que o nível individual dos dois previa. Tamanho do círculo = número de partidas. Rótulos por ordem de desvio mais significativo, sem sobreposição.`);
    } else {
      const list = [...ps].sort((a, b) => (st.type === 'dif' ? b.dif - a.dif : b.real - a.real)).slice(0, 40);
      const lw = d3.max(list, o => C.tw(o.k, 10)) + 10, bh = st.type === 'dif' ? 18 : 28, top = fr.top + 4, plotH = list.length * bh;
      const dom = st.type === 'dif' ? [Math.min(-0.05, d3.min(list, o => o.dif)), Math.max(0.05, d3.max(list, o => o.dif))] : [0, 1];
      const x = d3.scaleLinear().domain(dom).nice().range([lw, W - 60]); const yb = d3.scaleBand().domain(list.map(o => o.k)).range([top, top + plotH]).padding(0.18);
      C.gridX(fr, x, top, top + plotH, st.type === 'dif' ? { fmt: 'pct' } : { fmt: 'pct' });
      const LB = C.Labeler(fr, [lw, top - 2, W, top + plotH + 2]);
      list.forEach(o => {
        fr.svg.append('text').attr('x', lw - 6).attr('y', yb(o.k) + yb.bandwidth() / 2 + 4).attr('text-anchor', 'end').attr('font-size', 10).attr('fill', C.FG).text(o.k);
        if (st.type === 'dif') {
          const v = o.dif; fr.svg.append('rect').attr('x', Math.min(x(0), x(v))).attr('y', yb(o.k)).attr('width', Math.max(1, Math.abs(x(v) - x(0)))).attr('height', yb.bandwidth()).attr('rx', 2).attr('fill', v >= 0 ? C.PAL[0] : C.PAL[7]);
          if (st.labels) LB.add({ text: (v >= 0 ? '+' : '') + M.fDec(v * 100), x: x(v), y: yb(o.k) + yb.bandwidth() / 2 + 4, alts: v >= 0 ? [[4, 0, 'start']] : [[-4, 0, 'end']] });
        } else {
          const hh = yb.bandwidth() / 2 - 1;
          fr.svg.append('rect').attr('x', x(0)).attr('y', yb(o.k)).attr('width', x(o.real) - x(0)).attr('height', hh).attr('rx', 2).attr('fill', C.PAL[0]);
          fr.svg.append('rect').attr('x', x(0)).attr('y', yb(o.k) + hh + 2).attr('width', x(o.esp) - x(0)).attr('height', hh).attr('rx', 2).attr('fill', C.PAL[1]);
          if (st.labels) { LB.add({ text: M.fPct(o.real), x: x(o.real), y: yb(o.k) + hh - 1, alts: [[4, 0, 'start']] }); LB.add({ text: M.fPct(o.esp), x: x(o.esp), y: yb(o.k) + 2 * hh + 1, alts: [[4, 0, 'start']] }); }
        }
        fr.svg.append('rect').attr('x', 0).attr('y', yb(o.k)).attr('width', W).attr('height', yb.bandwidth()).attr('fill', 'transparent').on('mousemove', ev => fr.T.show(ev, tipL(o))).on('mouseleave', () => fr.T.hide());
      });
      fr.svg.append('line').attr('x1', x(0)).attr('x2', x(0)).attr('y1', top).attr('y2', top + plotH).attr('stroke', C.AXIS);
      yy = top + plotH + 18;
      if (st.type === 'barras') yy = C.legend(fr, [{ l: '% real', c: C.PAL[0] }, { l: '% esperada', c: C.PAL[1] }], yy);
      else yy = C.legend(fr, [{ l: 'Ganha mais do que o esperado', c: C.PAL[0] }, { l: 'Ganha menos do que o esperado', c: C.PAL[7] }], yy);
      if (ps.length > 40) yy = C.noteText(fr, yy, `A mostrar 40 de ${ps.length} duplas. A tabela abaixo tem todas.`);
    }
    C.finish(fr, yy + 4);
    return { svg: fr.svg.node(), table };
  }

  // ---- Classificação por torneio ----
  function rankPanel(host) {
    const el = h('article', { class: 'panel wide' });
    let aoa = [];
    const box = h('div', {});
    el.append(h('div', { class: 'ph' }, h('h3', { class: 'ttl' }, 'Classificação final em cada torneio'), h('div', { class: 'acts' }, h('button', { class: 'btn sm', type: 'button', onclick: () => C.exportXLSX(aoa, 'Classificacao_final_por_torneio', 'Classificação', metaSheet('Classificação final em cada torneio')) }, 'Excel'))), box);
    host.append(el);
    function update() {
      if (!el.offsetParent) { P.dirty = true; return; }
      P.dirty = false;
      const G = M.get();
      const tours = [...new Set(G.ss.map(r => r.torneio))].sort();
      if (!tours.length) { box.replaceChildren(h('p', { class: 'note' }, 'Sem torneios para os filtros escolhidos.')); aoa = [['Sem dados']]; return; }
      const by = d3.group(G.ss, r => r.jogador);
      const rows = [...by].map(([j, v]) => { const done = v.filter(r => r.concluido); const r = { j: M.nice(j), tor: v.length, g: done.filter(r => +r.classificacao === 1).length, p: done.filter(r => +r.classificacao <= 3).length, med: done.length ? d3.mean(done, r => +r.classificacao) : null }; tours.forEach(t => { const o = v.find(x => x.torneio === t); r['t' + t] = o ? +o.classificacao : null; r['n' + t] = o ? +o.n_classificados : null; r['c' + t] = o ? o.concluido : null; r['l' + t] = o ? +o.pontos_liga : null; }); return r; });
      const em = t => G.ss.some(r => r.torneio === t && !r.concluido);
      const cols = [{ l: 'Jogador', k: 'j' }, ...tours.map(t => ({ l: M.tName[t] + (em(t) ? ' *' : ''), k: 't' + t, num: true, fmt: v => (v ? v + '.º' : ''), heat: t })), { l: 'Torneios', k: 'tor', num: true }, { l: 'Ganhos', k: 'g', num: true, flag: true }, { l: 'Pódios', k: 'p', num: true, flag: true }, { l: 'Class. média', k: 'med', num: true, fmt: v => (v == null ? '' : M.fDec(v)), flag: true, low: true }];
      const t = sortableTable(cols, rows, { sort: 'g', dir: -1 });
      // cor por lugar
      const lum = c => { const x = d3.rgb(c); return (0.299 * x.r + 0.587 * x.g + 0.114 * x.b) / 255; };
      const paint = () => $$('tbody tr', t).forEach(tr => { const name = tr.cells[0].textContent; const r = rows.find(x => x.j === name); tours.forEach((tt, i) => { const td = tr.cells[i + 1]; const rk = r['t' + tt], n = r['n' + tt]; td.style.background = ''; td.style.color = ''; if (!rk) return; const f = n > 1 ? (n - rk) / (n - 1) : 0.5; const c = C.SEQ[Math.min(C.SEQ.length - 1, Math.floor(f * C.SEQ.length))]; td.style.background = c; td.style.color = lum(c) < 0.55 ? '#fff' : C.FG; td.style.fontWeight = rk === 1 && r['c' + tt] ? '700' : ''; td.title = `${name} · ${M.tName[tt]}: ${rk}.º de ${n}, ${M.fDec(r['l' + tt])} pontos de liga`; }); });
      paint(); $$('th', t).forEach(th => th.addEventListener('click', () => setTimeout(paint)));
      box.replaceChildren(h('div', { class: 'tw tall' }, t), h('p', { class: 'note' }, 'Cor do lugar: mais escuro é melhor (1.º lugar a negrito). * torneio em curso: não conta para ganhos, pódios e média. Empates em 1.º contam como torneio ganho para ambos.'), legendFlags());
      aoa = [cols.map(c => c.l), ...rows.map(r => cols.map(c => r[c.k] ?? null))];
    }
    const P = { el, update, dirty: true };
    panels.push(P);
  }

  // ---- Simulador ----
  function simPanel(host) {
    const el = h('article', { class: 'panel wide' });
    const st = { a1: 'JOÃO MORAIS', a2: 'ARTUR RIBEIRO', b1: 'RODRIGO MARTINS', b2: 'TIAGO MARTINS' };
    const mk = k => { const s = h('select', { 'aria-label': k }); M.jogadores.forEach(j => s.append(opt(j, M.nice(j) + (M.lat[j] === 'Canhoto' ? ' (canhoto)' : ''), st[k] === j))); s.addEventListener('change', () => { st[k] = s.value; update(); }); return s; };
    const res = h('div', { class: 'simres' });
    el.append(h('h3', { class: 'ttl' }, 'Simulador de confronto'), h('p', { class: 'sub' }, 'A probabilidade teórica vem do nível individual de cada jogador, estimado com as partidas filtradas (modelo de Bradley-Terry). Mudar os filtros muda as estimativas.'),
      h('div', { class: 'sim' }, h('fieldset', {}, h('legend', {}, 'Dupla A'), mk('a1'), mk('a2')), h('fieldset', {}, h('legend', {}, 'Dupla B'), mk('b1'), mk('b2'))), res);
    host.append(el);
    function update() {
      if (!el.offsetParent) { P.dirty = true; return; }
      P.dirty = false;
      const ids = [st.a1, st.a2, st.b1, st.b2];
      if (new Set(ids).size < 4) { res.replaceChildren(h('p', { class: 'note' }, 'Escolhe quatro jogadores diferentes.')); return; }
      const G = M.get(), s = M.fitBT(G.matches);
      const pa = M.prob(s, st.a1, st.a2, st.b1, st.b2);
      const nA = M.pairName(st.a1, st.a2), nB = M.pairName(st.b1, st.b2);
      const bar = h('div', { class: 'bar', role: 'img', 'aria-label': `${nA} ${M.fPct(pa)}, ${nB} ${M.fPct(1 - pa)}` });
      const A = h('div', { style: `flex:${Math.max(pa, 0.1)};background:${C.PAL[0]}` }, `${nA} ${M.fPct(pa)}`), B = h('div', { style: `flex:${Math.max(1 - pa, 0.1)};background:${C.PAL[1]};justify-content:flex-end` }, `${M.fPct(1 - pa)} ${nB}`);
      bar.append(A, B);
      const ps = new Map(M.pairs({ ignoreFilters: true }).map(o => [o.k, o]));
      const L = [];
      const unk = ids.filter(k => !s.has(k)); if (unk.length) L.push(`Sem partidas no período filtrado para ${unk.map(M.nice).join(', ')}: conta como nível médio.`);
      [[nA, ps.get(nA)], [nB, ps.get(nB)]].forEach(([n, o]) => L.push(o ? `${n}: ${o.w} vitórias em ${o.n} partidas juntos (${M.fPct(o.real)} real, ${M.fPct(o.esp)} esperado).` : `${n}: nunca jogaram juntos no período filtrado.`));
      const h2h = G.matches.filter(m => { const a = M.pairName(m.a1, m.a2), b = M.pairName(m.b1, m.b2); return (a === nA && b === nB) || (a === nB && b === nA); });
      if (h2h.length) { const wA = h2h.filter(m => (M.pairName(m.a1, m.a2) === nA) === (+m.vence_a === 1)).length; L.push(`Confronto direto no período: ${nA} ${wA}, ${nB} ${h2h.length - wA}.`); } else L.push('Estas duas duplas nunca se defrontaram no período filtrado.');
      const force = ids.map(k => `${M.nice(k)}: ${s.has(k) ? (s.get(k) >= 0 ? '+' : '') + M.fDec2(s.get(k)) : 'sem dados'}`).join(' · ');
      L.push(`Força individual estimada (0 = média do grupo): ${force}.`);
      res.replaceChildren(bar, ...L.map(t => h('p', { class: 'note' }, t)));
    }
    const P = { el, update, dirty: true };
    panels.push(P);
  }

  // ---- KPIs e leituras ----
  function overviewTop() {
    const G = M.get();
    const k = (id, v) => { const e = $('#' + id); if (e) e.textContent = v; };
    k('k-tor', M.fInt(new Set(G.parts.map(r => r.torneio)).size));
    k('k-ron', M.fInt(new Set(G.parts.map(r => r.data)).size));
    k('k-par', M.fInt(new Set(G.parts.map(r => r.id)).size));
    k('k-jog', M.fInt(new Set(G.parts.map(r => r.jogador)).size));
    const seen = new Map(); G.parts.forEach(r => seen.set(r.id, r.gf + r.gc)); k('k-gam', M.fInt(d3.sum([...seen.values()])));
    const ul = $('#insights'); if (!ul) return;
    const items = [];
    const minN = Math.max(10, M.F.minp);
    const pl = d3.rollups(G.parts, v => ({ n: v.length, p: d3.sum(v, r => r.w) / v.length }), r => r.jogador).filter(([, o]) => o.n >= minN).sort((a, b) => b[1].p - a[1].p);
    if (pl.length) items.push(`${M.nice(pl[0][0])} tem a melhor percentagem de vitórias: ${M.fPct(pl[0][1].p)} em ${pl[0][1].n} partidas.${pl.length > 1 ? ` Segue-se ${M.nice(pl[1][0])} com ${M.fPct(pl[1][1].p)}.` : ''}`);
    const tg = d3.rollups(G.ss.filter(r => r.concluido && +r.classificacao === 1), v => v.length, r => r.jogador).sort((a, b) => b[1] - a[1]);
    if (tg.length) items.push(`Mais torneios ganhos: ${M.nice(tg[0][0])} (${tg[0][1]}).${tg.length > 1 ? ` Depois ${tg.slice(1, 3).map(([j, n]) => `${M.nice(j)} (${n})`).join(' e ')}.` : ''}`);
    const ps = M.pairs().filter(o => o.n >= 8).sort((a, b) => b.dif - a.dif);
    if (ps.length > 1) { const a = ps[0], z = ps[ps.length - 1]; items.push(`Dupla que mais supera o esperado (8+ partidas): ${a.k}, ${M.fPct(a.real)} real contra ${M.fPct(a.esp)} previsto. A que mais fica aquém: ${z.k}, ${M.fPct(z.real)} contra ${M.fPct(z.esp)}.`); }
    const lat = d3.rollups(G.parts, v => ({ n: v.length, p: d3.sum(v, r => r.w) / v.length }), r => r.lat);
    if (lat.length === 2) { const o = Object.fromEntries(lat); items.push(`Canhotos ganham ${M.fPct(o.Canhoto.p)} das partidas (${o.Canhoto.n} participações), destros ${M.fPct(o.Destro.p)}.`); }
    const cp = d3.rollups(G.parts, v => ({ n: v.length / 2, p: d3.sum(v, r => r.w) / v.length }), r => r.comp);
    if (cp.length > 1) items.push(`Por composição da dupla: ${M.COMPS.filter(c => cp.find(x => x[0] === c)).map(c => { const o = cp.find(x => x[0] === c)[1]; return `${c.toLowerCase()} ${M.fPct(o.p)} (${M.fInt(o.n)} jogos de dupla)`; }).join(', ')}.`);
    const close = new Map(); G.parts.forEach(r => close.set(r.id, Math.abs(r.gf - r.gc)));
    const cv = [...close.values()]; if (cv.length) items.push(`${M.fPct(cv.filter(v => v <= 1).length / cv.length)} das partidas decidiram-se por 1 jogo ou menos (ou no ponto de ouro).`);
    ul.replaceChildren(...items.map(t => h('li', {}, t)));
  }

  // ================= Separadores =================
  const TABS = [
    { id: 'geral', l: 'Visão geral' }, { id: 'jogadores', l: 'Jogadores' }, { id: 'duplas', l: 'Duplas' }, { id: 'torneios', l: 'Torneios' },
    { id: 'ranking', l: 'Ranking' }, { id: 'resultados', l: 'Resultados' }, { id: 'explorar', l: 'Explorador' }, { id: 'partidas', l: 'Partidas' }, { id: 'simulador', l: 'Simulador' }, { id: 'notas', l: 'Notas' }
  ];
  function buildTabs() {
    const nav = $('#tabs');
    TABS.forEach(t => nav.append(h('button', { type: 'button', role: 'tab', 'data-tab': t.id, 'aria-selected': 'false', onclick: () => show(t.id) }, t.l)));
    const g = $('#tab-geral .grid'); [
      { type: 'linhas', m1: 'pct_vit', x: 'torneio', s: 'jogador', tops: '5', wide: true },
      { type: 'col_emp', m1: 'podios', x: 'jogador', s: 'ano', sort: 'desc' },
      { type: 'rosca', m1: 'rondas_g', x: 'jogador' },
      { type: 'combo2', m1: 'partidas', m2: 'pct_vit', x: 'comp' },
      { type: 'col_agr', m1: 'pct_vit', x: 'estacao', s: 'lat' }
    ].forEach(c => makePanel(g, c));
    const j = $('#tab-jogadores .grid'); [
      { type: 'lollipop', m1: 'elo', x: 'jogador' },
      { type: 'radar', m1: 'pct_vit', x: 'jogador', tops: '4' },
      { type: 'heatmap', m1: 'pos_media', x: 'torneio', s: 'jogador', wide: true },
      { type: 'ranking', m1: 'liga', x: 'torneio', s: 'jogador', tops: '6', wide: true },
      { type: 'linhas', m1: 'elo', x: 'mes', s: 'jogador', tops: '5', wide: true },
      { type: 'bolhas', m1: 'pct_games', m2: 'pct_vit', m3: 'partidas', x: 'jogador' },
      { type: 'bar_100', m1: 'partidas', x: 'jogador', s: 'resultado' },
      { type: 'tabela_resumo', m1: 'pct_vit', m2: 'saldo_pp', m3: 'liga_pr', x: 'jogador', wide: true }
    ].forEach(c => makePanel(j, c));
    const d = $('#tab-duplas .grid'); pairsPanel(d); [
      { type: 'heatmap', m1: 'pct_vit', x: 'parceiro', s: 'jogador', wide: true },
      { type: 'col_agr', m1: 'pct_vit', x: 'formato', s: 'comp' },
      { type: 'pizza_multi', m1: 'vitorias', x: 'comp', s: 'ano' }
    ].forEach(c => makePanel(d, c));
    const t = $('#tab-torneios .grid'); rankPanel(t); [
      { type: 'bar_emp', m1: 'tor_g', x: 'jogador', s: 'ano', sort: 'desc' },
      { type: 'area_emp', m1: 'games_g', x: 'torneio', s: 'lat' },
      { type: 'col', m1: 'partidas', x: 'formato' },
      { type: 'tabela_resumo', m1: 'podios', x: 'jogador', s: 'ano' }
    ].forEach(c => makePanel(t, c));
    const e = $('#tab-explorar .grid');
    [{ type: 'col_agr', m1: 'pct_vit', x: 'estacao', s: 'lat' }, { type: 'dispersao', m1: 'pct_rondas', m2: 'pct_vit', x: 'jogador' }].forEach(c => makePanel(e, c, { removable: true }));
    $('#add-panel').addEventListener('click', () => { const P = makePanel(e, { type: 'col', m1: 'pct_vit', x: 'jogador' }, { removable: true }); $('.ctrls', P.el).classList.add('open'); P.update(); P.el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    makePanel($('#tab-partidas .grid'), { type: 'tabela_detalhe', wide: true });
    simPanel($('#tab-simulador .grid'));
    panels.push(window.ISEFRES.mount($('#tab-resultados')));
  }
  let current = 'geral';
  function show(id) {
    current = id;
    $$('#tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.tab === id));
    $$('main > section.tab').forEach(s => (s.hidden = s.id !== 'tab-' + id));
    document.body.classList.toggle('nofilters', id === 'resultados' || id === 'ranking' || id === 'notas');
    if (id === 'ranking' && window.ISEFRANK) window.ISEFRANK.render();
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    renderVisible();
  }
  function renderVisible() {
    overviewTop();
    panels.forEach(p => { if (p.el.offsetParent) p.update(); else p.dirty = true; });
  }
  let rw, lastW = 0;
  window.addEventListener('resize', () => { clearTimeout(rw); rw = setTimeout(() => { const w = $('main').clientWidth; if (Math.abs(w - lastW) > 20) { lastW = w; renderVisible(); } }, 200); });
  window.ISEFAPP = { show, renderVisible, panels, makePanel };

  document.addEventListener('DOMContentLoaded', () => {
    buildFilters(); syncFilters(); buildTabs();
    lastW = $('main').clientWidth;
    const start = (location.hash || '#geral').slice(1);
    show(TABS.some(t => t.id === start) ? start : 'geral');
    $('#gerado').textContent = window.ISEF_DATA_GERADO || '';
    const ds = M.matches.map(m => m.data).filter(Boolean).sort(), ml = d => { const [y, m] = d.split('-'); return `${M.MESES_LONGOS[+m - 1]} de ${y}`; };
    const nr = new Set(M.matches.map(m => m.torneio + '#' + m.ronda)).size, np = new Set(M.matches.map(m => m.id)).size;
    if (ds.length) {
      $('#h-resumo').textContent = `${M.torneios.length} torneios, ${nr} rondas e ${np.toLocaleString('pt-PT')} partidas entre ${ml(ds[0])} e ${ml(ds[ds.length - 1])}. Última ronda: ${ds[ds.length - 1].split('-').reverse().join('/')}.`;
      $('#f-periodo').textContent = `Dados atualizados a ${(window.ISEF_DATA_GERADO || '').split('-').reverse().join('/')}`;
    }
  });
})();
