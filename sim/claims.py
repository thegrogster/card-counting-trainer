# Scores betting advice against the simulated results in out/. Units are minimum bets.
import json,math
L=lambda f: json.load(open('out/'+f+'.json'))
def score(d,sys,ramp):
    N=W=Q=B=0
    for k,(n,e,q) in d['systems'][sys].items():
        b=ramp(int(k)); 
        if b==0: continue
        N+=n; W+=n*b*e; Q+=n*b*b*q; B+=n*b
    T=d['rounds']; w=W/T; sd=math.sqrt(Q/T-w*w)
    return dict(per100=100*w,edge=100*W/B,avg=B/T,sd=sd,played=N/T,n0=(sd/w)**2 if w else 0)
def ror(s,bank): w=s['per100']/100; return 1.0 if w<=0 else math.exp(-2*w*bank/s['sd']**2)
steps=lambda *a: (lambda t: next((b for lo,b in reversed(a) if t>=lo),a[0][1]))
R={ 'flat':lambda t:1, 'coach_1_10':steps((-99,1),(1,2),(2,4),(3,6),(4,8),(5,10)), 'coach_1_8':steps((-99,1),(1,2),(2,4),(3,6),(4,8)),
 'one_12':steps((-99,1),(1,2),(2,4),(3,8),(4,12)), 'boss':lambda t:1 if t<=0 else t+1, 'readwrite':steps((-99,1),(1,1.5),(2,2.5),(3,4.5),(4,8)),
 'tc_minus_1':lambda t:max(1,t-1), 'inverted':lambda t:steps((-99,1),(1,2),(2,4),(3,6),(4,8))(-t), 'wong':steps((-99,0),(1,2),(2,4),(3,6),(4,8)) }
def show(name,s,bank=None): print(f"{name:46} win/100 {s['per100']:+7.2f}  edge {s['edge']:+6.2f}%  avg bet {s['avg']:.2f}  sd {s['sd']:.2f}  N0 {s['n0']:.0f}"+(''.join(f'  ruin@{b} {100*ror(s,b):.1f}%' for b in bank) if bank else ''))
if __name__=='__main__':
    b,i=L('s17_basic'),L('s17_index'); f=L('s17_four')
    for r in ('flat','coach_1_8','coach_1_10','one_12','tc_minus_1','wong','inverted'): show('6D S17 basic play '+r,score(b,'hilo_true',R[r]))
    for r in ('flat','coach_1_8','coach_1_10','one_12','wong'): show('6D S17 index play '+r,score(i,'hilo_true',R[r]),(200,400,1000))
    print(); show('Boss Hunting (TC+1 units), basic play',score(b,'hilo_true',R['boss']),(400,1000)); show('Boss Hunting, index play',score(i,'hilo_true',R['boss']),(400,1000))
    e=b['systems']['hilo_true']; hi=[(int(k),v) for k,v in e.items() if int(k)>=10]; print('edge at TC+10:',e['10'],i['systems']['hilo_true']['10'])
    print(); show('ReadWrite ramp, decks remaining',score(f,'hilo_true',R['readwrite'])); show('ReadWrite ramp, decks in use (as printed)',score(f,'hilo_div_total_decks',R['readwrite']))
    print(); 
    for s in b['systems']: show('coach 1-8 with '+s,score(b,s,R['coach_1_8']))
    ko={int(k):v for k,v in b['systems']['ko_running'].items()}; print('KO edge by running count:',{k:round(100*v[1],2) for k,v in sorted(ko.items()) if -10<=k<=8})
    show('KO 1-8 (raise from -4)',score(b,'ko_running',steps((-99,1),(-4,2),(-1,4),(2,6),(4,8)))) ; show('KO two-step 1/8 at -2',score(b,'ko_running',steps((-99,1),(-2,8))))
    print()
    for n in ('d8_index','d8_half','d6_half','csm','d2','h17_index','sixfive'):
        for r in ('flat','coach_1_8','one_12'): show(n+' '+r,score(L(n),'hilo_true',R[r]))
    print('\nWizard of Odds check (1-10): published 0.368 / 0.587 / 0.837')
    for n in ('wiz_pen4','wiz_index','wiz_pen5'): show(n,score(L(n),'hilo_true',R['coach_1_10']))
    print('Ace-five published 0.30/0.45/0.57:',{k:round(100*v['edge'],3) for k,v in L('wiz_basic')['money'].items() if 'five' in k})
    print('Ace-five on S17 no surrender:',{k:round(100*v['edge'],3) for k,v in b['money'].items()})
    print('insurance win% by TC (needs 33.3):',{k:round(100*v[1],1) for k,v in b['insurance'].items() if -3<=int(k)<=7})
    for nm in ('s17_basic','s17_index','h17_basic','h17_index'):
        d=L(nm); print(nm,{k:(round(100*v[0]/d['rounds'],1),round(100*v[1],2)) for k,v in d['systems']['hilo_true'].items() if -5<=int(k)<=8})
    print(json.dumps([ (x['decks'],'H17' if x['h17'] else 'S17','DAS' if x['das'] else '-','LS' if x['ls'] else '-','RSA' if x['rsa'] else '-',round(-100*x['ev'],2),round(-100*x['ev65'],2)) for x in json.load(open('out/rules.json')) if not x['rsa']]))
