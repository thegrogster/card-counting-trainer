// Blackjack simulator used to check card-counting advice. Heads-up play, every card seen.
// Build (VS dev shell): cl /O2 /std:c++20 /EHsc sim.cpp    Run: sim <mode> <million rounds> [options]
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <cmath>
#include <string>
#include <thread>
#include <vector>
#include <algorithm>
using namespace std;

struct Rng { uint64_t s[4];
  static uint64_t mix(uint64_t &x){ uint64_t z=(x+=0x9e3779b97f4a7c15ull); z=(z^(z>>30))*0xbf58476d1ce4e5b9ull; z=(z^(z>>27))*0x94d049bb133111ebull; return z^(z>>31); }
  Rng(uint64_t seed){ for(auto&v:s) v=mix(seed); }
  uint64_t next(){ auto rot=[](uint64_t x,int k){return (x<<k)|(x>>(64-k));}; uint64_t r=rot(s[1]*5,7)*9,t=s[1]<<17; s[2]^=s[0]; s[3]^=s[1]; s[1]^=s[2]; s[0]^=s[3]; s[2]^=t; s[3]=rot(s[3],45); return r; }
  uint32_t below(uint32_t n){ return (uint32_t)(((next()>>32)*n)>>32); } };

struct Rules { int decks=6; bool h17=false,das=true,ls=false,rsa=false; double bj=1.5,pen=0.75; bool csm=false,divTotal=false; };
enum Act { HIT, STAND, DBL, SPLIT, SURR };
static const int HILO[11]={0,-1,1,1,1,1,1,0,0,0,-1};

struct Shoe { uint8_t c[512]; int n,pos=0,fixed=0; Rng r; int decks;
  Shoe(int d,uint64_t seed):n(52*d),r(seed),decks(d){ int k=0; for(int i=0;i<4*d;i++) for(int v=1;v<=13;v++) c[k++]=(uint8_t)min(v,10); }
  void shuffle(){ pos=0; fixed=0; }                              // lazy: each card is drawn at random the first time it is needed
  int draw(){ if(pos>=n){ c[pos]=(uint8_t)min<int>(1+(int)r.below(13),10); return c[pos++]; }   // shoe ran out mid-hand: treat as a reshuffled card
    if(pos>=fixed){ int j=pos+(int)r.below(n-pos); swap(c[pos],c[j]); fixed=pos+1; } return c[pos++]; }
  double left()const{ return (n-pos)/52.0; } };

struct Hand { int t=0; bool ace=false; int cards=0; int first=0,second=0; double bet=1; bool done=false,splitAce=false;
  void add(int v){ t+=v; if(v==1) ace=true; if(++cards==1) first=v; else if(cards==2) second=v; }
  int total()const{ return ace&&t<=11? t+10:t; } bool soft()const{ return ace&&t<=11; } };

static Act basic(const Hand&h,int up,bool canD,bool canP,bool canR,const Rules&r){
  int t=h.total(); bool soft=h.soft(), two=r.decks<=2; int p=(h.cards==2&&h.first==h.second)?h.first:0; auto in=[&](int a,int b){return up>=a&&up<=b;};
  if(canR&&!soft){
    if(t==16&&p!=8&&(up>=9||up==1)) return SURR;
    if(t==15&&(up==10||(r.h17&&up==1))) return SURR;
    if(r.h17&&up==1&&(t==17||p==8)) return SURR; }
  if(p&&canP){ switch(p){
    case 1: case 8: return SPLIT;
    case 9: if(in(2,6)||up==8||up==9) return SPLIT; break;
    case 7: if(in(2,7)||(two&&r.das&&up==8)) return SPLIT; break;
    case 6: if(r.das? in(2,two?7:6):in(two?2:3,6)) return SPLIT; break;
    case 4: if(r.das&&in(5,6)) return SPLIT; break;
    case 2: case 3: if(r.das? in(2,7):in(p==2&&two?3:4,7)) return SPLIT; break; } }
  if(soft){
    if(canD){ if((t==13||t==14)&&in(5,6)) return DBL; if((t==15||t==16)&&in(4,6)) return DBL; if(t==17&&in(3,6)) return DBL;
      if(t==18&&(in(3,6)||(r.h17&&up==2))) return DBL; if(t==19&&r.h17&&up==6) return DBL; }
    if(t>=19) return STAND; if(t==18) return in(2,8)?STAND:HIT; return HIT; }
  if(canD){ if(t==9&&(in(3,6)||(two&&up==2))) return DBL; if(t==10&&in(2,9)) return DBL; if(t==11&&(up!=1||r.h17||two)) return DBL; }
  if(t>=17) return STAND; if(t>=13) return in(2,6)?STAND:HIT; if(t==12) return in(4,6)?STAND:HIT; return HIT; }

