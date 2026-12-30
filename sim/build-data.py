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
open('../data.js','w',encoding='utf-8',newline='\n').write("'use strict';\n/* Made by sim/build-data.py from simulated hands. Do not edit by hand.\n   bins: decks|penetration|dealer rule|index plays -> true counts -10..10 as [share of hands, average result, variance, chance of a winning blackjack].\n   rules: decks|h17|das|late surrender|resplit aces -> house edge % at [3:2, 6:5]. claims: [min bets won per 100 hands, edge %, average bet]. */\nconst DATA="+json.dumps(dict(bins=bins,rules=rules,claims=claims),separators=(',',':'))+";\nif (typeof module !== 'undefined') module.exports = DATA;\n")
print(json.dumps(claims,indent=0)); print(rules['6|0|1|0|0'],rules['6|1|1|0|0'],rules['8|1|1|1|1'],os.path.getsize('../data.js'))
