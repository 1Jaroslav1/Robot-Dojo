import numpy as np, math, time
R={}
def timed(f):
    t=time.perf_counter(); r=f(); print(f"[{f.__name__}] {time.perf_counter()-t:.2f}s"); print(r); print()
def Phi(z): return .5*math.erfc(-z/math.sqrt(2))
def wilson(k,n,z=1.959963984540054):
    p=k/n; d=1+z*z/n; c=(p+z*z/(2*n))/d; h=z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d
    return max(0,c-h),min(1,c+h)
def cdf(k,n,p):
    if p<=0:return 1.
    if p>=1:return float(k>=n)
    return min(1.,sum(math.exp(math.lgamma(n+1)-math.lgamma(i+1)-math.lgamma(n-i+1)+i*math.log(p)+(n-i)*math.log(1-p)) for i in range(k+1)))
def bis(f):
    a,b=0.,1.
    for _ in range(60):
        m=(a+b)/2
        if f(m)>0:a=m
        else:b=m
    return a
def cp(k,n,al=.05):
    lo=0. if k==0 else bis(lambda p: al/2-(1-cdf(k-1,n,p)))
    hi=1. if k==n else bis(lambda p: cdf(k,n,p)-al/2)
    return lo,hi
def intervals():
    return "\n".join(f"{k}/{n} p={k/n:.3f} wald=({k/n-1.96*math.sqrt(k/n*(1-k/n)/n):.3f},{k/n+1.96*math.sqrt(k/n*(1-k/n)/n):.3f}) wilson=({w[0]:.3f},{w[1]:.3f}) CP=({c[0]:.3f},{c[1]:.3f})" for k,n in [(8,10),(10,10),(9,10),(16,20),(18,20),(20,20),(40,50),(45,50),(63,70),(160,200),(1558,2500)] for w,c in [(wilson(k,n),cp(k,n))])
def coverage():
    o=[]
    for n in(10,20,50):
        for p in(.5,.8,.9,.95):
            pm=[math.comb(n,k)*p**k*(1-p)**(n-k) for k in range(n+1)]
            f=lambda I:sum(pm[k] for k in range(n+1) if I(k)[0]<=p<=I(k)[1])
            o.append(f"n={n} p={p}: wald {f(lambda k:(k/n-1.96*math.sqrt(k/n*(1-k/n)/n),k/n+1.96*math.sqrt(k/n*(1-k/n)/n))):.3f} wilson {f(lambda k:wilson(k,n)):.3f} CP {f(lambda k:cp(k,n)):.3f}")
    return "\n".join(o)
def sizes():
    za,zb=1.959964,.841621
    def nn(p,q):
        m=(p+q)/2;return math.ceil((za*math.sqrt(2*m*(1-m))+zb*math.sqrt(p*(1-p)+q*(1-q)))**2/(p-q)**2)
    r="per-arm n (two-sided .05, power .8): "+str({(p,q):nn(p,q) for p,q in[(.5,.6),(.7,.8),(.8,.9),(.5,.8),(.9,.95)]})
    for hw in(.10,.05):
        n=1
        while True:
            w=wilson(round(n*.5),n)
            if (w[1]-w[0])/2<=hw:break
            n+=1
        r+=f"; wilson half-width {hw} at p=.5 n={n}"
    rng=np.random.default_rng(0)
    for a,b in(((15,18),(11,17)),((13,20),(14,20)),((16,20),(12,20))):
        A=rng.beta(a[0]+1,a[1]-a[0]+1,400000);B=rng.beta(b[0]+1,b[1]-b[0]+1,400000)
        r+=f"\nP(pB>pA) {a} vs {b}: {np.mean(B>A):.3f}"
    r+="\nrule of three n=20 0 fails: one-sided95 lower "+f"{.05**(1/20):.3f}, 10: {.05**.1:.3f}, 50:{.05**(1/50):.3f}"
    return r
