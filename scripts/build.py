import json,collections,datetime,os
RAW=os.environ.get('RAW','raw.json'); OUT=os.environ.get('OUT_DIR','out')
d=json.load(open(RAW))
# ficheiros a ignorar (2607JUL: copia de 2605MAIJUN, nao houve torneio em julho de 2026)
EXCL=set(x for x in os.environ.get('EXCLUIR','2607JUL').split(',') if x)
LEFT={'JOÃO MORAIS','ARTUR RIBEIRO','AFONSO SEIXAS'}
MES={'JANFEV':'Jan-Fev','MARABR':'Mar-Abr','MAIJUN':'Mai-Jun','JUL':'Jul','SETOUT':'Set-Out','NOVDEZ':'Nov-Dez'}
def season(m): return {12:'Inverno',1:'Inverno',2:'Inverno',3:'Primavera',4:'Primavera',5:'Primavera',6:'Verão',7:'Verão',8:'Verão'}.get(m,'Outono')
short={k:v for k,v in d['players'].items() if not k.startswith('RP')}
matches=[];rounds=[];stand=[];tours=[];issues=[];rinfo=[];ranking=[]
for t in d['tournaments']:
    code=t['code']
    if code in EXCL: continue
    yy='20'+code[:2]; label=MES[code[4:]]+' '+code[:2]
    played=[r for r in t['rounds'] if r['matches']]
    planned=[r for r in t['rounds'] if r['date']]
    # concluido quando a ultima ronda prevista ja tem resultados
    last=max((r for r in t['rounds'] if r['date']), key=lambda r: r['k'], default=None)
    complete=bool(last and last['matches'])
    tid=code[:4]
    tours.append({'torneio':tid,'torneio_nome':label,'ano':int(yy),'rondas_planeadas':t['rprg'],'rondas_jogadas':len(played),'concluido':complete,'pesos':[r['weight'] for r in t['rounds'] if r['date'] or r['res']]})
    for r in played:
        ds=str(r['date']); date=f'{ds[:4]}-{ds[4:6]}-{ds[6:]}'; m=int(ds[4:6])
        if r['indiv']: fmt='Duplas rotativas (americano)'
        elif any('final' in n.lower() for n in r['notes']): fmt='Duplas fixas com fase final'
        else:
            meet=collections.Counter(tuple(sorted([tuple(x['a']),tuple(x['b'])])) for x in r['matches'])
            fmt='Duplas fixas, 2 voltas' if max(meet.values())>=2 else 'Duplas fixas, 1 volta'
        nplayers=len({p for x in r['matches'] for p in x['a']+x['b']})
        base={'torneio':tid,'torneio_nome':label,'ano':int(yy),'mes':m,'data':date,'ronda':r['k'],'estacao':season(m),'formato':fmt,'peso':r['weight']}
        net=collections.Counter()
        for i,x in enumerate(r['matches']):
            wa=1 if x['ga']>x['gb'] or (x['ga']==x['gb'] and x['pa']>x['pb']) else 0
            matches.append({**base,'n':i+1,'a1':x['a'][0],'a2':x['a'][1],'b1':x['b'][0],'b2':x['b'][1],'ga':x['ga'],'gb':x['gb'],'vence_a':wa,'fase':x['note'] or '','ta':x['ta'],'tb':x['tb'],'pa':x['pa'],'pb':x['pb'],'campo':x['campo'],'hi':x['hi'],'hf':x['hf'],'descansa':x['rest'] if len(set(r['rests']))>1 else ''})
            for p in x['a']: net[p]+=x['ga']-x['gb']
            for p in x['b']: net[p]+=x['gb']-x['ga']
        res=r['res']; mx=max(z['lp'] for z in res); n=len(res)
        for z in res:
            if net[z['name']]!=z['net']: issues.append((code,r['k'],z['name'],net[z['name']],z['net']))
            rounds.append({**base,'jogador':z['name'],'saldo_games':z['net'],'pontos_liga':z['lp'],'pontos_liga_pond':z['wlp'],'max_pontos':mx,'n_jogadores':n,'venceu_ronda':1 if z['lp']==mx else 0,'pos_norm':round((z['lp']-1)/(mx-1),4) if mx>1 else 1})
    # info de cada ronda (inclui as não jogadas) e ranking acumulado ronda a ronda
    keep=t['rprg']-1
    hist={}
    for r in t['rounds']:
        if not r['date'] and not r['res']: continue
        ds=str(r['date']); date=f'{ds[:4]}-{ds[4:6]}-{ds[6:]}' if r['date'] else ''
        m=int(ds[4:6]) if r['date'] else 0
        played=bool(r['matches'])
        if r['indiv']: fmt='Duplas rotativas (americano)'
        elif any('final' in n.lower() for n in r['notes']): fmt='Duplas fixas com fase final'
        elif played:
            meet=collections.Counter(tuple(sorted([tuple(x['a']),tuple(x['b'])])) for x in r['matches'])
            fmt='Duplas fixas, 2 voltas' if max(meet.values())>=2 else 'Duplas fixas, 1 volta'
        else: fmt=''
        rest=sorted(set(r['rests']))
        rinfo.append({'torneio':tid,'torneio_nome':label,'ano':int(yy),'ronda':r['k'],'data':date,'mes':m,'estacao':season(m) if m else '','formato':fmt,'peso':r['weight'],
            'jogada':played,'com_pontos':bool(r['res']),'n_partidas':len(r['matches']),'descansam':rest[0] if len(rest)==1 else '','equipas':[{'tid':k,'j1':v[0],'j2':v[1]} for k,v in sorted(r['teams_tid'].items())] if not r['indiv'] else []})
        if not r['res']: continue
        for z in r['res']:
            h=hist.setdefault(z['name'],{})
            h[r['k']]={'net':z['net'] or 0,'mp':z['mp'] or 0,'lp':z['wlp'] or 0}
        rows=[]
        for name,h in hist.items():
            pts=[v['lp'] for v in h.values()]
            rows.append({'torneio':tid,'torneio_nome':label,'apos_ronda':r['k'],'data':date,'jogador':name,'rplay':len(h),'net':sum(v['net'] for v in h.values()),
                'matches':round(sum(v['mp'] for v in h.values()),6),'league':sum(sorted(pts,reverse=True)[:keep]),'pontos':{str(k):v['lp'] for k,v in h.items()}})
        for x in rows: x['rank']=1+sum(1 for o in rows if o['league']>x['league']+1e-9)
        ranking.extend(rows)
    for s in t['standings']:
        if s['rplay']:
            stand.append({'torneio':tid,'torneio_nome':label,'ano':int(yy),'jogador':s['name'],'rondas':s['rplay'],'saldo_games':s['net'],'pontos_liga':s['league'],'classificacao':s['rank'],'concluido':complete,'n_classificados':sum(1 for q in t['standings'] if q['rplay'])})
