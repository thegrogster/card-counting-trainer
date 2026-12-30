# Turns the simulator's results into ../data.js for the calculators and the tutorial checks.
import json,os
src=open('claims.py',encoding='utf-8').read().split("if __name__")[0]; exec(src)
bins={}
for d in (2,6,8):
    for p in ('0.5','0.65','0.75','0.85'):
        for h in ('s17','h17'):
            for l in (0,1):
                b=json.load(open(f'out/bins/{d}-{p}-{h}-{l}.json'))
                bins[f'{d}|{p}|{h}|{l}']=[[round(b[str(t)][0],5),round(b[str(t)][1],5),round(b[str(t)][2],3),round(b[str(t)][3],4)] if str(t) in b else [0,0,1.3,.045] for t in range(-10,11)]
rules={f"{x['decks']}|{x['h17']}|{x['das']}|{x['ls']}|{x['rsa']}":[round(-100*x['ev'],2),round(-100*x['ev65'],2)] for x in json.load(open('out/rules.json'))}
s=lambda f,sys,r: (lambda v:[round(v['per100'],2),round(v['edge'],2),round(v['avg'],2)])(score(L(f),sys,R[r]))
m=lambda f,k: (lambda v:[round(100*v['perRound'],2),round(100*v['edge'],2),round(v['avgBet'],2)])(L(f)['money'][k])
B=score(L('s17_index'),'hilo_true',R['boss']); W=score(L('wiz_index'),'hilo_true',R['boss'])
claims=dict(flat=m('s17_basic','flat'),coach_basic=s('s17_basic','hilo_half_deck_guess','coach_1_8'),coach_index=s('s17_index','hilo_half_deck_guess','coach_1_8'),
 inverted=s('s17_basic','hilo_true','inverted'),rw_printed=s('rw_printed','hilo_div_total_decks','readwrite'),rw_fixed=s('rw_fixed','hilo_true','readwrite'),
 boss=s('s17_index','hilo_true','boss'),boss_ruin=[round(100*ror(x,b)) for x in (B,W) for b in (400,1000)],
 six_zero=s('s17_basic','hilo_six_is_zero','coach_1_8'),running_only=s('s17_basic','hilo_running_only','coach_1_8'),
 ko=(lambda v:[round(v['per100'],2),round(v['edge'],2),round(v['avg'],2)])(score(L('s17_basic'),'ko_running',steps((-99,1),(-4,2),(-1,4),(2,6),(4,8)))),
 half8=s('d8_half','hilo_true','one_12'),half6=s('d6_half','hilo_true','one_12'),csm=s('csm','hilo_true','one_12'),sixfive=s('sixfive','hilo_true','one_12'),
 acefive=[m('wiz_basic','acefive_'+x)[1] for x in ('8','16','32')],acefive_plain=m('s17_basic','acefive_16'),martingale=m('s17_basic','martingale_1_64'),winup=m('s17_basic','raise_after_wins_1_8'),insure=m('s17_basic','flat_always_insure'),evenmoney=m('s17_basic','flat_even_money'),
 slips=s('s17_basic','hilo_slip_1_in_5','coach_1_8'),exact=s('s17_basic','hilo_true','coach_1_8'),
 insure_win={k:round(100*v[1],1) for k,v in L('s17_basic')['insurance'].items() if -3<=int(k)<=7})
# Round 2: more guides, whole counting systems, win/loss patterns and the Red 7 plan
import re,score as S2,guides
A,Bf,M=S2.load('sys_6d'),S2.load('sys_6d_b'),S2.load('miss_50'); G={r[0]:S2.score(A[f'{r[1]}|{r[2]}']['bins'],r[3]) for r in guides.rows(6)}
g=lambda n:[round(G[n]['per100'],2),round(G[n]['edge'],2),round(G[n]['avg'],2)]
claims.update(cus_chart=g('Casino.us chart 1-12, basic play'),cus_chart_plays=g('Casino.us chart 1-12 + count plays'),cus_minus=g('Casino.us article: true count minus 1'),cus_eight=g('Casino.us lesson: wait for +8, then 8 units'),cus_halves=g('Casino.us Halves table as printed, bet = count'),halves_right=g('Wong Halves done right, bet = count'),
 vso_double=g('VegasSlotsOnline text: double per +1, max 16'),vso_table=g('VegasSlotsOnline true-count table 1-5'),opp=g('OPP article 1-16, basic play'),red7_article=g('Snyder Red 7, shoe bets 1-8, basic play'),red7_article_plays=g('Snyder Red 7, shoe bets 1-8 + count plays'),
 rw2=(lambda v:[round(v['per100'],2),round(v['edge'],2),round(v['avg'],2)])(score(L('rw2_total'),'hilo_div_total_decks',steps((-99,1),(1,2),(3,4),(5,5),(6,6)))))
