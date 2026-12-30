// Compares whole counting systems. Step 1 learns each system's own play changes; step 2 plays each system with them.
// Build: cl /O2 /std:c++20 /EHsc systems.cpp    Run: systems <million hands per system> <decks> <pen> [h17|s17] [seed] [cards overlooked per 1000] [letters a,b,c.. of systems to play] [threads]
#define main sim_main
#include "sim.cpp"
#undef main
struct Sys { const char*name; int tag[11]; int scale; int irc1; int kind; int aceSide; };  // kind 0: per deck left, 1: running count, 2: per-hand low-card count, 3: Hi-Lo running
// tag index: 1=ace, 2..10. Red 7 (scale 2) counts every other seven, a method Snyder's article mentions. irc1: start per deck beyond the first (see start()).
static const Sys SY[]={
 {"Hi-Lo",{0,-1,1,1,1,1,1,0,0,0,-1},1,0,0,0}, {"Hi-Opt I",{0,0,0,1,1,1,1,0,0,0,-1},1,0,0,0}, {"Hi-Opt I + ace side count",{0,0,0,1,1,1,1,0,0,0,-1},1,0,0,1},
 {"Hi-Opt II",{0,0,1,1,2,2,1,1,0,0,-2},1,0,0,0}, {"Hi-Opt II + ace side count",{0,0,1,1,2,2,1,1,0,0,-2},1,0,0,2},
 {"Omega II",{0,0,1,1,2,2,2,1,0,-1,-2},1,0,0,0}, {"Omega II + ace side count",{0,0,1,1,2,2,2,1,0,-1,-2},1,0,0,2},
 {"Zen",{0,-1,1,1,2,2,2,1,0,0,-2},1,0,0,0}, {"Wong Halves",{0,-2,1,2,2,3,2,1,0,-1,-2},2,0,0,0}, {"KO",{0,-1,1,1,1,1,1,1,0,0,-1},1,-4,1,0}, {"Red 7",{0,-1,1,1,1,1,1,99,0,0,-1},1,-2,1,0},
 {"Ace-five",{0,-1,0,0,0,1,0,0,0,0,0},1,0,0,0}, {"10 count (Wikipedia table)",{0,1,1,1,1,1,1,1,1,1,-2},1,-4,1,0}, {"Low cards minus hands (OPP style)",{0},1,0,2,0},
 {"Hi-Lo running count only",{0,-1,1,1,1,1,1,0,0,0,-1},1,0,3,0}, {"Hi-Lo with 4 as -1 (casino.us example)",{0,-1,1,1,-1,1,1,0,0,0,-1},1,0,0,0}, {"Halves with tens and aces 0 (casino.us table)",{0,0,1,2,2,3,2,1,0,-1,0},2,0,0,0},
 {"Red helpers (ours, half values)",{0,-2,1,2,2,3,2,1,0,0,-2},1,-4,1,0} };
static const int NSY=sizeof(SY)/sizeof(SY[0]); static const int R0=400, NV=801; static int vb(int x){ return min(R0,max(-R0,x))+R0; }
struct Cnt { const Sys*y; int rc=0,sev=0,ace=0,seen=0,decks=6;
  void fresh(){ rc= y->kind==1? y->irc1*decks:0; sev=ace=seen=0; }
  void card(int v){ seen++; if(v==1) ace++; if(y->kind==2){ rc+= v>=2&&v<=6; return; } int g=y->tag[v]; if(g==99) g=(sev++&1); rc+=g; }
  void hands(int n){ if(y->kind==2) rc-=n; }
  int val()const{ if(y->kind) return rc; double x=rc; if(y->aceSide) x-=y->aceSide*(ace-seen/13.0); double left=max(0.25,decks-seen/52.0); return (int)floor(2*x/left/y->scale+1e-9); } };  // half true-count steps
