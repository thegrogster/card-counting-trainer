# How the leading systems hold up when the player overlooks cards. Bets were chosen on sys_6d, scored on separate hands.
from score import load,score,smooth
A=load('sys_6d'); M={0:load('sys_6d_b'),20:load('miss_20'),50:load('miss_50')}
print(f"{'cards missed:':30}{'none':>16}{'1 in 50':>16}{'1 in 20':>16}   (SCORE, win/100)")
for n in M[20]:
    a=A[n]['bins']; s=smooth(a); b=None
    for i in range(1,160):
        f=lambda c,k=i*6:min(8,max(1,k*s[c][0]/s[c][1])) if c in s else 1
        x=score(a,f)
        if b is None or x['score']>b[0]: b=(x['score'],f)
    z=[score(M[m][n]['bins'],b[1]) for m in (0,20,50)]; print(f"{n[:-2]:30}"+''.join(f"{x['score']:8.1f}{x['per100']:8.2f}" for x in z),'  +/-%.2f'%z[1]['se'])
