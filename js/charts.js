/* Motor de gráficos: todos os tipos desenham um SVG completo (título, subtítulo, gráfico e legenda) para poder ser exportado como imagem */
(function () {
  const C = (window.ISEFC = {});
  const M = window.ISEFM;
  C.PAL = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
  C.SEQ = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];
  C.DIV_NEG = '#ec4647'; C.DIV_POS = '#257de0'; C.DIV_MID = '#efefef';
  C.FG = '#191919'; C.FG2 = '#666666'; C.GRID = '#e6e6e6'; C.AXIS = '#b3b3b3'; C.BG = '#ffffff'; C.OK = '#008a17'; C.WARN = '#c98a00'; C.BAD = '#d63c3d';
  const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  C.FONT = FONT;

  const cv = document.createElement('canvas').getContext('2d');
  C.tw = (t, px = 11, w = 400) => { cv.font = `${w} ${px}px ${FONT}`; return cv.measureText(String(t)).width; };

  C.TYPES = [
    { id: 'linha', l: 'Linha simples', g: 'Linhas', multi: false },
    { id: 'linhas', l: 'Linhas múltiplas', g: 'Linhas', multi: true },
    { id: 'col', l: 'Colunas simples', g: 'Colunas', multi: false },
    { id: 'col_agr', l: 'Colunas agrupadas', g: 'Colunas', multi: true },
    { id: 'col_emp', l: 'Colunas empilhadas', g: 'Colunas', multi: true, add: true },
    { id: 'col_100', l: 'Colunas 100%', g: 'Colunas', multi: true, add: true },
    { id: 'bar', l: 'Barras simples', g: 'Barras', multi: false },
    { id: 'bar_agr', l: 'Barras agrupadas', g: 'Barras', multi: true },
    { id: 'bar_emp', l: 'Barras empilhadas', g: 'Barras', multi: true, add: true },
    { id: 'bar_100', l: 'Barras 100%', g: 'Barras', multi: true, add: true },
    { id: 'lollipop', l: 'Pirulito (ranking)', g: 'Barras', multi: false },
    { id: 'combo1', l: 'Colunas + linha (1 eixo)', g: 'Combinados', m2: true },
    { id: 'combo2', l: 'Colunas + linha (2 eixos)', g: 'Combinados', m2: true },
    { id: 'area', l: 'Área simples', g: 'Áreas', multi: false },
    { id: 'area_emp', l: 'Áreas empilhadas', g: 'Áreas', multi: true, add: true },
    { id: 'area_100', l: 'Áreas 100%', g: 'Áreas', multi: true, add: true },
    { id: 'pizza', l: 'Pizza', g: 'Circulares', add: true },
    { id: 'rosca', l: 'Rosca', g: 'Circulares', add: true },
    { id: 'pizza_multi', l: 'Pizzas por série (2 dimensões)', g: 'Circulares', add: true, multi: true, needS: true },
    { id: 'rosca_multi', l: 'Roscas por série (2 dimensões)', g: 'Circulares', add: true, multi: true, needS: true },
    { id: 'heatmap', l: 'Mapa de calor', g: 'Matrizes', multi: true },
    { id: 'dispersao', l: 'Dispersão (2 métricas)', g: 'Relações', m2: true },
    { id: 'bolhas', l: 'Bolhas (3 métricas)', g: 'Relações', m2: true, m3: true },
    { id: 'ranking', l: 'Evolução do ranking', g: 'Relações', multi: true, needS: true },
    { id: 'radar', l: 'Radar (perfil multi-métrica)', g: 'Relações', radar: true },
    { id: 'tabela_resumo', l: 'Tabela de resumo com cores', g: 'Tabelas', table: true, multi: true },
    { id: 'tabela_detalhe', l: 'Tabela de detalhe (partidas)', g: 'Tabelas', table: true, detail: true }
  ];
  C.T = Object.fromEntries(C.TYPES.map(t => [t.id, t]));

  // ---------- utilidades SVG ----------
  function wrapText(t, px, maxW, weight) {
    const words = String(t).split(' '); const lines = []; let cur = '';
    words.forEach(w => { const tst = cur ? cur + ' ' + w : w; if (C.tw(tst, px, weight) > maxW && cur) { lines.push(cur); cur = w; } else cur = tst; });
    if (cur) lines.push(cur);
    return lines;
  }
  function frame(el, W, title, subtitle) {
    el.replaceChildren();
    const wrap = document.createElement('div'); wrap.className = 'cw';
    el.appendChild(wrap);
    const svg = d3.select(wrap).append('svg').attr('xmlns', 'http://www.w3.org/2000/svg').attr('width', W).attr('font-family', FONT).attr('role', 'img').attr('aria-label', title);
    svg.append('rect').attr('class', 'bg').attr('width', W).attr('height', 10).attr('fill', C.BG);
    const tl = wrapText(title, 15, W - 8, 600), sl = wrapText(subtitle, 11, W - 8, 400);
    let y = 18;
    tl.forEach(t => { svg.append('text').attr('x', 2).attr('y', y).attr('font-size', 15).attr('font-weight', 400).attr('fill', C.FG).text(t); y += 19; });
    sl.forEach(t => { svg.append('text').attr('x', 2).attr('y', y - 2).attr('font-size', 11).attr('fill', C.FG2).text(t); y += 14; });
    const tip = document.createElement('div'); tip.className = 'tip'; wrap.appendChild(tip);
    const T = {
      show(ev, lines) {
        tip.replaceChildren(...lines.map((l, i) => { const d = document.createElement('div'); if (Array.isArray(l)) { const s = document.createElement('span'); s.className = 'sw'; s.style.background = l[0]; d.append(s, document.createTextNode(l[1])); } else d.textContent = l; if (i === 0) d.style.fontWeight = '600'; return d; }));
        tip.style.display = 'block';
        const b = wrap.getBoundingClientRect(); let x = ev.clientX - b.left + 14; if (x + tip.offsetWidth > b.width) x = ev.clientX - b.left - tip.offsetWidth - 14;
        tip.style.left = Math.max(0, x) + 'px'; tip.style.top = ev.clientY - b.top + 14 + 'px';
      },
      hide() { tip.style.display = 'none'; }
    };
    return { svg, top: y + 4, W, T, wrap };
  }
  function finish(fr, bottom) { const H = Math.ceil(bottom + 6); fr.svg.attr('height', H).attr('viewBox', `0 0 ${fr.W} ${H}`); fr.svg.select('rect.bg').attr('height', H); return H; }
  function legend(fr, items, y, opts = {}) {
    if (!items.length) return y;
    const g = fr.svg.append('g').attr('class', 'legend');
    let x = 2, yy = y + 10; const lh = 18;
    items.forEach((it, i) => {
      const w = 16 + C.tw(it.l, 11) + 14;
      if (x + w > fr.W && x > 2) { x = 2; yy += lh; }
      const gi = g.append('g').attr('transform', `translate(${x},${yy})`).attr('data-i', i).style('cursor', 'pointer');
      if (it.shape === 'line') gi.append('line').attr('x1', 0).attr('x2', 12).attr('y1', -4).attr('y2', -4).attr('stroke', it.c).attr('stroke-width', 2.5);
      else if (it.shape === 'dot') gi.append('circle').attr('cx', 6).attr('cy', -4).attr('r', 5).attr('fill', it.c);
      else gi.append('rect').attr('x', 0).attr('y', -10).attr('width', 12).attr('height', 12).attr('rx', 2).attr('fill', it.c);
      gi.append('text').attr('x', 16).attr('y', 0).attr('font-size', 11).attr('fill', C.FG).text(it.l);
      if (opts.hl) gi.on('mouseenter', () => opts.hl(i)).on('mouseleave', () => opts.hl(null));
      x += w;
    });
    return yy + 8;
  }
  function noteText(fr, y, t) { const ls = wrapText(t, 11, fr.W - 8, 400); ls.forEach((l, i) => fr.svg.append('text').attr('x', 2).attr('y', y + 12 + i * 14).attr('font-size', 11).attr('fill', C.FG2).text(l)); return y + 6 + ls.length * 14; }
  C.message = function (el, W, title, subtitle, msg) { const fr = frame(el, W, title, subtitle); const y = noteText(fr, fr.top + 10, msg); finish(fr, y + 10); return { svg: fr.svg.node(), table: [[msg]] }; };

  // ---------- rótulos sem sobreposição ----------
  function Labeler(fr, bounds) {
    const placed = [];
    const H = 12;
    const ov = (a, b) => !(a.x2 < b.x1 || a.x1 > b.x2 || a.y2 < b.y1 || a.y1 > b.y2);
    return {
      block(x1, y1, x2, y2) { placed.push({ x1, y1, x2, y2 }); },
      add(c) { // c: {text, x, y, alts:[[dx,dy,anchor]], fill, weight}
        const w = C.tw(c.text, 10, c.weight || 400) + 2;
        for (const [dx, dy, an] of c.alts) {
          const x = c.x + dx, y = c.y + dy;
          const x1 = an === 'start' ? x : an === 'end' ? x - w : x - w / 2;
          const bx = { x1: x1 - 1, x2: x1 + w + 1, y1: y - H + 2, y2: y + 2 };
          if (bounds && (bx.x1 < bounds[0] || bx.x2 > bounds[2] || bx.y1 < bounds[1] || bx.y2 > bounds[3])) continue;
          if (placed.some(p => ov(p, bx))) continue;
          placed.push(bx);
          fr.svg.append('text').attr('class', 'dl').attr('x', x).attr('y', y).attr('text-anchor', an).attr('font-size', 10).attr('font-weight', 400).attr('fill', c.fill || C.FG).attr('pointer-events', 'none').text(c.text);
          return true;
        }
        return false;
      }
    };
  }

  // ---------- eixos ----------
  function gridY(fr, y, x0, x1, m, axisRight) {
    const ticks = y.ticks(5);
    const g = fr.svg.append('g');
    ticks.forEach(t => {
      if (!axisRight) g.append('line').attr('x1', x0).attr('x2', x1).attr('y1', y(t)).attr('y2', y(t)).attr('stroke', C.GRID);
      g.append('text').attr('x', axisRight ? x1 + 6 : x0 - 6).attr('y', y(t) + 4).attr('text-anchor', axisRight ? 'start' : 'end').attr('font-size', 10).attr('fill', C.FG2).text(M.tick(m)(t));
    });
  }
  function gridX(fr, x, y0, y1, m) {
    const ticks = x.ticks(Math.max(2, Math.min(6, Math.floor((x.range()[1] - x.range()[0]) / 70))));
    ticks.forEach(t => {
      fr.svg.append('line').attr('x1', x(t)).attr('x2', x(t)).attr('y1', y0).attr('y2', y1).attr('stroke', C.GRID);
      fr.svg.append('text').attr('x', x(t)).attr('y', y1 + 13).attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', C.FG2).text(M.tick(m)(t));
    });
  }
  function yWidth(y, m) { return d3.max(y.ticks(5), t => C.tw(M.tick(m)(t), 10)) + 10; }
  function catAxisBottom(fr, xs, band, yBase, plotW) {
    const maxL = d3.max(xs, x => C.tw(x.l, 10)) || 0;
    const per = plotW / Math.max(1, xs.length);
    const rot = maxL + 6 > per;
    const every = rot ? Math.max(1, Math.ceil(12 / per)) : 1;
    xs.forEach((d, i) => {
      if (i % every) return;
      const cx = band(d.k) + (band.bandwidth ? band.bandwidth() / 2 : 0);
      const t = fr.svg.append('text').attr('font-size', 10).attr('fill', C.FG2).text(d.l);
      if (rot) t.attr('transform', `translate(${cx + 3},${yBase + 8}) rotate(-45)`).attr('text-anchor', 'end');
      else t.attr('x', cx).attr('y', yBase + 14).attr('text-anchor', 'middle');
    });
    return rot ? Math.min(120, maxL * 0.72 + 14) : 20;
  }
  function domainOf(vals, m, opts = {}) {
    let lo = Math.min(0, d3.min(vals) ?? 0), hi = Math.max(0, d3.max(vals) ?? 1);
    if (m.dom && !opts.free) { lo = Math.min(lo, m.dom[0]); hi = Math.max(hi, m.dom[1]); }
    if (m.fmt === 'int0') { lo = (d3.min(vals) ?? 1400) - 25; hi = (d3.max(vals) ?? 1600) + 25; }
    if (lo === hi) hi = lo + 1;
    return [lo, hi];
  }

  // ---------- séries ----------
  function seriesOf(pv, type, opts) {
    const t = C.T[type];
    if (!t.multi || !pv.ds) return { ss: [{ k: '__t', l: pv.m.l }], useTotal: true, note: '' };
    let ss = pv.ssAll, note = '';
    const cap = +opts.tops || 8;
    if (ss.length > cap && !['heatmap', 'tabela_resumo'].includes(type)) { note = `A mostrar as ${cap} séries com mais registos, de ${ss.length}. Usa o filtro de jogadores, o mapa de calor ou a tabela para ver todas.`; ss = ss.slice(0, cap); }
    if (pv.sortNatS && (pv.ds.ord || pv.ds.order)) ss = [...ss].sort((a, b) => pv.sortNatS(a.k, b.k));
    return { ss, useTotal: false, note };
  }
  const val = (pv, useTotal) => (x, s, i = 0) => (useTotal ? pv.total(x, i) : pv.get(x, s, i));

  /* ================= Cartesianos (colunas, linhas, áreas, combinados, ranking) ================= */
  function vertical(el, pv, type, o) {
    const fr = frame(el, o.W, o.title, o.subtitle);
    const t = C.T[type];
    const { ss, useTotal, note } = seriesOf(pv, type, o);
    const V = val(pv, useTotal);
    const xs = pv.xs; const m = pv.m;
    const stacked = /_emp|_100/.test(type), pct100 = /_100/.test(type);
    if (t.add && !m.add) return C.message(el, o.W, o.title, o.subtitle, `"${m.l}" não é uma métrica que se some, por isso não serve para gráficos empilhados. Escolhe uma contagem (ex.: partidas ganhas) ou outro tipo de gráfico.`);
    const isCombo = type.startsWith('combo'), dual = type === 'combo2';
    const m2 = isCombo ? pv.mets[1] : null;
    const isRank = type === 'ranking';
    // valores
    const data = xs.map(x => {
      const row = { x, vals: ss.map(s => V(x.k, s.k)) };
      if (pct100) { const tot = d3.sum(row.vals.map(v => Math.max(0, v || 0))); row.vals = row.vals.map(v => (tot ? (v || 0) / tot : null)); }
      if (isCombo) row.v2 = pv.total(x.k, 1);
      return row;
    });
    if (isRank) { // posição por categoria
      data.forEach(r => { const order = r.vals.map((v, i) => [v, i]).filter(a => a[0] != null).sort((a, b) => (m.low ? a[0] - b[0] : b[0] - a[0])); r.raw = r.vals.slice(); r.vals = r.vals.map(() => null); order.forEach(([v, i], p) => (r.vals[i] = p + 1)); });
    }
    let all = [];
    data.forEach(r => { if (stacked) { let p = 0, n = 0; r.vals.forEach(v => { if (v > 0) p += v; else if (v < 0) n += v; }); all.push(p, n); } else r.vals.forEach(v => v != null && all.push(v)); if (isCombo && !dual && r.v2 != null) all.push(r.v2); });
    if (!all.length) return C.message(el, o.W, o.title, o.subtitle, 'Sem valores para mostrar com estas escolhas.');
    const mY = pct100 ? { ...m, fmt: 'pct', dom: [0, 1] } : m;
    let y, yR;
    const H = o.H || 340;
    const top = fr.top + 6;
    let dom = isRank ? [ss.length + 0.5, 0.5] : pct100 ? [0, 1] : domainOf(all, mY, { free: stacked });
    y = d3.scaleLinear().domain(dom);
    if (!isRank) y.nice();
    const ml = isRank ? 30 : yWidth(y, mY);
    let mr = 10;
    if (dual) { const v2 = data.map(r => r.v2).filter(v => v != null); yR = d3.scaleLinear().domain(domainOf(v2, m2)).nice(); mr = yWidth(yR, m2) + 4; }
    if (isRank) { mr = d3.max(ss, s => C.tw(s.l, 10)) + 14; }
    const x0 = ml, x1 = o.W - mr, plotW = x1 - x0;
    const isBar = type.startsWith('col') || isCombo;
    const band = d3.scaleBand().domain(xs.map(d => d.k)).range([x0, x1]).padding(isBar ? 0.22 : 0);
    const cx = k => band(k) + band.bandwidth() / 2;
    // eixo inferior primeiro para saber a altura
    const tmpBottom = top + H;
    const labH = (() => { const maxL = d3.max(xs, x => C.tw(x.l, 10)) || 0; const per = plotW / Math.max(1, xs.length); return maxL + 6 > per ? Math.min(120, maxL * 0.72 + 14) : 20; })();
    const yBase = tmpBottom - labH;
    y.range([yBase, top]); if (yR) yR.range([yBase, top]);
    if (isRank) { y.ticks = () => d3.range(1, ss.length + 1); }
    gridY(fr, y, x0, x1, isRank ? { fmt: 'int' } : mY);
    if (dual) gridY(fr, yR, x0, x1, m2, true);
    catAxisBottom(fr, xs, band, yBase, plotW);
    if (!isRank) fr.svg.append('line').attr('x1', x0).attr('x2', x1).attr('y1', y(0)).attr('y2', y(0)).attr('stroke', C.AXIS);
    const LB = Labeler(fr, [0, top - 4, o.W, yBase + 2]);
    const groups = ss.map((s, i) => fr.svg.append('g').attr('class', 'ser').attr('data-i', i));
    const col = i => C.PAL[i % 8];
    const fmtV = v => (pct100 ? M.fPct(v) : M.fmt(m, v));
    const tipFor = (r) => {
      const L = [r.x.l];
      ss.forEach((s, i) => { const v = r.vals[i]; if (v != null) L.push([col(i), `${ss.length > 1 || isCombo ? s.l + ': ' : ''}${isRank ? v + '.º (' + M.fmt(m, r.raw[i]) + ')' : fmtV(v)}${pct100 ? ' (' + M.fmt(m, V(r.x.k, s.k)) + ')' : ''}`]); });
      if (isCombo && r.v2 != null) L.push([C.PAL[1], `${m2.l}: ${M.fmt(m2, r.v2)}`]);
      return L;
    };
    const hover = [];
    if (isBar) {
      const grouped = type === 'col_agr' && ss.length > 1;
      const inner = d3.scaleBand().domain(ss.map(s => s.k)).range([0, band.bandwidth()]).padding(0.06);
      data.forEach(r => {
        let pos = 0, neg = 0;
        const nser = isCombo ? 1 : ss.length;
        for (let i = 0; i < nser; i++) {
          const v = r.vals[i]; if (v == null) continue;
          let bx, bw, ya, yb;
          if (stacked) { bx = band(r.x.k); bw = band.bandwidth(); if (v >= 0) { ya = y(pos + v); yb = y(pos); pos += v; } else { ya = y(neg); yb = y(neg + v); neg += v; } }
          else if (grouped) { bx = band(r.x.k) + inner(ss[i].k); bw = inner.bandwidth(); ya = y(Math.max(0, v)); yb = y(Math.min(0, v)); }
          else { bx = band(r.x.k); bw = band.bandwidth(); ya = y(Math.max(0, v)); yb = y(Math.min(0, v)); }
          const h = Math.max(1, yb - ya - (stacked ? 1.5 : 0));
          groups[i].append('rect').attr('x', bx).attr('y', ya).attr('width', bw).attr('height', h).attr('rx', Math.min(3, bw / 4)).attr('fill', col(i));
          if (o.labels && v !== 0) {
            const txt = fmtV(v);
            if (stacked) { if (h >= 13 && C.tw(txt, 10) + 4 <= bw) LB.add({ text: txt, x: bx + bw / 2, y: ya + h / 2 + 4, alts: [[0, 0, 'middle']], fill: '#fff' }); }
            else LB.add({ text: txt, x: bx + bw / 2, y: v >= 0 ? ya : yb, alts: v >= 0 ? [[0, -4, 'middle'], [0, 14, 'middle']] : [[0, 12, 'middle'], [0, -4, 'middle']], fill: C.FG });
          }
        }
        if (o.labels && stacked && !pct100 && ss.length > 1 && pos + neg !== 0) LB.add({ text: M.fmt(m, pos + neg), x: cx(r.x.k), y: y(pos), alts: [[0, -4, 'middle']], weight: 400 });
      });
      if (isCombo) {
        const yy = dual ? yR : y; const pts = data.filter(r => r.v2 != null);
        const g = fr.svg.append('g').attr('class', 'ser').attr('data-i', 1);
        g.append('path').attr('d', d3.line().x(r => cx(r.x.k)).y(r => yy(r.v2))(pts)).attr('fill', 'none').attr('stroke', C.PAL[1]).attr('stroke-width', 2.5);
        pts.forEach(r => g.append('circle').attr('cx', cx(r.x.k)).attr('cy', yy(r.v2)).attr('r', 4).attr('fill', C.PAL[1]).attr('stroke', '#fff').attr('stroke-width', 1.5));
        if (o.labels) pts.forEach(r => LB.add({ text: M.fmt(m2, r.v2), x: cx(r.x.k), y: yy(r.v2), alts: [[0, -8, 'middle'], [0, 16, 'middle'], [8, 4, 'start']], fill: C.FG }));
      }
    } else {
      const area = type.startsWith('area');
      const lineSeries = ss.map((s, i) => data.map(r => ({ r, v: r.vals[i] })));
      if (stacked) {
        const keys = ss.map((s, i) => i);
        const st = d3.stack().keys(keys).value((r, i) => Math.max(0, r.vals[i] || 0))(data);
        st.forEach((layer, i) => {
          groups[i].append('path').attr('d', d3.area().x(d => cx(d.data.x.k)).y0(d => y(d[0])).y1(d => y(d[1]))(layer)).attr('fill', col(i)).attr('fill-opacity', 0.85).attr('stroke', '#fff').attr('stroke-width', 1);
        });
        if (o.labels) st.forEach((layer, i) => layer.forEach((d, j) => { const h = y(d[0]) - y(d[1]); const v = d.data.vals[i]; const an = j === 0 ? 'start' : j === layer.length - 1 ? 'end' : 'middle'; const dx = an === 'start' ? 3 : an === 'end' ? -3 : 0; if (v && h >= 13) LB.add({ text: fmtV(v), x: cx(d.data.x.k), y: (y(d[0]) + y(d[1])) / 2 + 4, alts: [[dx, 0, an]], fill: '#fff' }); }));
      } else {
        lineSeries.forEach((pts, i) => {
          const p = pts.filter(d => d.v != null);
          if (area) groups[i].append('path').attr('d', d3.area().x(d => cx(d.r.x.k)).y0(y(Math.max(y.domain()[0], 0))).y1(d => y(d.v))(p)).attr('fill', col(i)).attr('fill-opacity', ss.length > 1 ? 0.12 : 0.22);
          groups[i].append('path').attr('d', d3.line().x(d => cx(d.r.x.k)).y(d => y(d.v))(p)).attr('fill', 'none').attr('stroke', col(i)).attr('stroke-width', isRank ? 3 : 2);
          const r = isRank ? 5 : xs.length > 40 ? 0 : 3.5;
          p.forEach(d => groups[i].append('circle').attr('cx', cx(d.r.x.k)).attr('cy', y(d.v)).attr('r', r).attr('fill', col(i)).attr('stroke', '#fff').attr('stroke-width', 1.5));
          if (isRank && p.length) { const last = p[p.length - 1]; fr.svg.append('text').attr('x', cx(last.r.x.k) + 8).attr('y', y(last.v) + 4).attr('font-size', 10).attr('fill', C.FG).text(ss[i].l); }
        });
        // pontos como obstáculos para os rótulos
        lineSeries.forEach(pts => pts.forEach(d => { if (d.v != null) LB.block(cx(d.r.x.k) - 3, y(d.v) - 3, cx(d.r.x.k) + 3, y(d.v) + 3); }));
        if (o.labels) {
          const cands = [];
          lineSeries.forEach((pts, i) => pts.forEach(d => { if (d.v != null) cands.push({ text: isRank ? String(d.v) : fmtV(d.v), x: cx(d.r.x.k), y: y(d.v), alts: [[0, -7, 'middle'], [0, 15, 'middle'], [6, -5, 'start'], [-6, -5, 'end'], [6, 12, 'start'], [-6, 12, 'end']], fill: ss.length > 1 ? col(i) : C.FG, weight: 400 }); }));
          cands.forEach(c => LB.add(c));
        }
      }
    }
    // camada de interação por categoria
    const cross = fr.svg.append('line').attr('y1', top).attr('y2', yBase).attr('stroke', C.AXIS).attr('stroke-dasharray', '3 3').style('display', 'none');
    data.forEach(r => {
      fr.svg.append('rect').attr('x', band(r.x.k) - (isBar ? band.step() * band.paddingInner() / 2 : 0)).attr('y', top).attr('width', Math.max(2, isBar ? band.step() : band.bandwidth() || plotW / xs.length)).attr('height', yBase - top).attr('fill', 'transparent')
        .on('mousemove', ev => { if (!isBar) cross.attr('x1', cx(r.x.k)).attr('x2', cx(r.x.k)).style('display', null); fr.T.show(ev, tipFor(r)); })
        .on('mouseleave', () => { cross.style('display', 'none'); fr.T.hide(); });
    });
    // legenda
    let yy = yBase + labH;
    const hl = i => fr.svg.selectAll('g.ser').attr('opacity', function () { return i == null || +this.getAttribute('data-i') === i ? 1 : 0.15; });
    if (isCombo) {
      const lab1 = dual ? `${m.l} (eixo esquerdo)` : m.l, lab2 = dual ? `${m2.l} (eixo direito)` : m2.l;
      yy = legend(fr, [{ l: lab1, c: C.PAL[0] }, { l: lab2, c: C.PAL[1], shape: 'line' }], yy + 4, { hl });
    } else if (ss.length > 1) yy = legend(fr, ss.map((s, i) => ({ l: s.l, c: col(i), shape: type.startsWith('col') || stacked ? 'rect' : 'line' })), yy + 4, { hl });
    if (note) yy = noteText(fr, yy, note);
    if (isRank) yy = noteText(fr, yy, `Posição (1 = melhor) em ${m.l.toLowerCase()} entre as séries mostradas, em cada ${pv.dx.l.toLowerCase()}.`);
    finish(fr, yy + 4);
    // tabela de exportação
    const head = [pv.dx.l, ...(isCombo ? [m.l, m2.l] : ss.map(s => s.l))];
    const rows = data.map(r => [r.x.l, ...(isCombo ? [r.vals[0], r.v2] : r.vals)]);
    return { svg: fr.svg.node(), table: [head, ...rows] };
  }

  /* ================= Barras horizontais e pirulito ================= */
  function horizontal(el, pv, type, o) {
    const fr = frame(el, o.W, o.title, o.subtitle);
    const t = C.T[type];
    const { ss, useTotal, note } = seriesOf(pv, type, o);
    const V = val(pv, useTotal); const m = pv.m;
    if (t.add && !m.add) return C.message(el, o.W, o.title, o.subtitle, `"${m.l}" não é uma métrica que se some, por isso não serve para barras empilhadas. Escolhe uma contagem ou outro tipo de gráfico.`);
    const stacked = /_emp|_100/.test(type), pct100 = type === 'bar_100', grouped = type === 'bar_agr' && ss.length > 1, lolli = type === 'lollipop';
    const xs = pv.xs;
    const data = xs.map(x => { const r = { x, vals: ss.map(s => V(x.k, s.k)) }; if (pct100) { const tot = d3.sum(r.vals.map(v => Math.max(0, v || 0))); r.vals = r.vals.map(v => (tot ? (v || 0) / tot : null)); } return r; });
    const all = []; data.forEach(r => { if (stacked) { all.push(d3.sum(r.vals.filter(v => v > 0)), d3.sum(r.vals.filter(v => v < 0))); } else r.vals.forEach(v => v != null && all.push(v)); });
    if (!all.length) return C.message(el, o.W, o.title, o.subtitle, 'Sem valores para mostrar com estas escolhas.');
    const mX = pct100 ? { ...m, fmt: 'pct', dom: [0, 1] } : m;
    const lw = Math.min(o.W * 0.38, d3.max(xs, x => C.tw(x.l, 10)) + 10);
    const bandH = grouped ? Math.max(18, ss.length * 11 + 6) : 22;
    const top = fr.top + 4, plotH = xs.length * bandH;
    const x0 = lw, x1 = o.W - (o.labels ? 52 : 14);
    const x = d3.scaleLinear().domain(pct100 ? [0, 1] : domainOf(all, mX, { free: stacked })).nice().range([x0, x1]);
    const yb = d3.scaleBand().domain(xs.map(d => d.k)).range([top, top + plotH]).padding(0.2);
    const yi = d3.scaleBand().domain(ss.map(s => s.k)).range([0, yb.bandwidth()]).padding(0.08);
    const xd = x.domain(), b0 = x(Math.max(xd[0], Math.min(0, xd[1])));
    gridX(fr, x, top, top + plotH, mX);
    fr.svg.append('line').attr('x1', b0).attr('x2', b0).attr('y1', top).attr('y2', top + plotH).attr('stroke', C.AXIS);
    const LB = Labeler(fr, [x0 - 2, top - 2, o.W, top + plotH + 2]);
    const col = i => C.PAL[i % 8];
    const groups = ss.map((s, i) => fr.svg.append('g').attr('class', 'ser').attr('data-i', i));
    const fmtV = v => (pct100 ? M.fPct(v) : M.fmt(m, v));
    data.forEach(r => {
      fr.svg.append('text').attr('x', lw - 6).attr('y', yb(r.x.k) + yb.bandwidth() / 2 + 4).attr('text-anchor', 'end').attr('font-size', 10).attr('fill', C.FG).text(r.x.l);
      let pos = 0, neg = 0;
      r.vals.forEach((v, i) => {
        if (v == null) return;
        let bx, bw, by, bh;
        if (stacked) { by = yb(r.x.k); bh = yb.bandwidth(); if (v >= 0) { bx = x(pos); bw = x(pos + v) - x(pos); pos += v; } else { bx = x(neg + v); bw = x(neg) - x(neg + v); neg += v; } }
        else if (grouped) { by = yb(r.x.k) + yi(ss[i].k); bh = yi.bandwidth(); bx = Math.min(b0, x(v)); bw = Math.abs(x(v) - b0); }
        else { by = yb(r.x.k); bh = yb.bandwidth(); bx = Math.min(b0, x(v)); bw = Math.abs(x(v) - b0); }
        if (lolli) {
          groups[i].append('line').attr('x1', b0).attr('x2', x(v)).attr('y1', by + bh / 2).attr('y2', by + bh / 2).attr('stroke', col(i)).attr('stroke-width', 2);
          groups[i].append('circle').attr('cx', x(v)).attr('cy', by + bh / 2).attr('r', 6).attr('fill', col(i));
        } else groups[i].append('rect').attr('x', bx).attr('y', by).attr('width', Math.max(1, bw - (stacked ? 1.5 : 0))).attr('height', bh).attr('rx', Math.min(3, bh / 4)).attr('fill', col(i));
        if (o.labels && v !== 0) {
          const txt = fmtV(v);
          if (stacked) { if (C.tw(txt, 10) + 6 <= bw && bh >= 11) LB.add({ text: txt, x: bx + bw / 2, y: by + bh / 2 + 4, alts: [[0, 0, 'middle']], fill: '#fff' }); }
          else LB.add({ text: txt, x: x(v), y: by + bh / 2 + 4, alts: v >= 0 ? [[lolli ? 9 : 4, 0, 'start'], [-4, 0, 'end']] : [[-4, 0, 'end'], [4, 0, 'start']], fill: C.FG });
        }
      });
      if (o.labels && stacked && !pct100 && ss.length > 1 && pos + neg !== 0) LB.add({ text: M.fmt(m, pos + neg), x: x(pos), y: yb(r.x.k) + yb.bandwidth() / 2 + 4, alts: [[4, 0, 'start']], weight: 400 });
      fr.svg.append('rect').attr('x', 0).attr('y', yb(r.x.k)).attr('width', o.W).attr('height', yb.bandwidth()).attr('fill', 'transparent')
        .on('mousemove', ev => fr.T.show(ev, [r.x.l, ...r.vals.map((v, i) => (v == null ? null : [col(i), `${ss.length > 1 ? ss[i].l + ': ' : ''}${fmtV(v)}${pct100 ? ' (' + M.fmt(m, V(r.x.k, ss[i].k)) + ')' : ''}`])).filter(Boolean)]))
        .on('mouseleave', () => fr.T.hide());
    });
    let yy = top + plotH + 18;
    const hl = i => fr.svg.selectAll('g.ser').attr('opacity', function () { return i == null || +this.getAttribute('data-i') === i ? 1 : 0.15; });
    if (ss.length > 1) yy = legend(fr, ss.map((s, i) => ({ l: s.l, c: col(i) })), yy, { hl });
    if (note) yy = noteText(fr, yy, note);
    finish(fr, yy + 4);
    return { svg: fr.svg.node(), table: [[pv.dx.l, ...ss.map(s => s.l)], ...data.map(r => [r.x.l, ...r.vals])] };
  }

  /* ================= Pizza e rosca ================= */
  function pies(el, pv, type, o) {
    const m = pv.m;
    if (!m.add) return C.message(el, o.W, o.title, o.subtitle, `Pizzas e roscas mostram partes de um todo. "${m.l}" não se soma: escolhe uma contagem (partidas ganhas, rondas ganhas, torneios ganhos...) ou outro tipo de gráfico.`);
    const fr = frame(el, o.W, o.title, o.subtitle);
    const multi = type.endsWith('_multi'), donut = type.startsWith('rosca');
    if (multi && !pv.ds) { return C.message(el, o.W, o.title, o.subtitle, 'Este gráfico compara duas dimensões: escolhe também uma dimensão em "Séries".'); }
    const cap = 7;
    let xs = pv.xs.filter(x => (pv.total(x.k) || 0) > 0);
    if (pv.xs.some(x => (pv.total(x.k) || 0) < 0)) return C.message(el, o.W, o.title, o.subtitle, 'Há valores negativos: uma pizza não os consegue mostrar. Usa colunas ou barras.');
    let other = null;
    const byTot = [...xs].sort((a, b) => pv.total(b.k) - pv.total(a.k));
    if (xs.length > cap + 1) { const keep = new Set(byTot.slice(0, cap).map(x => x.k)); other = xs.filter(x => !keep.has(x.k)); xs = xs.filter(x => keep.has(x.k)); }
    const cats = [...xs.map((x, i) => ({ ...x, c: C.PAL[i % 8] })), ...(other ? [{ k: '__o', l: `Outros (${other.length})`, c: '#9c9c9c' }] : [])];
    const valOf = (catK, sK) => { const get = k => (sK ? pv.get(k, sK) : pv.total(k)) || 0; return catK === '__o' ? d3.sum(other, x => get(x.k)) : get(catK); };
    const panels = multi ? seriesOf(pv, 'pizza_multi', { tops: o.tops || 6 }).ss : [{ k: null, l: '' }];
    const n = panels.length;
    const cols = multi ? Math.max(1, Math.min(n, Math.floor(o.W / 220))) : 1;
    const cellW = o.W / cols;
    const R = multi ? Math.min(cellW / 2 - 40, 95) : Math.min(o.W / 2 - 90, 140);
    const rows = Math.ceil(n / cols);
    const cellH = 2 * R + (multi ? 46 : 70);
    const top = fr.top + 6;
    const table = [[multi ? `${pv.ds.l} / ${pv.dx.l}` : pv.dx.l, ...(multi ? cats.map(c => c.l) : [m.l, '%'])]];
    panels.forEach((p, pi) => {
      const cxp = (pi % cols) * cellW + cellW / 2, cyp = top + Math.floor(pi / cols) * cellH + (multi ? 18 : 10) + R + (multi ? 0 : 20);
      const vals = cats.map(c => ({ c, v: valOf(c.k, p.k) })).filter(d => d.v > 0);
      const tot = d3.sum(vals, d => d.v);
      if (multi) fr.svg.append('text').attr('x', cxp).attr('y', cyp - R - 8).attr('text-anchor', 'middle').attr('font-size', 12).attr('font-weight', 400).attr('fill', C.FG).text(p.l);
      if (!tot) { fr.svg.append('text').attr('x', cxp).attr('y', cyp).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', C.FG2).text('sem dados'); return; }
      const arcs = d3.pie().sort(null).value(d => d.v)(vals);
      const ir = donut ? R * 0.58 : 0;
      const arc = d3.arc().innerRadius(ir).outerRadius(R).padAngle(0.012).cornerRadius(2);
      const g = fr.svg.append('g').attr('transform', `translate(${cxp},${cyp})`);
      arcs.forEach(a => g.append('path').attr('d', arc(a)).attr('fill', a.data.c.c).attr('stroke', '#fff').attr('stroke-width', 1.5)
        .on('mousemove', ev => fr.T.show(ev, [multi ? p.l : a.data.c.l, [a.data.c.c, `${a.data.c.l}: ${M.fmt(m, a.data.v)} (${M.fPct1(a.data.v / tot)})`]])).on('mouseleave', () => fr.T.hide()));
      if (donut) { g.append('text').attr('text-anchor', 'middle').attr('y', -2).attr('font-size', 14).attr('font-weight', 400).attr('fill', C.FG).text(M.fmt(m, tot)); g.append('text').attr('text-anchor', 'middle').attr('y', 13).attr('font-size', 10).attr('fill', C.FG2).text('total'); }
      if (o.labels) {
        const LB = Labeler(fr, null);
        const inArc = d3.arc().innerRadius(donut ? (ir + R) / 2 : R * 0.62).outerRadius(donut ? (ir + R) / 2 : R * 0.62);
        const outArc = d3.arc().innerRadius(R + 12).outerRadius(R + 12);
        // fatias grandes primeiro
        [...arcs].sort((a, b) => b.data.v - a.data.v).forEach(a => {
          const share = a.data.v / tot; const txt = multi ? M.fPct(share) : `${M.fmt(m, a.data.v)} · ${M.fPct(share)}`;
          const [ix, iy] = inArc.centroid(a), [ox, oy] = outArc.centroid(a);
          const big = a.endAngle - a.startAngle > (C.tw(txt, 10) + 6) / (donut ? (ir + R) / 2 : R * 0.62);
          const alts = [];
          if (big) alts.push([ix, iy + 4, 'middle', '#fff']);
          const side = ox >= 0 ? 'start' : 'end';
          alts.push([ox, oy + 4, side, C.FG], [ox, oy + 16, side, C.FG], [ox, oy - 8, side, C.FG]);
          for (const [lx, ly, an, fill] of alts) { if (LB.add({ text: txt, x: cxp + lx, y: cyp + ly, alts: [[0, 0, an]], fill })) break; }
        });
      }
      table.push(multi ? [p.l, ...cats.map(c => valOf(c.k, p.k))] : null);
      if (!multi) cats.forEach(c => table.push([c.l, valOf(c.k, null), valOf(c.k, null) / tot]));
    });
    let yy = top + rows * cellH + (multi ? 0 : 20);
    yy = legend(fr, cats.map(c => ({ l: c.l, c: c.c })), yy);
    if (other) yy = noteText(fr, yy, `"Outros" junta ${other.length} categorias com menos peso: ${other.map(x => x.l).join(', ')}.`);
    finish(fr, yy + 4);
    return { svg: fr.svg.node(), table: table.filter(Boolean) };
  }

  /* ================= Mapa de calor ================= */
  function heatmap(el, pv, type, o) {
    const fr = frame(el, o.W, o.title, o.subtitle);
    const m = pv.m;
    const rowsS = pv.ds ? pv.ssAll.slice().sort((a, b) => (pv.sortNatS && (pv.ds.ord || pv.ds.order) ? pv.sortNatS(a.k, b.k) : d3.ascending(a.l, b.l))) : [{ k: '__t', l: m.l }];
    const V = (x, s) => (pv.ds ? pv.get(x, s) : pv.total(x));
    const xs = pv.xs;
    const vals = []; xs.forEach(x => rowsS.forEach(s => { const v = V(x.k, s.k); if (v != null) vals.push(v); }));
    if (!vals.length) return C.message(el, o.W, o.title, o.subtitle, 'Sem valores para mostrar.');
    const lw = Math.min(o.W * 0.3, d3.max(rowsS, s => C.tw(s.l, 10)) + 10);
    const cw = Math.max(16, (o.W - lw - 40) / xs.length);
    const maxL = d3.max(xs, x => C.tw(x.l, 10));
    const rot = maxL + 4 > cw;
    const top = fr.top + (rot ? Math.min(110, maxL * 0.72 + 10) : 18);
    const ch = 22;
    const signed = m.signed || d3.min(vals) < 0;
    let color;
    if (signed) { const mx = d3.max(vals, v => Math.abs(v)) || 1; color = d3.scaleLinear().domain([-mx, 0, mx]).range([C.DIV_NEG, C.DIV_MID, C.DIV_POS]); }
    else { let lo = d3.min(vals), hi = d3.max(vals); if (lo === hi) hi = lo + 1; const sc = d3.scaleQuantize().domain(m.low ? [hi, lo] : [lo, hi]).range(C.SEQ); color = sc; }
    const lum = c => { const r = d3.rgb(c); return (0.299 * r.r + 0.587 * r.g + 0.114 * r.b) / 255; };
    xs.forEach((x, i) => {
      const cx = lw + i * cw + cw / 2;
      const t = fr.svg.append('text').attr('font-size', 10).attr('fill', C.FG2).text(x.l);
      if (rot) t.attr('transform', `translate(${cx + 3},${top - 6}) rotate(-45)`); else t.attr('x', cx).attr('y', top - 6).attr('text-anchor', 'middle');
    });
    rowsS.forEach((s, j) => {
      fr.svg.append('text').attr('x', lw - 6).attr('y', top + j * ch + ch / 2 + 4).attr('text-anchor', 'end').attr('font-size', 10).attr('fill', C.FG).text(s.l);
      xs.forEach((x, i) => {
        const v = V(x.k, s.k); if (v == null) return;
        const c = color(v);
        fr.svg.append('rect').attr('x', lw + i * cw + 1).attr('y', top + j * ch + 1).attr('width', cw - 2).attr('height', ch - 2).attr('rx', 2).attr('fill', c)
          .on('mousemove', ev => fr.T.show(ev, [`${s.l} · ${x.l}`, `${m.l}: ${M.fmt(m, v)}`])).on('mouseleave', () => fr.T.hide());
        const txt = M.fmt(m, v);
        if (o.labels && C.tw(txt, 10) + 4 <= cw) fr.svg.append('text').attr('x', lw + i * cw + cw / 2).attr('y', top + j * ch + ch / 2 + 4).attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', lum(c) < 0.55 ? '#fff' : C.FG).attr('pointer-events', 'none').text(txt);
      });
    });
    let yy = top + rowsS.length * ch + 12;
    // legenda de cor
    const lg = fr.svg.append('g').attr('transform', `translate(2,${yy})`);
    const steps = signed ? [-1, -0.5, 0, 0.5, 1].map(f => f * (d3.max(vals, v => Math.abs(v)) || 1)) : d3.range(C.SEQ.length).map(i => { const d = color.invertExtent(C.SEQ[i]); return (d[0] + d[1]) / 2; });
    steps.forEach((v, i) => { lg.append('rect').attr('x', i * 46).attr('y', 0).attr('width', 44).attr('height', 10).attr('fill', color(v)); lg.append('text').attr('x', i * 46 + 22).attr('y', 22).attr('text-anchor', 'middle').attr('font-size', 9).attr('fill', C.FG2).text(M.fmt(m, v)); });
    yy += 30;
    if (m.low) yy = noteText(fr, yy, 'Nesta métrica, valores mais baixos são melhores: a cor mais escura marca o melhor.');
    finish(fr, yy + 4);
    return { svg: fr.svg.node(), table: [[pv.ds ? `${pv.ds.l} / ${pv.dx.l}` : pv.dx.l, ...xs.map(x => x.l)], ...rowsS.map(s => [s.l, ...xs.map(x => V(x.k, s.k))])] };
  }

  /* ================= Dispersão e bolhas ================= */
  function scatter(el, pv, type, o) {
    const fr = frame(el, o.W, o.title, o.subtitle);
    const [mx, my, ms] = pv.mets;
    const bub = type === 'bolhas';
    const pts = pv.xs.map(x => ({ x, a: pv.total(x.k, 0), b: pv.total(x.k, 1), c: bub ? pv.total(x.k, 2) : null })).filter(p => p.a != null && p.b != null && (!bub || p.c != null));
    if (pts.length < 2) return C.message(el, o.W, o.title, o.subtitle, 'São precisos pelo menos 2 pontos com as duas métricas.');
    const H = o.H || 380, top = fr.top + 8;
    const yS = d3.scaleLinear().domain(domainOf(pts.map(p => p.b), my, { free: true })).nice();
    const ml = yWidth(yS, my) + 14, mr = 16;
    const xS = d3.scaleLinear().domain(domainOf(pts.map(p => p.a), mx, { free: true })).nice().range([ml, o.W - mr]);
    const yBase = top + H - 40; yS.range([yBase, top]);
    gridY(fr, yS, ml, o.W - mr, my); gridX(fr, xS, top, yBase, mx);
    fr.svg.append('text').attr('x', o.W - mr).attr('y', yBase + 30).attr('text-anchor', 'end').attr('font-size', 11).attr('fill', C.FG2).text(mx.l + ' →');
    fr.svg.append('text').attr('transform', `translate(10,${(top + yBase) / 2}) rotate(-90)`).attr('text-anchor', 'middle').attr('font-size', 11).attr('fill', C.FG2).text(my.l + ' →');
    // tendência linear
    const n = pts.length, ma = d3.mean(pts, p => p.a), mb = d3.mean(pts, p => p.b);
    const sxy = d3.sum(pts, p => (p.a - ma) * (p.b - mb)), sxx = d3.sum(pts, p => (p.a - ma) ** 2), syy = d3.sum(pts, p => (p.b - mb) ** 2);
    const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
    const cid = 'clip' + Math.random().toString(36).slice(2, 8); fr.svg.append('clipPath').attr('id', cid).append('rect').attr('x', ml).attr('y', top).attr('width', o.W - mr - ml).attr('height', yBase - top);
    if (sxx) { const sl = sxy / sxx, ic = mb - sl * ma; const [d0, d1] = xS.domain(); fr.svg.append('line').attr('clip-path', `url(#${cid})`).attr('x1', xS(d0)).attr('x2', xS(d1)).attr('y1', yS(ic + sl * d0)).attr('y2', yS(ic + sl * d1)).attr('stroke', C.AXIS).attr('stroke-dasharray', '5 4'); }
    const rS = bub ? d3.scaleSqrt().domain([0, d3.max(pts, p => Math.abs(p.c)) || 1]).range([3, 26]) : () => 6;
    const LB = Labeler(fr, [ml, top, o.W - mr, yBase]);
    const sorted = [...pts].sort((a, b) => (bub ? Math.abs(b.c) - Math.abs(a.c) : 0));
    sorted.forEach(p => {
      const rr = bub ? rS(Math.abs(p.c)) : 6;
      fr.svg.append('circle').attr('cx', xS(p.a)).attr('cy', yS(p.b)).attr('r', rr).attr('fill', bub && p.c < 0 ? C.PAL[7] : C.PAL[0]).attr('fill-opacity', bub ? 0.55 : 0.85).attr('stroke', '#fff').attr('stroke-width', 1.5)
        .on('mousemove', ev => fr.T.show(ev, [p.x.l, `${mx.l}: ${M.fmt(mx, p.a)}`, `${my.l}: ${M.fmt(my, p.b)}`, ...(bub ? [`${ms.l}: ${M.fmt(ms, p.c)}`] : [])])).on('mouseleave', () => fr.T.hide());
      LB.block(xS(p.a) - Math.min(rr, 6), yS(p.b) - Math.min(rr, 6), xS(p.a) + Math.min(rr, 6), yS(p.b) + Math.min(rr, 6));
    });
    if (o.labels) sorted.forEach(p => { const rr = bub ? rS(Math.abs(p.c)) : 6; LB.add({ text: p.x.l, x: xS(p.a), y: yS(p.b), alts: [[rr + 3, 4, 'start'], [-rr - 3, 4, 'end'], [0, -rr - 3, 'middle'], [0, rr + 11, 'middle']], fill: C.FG }); });
    let yy = yBase + 38;
    yy = noteText(fr, yy, `Cada ponto é um(a) ${pv.dx.l.toLowerCase()}. Linha tracejada: tendência linear, correlação r = ${M.fDec2(r)}.${bub ? ` Tamanho da bolha: ${ms.l.toLowerCase()}${pts.some(p => p.c < 0) ? ' (vermelho = valor negativo)' : ''}.` : ''}`);
    finish(fr, yy + 4);
    return { svg: fr.svg.node(), table: [[pv.dx.l, mx.l, my.l, ...(bub ? [ms.l] : [])], ...pts.map(p => [p.x.l, p.a, p.b, ...(bub ? [p.c] : [])])] };
  }

  /* ================= Radar ================= */
  C.RADAR_METS = ['pct_vit', 'pct_games', 'saldo_pp', 'pct_rondas', 'pos_media', 'elo'];
  function radar(el, pv, type, o) {
    const fr = frame(el, o.W, o.title, o.subtitle);
    const dx = pv.dx;
    const mets = C.RADAR_METS.map(k => M.MET[k]).filter(mm => dx.lv.includes(mm.lv));
    if (mets.length < 3) return C.message(el, o.W, o.title, o.subtitle, `O radar precisa de uma dimensão que funcione com várias métricas (ex.: jogador, ano, torneio, lateralidade). "${dx.l}" não serve.`);
    const G = M.get();
    const tabs = mets.map(mm => new Map(d3.rollups(M.rowsFor(G, mm), mm.agg, dx.k)));
    const ext = tabs.map((t, i) => { const vs = [...t.values()].filter(v => v != null); return [d3.min(vs), d3.max(vs)]; });
    const ents = pv.xs.slice(0, +o.tops || 5);
    const labW = d3.max(mets, mm => C.tw(mm.l, 10)) + 14; const R = Math.max(60, Math.min(o.W / 2 - labW, 150)), cx = o.W / 2, cy = fr.top + 30 + R;
    const ang = i => (Math.PI * 2 * i) / mets.length - Math.PI / 2;
    [0.25, 0.5, 0.75, 1].forEach(f => fr.svg.append('path').attr('d', d3.line()(mets.map((_, i) => [cx + Math.cos(ang(i)) * R * f, cy + Math.sin(ang(i)) * R * f]).concat([[cx + Math.cos(ang(0)) * R * f, cy + Math.sin(ang(0)) * R * f]]))).attr('fill', 'none').attr('stroke', C.GRID));
    mets.forEach((mm, i) => {
      fr.svg.append('line').attr('x1', cx).attr('y1', cy).attr('x2', cx + Math.cos(ang(i)) * R).attr('y2', cy + Math.sin(ang(i)) * R).attr('stroke', C.GRID);
      const lx = cx + Math.cos(ang(i)) * (R + 10), ly = cy + Math.sin(ang(i)) * (R + 10);
      const an = Math.abs(Math.cos(ang(i))) < 0.2 ? 'middle' : Math.cos(ang(i)) > 0 ? 'start' : 'end';
      fr.svg.append('text').attr('x', lx).attr('y', ly + (Math.sin(ang(i)) > 0.5 ? 10 : Math.sin(ang(i)) < -0.5 ? -2 : 4)).attr('text-anchor', an).attr('font-size', 10).attr('fill', C.FG2).text(mm.l);
    });
    const norm = (i, v) => { const [a, b] = ext[i]; return b > a ? (v - a) / (b - a) : 0.5; };
    const LB = Labeler(fr, null);
    ents.forEach((e, j) => {
      const vals = mets.map((mm, i) => tabs[i].get(e.k));
      const ptsR = vals.map((v, i) => { const f = v == null ? 0 : 0.08 + 0.92 * norm(i, v); return [cx + Math.cos(ang(i)) * R * f, cy + Math.sin(ang(i)) * R * f]; });
      const g = fr.svg.append('g').attr('class', 'ser').attr('data-i', j);
      g.append('path').attr('d', d3.line()(ptsR.concat([ptsR[0]]))).attr('fill', C.PAL[j]).attr('fill-opacity', 0.1).attr('stroke', C.PAL[j]).attr('stroke-width', 2);
      ptsR.forEach((p, i) => g.append('circle').attr('cx', p[0]).attr('cy', p[1]).attr('r', 3.5).attr('fill', C.PAL[j]).on('mousemove', ev => fr.T.show(ev, [e.l, `${mets[i].l}: ${M.fmt(mets[i], vals[i])}`])).on('mouseleave', () => fr.T.hide()));
      if (o.labels) ptsR.forEach((p, i) => vals[i] != null && LB.add({ text: M.fmt(mets[i], vals[i]), x: p[0], y: p[1], alts: [[0, -6, 'middle'], [6, 4, 'start'], [-6, 4, 'end'], [0, 14, 'middle']], fill: C.PAL[j], weight: 400 }));
    });
    let yy = cy + R + 30;
    const hl = i => fr.svg.selectAll('g.ser').attr('opacity', function () { return i == null || +this.getAttribute('data-i') === i ? 1 : 0.12; });
    yy = legend(fr, ents.map((e, j) => ({ l: e.l, c: C.PAL[j], shape: 'line' })), yy, { hl });
    yy = noteText(fr, yy, `Cada eixo vai do pior (centro) ao melhor (fora) valor entre todos os ${dx.l.toLowerCase()}s filtrados. Mostra os ${ents.length} primeiros pela ordem da métrica principal.`);
    finish(fr, yy + 4);
    return { svg: fr.svg.node(), table: [[dx.l, ...mets.map(mm => mm.l)], ...ents.map(e => [e.l, ...mets.map((mm, i) => tabs[i].get(e.k) ?? null)])] };
  }

  C.frame = frame; C.finish = finish; C.Labeler = Labeler; C.legend = legend; C.noteText = noteText; C.gridX = gridX; C.gridY = gridY; C.yWidth = yWidth;

  C.render = function (el, pv, type, o) {
    if (pv.err) return C.message(el, o.W, o.title, o.subtitle, pv.err);
    if (type.startsWith('bar') || type === 'lollipop') return horizontal(el, pv, type, o);
    if (type.startsWith('pizza') || type.startsWith('rosca')) return pies(el, pv, type, o);
    if (type === 'heatmap') return heatmap(el, pv, type, o);
    if (type === 'dispersao' || type === 'bolhas') return scatter(el, pv, type, o);
    if (type === 'radar') return radar(el, pv, type, o);
    return vertical(el, pv, type, o);
  };

  // ---------- Exportações ----------
  C.svgString = function (svgNode) {
    const clone = svgNode.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    return new XMLSerializer().serializeToString(clone);
  };
  C.downloadBlob = function (blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); };
  C.exportPNG = function (svgNode, name, scale = 2) {
    const s = C.svgString(svgNode);
    const W = +svgNode.getAttribute('width'), H = +svgNode.getAttribute('height');
    const img = new Image();
    img.onload = () => { const c = document.createElement('canvas'); c.width = W * scale; c.height = H * scale; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); c.toBlob(b => C.downloadBlob(b, name + '.png'), 'image/png'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  };
  C.exportSVG = (svgNode, name) => C.downloadBlob(new Blob([C.svgString(svgNode)], { type: 'image/svg+xml' }), name + '.svg');
  C.exportXLSX = function (aoa, name, sheet = 'Dados', meta) {
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(aoa.map(r => r.map(v => (v == null || (typeof v === 'number' && !isFinite(v)) ? '' : v))));
    ws['!cols'] = (aoa[0] || []).map((_, i) => ({ wch: Math.min(40, Math.max(10, d3.max(aoa, r => String(r[i] ?? '').length) + 2)) }));
    XLSX.utils.book_append_sheet(wb, ws, sheet.slice(0, 31));
    if (meta) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(meta), 'Filtros');
    XLSX.writeFile(wb, name + '.xlsx');
  };
  C.safeName = t => t.replace(/%/g, 'pct ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '_').replace(/^_|_$/g, '').slice(0, 80) || 'grafico';
})();
