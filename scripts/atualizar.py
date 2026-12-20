"""Atualiza o dashboard Padel & Friends (grupo ISEF Padel) a partir dos ficheiros Excel dos torneios.

Uso:
    python3 scripts/atualizar.py <pasta dos Excel>

Faz, por esta ordem:
  1. le todos os ficheiros ISEF_Padel-*.xlsx da pasta indicada;
  2. calcula partidas, rondas, ranking ronda a ronda e classificacoes;
  3. escreve js/data.js no site;
  4. verifica o ranking calculado contra a folha "Players & Classification";
  5. mostra o que mudou desde a ultima atualizacao;
  6. cria ISEF_Padel_dashboard.zip ao lado da pasta do site.
Termina com codigo 1 se alguma verificacao falhar (o zip nao e criado).
"""
import json, os, subprocess, sys, tempfile, zipfile, collections, datetime

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPTS = os.path.join(SITE, 'scripts')
DATA_JS = os.path.join(SITE, 'js', 'data.js')


def ler_data_js():
    if not os.path.exists(DATA_JS):
        return None
    txt = open(DATA_JS, encoding='utf-8').read()
    ini = txt.index('=') + 1
    fim = txt.index(';\nwindow.ISEF_DATA_GERADO')
    return json.loads(txt[ini:fim])


def resumo(d):
    r = collections.OrderedDict()
    for t in d['torneios']:
        ps = [p for p in d['partidas'] if p['torneio'] == t['torneio']]
        r[t['torneio']] = {'nome': t['torneio_nome'], 'rondas': len({p['ronda'] for p in ps}), 'partidas': len(ps)}
    return r


def main():
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(2)
    excel_dir = os.path.abspath(sys.argv[1])
    try:
        import openpyxl  # noqa: F401
    except ImportError:
        print('Falta a biblioteca openpyxl. Instala com:  python3 -m pip install openpyxl')
        sys.exit(2)
    files = sorted(f for f in os.listdir(excel_dir) if f.startswith('ISEF_Padel-') and f.endswith('.xlsx'))
    if not files:
        print('Nenhum ficheiro ISEF_Padel-*.xlsx em', excel_dir)
        sys.exit(2)
    print(f'1. Ficheiros encontrados ({len(files)}):', ', '.join(files))

    antes = ler_data_js()
    tmp = tempfile.mkdtemp(prefix='isef_')
    raw = os.path.join(tmp, 'raw.json')
    env = dict(os.environ, RAW=raw, OUT_DIR=os.path.join(tmp, 'out'), SITE_DIR=SITE)
    print('2. A ler os Excel...')
    subprocess.run([sys.executable, os.path.join(SCRIPTS, 'extract.py'), raw, excel_dir], check=True)
    print('3. A calcular e a escrever js/data.js...')
    subprocess.run([sys.executable, os.path.join(SCRIPTS, 'build.py')], check=True, env=env, stdout=subprocess.DEVNULL)
    d = ler_data_js()
    rawd = json.load(open(raw, encoding='utf-8'))

    print('4. Verificacoes')
    erros, avisos = [], []
    # ranking calculado depois da ultima ronda = folha Players & Classification
    by_code = {t['code'][:4]: t for t in rawd['tournaments']}
    for t in d['torneios']:
        rk = [r for r in d['ranking'] if r['torneio'] == t['torneio']]
        if not rk:
            continue
        ult = max(r['apos_ronda'] for r in rk)
        calc = {r['jogador']: r for r in rk if r['apos_ronda'] == ult}
        ofic = {s['name']: s for s in by_code[t['torneio']]['standings'] if s['rplay']}
        dif = []
        for n, s in ofic.items():
            c = calc.get(n)
            if not c or c['rank'] != s['rank'] or abs(c['league'] - (s['league'] or 0)) > 1e-6:
                dif.append(n)
        if dif:
            erros.append(f"{t['torneio_nome']}: ranking calculado difere da folha em {len(dif)} jogador(es): {', '.join(dif[:5])}")
    # rondas com data passada e sem resultados; jogos marcados ERR
    hoje = datetime.date.today().strftime('%Y%m%d')
    for t in rawd['tournaments']:
        if t['code'] in os.environ.get('EXCLUIR', '2607JUL').split(','):
            continue
        for r in t['rounds']:
            if r['date'] and str(r['date']) < hoje and not r['matches'] and not r['res']:
                avisos.append(f"{t['code']} ronda {r['k']:02d} ({r['date']}): data passada e sem resultados")
    # jogadores novos (confirmar lateralidade e nome curto)
    if antes:
        velhos = {j['jogador'] for j in antes['jogadores']}
        novos = [j['jogador'] for j in d['jogadores'] if j['jogador'] not in velhos]
        if novos:
            avisos.append('Jogadores novos (ficam como destros; se algum for canhoto, junta o nome a LEFT em scripts/build.py): ' + ', '.join(novos))
    print('   Ranking vs folha Players & Classification:', 'OK em todos os torneios' if not erros else 'COM DIFERENCAS')
    for e in erros:
        print('   ERRO:', e)
    for a in avisos:
        print('   Aviso:', a)

    print('5. O que mudou')
    ra, rd = (resumo(antes) if antes else {}), resumo(d)
    mud = False
    for k, v in rd.items():
        a = ra.get(k)
        if not a:
            print(f"   Torneio novo: {v['nome']} ({v['rondas']} rondas, {v['partidas']} partidas)"); mud = True
        elif a != v:
            print(f"   {v['nome']}: rondas {a['rondas']} -> {v['rondas']}, partidas {a['partidas']} -> {v['partidas']}"); mud = True
    if not mud:
        print('   Sem rondas ou partidas novas.')
    tot = sum(v['partidas'] for v in rd.values())
    print(f"   Total: {len(rd)} torneios, {sum(v['rondas'] for v in rd.values())} rondas, {tot} partidas.")

    if erros:
        print('\nHa erros: o zip nao foi criado. Corrige o Excel (ou pede ajuda) e corre outra vez.')
        sys.exit(1)
    destino = os.path.join(os.path.dirname(SITE), 'ISEF_Padel_dashboard.zip')
    with zipfile.ZipFile(destino, 'w', zipfile.ZIP_DEFLATED) as z:
        for raiz, _, fs in os.walk(SITE):
            if '__pycache__' in raiz:
                continue
            for f in fs:
                p = os.path.join(raiz, f)
                z.write(p, os.path.join('ISEF_Padel_dashboard', os.path.relpath(p, SITE)))
    print('6. Zip criado:', destino)
    print('Pronto. Abre index.html para confirmar.')


if __name__ == '__main__':
    main()
