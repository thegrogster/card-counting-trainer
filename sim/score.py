# Scores whole counting systems and the betting rules printed in guides, from systems.exe output. Units are minimum bets.
import json,math,sys
def load(f): return {k:{'kind':v['kind'],'ins':v['ins'],'thr':v['thr'],'bins':{int(a):b for a,b in v['bins'].items()}} for k,v in json.load(open('out/'+f+'.json')).items()}
def score(b,ramp):
    T=sum(v[0] for v in b.values()); W=Q=B=0
    for k,(n,e,q) in b.items():
        u=ramp(k); W+=n*u*e; Q+=n*u*u*q; B+=n*u
    w=W/T; sd=math.sqrt(Q/T-w*w); se=sd/math.sqrt(T)
    return dict(per100=100*w,avg=B/T,sd=sd,se=100*se,edge=100*W/B,score=1e6*(w/sd)**2 if w>0 else 0)
def smooth(b):   # group sparse neighbouring counts so noise in rare counts cannot steer the bets
    ks=sorted(b); T=sum(b[k][0] for k in ks); out={}; grp=[];n=0
    for k in ks:
        grp.append(k); n+=b[k][0]
        if n>T*0.004: 
            e=sum(b[j][0]*b[j][1] for j in grp)/n; q=sum(b[j][0]*b[j][2] for j in grp)/n
            for j in grp: out[j]=(e,q)
            last=list(grp); grp=[]; n=0
    for j in grp: out[j]=out[last[-1]]
    return out
def best(b,top):  # best bets between 1 and top units for this system, judged by growth for the risk taken
    s=smooth(b); r=None
    for i in range(1,160):
        k=i*6; f=lambda c:min(top,max(1,k*s[c][0]/s[c][1])); x=score(b,f)
        if r is None or x['score']>r['score']: r=x
    return r
def fit(b,top):   # the best bets from one set of hands, as a rule that can be scored on another set
    s=smooth(b); r=None
    for i in range(1,160):
        f=lambda c,k=i*6:min(top,max(1,k*s[c][0]/s[c][1])) if c in s else 1
        x=score(b,f)
        if r is None or x['score']>r[0]: r=(x['score'],f)
    return r[1]
if __name__=='__main__':
    for f in sys.argv[2:]:
        d=load(f); top=float(sys.argv[1]); print(f'\n== {f}, bets 1 to {top:g}'); base=[best(d['Hi-Lo|%d'%i]['bins'],top)['score'] for i in (0,1)]
        print(f"{'system':46}{'basic play: SCORE  %HiLo  win/100':>36}{'own plays: SCORE  %HiLo  win/100  +/-':>42}")
        rows=[(n[:-2],best(d[n]['bins'],top),best(d[n[:-1]+'1']['bins'],top)) for n in d if n.endswith('|0')]
        for n,a,b in sorted(rows,key=lambda r:-r[2]['score']): print(f"{n:46}{a['score']:14.1f}{100*a['score']/base[0]:9.0f}%{a['per100']:9.2f}{b['score']:20.1f}{100*b['score']/base[1]:8.0f}%{b['per100']:9.2f}{b['se']:7.2f}")
