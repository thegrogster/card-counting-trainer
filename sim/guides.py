# Scores the betting rules printed in online guides (round 2). Systems with a true count are binned in half steps.
import math,sys
from score import load,score
st=lambda *a:(lambda t:next((b for lo,b in reversed(a) if t>=lo),a[0][1]))
fl=lambda f:(lambda v:f(v//2)); rnd=lambda f:(lambda v:f((v+1)//2))
coach=st((-999,1),(1,2),(2,4),(3,6),(4,8)); chart=st((-999,1),(2,2),(3,4),(4,8),(5,12))
H,HR,R7,OP='Hi-Lo','Hi-Lo running count only','Red 7','Low cards minus hands (OPP style)'
def rows(n):
    y=[('No counting, flat bet',H,0,lambda v:1),('Trainer: 1-8 bets, basic play',H,0,fl(coach)),('Trainer: 1-8 bets + count plays',H,1,fl(coach)),
    ('Casino.us chart 1-12, basic play',H,0,fl(chart)),('Casino.us chart 1-12 + count plays',H,1,fl(chart)),('Casino.us article: true count minus 1',H,0,rnd(lambda t:max(1,t-1))),
    ('Casino.us lesson: wait for +8, then 8 units',H,0,fl(st((-999,1),(8,8)))),('Casino.us article if you copy its 4 = -1',"Hi-Lo with 4 as -1 (casino.us example)",0,fl(chart)),
    ('Casino.us Halves table as printed, bet = count',"Halves with tens and aces 0 (casino.us table)",0,lambda v:max(1,v/2)),('Wong Halves done right, bet = count','Wong Halves',0,lambda v:max(1,v/2)),
    ('VegasSlotsOnline true-count table 1-5',H,0,fl(st((-999,1),(2,2),(4,3),(6,4),(8,5)))),('VegasSlotsOnline text: double per +1, max 16',H,0,fl(lambda t:min(16,2**max(0,t-1)))),
    ('VegasSlotsOnline running-count table 1-4',HR,0,st((-999,1),(2,2),(3,3),(4,4))),
    ('ReadWrite advanced: count / all decks, 1-6',HR,0,lambda v:st((-999,1),(1,2),(3,4),(5,5),(6,6))(v//n)),('ReadWrite advanced bets, decks left',H,0,fl(st((-999,1),(1,2),(3,4),(5,5),(6,6)))),
    ('Boss Hunting: true count plus 1',H,0,fl(lambda t:max(1,t+1))),
    ('Snyder Red 7, shoe bets 1-8, basic play',R7,0,st((-999,1),(0,2),(6,3),(8,4),(12,6),(16,8))),('Snyder Red 7, shoe bets 1-8 + count plays',R7,1,st((-999,1),(0,2),(6,3),(8,4),(12,6),(16,8)))]
    p={1:None,2:2,6:6,8:8}[n]
    if p: y.append(('OPP article 1-16, basic play',OP,0,st((-999,1),(p,2),(p+1,4),(p+2,16))))
    if n==2: y.append(('Snyder Red 7, two-deck bets 1-6 + count plays',R7,1,st((-999,1),(0,2),(4,3),(6,4),(8,6))))
    if n==1: y.append(('Snyder Red 7, one-deck bets 1-4 + count plays',R7,1,st((-999,1),(0,2),(2,4))))
    return y
if __name__=='__main__':
    for f in sys.argv[1:]:
        d=load(f); n=int(f.split('_')[1][0]); print(f'\n== {f}'); print(f"{'guide':50}{'win/100':>8}{'+/-':>6}{'at $10':>8}{'edge':>8}{'avg bet':>8}{'sd':>6}{'SCORE':>7}{'ruin@400u':>10}")
        for nm,s,i,r in rows(n):
            x=score(d[f'{s}|{i}']['bins'],r); ru=100*math.exp(-2*x['per100']/100*400/x['sd']**2) if x['per100']>0 else 100
            print(f"{nm:50}{x['per100']:+8.2f}{x['se']:6.2f}{10*x['per100']:+8.2f}{x['edge']:+7.2f}%{x['avg']:8.2f}{x['sd']:6.2f}{x['score']:7.1f}{ru:9.0f}%")
