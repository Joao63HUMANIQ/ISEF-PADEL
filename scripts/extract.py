import openpyxl,sys,warnings,json,glob,os,re
warnings.filterwarnings('ignore')
from openpyxl.utils import get_column_letter as L, column_index_from_string as CI
out={'tournaments':[],'players':{}}
EXCEL_DIR=sys.argv[2] if len(sys.argv)>2 else os.environ.get('EXCEL_DIR','.')
for f in sorted(glob.glob(os.path.join(EXCEL_DIR,'ISEF_Padel-*.xlsx'))):
    code=re.search(r'ISEF_Padel-(\w+)\.xlsx',f).group(1)
    wb=openpyxl.load_workbook(f,data_only=True)
    pc=wb['Players & Classification']
    players={}
    for r in range(5,25):
        jid=pc.cell(r,2).value; name=pc.cell(r,3).value; short=pc.cell(r,4).value
        if name:
            players[str(jid).zfill(2)]={'name':name.strip(),'short':short.strip()}
            out['players'].setdefault(name.strip(),short.strip())
    weights={}
    standings=[]
    for r in range(5,25):
        name=pc.cell(r,3).value
        if not name: continue
        g=pc.cell(r,7).value
        standings.append({'name':name.strip(),'rplay':g,'net':pc.cell(r,8).value,'matches':pc.cell(r,9).value,'league':pc.cell(r,10).value,'rank':pc.cell(r,11).value})
    rounds=[]
    for k in range(1,14):
        sh=f'ROUND {k:02d}'
        if sh not in wb.sheetnames: continue
        ws=wb[sh]
        date=ws['T2'].value
        w=pc.cell(2,CI('L')+k-1).value
        # teams
        teams={}; r=4
        while ws.cell(r,3).value and '-' in str(ws.cell(r,3).value) and ws.cell(r,5).value:
            teams[str(ws.cell(r,2).value).zfill(2)]=(ws.cell(r,5).value.strip(),ws.cell(r,9).value.strip()); r+=1
        # find match header
        hdr=None
        for rr in range(1,ws.max_row+1):
            if ws.cell(rr,13).value=='JG_EqA': hdr=rr;break
        matches=[]
        notes=set(); rests=[]
        vh=ws.cell(hdr,22).value
        rr=hdr+1
        while ws.cell(rr,7).value=='v.s.':
            if ws.cell(rr,17).value=='OK':
                ta=str(ws.cell(rr,2).value).zfill(2); tb=str(ws.cell(rr,8).value).zfill(2)
                vv=ws.cell(rr,22).value
                isrest=bool(vh) and str(vh).lower().startswith('descansa')
                note=None if isrest else vv
                if note: notes.add(str(note))
                if isrest and vv: rests.append(str(vv))
                hm=lambda c: c.strftime('%H:%M') if hasattr(c,'strftime') else (str(c) if c else '')
                matches.append({'a':teams[ta],'b':teams[tb],'ta':ta,'tb':tb,'ga':ws.cell(rr,13).value,'gb':ws.cell(rr,14).value,'pa':ws.cell(rr,15).value,'pb':ws.cell(rr,16).value,'note':note,
                    'campo':ws.cell(rr,18).value or '','hi':hm(ws.cell(rr,20).value),'hf':hm(ws.cell(rr,21).value),'rest':(str(vv) if isrest and vv else '')})
            rr+=1
        # results type
        indiv=any(ws.cell(x,1).value=='#JID' for x in range(hdr,hdr+30))
        # individual per round from PC
        base=CI('Z')+4*(k-1)
        pres=[]
        for r2 in range(5,25):
            name=pc.cell(r2,3).value
            if not name: continue
            m=pc.cell(r2,base+1).value
            if m not in (None,''):
                pres.append({'name':name.strip(),'net':pc.cell(r2,base).value,'mp':m,'lp':pc.cell(r2,base+2).value,'wlp':pc.cell(r2,CI('L')+k-1).value})
        rounds.append({'k':k,'date':date,'weight':w,'nteams':len(teams),'teams':list(teams.values()),'indiv':indiv,'matches':matches,'notes':sorted(notes),'res':pres,'vh':vh,'rests':rests,'teams_tid':{k:v for k,v in teams.items()}})
    out['tournaments'].append({'code':code,'rounds':rounds,'standings':standings,'rprg':pc['F5'].value})
json.dump(out,open(sys.argv[1],'w'),ensure_ascii=False,default=str)