// Published Hi-Lo index plays (Illustrious 18 and Fab 4), dealer stands on soft 17. tc is floored.
static Act indexed(const Hand&h,int up,bool canD,bool canP,bool canR,const Rules&r,int tc,int level){
  Act b=basic(h,up,canD,canP,canR,r);
  if(level==5){ int t=h.total(); if(tc>=3&&canD&&(h.soft()? t>=14&&t<=17&&up>=2&&up<=9 : t==10||t==11||(t==9&&up==7))) return DBL; return b; }   // 5: another guide's extra doubles at +3
  if(!level||h.soft()) return b;
  int t=h.total(); int p=(h.cards==2&&h.first==h.second)?h.first:0;
  if(level==3||level==4){                                        // 3: the changes one guide prints for +3 (split tens, no dealer card given); 4: same without the tens line
    if(tc>=3){ if(canD&&t==10&&up==1) return DBL; if(canD&&t==9&&up==7) return DBL; if(level==3&&canP&&p==10) return SPLIT; } return b; }
  if(canR){ if(t==14&&up==10&&tc>=3&&p!=7) return SURR; if(t==15&&up==10) { if(tc>=0) return SURR; } if(t==15&&up==9&&tc>=2) return SURR; if(t==15&&up==1&&tc>=1) return SURR; if(b==SURR&&!(t==15&&up==10)) return b; if(b==SURR) b=HIT; }
  if(canP&&p==10&&((up==5&&tc>=5)||(up==6&&tc>=4))) return SPLIT;
  if(b==SPLIT) return b;
  if(canD){ if(t==10&&(up==10||up==1)&&tc>=4) return DBL; if(t==11&&up==1) return tc>=1?DBL:HIT; if(t==9&&up==2&&tc>=1) return DBL; if(t==9&&up==7&&tc>=3) return DBL; }
  if(t==16&&up==10) return tc>=0?STAND:HIT; if(t==15&&up==10) return tc>=4?STAND:HIT; if(t==16&&up==9) return tc>=5?STAND:HIT;
  if(t==12){ if(up==2) return tc>=3?STAND:HIT; if(up==3) return tc>=2?STAND:HIT; if(up==4) return tc>=0?STAND:HIT; if(up==5) return tc>=-2?STAND:HIT; if(up==6) return tc>=-1?STAND:HIT; }
  if(t==13){ if(up==2) return tc>=-1?STAND:HIT; if(up==3) return tc>=-2?STAND:HIT; }
  return b; }