def peeking():
    rng=np.random.default_rng(0);M=20000;N=100;p=.5
    a=rng.random((M,N))<p;b=rng.random((M,N))<p
    n=np.arange(1,N+1);ca=a.cumsum(1);cb=b.cumsum(1);pool=(ca+cb)/(2*n)
    z=np.abs(ca-cb)/n/np.sqrt(np.maximum(pool*(1-pool)*2/n,1e-12))
    s=z>1.96
    # betting martingale, one-sided b>a, xi=.3 
    out=f"fixed n=100: {s[:,-1].mean():.3f}; peek every 10: {s[:,9::10].any(1).mean():.3f}; peek each from 10: {s[:,9:].any(1).mean():.3f}"
    for xi in(.2,.4):
        X=np.exp(np.cumsum(np.log1p(xi*(b.astype(float)-a)),1))
        out+=f"\n betting xi={xi} false alarms any time<=100 (alpha .05 one-sided): {(X>=20).any(1).mean():.4f}"
        N2=300
        a2=rng.random((5000,N2))<.5;b2=rng.random((5000,N2))<.8
        X=np.exp(np.cumsum(np.log1p(xi*(b2.astype(float)-a2)),1));h=X>=20
        out+=f"; power .5 vs .8 at N=300 {h.any(1).mean():.3f}, median stop {np.median(np.where(h.any(1),h.argmax(1)+1,N2)):.0f}"
    return out
def cliff():
    rng=np.random.default_rng(0);o=[]
    for e in(.01,):
        for T in(25,50,100,200,400):
            ex=T-(1-e)*(1-(1-e)**T)/e
            fall=rng.geometric(e,20000);mc=np.maximum(0,T-fall+1).mean()
            o.append(f"eps={e} T={T}: unrecoverable exact={ex:.2f} MC={mc:.2f} bound T^2eps={T*T*e:.1f} ; recoverable T eps={T*e:.2f}")
    return "\n".join(o)
def dagger():
    # unstable 2D plant x+=dt*(1.5x+u)+noise ; expert u=-4x ; learner = ridge on Gaussian RBF grid (zero output far from data)
    dt=.05;T=100;g=np.linspace(-2,2,13);C=np.array([(i,j) for i in g for j in g]);o=[]
    def F(s):return np.exp(-((s[:,None]-C)**2).sum(-1)/(2*.3**2))
    ex=lambda s:-4*s
    def roll(pi,n,rng,x0,nz):
        s=rng.normal(size=(n,2))*x0;S=[]
        for t in range(T):
            S.append(s);s=np.clip(s+dt*(1.5*s+pi(s))+nz*rng.normal(size=s.shape),-3,3)
        return np.array(S)
    def fit(D):
        f=F(D);w=np.linalg.solve(f.T@f+1e-3*np.eye(len(C)),f.T@ex(D));return lambda s:F(s)@w
    for seed in range(3):
        rng=np.random.default_rng(seed);D0=roll(ex,5,rng,.05,.02).reshape(-1,2);D=D0;r=[]
        for i in range(6):
            pi=fit(D);S=roll(pi,300,rng,.05,.12);r.append(round(float((np.abs(S).max((0,2))>=2.5).mean()),3))
            if i==0:tr=np.sqrt(np.mean((pi(D)-ex(D))**2))
            D=np.r_[D,roll(pi,5,rng,.05,.12).reshape(-1,2)]
        big=np.r_[D0,roll(ex,25,rng,.05,.02).reshape(-1,2)];pb=fit(big);fb=(np.abs(roll(pb,300,rng,.05,.12)).max((0,2))>=2.5).mean()
        fe=(np.abs(roll(ex,300,rng,.05,.12)).max((0,2))>=2.5).mean()
        o.append(f"seed {seed}: BC train RMSE {tr:.4f}; failure by DAgger iter {r}; BC with same total data {fb:.3f}; expert {fe:.3f}")
    return "\n".join(o)