struct Plan { int thr[NP]; int ins=9999; Plan(){ for(int&x:thr) x=9999; } };
struct T2 { Rules r; Shoe s; Cnt c; const Plan*pl=nullptr; int nh=1; T2(const Rules&r_,uint64_t seed,const Sys*y):r(r_),s(r_.decks,seed){ c.y=y; c.decks=r.decks; c.fresh(); }
  int see(){ int v=s.draw(); c.card(v); return v; }
  Act act(const Hand&h,int up,bool d,bool p){ Act b=basic(h,up,d,p,false,r); if(!pl||h.soft()||b==SPLIT) return b; int t=h.total(); bool ten=h.cards==2&&h.first==h.second&&h.first==10; if(ten) return b;
    for(int i=0;i<NP;i++) if(!PL[i].pair&&PL[i].total==t&&PL[i].up==up){ if(PL[i].dev==DBL&&!d) return b; return c.val()>=pl->thr[i]?PL[i].dev:PL[i].base; } return b; }
  double finish(Hand h0,int up,int hole,int forced){ Hand hs[4]; int n=1; hs[0]=h0; double net=0; bool alive=false;
    for(int i=0;i<n;i++){ Hand&h=hs[i]; for(;;){ if(h.cards==1){ h.add(see()); if(h.splitAce) break; } if(h.total()>=21) break; bool two=h.cards==2,p=two&&h.first==h.second&&n<4,d=two&&(n==1||r.das);
        Act a= forced>=0?(Act)forced:act(h,up,d,p); forced=-1; if(a==STAND) break; if(a==HIT){ h.add(see()); continue; } if(a==DBL){ h.bet=2; h.add(see()); break; }
        int v=h.first; Hand x; x.add(v); x.splitAce=v==1; hs[n++]=x; h=x; } }
    nh=n; for(int i=0;i<n;i++){ if(hs[i].total()>21) net-=hs[i].bet; else alive=true; } Hand d; d.add(up); d.add(hole);
    if(alive){ while(d.total()<17||(d.total()==17&&d.soft()&&r.h17)) d.add(s.draw()); int dt=d.total(); for(int i=0;i<n;i++){ int t=hs[i].total(); if(t>21) continue; if(dt>21||t>dt) net+=hs[i].bet; else if(t<dt) net-=hs[i].bet; } } return net; } };
struct Learn { vector<double> d,n,iw,in; Learn():d(NSY*NP*NV),n(NSY*NP*NV),iw(NSY*NV),in(NSY*NV){} };
static void learn(const Rules&r,double rounds,uint64_t seed,Learn&L){ T2 t(r,seed,&SY[0]); Shoe&s=t.s; vector<Cnt> cs(NSY); for(int k=0;k<NSY;k++){ cs[k].y=&SY[k]; cs[k].decks=r.decks; cs[k].fresh(); } int cut=(int)(r.pen*s.n);
  for(double q=0;q<rounds;q++){ if(s.pos>=cut){ s.shuffle(); for(auto&c:cs) c.fresh(); } int st=s.pos; Hand h; int a=s.draw(); int up=s.draw(); int b=s.draw(); h.add(a); h.add(b); int hole=s.draw(); bool dbj=(up==1&&hole==10)||(up==10&&hole==1);
    auto vals=[&](int k){ Cnt c=cs[k]; c.card(a); c.card(up); c.card(b); return vb(c.val()); };
    if(up==1) for(int k=0;k<NSY;k++){ int v=vals(k); L.in[k*NV+v]++; L.iw[k*NV+v]+= hole==10; }
    int nh=1; if(!dbj&&h.total()<21){ int hit=-1; int p=h.first==h.second?h.first:0; if(!h.soft()) for(int i=0;i<NP;i++) if(!PL[i].pair&&PL[i].total==h.total()&&PL[i].up==up&&(p==0||p==5)) hit=i;
      if(hit>=0){ int pos=s.pos; double x=t.finish(h,up,hole,PL[hit].base); s.pos=pos; double y=t.finish(h,up,hole,PL[hit].dev); for(int k=0;k<NSY;k++){ int j=(k*NP+hit)*NV+vals(k); L.d[j]+=y-x; L.n[j]++; } } else t.finish(h,up,hole,-1); nh=t.nh; }
    for(auto&c:cs){ for(int i=st;i<s.pos;i++) c.card(s.c[i]); c.hands(nh+1); } } }
