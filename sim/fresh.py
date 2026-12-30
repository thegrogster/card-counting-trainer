# Picks each system's bets on one set of hands (sys_6d), then scores them on a different set (sys_6d_b).
from score import load,score,smooth,best
A,B=load('sys_6d'),load('sys_6d_b'); top=8; out=[]
for n in A:
    if not n.endswith('|1'): continue
    a,b=A[n]['bins'],B[n]['bins']; s=smooth(a); r=None
    for i in range(1,160):
        f=lambda c,k=i*6:min(top,max(1,k*s[c][0]/s[c][1])) if c in s else 1
        x=score(a,f)
        if r is None or x['score']>r[0]['score']: r=(x,f)
    out.append((n[:-2],r[0]['score'],score(b,r[1])))
h=dict((o[0],o) for o in out)['Hi-Lo']
print(f"{'fresh hands, own plays, bets 1-8':46}{'SCORE':>7}{'%HiLo':>7}{'win/100':>9}{'+/-':>6}{'avg bet':>8}")
for n,a,x in sorted(out,key=lambda o:-o[2]['score']): print(f"{n:46}{x['score']:7.1f}{100*x['score']/h[2]['score']:6.0f}%{x['per100']:9.2f}{x['se']:6.2f}{x['avg']:8.2f}")
b=A['Red 7|1']['bins']; print('Red 7 edge % by running count:',{k:round(100*b[k][1],2) for k in range(-12,17,2)})
st=lambda *a:(lambda t:next((u for lo,u in reversed(a) if t>=lo),1))
for nm,s,r in (('Trainer Hi-Lo 1,2,4,6,8','Hi-Lo|1',lambda v:st((1,2),(2,4),(3,6),(4,8))(v//2)),('Red 7: 2@-4 4@0 6@+4 8@+6','Red 7|1',st((-4,2),(0,4),(4,6),(6,8))),('Red 7: 2@-3 4@0 6@+2 8@+4','Red 7|1',st((-3,2),(0,4),(2,6),(4,8))),('Red 7: 2@-2 4@0 6@+2 8@+4','Red 7|1',st((-2,2),(0,4),(2,6),(4,8))),('same, basic play only','Red 7|0',st((-2,2),(0,4),(2,6),(4,8)))):
    x=score(B[s]['bins'],r); print(f"{nm:30} win/100 {x['per100']:+.2f} +/-{x['se']:.2f} avg {x['avg']:.2f} sd {x['sd']:.2f} SCORE {x['score']:.1f}")
print('Red 7 learned plays:',A['Red 7|1']['thr'],'insurance',A['Red 7|1']['ins'])