def chunk():
    # x+=a x+u ; expert u=-k x ; learned gain khat=wrong sign error ; chunk h open loop
    a=.95;k=.25;o=[]
    for kh in(-.10,):
        for h in(1,2,5,10,20):
            A=a**h-kh*sum(a**(h-1-j)*(a-k)**j for j in range(h))
            x=1.
            T=100
            o.append(f"khat={kh} h={h}: per-chunk multiplier {A:.4f}, per-step {abs(A)**(1/h):.4f}, |x_100|={abs(A)**(T//h):.3g}")
    a=1.1
    for h in(1,5,20):
        kh=.25;A=a**h-kh*sum(a**(h-1-j)*(a-k)**j for j in range(h));A2=a**h-(kh-.02)*sum(a**(h-1-j)*(a-.25)**j for j in range(h))
        o.append(f"UNSTABLE a=1.1 exact plan h={h} mult {A:.4f}; gain error -.02 mult {A2:.4f} |x_100|={abs(A2)**(100//h):.3g}")
    return "\n".join(o)
def fm1d():
    mu=np.array([-2.,2.]);s=.3;w=np.array([.5,.5])
    def u(x,t):
        v=(1-t)**2+(t*s)**2
        lg=-(x[:,None]-t*mu)**2/(2*v)+np.log(w);r=np.exp(lg-lg.max(1,keepdims=True));r/=r.sum(1,keepdims=True)
        # E[x1-x0|xt,k]= mu + (t s^2-(1-t))/v*(xt-t mu)
        return (r*(mu+(t*s*s-(1-t))/v*(x[:,None]-t*mu))).sum(1)
    rng=np.random.default_rng(0);x0=np.sort(rng.normal(size=20000));o=[]
    ref=None
    for N in(2000,1,2,4,8,16,32,64):
        x=x0.copy()
        for i in range(N):x=x+u(x,i/N)/N
        if ref is None:ref=x
        o.append(f"Euler N={N}: std={x.std():.3f} (target {math.sqrt(4+.09):.3f}) frac |x|<1={np.mean(np.abs(x)<1):.4f} W1 to fine ODE={np.abs(np.sort(x)-np.sort(ref)).mean():.4f}")
    # single gaussian: exact x1 = mu+s x0
    m,s1=1.5,.5
    for N in(10,100,1000):
        x=x0.copy()
        for i in range(N):
            t=i/N;v=(1-t)**2+(t*s1)**2;x=x+(m+(t*s1*s1-(1-t))/v*(x-t*m))/N
        o.append(f"single gaussian N={N} max err to mu+s*x0 on |x0|<3: {np.abs(x-(m+s1*x0))[np.abs(x0)<3].max():.4f}")
    o.append("MSE regression on bimodal actions predicts mean 0; nearest-mode dist 2")
    return "\n".join(o)
def fm2d(iters=3000,H=64,B=256):
    rng=np.random.default_rng(0)
    def moons(n):
        th=rng.random(n)*np.pi;c=rng.integers(0,2,n)
        X=np.where(c[:,None]==0,np.c_[np.cos(th),np.sin(th)],np.c_[1-np.cos(th),.5-np.sin(th)]);return (X-[.5,.25])*1.5+.08*rng.normal(size=(n,2))
    sz=[3,H,H,2];W=[rng.normal(size=(a,b))*math.sqrt(2/a) for a,b in zip(sz,sz[1:])];b=[np.zeros(x) for x in sz[1:]];W[-1]*=.1
    P=W+b;m=[0*p for p in P];v=[0*p for p in P]
    def fwd(x):
        h=[x];
        for i in range(3):
            x=x@W[i]+b[i]
            if i<2:x=np.tanh(x)
            h.append(x)
        return h
    L=[]
    for k in range(1,iters+1):
        x1=moons(B);x0=rng.normal(size=(B,2));t=rng.random((B,1));y=x1-x0
        h=fwd(np.c_[(1-t)*x0+t*x1,t]);e=h[-1]-y;L.append((e**2).sum(1).mean());g=2*e/B;gs=[None]*6
        for i in(2,1,0):
            gs[i]=h[i].T@g;gs[3+i]=g.sum(0);g=g@W[i].T
            if i:g=g*(1-h[i]**2)
        lr=5e-3*(1-k/iters)+1e-4
        for j in range(6):
            m[j]=.9*m[j]+.1*gs[j];v[j]=.999*v[j]+.001*gs[j]**2;P[j]-=lr*(m[j]/(1-.9**k))/(np.sqrt(v[j]/(1-.999**k))+1e-8)
    def samp(N,n=1000):
        x=rng.normal(size=(n,2))
        for i in range(N):x=x+fwd(np.c_[x,np.full(n,i/N)])[-1]/N
        return x
    def ed(a,b):
        d=lambda p,q:np.sqrt(((p[:,None]-q[None])**2).sum(-1)).mean();return 2*d(a,b)-d(a,a)-d(b,b)
    ref=moons(1000);r=f"loss first100 {np.mean(L[:100]):.2f} last500 {np.mean(L[-500:]):.2f}; energy dist noise {ed(rng.normal(size=(1000,2)),ref):.4f} data-data {ed(moons(1000),ref):.4f}"
    for N in(1,2,5,10,50):r+=f"; N={N} {ed(samp(N),ref):.4f}"
    return r
