// Plays complete, memorisable plans (count, bets, plays, when to leave) with real red and black cards.
// Run: plans <million hands per plan> <decks> <pen> [seed] [threads] [letters a,b,c.. of plans]
#define main sim_main
#include "sim.cpp"
#undef main
struct Rule { int total,up,at; Act hi,lo; };
static const vector<Rule> HL={{16,10,0,STAND,HIT},{15,10,4,STAND,HIT},{10,10,4,DBL,HIT},{12,3,2,STAND,HIT},{12,2,3,STAND,HIT},{11,1,1,DBL,HIT},{9,2,1,DBL,HIT},{10,1,4,DBL,HIT},{9,7,3,DBL,HIT},{16,9,5,STAND,HIT},{13,2,-1,STAND,HIT},{12,4,0,STAND,HIT},{12,5,-2,STAND,HIT},{12,6,-1,STAND,HIT},{13,3,-2,STAND,HIT}};
static const vector<Rule> RS={{16,10,-4,STAND,HIT},{11,1,-2,DBL,HIT},{9,2,-2,DBL,HIT},{12,3,0,STAND,HIT},{9,7,2,DBL,HIT},{15,10,4,STAND,HIT},{12,2,4,STAND,HIT},{10,10,4,DBL,HIT},{10,1,4,DBL,HIT}};
static const vector<Rule> B5={{16,10,-10,STAND,HIT},{11,1,-6,DBL,HIT},{9,2,-6,DBL,HIT},{12,3,0,STAND,HIT},{9,7,4,DBL,HIT},{15,10,8,STAND,HIT},{12,2,8,STAND,HIT},{10,10,8,DBL,HIT},{10,1,8,DBL,HIT}};
static const vector<Rule> B4={{16,10,-8,STAND,HIT},{11,1,-4,DBL,HIT},{9,2,-4,DBL,HIT},{12,3,0,STAND,HIT},{9,7,4,DBL,HIT},{15,10,8,STAND,HIT},{12,2,8,STAND,HIT},{10,10,8,DBL,HIT},{10,1,8,DBL,HIT}};
struct PlanX { const char*name; int black[11],red[11]; int perDeck; bool div; vector<pair<int,int>> ramp; const vector<Rule>*rules; int ins; int leave; double after=0; };   // leave: walk to a fresh shoe at or below this count
static const vector<pair<int,int>> R8={{1,2},{2,4},{3,6},{4,8}}, RR={{-2,2},{0,4},{2,6},{4,8}}, RB={{-4,2},{0,4},{4,6},{8,8}};
#define HLT {0,-1,1,1,1,1,1,0,0,0,-1},{0,-1,1,1,1,1,1,0,0,0,-1}
#define R7T {0,-1,1,1,1,1,1,0,0,0,-1},{0,-1,1,1,1,1,1,1,0,0,-1}
#define BIG {0,-2,1,2,2,3,2,1,0,0,-2},{0,-2,1,2,2,3,2,1,0,0,-2}
#define NEW {0,-1,0,1,1,1,1,0,0,0,-1},{0,-1,1,1,1,2,1,1,0,0,-1}
static const vector<PlanX> PX={
 {"Hi-Lo, trainer's plan",HLT,0,true,R8,&HL,3,-999}, {"Red 7, simple list",R7T,-2,false,RR,&RS,2,-999}, {"Red helpers, same list",NEW,-2,false,RR,&RS,2,-999},
 {"Hi-Lo, leave at true -1",HLT,0,true,R8,&HL,3,-1}, {"Hi-Lo, leave at true -2",HLT,0,true,R8,&HL,3,-2},
 {"Red 7, leave 4 below start",R7T,-2,false,RR,&RS,2,-4}, {"Red helpers, leave 2 below start",NEW,-2,false,RR,&RS,2,-2}, {"Red helpers, leave 4 below start",NEW,-2,false,RR,&RS,2,-4}, {"Red helpers, leave 6 below start",NEW,-2,false,RR,&RS,2,-6},
 {"Big Five, fitted list",BIG,-4,false,RB,&B5,7,-999}, {"Big Five, simple list",BIG,-4,false,RB,&B4,8,-999},
 {"Big Five, leave 6 below start",BIG,-4,false,RB,&B4,8,-6}, {"Big Five, leave 8 below start",BIG,-4,false,RB,&B4,8,-8},
 {"Big Five, leave at start or below after 1/4",BIG,-4,false,RB,&B4,8,0,0.25}, {"Big Five, leave at start or below after 1/3",BIG,-4,false,RB,&B4,8,0,0.333},
 {"Red 7, leave at start or below after 1/4",R7T,-2,false,RR,&RS,2,0,0.25}, {"Hi-Lo, leave at true -1 after 1/4",HLT,0,true,R8,&HL,3,-1,0.25} };
static const int SES=280, LONG=2800, SB=2001;   // a 4-hour session and 40 hours at 70 hands an hour; results in minimum bets
struct Res { double n=0,w=0,q=0,b=0,left=0,shoes=0,top=0; vector<double> en=vector<double>(161),es=vector<double>(161),ses=vector<double>(SB),dd=vector<double>(SB);
  void merge(const Res&x){ n+=x.n; w+=x.w; q+=x.q; b+=x.b; left+=x.left; shoes+=x.shoes; top+=x.top; for(int i=0;i<161;i++){ en[i]+=x.en[i]; es[i]+=x.es[i]; } for(int i=0;i<SB;i++){ ses[i]+=x.ses[i]; dd[i]+=x.dd[i]; } } };