static void plans(const Learn&L,Plan*P){ for(int k=0;k<NSY;k++){ for(int i=0;i<=NP;i++){ double best=0,sum=0; int th=9999; for(int v=NV-1;v>=0;v--){ sum+= i<NP? L.d[(k*NP+i)*NV+v] : L.iw[k*NV+v]*3-L.in[k*NV+v]; if(sum>best){ best=sum; th=v-R0; } } (i<NP?P[k].thr[i]:P[k].ins)=th; } } }
struct PB { vector<double> n,s,q; PB():n(NV),s(NV),q(NV){} };
static void play(const Rules&r,double rounds,uint64_t seed,const Sys*y,const Plan*pl,PB&o,int miss){ T2 t(r,seed,y); Rng nz(seed^0x5eedull); t.pl=pl; Shoe&s=t.s; Cnt&c=t.c; int cut=(int)(r.pen*s.n);
  for(double q=0;q<rounds;q++){ if(s.pos>=cut){ s.shuffle(); c.fresh(); } Cnt c0=c; int st=s.pos; int v=vb(c.val()); Hand h; h.add(t.see()); int up=t.see(); h.add(t.see()); int hole=s.draw(); bool pbj=h.total()==21,dbj=(up==1&&hole==10)||(up==10&&hole==1); double x; t.nh=1;
    double ins= pl&&up==1&&c.val()>=pl->ins? (hole==10?1:-0.5):0; if(pbj||dbj) x=pbj&&dbj?0:pbj?r.bj:-1; else x=t.finish(h,up,hole,-1); x+=ins; o.n[v]++; o.s[v]+=x; o.q[v]+=x*x;
    c=c0; for(int i=st;i<s.pos;i++) if(!miss||nz.below(1000)>=(uint32_t)miss) c.card(s.c[i]); c.hands(t.nh+1); } }
int main(int a,char**v){ double mil=atof(v[1]); Rules r; r.decks=atoi(v[2]); r.pen=atof(v[3]); r.h17=a>4&&!strcmp(v[4],"h17"); uint64_t sd=a>5?strtoull(v[5],nullptr,10):0; int miss=a>6?atoi(v[6]):0; string only=a>7?v[7]:""; int nt=a>8?atoi(v[8]):max(1u,thread::hardware_concurrency()-2);
  vector<Learn> Ls(nt); vector<thread> th; for(int i=0;i<nt;i++) th.emplace_back([&,i]{ learn(r,mil*3e6/nt,555000+i+sd,Ls[i]); }); for(auto&t:th) t.join(); th.clear();
  for(int i=1;i<nt;i++){ for(size_t j=0;j<Ls[0].d.size();j++){ Ls[0].d[j]+=Ls[i].d[j]; Ls[0].n[j]+=Ls[i].n[j]; } for(size_t j=0;j<Ls[0].iw.size();j++){ Ls[0].iw[j]+=Ls[i].iw[j]; Ls[0].in[j]+=Ls[i].in[j]; } }
  vector<Plan> P(NSY); plans(Ls[0],P.data()); printf("{");
  bool first=true; for(int k=0;k<NSY;k++) for(int ix=0;ix<2;ix++){ if(!only.empty()&&(!ix||only.find((char)('a'+k))==string::npos)) continue; vector<PB> o(nt); th.clear(); for(int i=0;i<nt;i++) th.emplace_back([&,i]{ play(r,mil*1e6/nt,900000+i+1000*ix+sd,&SY[k],ix?&P[k]:nullptr,o[i],miss); }); for(auto&t:th) t.join();
    printf("%s\"%s|%d\":{\"kind\":%d,\"ins\":%d,\"thr\":{",first?"":",\n",SY[k].name,ix,SY[k].kind,P[k].ins); first=false; for(int i=0,f=0;i<NP;i++) if(!PL[i].pair) printf("%s\"%s\":%d",f++?",":"",PL[i].name,P[k].thr[i]); printf("},\"bins\":{");
    int f=0; for(int j=0;j<NV;j++){ double n=0,s=0,q=0; for(auto&x:o){ n+=x.n[j]; s+=x.s[j]; q+=x.q[j]; } if(n>0) printf("%s\"%d\":[%.0f,%.6f,%.5f]",f++?",":"",j-R0,n,s/n,q/n); } printf("}}"); }
  printf("}\n"); }