struct Table { Rules r; Shoe s; int rc=0; int level=0;            // rc: Hi-Lo count of face-up cards, for index plays
  Table(const Rules&r_,uint64_t seed):r(r_),s(r_.decks,seed){}
  int tc()const{ return (int)floor(rc/(r.divTotal? (double)r.decks : max(0.25,s.left()))); }
  int see(){ int v=s.draw(); rc+=HILO[v]; return v; }
  // Plays out the player's hand and the dealer's. forced>=0 fixes the first decision.
  double finish(Hand h0,int up,int hole,int forced){
    Hand hs[4]; int n=1; hs[0]=h0; double net=0; bool alive=false;
    for(int i=0;i<n;i++){ Hand &h=hs[i];
      while(!h.done){ if(h.cards==1){ h.add(see()); if(h.splitAce&&!(r.rsa&&h.second==1&&n<4)){ h.done=true; break; } }
        int t=h.total(); if(t>=21) break;
        bool two=h.cards==2, canP=two&&h.first==h.second&&n<4&&(!h.splitAce||r.rsa), canD=two&&(n==1||r.das)&&!h.splitAce, canR=two&&n==1&&r.ls;
        Act a= forced>=0? (Act)forced : (level? indexed(h,up,canD,canP,canR,r,tc(),level):basic(h,up,canD,canP,canR,r)); forced=-1;
        if(h.splitAce&&a!=SPLIT) break;
        if(a==SURR) return -0.5;
        if(a==STAND) break;
        if(a==HIT){ h.add(see()); continue; }
        if(a==DBL){ h.bet=2; h.add(see()); break; }
        int v=h.first; Hand x; x.add(v); x.splitAce=v==1; hs[n++]=x; h=x; } }
    for(int i=0;i<n;i++){ if(hs[i].total()>21) net-=hs[i].bet; else alive=true; }
    Hand d; d.add(up); d.add(hole);
    if(alive){ while(d.total()<17||(d.total()==17&&d.soft()&&r.h17)) d.add(s.draw()); int dt=d.total();
      for(int i=0;i<n;i++){ int t=hs[i].total(); if(t>21) continue; if(dt>21||t>dt) net+=hs[i].bet; else if(t<dt) net-=hs[i].bet; } }
    return net; } };

static const int LO=-40, HI=40, NB=HI-LO+1; static int bin(int x){ return min(HI,max(LO,x))-LO; }
struct Bins { double n[NB]={},s[NB]={},q[NB]={}; void add(int b,double x){ n[b]++; s[b]+=x; q[b]+=x*x; } void merge(const Bins&o){ for(int i=0;i<NB;i++){n[i]+=o.n[i];s[i]+=o.s[i];q[i]+=o.q[i];} } };
struct Money { double n=0,w=0,q=0,b=0; void add(double bet,double x){ n++; w+=bet*x; q+=bet*bet*x*x; b+=bet; } void merge(const Money&o){n+=o.n;w+=o.w;q+=o.q;b+=o.b;} };

enum { S_TC, S_RUN, S_TOTAL, S_KO, S_SIX0, S_NOISY5, S_NOISY20, S_HALFDK, NSYS };
static const char*SYS[]={"hilo_true","hilo_running_only","hilo_div_total_decks","ko_running","hilo_six_is_zero","hilo_slip_1_in_20","hilo_slip_1_in_5","hilo_half_deck_guess"};
enum { M_A5_8, M_A5_16, M_A5_32, M_MART, M_WINUP, M_FLAT, M_EVENMONEY, M_INSALL, NMON };
static const char*MON[]={"acefive_8","acefive_16","acefive_32","martingale_1_64","raise_after_wins_1_8","flat","flat_even_money","flat_always_insure"};
struct Out { double bjB[NB]={}; Bins b[NSYS]; Money m[NMON]; double insN[NB]={},insW[NB]={}; double bjWin=0; double rounds=0,cards=0;
  void merge(const Out&o){ for(int i=0;i<NSYS;i++) b[i].merge(o.b[i]); for(int i=0;i<NMON;i++) m[i].merge(o.m[i]); for(int i=0;i<NB;i++){insN[i]+=o.insN[i];insW[i]+=o.insW[i];} for(int i=0;i<NB;i++) bjB[i]+=o.bjB[i]; bjWin+=o.bjWin; rounds+=o.rounds; cards+=o.cards; } };

