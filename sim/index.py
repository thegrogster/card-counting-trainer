import json,sys
for f in sys.argv[1:]:
    print(f)
    for p in json.load(open(f)):
        b={int(k):v for k,v in p['bins'].items()}; ks=sorted(b); idx=None
        for t in reversed(ks):
            if b[t][0]<20000: continue
            if b[t][1]<0: break
            idx=t
        near=' '.join(f"{t}:{100*b[t][1]:+.2f}±{100*b[t][2]:.2f}" for t in ks if idx is not None and abs(t-idx)<=2)
        print(f"{p['play']:6} published {p['pub']:+d}  measured {idx if idx is not None else 'none'}   {near}")