def dctm(n):
    k=np.arange(n)[:,None];D=np.sqrt(2/n)*np.cos(np.pi*(np.arange(n)+.5)*k/n);D[0]/=math.sqrt(2);return D
def tokens():
    o=[];rng=np.random.default_rng(0)
    e=np.linspace(-1,1,257);c=(e[:-1]+e[1:])/2;x=rng.uniform(-1,1,100000);i=np.clip(np.digitize(x,e)-1,0,255)
    o.append(f"256 bins: max err {np.abs(c[i]-x).max():.6f} (half bin {1/256:.6f}) rms {np.sqrt(np.mean((c[i]-x)**2)):.6f} (w/sqrt12 {2/256/math.sqrt(12):.6f})")
    for n in(25,50,100,200):
        t=np.linspace(0,1,n);D=dctm(n);A=np.array([np.polyval(np.polyfit([0,1/3,2/3,1],rng.uniform(-1,1,4),3),t) for _ in range(200)])
        A=np.clip(A,-1.5,1.5);q=np.rint(10*A@D.T);r=q/10@D;nz=(q!=0).sum(1).mean()
        i=np.clip(np.digitize(np.clip(A,-1,1),e)-1,0,255);rep=np.mean(np.abs(np.diff(i,axis=1))<=1)
        g=rng.uniform(-1,1,(200,n));qg=np.rint(10*g@D.T)
        o.append(f"n={n}: smooth nonzero DCT {nz:.1f}/{n}, RMSE {np.sqrt(np.mean((r-A)**2)):.4f}, max {np.abs(r-A).max():.3f}; neighbouring bin tokens differ<=1: {rep:.2f}; white-noise nonzero {(qg!=0).sum(1).mean():.1f}; orth err {np.abs(D@D.T-np.eye(n)).max():.1e}")
    return "\n".join(o)
def attn():
    rng=np.random.default_rng(0)
    def sm(z):z=z-z.max(-1,keepdims=True);z=np.exp(z);return z/z.sum(-1,keepdims=True)
    def att(Q,K,V,m=None,sc=True):
        s=Q@K.T/(math.sqrt(K.shape[1]) if sc else 1)
        if m is not None:s=np.where(m,s,-np.inf)
        A=sm(s);return A@V,A
    X=rng.normal(size=(8,16));Wq,Wk,Wv=rng.normal(size=(3,16,16))/4
    f=lambda X,m=None:att(X@Wq,X@Wk,X@Wv,m)[0]
    p=rng.permutation(8);o=[f"perm equivariance err {np.abs(f(X[p])-f(X)[p]).max():.1e}"]
    M=np.tril(np.ones((8,8),bool));Y=X.copy();Y[5:]+=1;o.append(f"causal: change in first 5 outputs {np.abs(f(Y,M)[:5]-f(X,M)[:5]).max():.1e}")
    for d in(4,64,1024):
        q=rng.normal(size=(500,d));k=rng.normal(size=(500,10,d));s=np.einsum('nd,nkd->nk',q,k)
        o.append(f"d={d}: var(qk)={s.var():.0f}; mean max weight unscaled {sm(s).max(1).mean():.2f} scaled {sm(s/math.sqrt(d)).max(1).mean():.2f}")
    return "\n".join(o)