print('issues',issues[:20],len(issues))
# Elo per match chronological
elo=collections.defaultdict(lambda:1500.0)
for x in sorted(matches,key=lambda x:(x['data'],x['n'])):
    ra=(elo[x['a1']]+elo[x['a2']])/2; rb=(elo[x['b1']]+elo[x['b2']])/2
    ea=1/(1+10**((rb-ra)/400)); K=24
    dlt=K*(x['vence_a']-ea)
    for p in (x['a1'],x['a2']): elo[p]+=dlt
    for p in (x['b1'],x['b2']): elo[p]-=dlt
    x['elo_a1'],x['elo_a2'],x['elo_b1'],x['elo_b2']=[round(elo[p],1) for p in (x['a1'],x['a2'],x['b1'],x['b2'])]
players=sorted({x[k] for x in matches for k in ('a1','a2','b1','b2')})
pl=[{'jogador':p,'nome_curto':short.get(p,p),'lateralidade':'Canhoto' if p in LEFT else 'Destro'} for p in players]
os.makedirs(OUT,exist_ok=True)
for name,rows in [('partidas',matches),('rondas',rounds),('classificacao',stand),('jogadores',pl),('torneios',tours),('rondas_info',rinfo),('ranking',ranking)]:
    json.dump(rows,open(os.path.join(OUT,name+'.json'),'w'),ensure_ascii=False)
    print(name,len(rows))
print(collections.Counter(x['formato'] for x in matches))
site=os.environ.get('SITE_DIR')
if site:
    import datetime
    d2={'partidas':matches,'rondas':rounds,'classificacao':stand,'jogadores':pl,'torneios':tours,'rondas_info':rinfo,'ranking':ranking}
    open(os.path.join(site,'js','data.js'),'w').write('window.ISEF_DATA='+json.dumps(d2,ensure_ascii=False,separators=(',',':'))+';\nwindow.ISEF_DATA_GERADO="'+datetime.date.today().isoformat()+'";\n')
    print('data.js escrito em',site)