static void run(const Rules&r,int level,double rounds,uint64_t seed,Out&o,bool lite){
  Table t(r,seed); t.level=level; Shoe&s=t.s; Rng nz(seed^0xabcdef123456ull); int cut=(int)(r.pen*s.n);
  int rcH=0,ko=0,six=0,n5=0,n20=0,a5=0; double ab[3]={1,1,1},mart=1,wup=1;
  auto fresh=[&]{ s.shuffle(); rcH=ko=six=n5=n20=a5=0; ko=4-4*r.decks; ab[0]=ab[1]=ab[2]=1; };
  fresh();
  for(double k=0;k<rounds;k++){
    if(r.csm||s.pos>=cut) fresh();
    int start=s.pos; double left=s.left(); auto fl=[&](double a,double b){return (int)floor(a/b);};
    int key[NSYS]; key[S_TC]=fl(rcH,left);
    if(!lite){ key[S_RUN]=rcH; key[S_TOTAL]=fl(rcH,r.decks); key[S_KO]=ko; key[S_SIX0]=fl(six,left); key[S_NOISY5]=fl(n5,left); key[S_NOISY20]=fl(n20,left); key[S_HALFDK]=fl(rcH,max(0.5,round(left*2)/2)); }
    if(!lite) for(int i=0;i<3;i++) ab[i]= a5>=2? min(ab[i]*2,(double)(8<<i)):1;
    t.rc=rcH; Hand h; h.add(t.see()); int up=t.see(); h.add(t.see()); int hole=s.draw();
    bool pbj=h.total()==21, dbj=(up==1&&hole==10)||(up==10&&hole==1); double x,ins=0,insall=0;
    if(up==1){ int b=bin(fl(t.rc,s.left())); o.insN[b]++; if(hole==10) o.insW[b]++; insall=hole==10?1:-0.5; if(level&&t.tc()>=3) ins=insall; }
    if(pbj||dbj) x= pbj&&dbj?0: pbj? r.bj:-1; else x=t.finish(h,up,hole,-1);
    if(pbj&&!dbj){ o.bjWin++; o.bjB[bin(key[S_TC])]++; }
    double y=x+ins; o.rounds++; o.cards+=s.pos-start;
    if(lite){ o.b[S_TC].add(bin(key[S_TC]),y); } else { for(int i=0;i<NSYS;i++) o.b[i].add(bin(key[i]),y);
      for(int i=0;i<3;i++) o.m[M_A5_8+i].add(ab[i],y);
      o.m[M_MART].add(mart,y); if(y<0) mart=mart>=64?1:mart*2; else if(y>0) mart=1;
      o.m[M_WINUP].add(wup,y); if(y>0) wup=min(8.0,wup*2); else if(y<0) wup=1;
      o.m[M_FLAT].add(1,x); o.m[M_EVENMONEY].add(1,x+(pbj?insall:0)); o.m[M_INSALL].add(1,x+insall); }
    for(int i=start;i<s.pos;i++){ int v=s.c[i]; rcH+=HILO[v]; if(!lite){ ko+= v==7?1:HILO[v]; six+= v==6?0:HILO[v]; n5+=HILO[v]; n20+=HILO[v]; a5+= v==5?1: v==1?-1:0; } }
    if(!lite){ auto z=[&](int one){ return nz.below(one)==0? (nz.below(2)?1:-1):0; }; n5+=z(20); n20+=z(5); } } }

static Out go(const Rules&r,int level,double million,bool lite,int nt,uint64_t seed=20261230){ vector<Out> os(nt); vector<thread> th; for(int i=0;i<nt;i++) th.emplace_back([&,i]{ run(r,level,million*1e6/nt,seed*1000+i,os[i],lite); }); for(auto&t:th) t.join(); Out o; for(auto&x:os) o.merge(x); return o; }