systems={}; hA=S2.best(A['Hi-Lo|1']['bins'],8)['score']; hB=S2.score(Bf['Hi-Lo|1']['bins'],S2.fit(A['Hi-Lo|1']['bins'],8))['score']
for n in ('Wong Halves','Omega II + ace side count','Hi-Opt II + ace side count','Red 7','Zen','KO','Hi-Lo','Low cards minus hands (OPP style)','Ace-five'):
    f=S2.fit(A[n+'|1']['bins'],8); a,b=S2.score(A[n+'|1']['bins'],f),S2.score(Bf[n+'|1']['bins'],f); m=S2.score(M[n+'|1']['bins'],f)['per100'] if n+'|1' in M else None
    systems[n]=[round(100*a['score']/hA),round(100*b['score']/hB),round(b['per100'],2),None if m is None else round(m,2)]
patterns=[[x[1].strip(),float(x[2]),float(x[4]),float(x[3])] for x in re.finditer(r'^(.+?)\s+per100\s+([+-][\d.]+).*?avg bet\s+([\d.]+)\s+edge ([+-][\d.]+)%',open('out/prog.txt').read(),re.M)]
plan={}
for f in ('plans_6d','plans_2d','plans_8d'):
    for l in open('out/'+f+'.json'):
        x=json.loads(l)
        if x['plan'] in ("Hi-Lo, trainer's plan",'Red 7, simple list'): plan[('red7' if x['plan'][0]=='R' else 'hilo')+str(x['decks'])]=[round(x['per100'],2),round(x['edge'],2),round(x['avg'],2)]
plans={}   # full results for the three plans the practice table coaches, with and without leaving bad shoes
WHO={"Hi-Lo, trainer's plan":'hilo','Hi-Lo, leave at true -2':'hilo_leave','Red 7, simple list':'red7','Red 7, leave 4 below start':'red7_leave','Big Five, simple list':'big5','Big Five, leave 6 below start':'big5_leave'}
for f in ('plans_6d','plans_6d_b','plans_8d'):
    for l in open('out/'+f+'.json'):
        x=json.loads(l); k=WHO.get(x['plan'])
        if k: plans[k+str(x['decks'])]=dict(per=round(x['per100'],2),sd=round(x['sd'],2),leaves=round(x['leavesPer100'],1),top=round(100*x['topShare'],1),session=x['session'],drop=x['drop'],edges={c:round(e,2) for c,e in x['edges'].items() if -50<=int(c)<=12})
r7edge={str(k):round(100*A['Red 7|1']['bins'][k][1],2) for k in range(-12,9)}
open('../data.js','w',encoding='utf-8',newline='\n').write("'use strict';\n/* Made by sim/build-data.py from simulated hands. Do not edit by hand.\n   bins: decks|penetration|dealer rule|index plays -> true counts -10..10 as [share of hands, average result, variance, chance of a winning blackjack].\n   rules: decks|h17|das|late surrender|resplit aces -> house edge % at [3:2, 6:5]. claims, plan, patterns: [min bets won per 100 hands, edge %, average bet].\n   systems: [risk-adjusted % of Hi-Lo in run 1, in run 2, min bets per 100 hands, the same missing 1 card in 20]. r7edge: edge % by Red 7 count, six decks.\n   plans: per = min bets per 100 hands, sd per hand, leaves per 100 hands, top = % of hands at 8 units, session = 4-hour results (5th, 50th, 95th percentile),\n   drop = biggest fall from a high point in 40 hours (50th, 90th percentile), edges = average % result of a hand at each count. */\nconst DATA="+json.dumps(dict(bins=bins,rules=rules,claims=claims,systems=systems,patterns=patterns,plan=plan,plans=plans,r7edge=r7edge),separators=(',',':'))+";\nif (typeof module !== 'undefined') module.exports = DATA;\n")
print(json.dumps(claims,indent=0)); print(rules['6|0|1|0|0'],rules['6|1|1|0|0'],rules['8|1|1|1|1'],os.path.getsize('../data.js'))