def collapse():
    o=[]
    for name,l,m,c in(("inv only",25,0,0),("inv+var",25,25,0),("inv+var+cov",25,25,1),("inv+var+cov nu=5",25,25,5),("var+cov",0,25,1)):
        rng=np.random.default_rng(0);n=256;d=10;k=4
        Mx=np.linalg.qr(rng.normal(size=(d,d)))[0]
        W=rng.normal(size=(d,k))*.3
        def views():
            s=rng.normal(size=(n,4))*[2,1.5,1.2,1.];return [np.c_[s+.3*rng.normal(size=(n,4)),1.*rng.normal(size=(n,6))]@Mx for _ in(0,1)]
        for it in range(3000):
            xs=views();Z=[x@W for x in xs];G=np.zeros_like(W)
            for a in(0,1):
                z=Z[a]-Z[a].mean(0);g=l*2*(Z[a]-Z[1-a])/n
                S=np.sqrt(z.var(0,ddof=1)+1e-4);g=g+m*(-(S<1).astype(float)/S*z/(n-1))/k
                C=z.T@z/(n-1);np.fill_diagonal(C,0);g=g+c*4*z@C/(n-1)/k
                G+=xs[a].T@g
            W-=.005*G
        x,y=views();z=x@W;zz=z-z.mean(0);ev=np.linalg.eigvalsh(np.cov(zz.T));q=ev/ev.sum();er=np.exp(-(q*np.log(q+1e-12)).sum())
        sg=(Mx@W);frac=(sg[:4]**2).sum()/(sg**2).sum()
        o.append(f"{name}: std per dim {np.round(z.std(0),3)}, inv {np.mean(((x-y)@W)**2):.4f}, eff rank {er:.2f}/4, weight energy on 4 shared dims {frac:.3f}")
    return "\n".join(o)
def ema():
    o=["half-life steps: "+str({m:round(math.log(.5)/math.log(m),1) for m in(.9,.99,.996,.999,.9999)})]
    for name,sg,pred,tau in(("no stopgrad+predictor",0,1,None),("stopgrad, NO predictor (EMA .99)",1,0,.99),("stopgrad+predictor, EMA .99",1,1,.99),("stopgrad+predictor, no EMA",1,1,0.)):
        rng=np.random.default_rng(1);d=8;k=4;n=128;W=rng.normal(size=(d,k))*.3;Wa=W.copy();P=rng.normal(size=(k,k))*.1+.3*np.eye(k);lr=.05;wd=.01
        if not pred:P=np.eye(k)
        for it in range(4000):
            s=rng.normal(size=(n,d));x=s+.3*rng.normal(size=(n,d));y=s+.3*rng.normal(size=(n,d))
            z=x@W;h=z@P;t=y@(W if not sg else Wa);e=(h-t)/n
            gW=x.T@(e@P.T);gP=z.T@e
            if not sg:gW=gW-y.T@e
            W=W-lr*(gW+wd*W)
            if pred:P=P-lr*(gP*4+wd*P)
            if sg:Wa=tau*Wa+(1-tau)*W
        ev=np.linalg.svd(W)[1];o.append(f"{name}: singular values of W {np.round(ev,3)}")
    return "\n".join(o)