// Index check: whenever one of these hands comes up, play both choices against the same upcoming cards.
struct Play { const char*name; int total,pair,up; Act base,dev; int pub; };
static const Play PL[]={ {"16v10",16,0,10,HIT,STAND,0},{"15v10",15,0,10,HIT,STAND,4},{"TTv5",20,10,5,STAND,SPLIT,5},{"TTv6",20,10,6,STAND,SPLIT,4},{"10v10",10,0,10,HIT,DBL,4},{"12v3",12,0,3,HIT,STAND,2},{"12v2",12,0,2,HIT,STAND,3},{"11vA",11,0,1,HIT,DBL,1},{"9v2",9,0,2,HIT,DBL,1},{"10vA",10,0,1,HIT,DBL,4},{"9v7",9,0,7,HIT,DBL,3},{"16v9",16,0,9,HIT,STAND,5},{"13v2",13,0,2,HIT,STAND,-1},{"12v4",12,0,4,HIT,STAND,0},{"12v5",12,0,5,HIT,STAND,-2},{"12v6",12,0,6,HIT,STAND,-1},{"13v3",13,0,3,HIT,STAND,-2} };
static const int NP=sizeof(PL)/sizeof(PL[0]);
struct Idx { Bins d[NP],a[NP],b[NP]; };
static void idx(const Rules&r,double rounds,uint64_t seed,Idx&o){ Table t(r,seed); t.level=0; Shoe&s=t.s; int rcH=0; int cut=(int)(r.pen*s.n);
  for(double k=0;k<rounds;k++){ if(s.pos>=cut){ s.shuffle(); rcH=0; } int start=s.pos; t.rc=rcH; Hand h; h.add(t.see()); int up=t.see(); h.add(t.see()); int hole=s.draw(); bool dbj=(up==1&&hole==10)||(up==10&&hole==1);
    if(!dbj&&!h.soft()&&h.total()<21){ int p=h.first==h.second?h.first:0; for(int i=0;i<NP;i++) if(PL[i].total==h.total()&&PL[i].up==up&&(PL[i].pair?p==PL[i].pair:(p==0||p==5))){ int pos=s.pos,rc=t.rc; int b=bin((int)floor(rc/s.left())); double x=t.finish(h,up,hole,PL[i].base); s.pos=pos; t.rc=rc; double y=t.finish(h,up,hole,PL[i].dev); o.d[i].add(b,y-x); o.a[i].add(b,x); o.b[i].add(b,y); break; } }
    int used=max(s.pos,start+4); for(int i=start;i<used;i++) rcH+=HILO[s.c[i]]; s.pos=used; } }

