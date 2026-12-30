// Win/loss betting patterns from guides, no counting. Six decks, dealer stands on soft 17, basic play. Run: prog <million hands>
#define main sim_main
#include "sim.cpp"
#undef main
static const char*N[]={"flat bet","1-3-2-6 (win sequence)","Paroli (double after a win, 3 steps)","2-1-2-3 (Manhattan)","D'Alembert (+1 loss, -1 win)","Oscar's Grind","Fibonacci after losses","Labouchere 1-2-3"};
static const int NPG=8; static const double CAP=100;      // table maximum: 100 minimum bets
struct Pr { int seq=0; double bet=1,cyc=0; int fib=0; vector<double> L; };
static double nextBet(int k,Pr&p){ static const double s26[]={1,3,2,6}, man[]={2,1,2,3}, F[]={1,1,2,3,5,8,13,21,34,55,89,100}; switch(k){ case 0: return 1; case 1: return s26[p.seq]; case 2: return 1<<p.seq; case 3: return man[min(p.seq,3)]; case 4: case 5: return min(CAP,p.bet); case 6: return F[min(p.fib,11)]; default: if(p.L.empty()) p.L={1,2,3}; return min(CAP,p.L.size()==1?p.L[0]:p.L.front()+p.L.back()); } }
static void after(int k,Pr&p,double b,double x){ if(x==0) return; bool w=x>0; switch(k){ case 1: p.seq=w?(p.seq+1)%4:0; break; case 2: p.seq=w?(p.seq+1)%3:0; break; case 3: p.seq=w?p.seq+1:0; break; case 4: p.bet=w?max(1.0,p.bet-1):min(CAP,p.bet+1); break;
    case 5: p.cyc+=b*x; if(p.cyc>=1){ p.cyc=0; p.bet=1; } else if(w) p.bet=min({CAP,p.bet+1,ceil(1-p.cyc)}); break; case 6: p.fib=w?max(0,p.fib-2):min(11,p.fib+1); break;
    case 7: if(w){ if(p.L.size()<=2) p.L.clear(); else { p.L.pop_back(); p.L.erase(p.L.begin()); } } else if(b>=CAP) p.L.clear(); else p.L.push_back(b); break; } }
int main(int a,char**v){ double mil=atof(v[1]); int nt=max(1u,thread::hardware_concurrency()-2); vector<vector<Money>> M(nt,vector<Money>(NPG)); vector<thread> th; for(int i=0;i<nt;i++) th.emplace_back([&,i]{ Rules r; Table t(r,4242+i); Shoe&s=t.s; int cut=(int)(r.pen*s.n); Pr p[NPG];
    for(double q=0;q<mil*1e6/nt;q++){ if(fmod(q,100)==0) for(auto&z:p) z=Pr();   // a new session every 100 hands
      if(s.pos>=cut) s.shuffle(); Hand h; h.add(t.see()); int up=t.see(); h.add(t.see()); int hole=s.draw(); bool pb=h.total()==21,db=(up==1&&hole==10)||(up==10&&hole==1); double x=pb||db?(pb&&db?0:pb?1.5:-1):t.finish(h,up,hole,-1); for(int k=0;k<NPG;k++){ double b=nextBet(k,p[k]); M[i][k].add(b,x); after(k,p[k],b,x); } } }); for(auto&t:th) t.join();
  for(int i=1;i<nt;i++) for(int k=0;k<NPG;k++) M[0][k].merge(M[i][k]); for(int k=0;k<NPG;k++){ auto&m=M[0][k]; double w=m.w/m.n,sd=sqrt(m.q/m.n-w*w); printf("%-40s per100 %+7.3f +/-%.3f  avg bet %5.2f  edge %+.3f%%  sd %.2f\n",N[k],100*w,100*sd/sqrt(m.n),m.b/m.n,100*m.w/m.b,sd); } }