static int pctl(const vector<double>&h,double p){ double T=0,c=0; for(double x:h) T+=x; for(int i=0;i<SB;i++){ c+=h[i]; if(c>=p*T) return i; } return SB-1; }
static void play(const PlanX&P,const Rules&r,double rounds,uint64_t seed,Res&o){ Shoe s(r.decks,seed); { int k=0; for(int i=0;i<4*r.decks;i++) for(int v=1;v<=13;v++) s.c[k++]=(uint8_t)(min(v,10)+(i%2?16:0)); }
  int cut=(int)(r.pen*s.n),rc=P.perDeck*r.decks,start=rc; auto draw=[&]{ return s.draw(); }; auto tag=[&](int c){ return c&16?P.red[c&15]:P.black[c&15]; }; auto see=[&]{ int c=draw(); rc+=tag(c); return c&15; };
  auto now=[&]{ return P.div? (int)floor(rc/max(0.5,round((s.n-s.pos)/26.0)/2)+1e-9):rc; };
  double cum=0,peak=0,worst=0,sess=0; int nl=0,ns=0;
  for(double k=0;k<rounds;k++){ bool bad=P.leave>-999&&s.pos>0&&s.pos>=P.after*s.n&&s.pos<cut&&(P.div? now()<=P.leave : rc<=start+P.leave); if(s.pos>=cut||bad){ s.shuffle(); rc=start; o.shoes++; o.left+=bad; }
    int v=now(); double bet=1; for(auto&x:P.ramp) if(v>=x.first) bet=x.second; Hand h0; h0.add(see()); int up=see(); h0.add(see()); int hc=draw(),hole=hc&15; bool pb=h0.total()==21,db=(up==1&&hole==10)||(up==10&&hole==1); double x=0;
    if(up==1&&now()>=P.ins) x+= hole==10?1:-0.5;
    if(pb||db){ x+= pb&&db?0:pb?r.bj:-1; rc+=tag(hc); } else { Hand hs[4]; int n=1; hs[0]=h0; bool alive=false;
      for(int i=0;i<n;i++){ Hand&h=hs[i]; for(;;){ if(h.cards==1){ h.add(see()); if(h.splitAce) break; } int t=h.total(); if(t>=21) break; bool two=h.cards==2,p=two&&h.first==h.second&&n<4,d=two; Act a=basic(h,up,d,p,false,r);
          if(a!=SPLIT&&!h.soft()) for(auto&u:*P.rules) if(u.total==t&&u.up==up&&(u.hi!=DBL||d)) a=now()>=u.at?u.hi:u.lo;
          if(a==STAND) break; if(a==HIT){ h.add(see()); continue; } if(a==DBL){ h.bet=2; h.add(see()); break; } int f=h.first; Hand y; y.add(f); y.splitAce=f==1; hs[n++]=y; h=y; } }
      rc+=tag(hc); for(int i=0;i<n;i++){ if(hs[i].total()>21) x-=hs[i].bet; else alive=true; } Hand d; d.add(up); d.add(hole); if(alive){ while(d.total()<17||(d.total()==17&&d.soft()&&r.h17)) d.add(see()); int dt=d.total(); for(int i=0;i<n;i++){ int t=hs[i].total(); if(t>21) continue; if(dt>21||t>dt) x+=hs[i].bet; else if(t<dt) x-=hs[i].bet; } } }
    o.n++; o.w+=bet*x; o.q+=bet*bet*x*x; o.b+=bet; o.top+=bet==8; int e=min(160,max(0,v+80)); o.en[e]++; o.es[e]+=x;
    double g=bet*x; sess+=g; if(++ns==SES){ o.ses[min(SB-1,max(0,(int)floor(sess)+1000))]++; sess=0; ns=0; }
    cum+=g; peak=max(peak,cum); worst=max(worst,peak-cum); if(++nl==LONG){ o.dd[min(SB-1,(int)worst)]++; cum=peak=worst=0; nl=0; } } }
int main(int a,char**v){ double mil=atof(v[1]); Rules r; r.decks=atoi(v[2]); r.pen=atof(v[3]); uint64_t sd=a>4?strtoull(v[4],nullptr,10):1; int nt=a>5?atoi(v[5]):max(1u,thread::hardware_concurrency()-2); string only=a>6?v[6]:"";
  for(size_t k=0;k<PX.size();k++){ if(!only.empty()&&only.find((char)('a'+k))==string::npos) continue; vector<Res> o(nt); vector<thread> th; for(int i=0;i<nt;i++) th.emplace_back([&,i]{ play(PX[k],r,mil*1e6/nt,sd*100003+i*7919+k*31,o[i]); }); for(auto&t:th) t.join(); Res z; for(auto&x:o) z.merge(x);
    double m=z.w/z.n,s=sqrt(z.q/z.n-m*m); printf("{\"plan\":\"%s\",\"decks\":%d,\"hands\":%.0f,\"per100\":%.4f,\"se\":%.4f,\"edge\":%.3f,\"avg\":%.3f,\"sd\":%.3f,\"score\":%.2f,\"leavesPer100\":%.2f,\"topShare\":%.4f,\"session\":[%d,%d,%d],\"drop\":[%d,%d],\"edges\":{",PX[k].name,r.decks,z.n,100*m,100*s/sqrt(z.n),100*z.w/z.b,z.b/z.n,s,m>0?1e6*m*m/s/s:0,100*z.left/z.n,z.top/z.n,pctl(z.ses,.05)-1000,pctl(z.ses,.5)-1000,pctl(z.ses,.95)-1000,pctl(z.dd,.5),pctl(z.dd,.9)); bool f=true; for(int i=0;i<161;i++) if(z.en[i]>z.n*2e-4){ printf("%s\"%d\":%.3f",f?"":",",i-80,100*z.es[i]/z.en[i]); f=false; } printf("}}\n"); fflush(stdout); } }