int main(int c,char**v){ string m=c>1?v[1]:""; double mil=c>2?atof(v[2]):10; Rules r; int level=0; uint64_t seed=20261230; int nt=max(1u,thread::hardware_concurrency()-2);
  for(int i=3;i<c;i++){ string a=v[i]; auto val=[&](const char*k)->const char*{ size_t n=strlen(k); return a.compare(0,n,k)==0? v[i]+n:nullptr; }; if(auto p=val("decks=")) r.decks=atoi(p); if(auto p=val("pen=")) r.pen=atof(p); if(auto p=val("bj=")) r.bj=atof(p); if(auto p=val("level=")) level=atoi(p); if(auto p=val("threads=")) nt=atoi(p); if(auto p=val("seed=")) seed=strtoull(p,nullptr,10); if(a=="h17") r.h17=true; if(a=="ls") r.ls=true; if(a=="rsa") r.rsa=true; if(a=="nodas") r.das=false; if(a=="csm") r.csm=true; if(a=="divtotal") r.divTotal=true; }
  if(m=="full"){ Out o=go(r,level,mil,false,nt,seed); printf("{\"rounds\":%.0f,\"cardsPerRound\":%.4f,\"bjWin\":%.7f,\"systems\":{",o.rounds,o.cards/o.rounds,o.bjWin/o.rounds);
    for(int k=0;k<NSYS;k++){ printf("%s\"%s\":{",k?",":"",SYS[k]); bool f=true; for(int i=0;i<NB;i++) if(o.b[k].n[i]>0){ printf("%s\"%d\":[%.0f,%.6f,%.5f]",f?"":",",i+LO,o.b[k].n[i],o.b[k].s[i]/o.b[k].n[i],o.b[k].q[i]/o.b[k].n[i]); f=false; } printf("}"); }
    printf("},\"money\":{"); for(int k=0;k<NMON;k++){ auto&x=o.m[k]; printf("%s\"%s\":{\"perRound\":%.6f,\"avgBet\":%.4f,\"edge\":%.6f,\"sd\":%.4f}",k?",":"",MON[k],x.w/x.n,x.b/x.n,x.w/x.b,sqrt(x.q/x.n-(x.w/x.n)*(x.w/x.n))); }
    printf("},\"insurance\":{"); bool f=true; for(int i=0;i<NB;i++) if(o.insN[i]>0){ printf("%s\"%d\":[%.0f,%.5f]",f?"":",",i+LO,o.insN[i],o.insW[i]/o.insN[i]); f=false; } printf("}}\n"); }
  if(m=="bins"){ Out o=go(r,level,mil,true,nt); printf("{"); bool f=true; for(int t=-10;t<=10;t++){ double n=0,s=0,q=0,j=0; for(int i=0;i<NB;i++) if(max(-10,min(10,i+LO))==t){ n+=o.b[0].n[i]; s+=o.b[0].s[i]; q+=o.b[0].q[i]; j+=o.bjB[i]; } if(n>0) printf("%s\"%d\":[%.6f,%.5f,%.4f,%.5f]",f?"":",",t,n/o.rounds,s/n,q/n,j/n), f=false; } printf("}\n"); }
  if(m=="rules"){ printf("["); bool f=true; for(int d:{2,6,8}) for(int q=0;q<16;q++){ Rules x; x.decks=d; x.h17=q&1; x.das=!(q&2); x.ls=q&4; x.rsa=q&8; x.pen=0.75; Out o=go(x,0,mil,true,nt,777+q+d*100); double s=0,n=0; for(int i=0;i<NB;i++){s+=o.b[0].s[i];n+=o.b[0].n[i];} printf("%s{\"decks\":%d,\"h17\":%d,\"das\":%d,\"ls\":%d,\"rsa\":%d,\"ev\":%.6f,\"ev65\":%.6f}\n",f?"":",",d,x.h17,x.das,x.ls,x.rsa,s/n,s/n-0.3*o.bjWin/o.rounds); f=false; } printf("]\n"); }
  if(m=="index"){ vector<Idx> os(nt); vector<thread> th; for(int i=0;i<nt;i++) th.emplace_back([&,i]{ idx(r,mil*1e6/nt,991000+i,os[i]); }); for(auto&t:th) t.join(); for(int i=1;i<nt;i++) for(int k=0;k<NP;k++){ os[0].d[k].merge(os[i].d[k]); os[0].a[k].merge(os[i].a[k]); os[0].b[k].merge(os[i].b[k]); }
    printf("["); for(int k=0;k<NP;k++){ printf("%s{\"play\":\"%s\",\"pub\":%d,\"bins\":{",k?",":"",PL[k].name,PL[k].pub); bool f=true; for(int i=0;i<NB;i++){ auto&d=os[0].d[k]; if(d.n[i]>2000){ double mean=d.s[i]/d.n[i]; printf("%s\"%d\":[%.0f,%.5f,%.5f,%.4f,%.4f]",f?"":",",i+LO,d.n[i],mean,sqrt((d.q[i]/d.n[i]-mean*mean)/d.n[i]),os[0].a[k].s[i]/d.n[i],os[0].b[k].s[i]/d.n[i]); f=false; } } printf("}}\n"); } printf("]\n"); }
}