def cem():
    dt=.1;H=20;A=np.block([[np.eye(2),dt*np.eye(2)],[np.zeros((2,2)),np.eye(2)]]);B=np.r_[.5*dt*dt*np.eye(2),dt*np.eye(2)]
    goal=np.array([1.,.5,0,0]);lam=.01
    Su=np.zeros((4,2*H))
    for i in range(H):Su[:,2*i:2*i+2]=np.linalg.matrix_power(A,H-1-i)@B
    U=np.linalg.solve(Su.T@Su+lam*np.eye(2*H),Su.T@goal);J=lambda U:((U@Su.T-goal)**2).sum(-1)+lam*(U**2).sum(-1);Js=J(U[None])[0]
    o=[f"exact least-squares optimum J*={Js:.4f}"]
    for seed in range(3):
        rng=np.random.default_rng(seed);mu=np.zeros(2*H);sd=np.ones(2*H)*2;h=[]
        for it in range(30):
            X=mu+sd*rng.normal(size=(300,2*H));j=J(X);E=X[np.argsort(j)[:30]];mu=E.mean(0);sd=E.std(0)+1e-3;h.append(J(mu[None])[0])
        rs=J(2*rng.normal(size=(9000,2*H))).min()
        o.append(f"seed {seed}: CEM 300x30 elites, J(mean) after 1,5,10,30 it = {h[0]:.3f},{h[4]:.3f},{h[9]:.3f},{h[29]:.4f}; random shooting same 9000 samples {rs:.3f}")
    return "\n".join(o)
def latent():
    # obs = fixed nonlinear rendering of a 2D dot as 16x16 gaussian blob; linear encoder via PCA; linear latent dyn; CEM to goal image
    rng=np.random.default_rng(0);g=np.linspace(-1,1,16);gx,gy=np.meshgrid(g,g)
    ren=lambda p:np.exp(-((p[:,:1]-gx.ravel())**2+(p[:,1:]-gy.ravel())**2)/(2*.35**2))
    p=rng.uniform(-1,1,(4000,2));a=rng.uniform(-.2,.2,(4000,2));q=np.clip(p+a,-1,1);O,O2=ren(p),ren(q);mu=O.mean(0);V=np.linalg.svd(O[:1000]-mu,full_matrices=False)[2][:8].T
    enc=lambda o:(o-mu)@V
    z,z2=enc(O),enc(O2);F=lambda z,a:np.c_[z,a,np.ones(len(z)),(z[:,:,None]*a[:,None,:]).reshape(len(z),-1)]
    X=F(z,a);Wd=np.linalg.solve(X.T@X+1e-3*np.eye(X.shape[1]),X.T@(z2-z));res=1-((z2-z-X@Wd)**2).sum()/((z2-z-(z2-z).mean(0))**2).sum()
    ok=0;okr=0;fd=[]
    for ep in range(20):
        s=rng.uniform(-.8,.8,(1,2));gl=rng.uniform(-.8,.8,(1,2));zg=enc(ren(gl));sr=s.copy()
        for step in range(15):
            m=np.zeros((5,2));sd=np.ones((5,2))*.1
            for it in range(5):
                U=np.clip(m+sd*rng.normal(size=(200,5,2)),-.2,.2);zz=np.repeat(enc(ren(s)),200,0);J=0
                for h in range(5):zz=zz+F(zz,U[:,h])@Wd;J=J+((zz-zg)**2).sum(1)
                E=U[np.argsort(J)[:20]];m=E.mean(0);sd=E.std(0)+1e-3
            s=np.clip(s+m[0],-1,1);sr=np.clip(sr+rng.uniform(-.2,.2,(1,2)),-1,1)
        d=np.linalg.norm(s-gl);fd.append(d);ok+=d<.1;okr+=np.linalg.norm(sr-gl)<.1
    return f"dynamics R2 {res:.3f}; latent CEM success {ok}/20 (dist<.1), median final dist {np.median(fd):.3f}; random {okr}/20"
if __name__=="__main__":
    for f in(intervals,coverage,sizes,peeking,cliff,dagger,chunk,fm1d,fm2d,tokens,attn,collapse,ema,cem,latent):
        try: timed(f)
        except Exception as e: print(f.__name__,"ERR",repr(e))
