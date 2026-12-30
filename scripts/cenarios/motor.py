"""Desenhador das cenas: raios sobre formas simples, com as pedras do jogo, luzes próprias e paleta curta."""
import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path
ARTE=str(Path(__file__).resolve().parents[2]/'src/ui/arte/cenario')
W,H,HOR,F,OLHO=240,360,150,200.,2.4
f32=np.float32
_r=np.random.default_rng(7)
_T=_r.random((32,32,32)).astype(f32)
def ruido(x,y,z):
    xi,yi,zi=np.floor(x),np.floor(y),np.floor(z)
    u,v,w=x-xi,y-yi,z-zi
    u=u*u*(3-2*u);v=v*v*(3-2*v);w=w*w*(3-2*w)
    a,b,c=xi.astype(int)&31,yi.astype(int)&31,zi.astype(int)&31
    a1,b1,c1=(a+1)&31,(b+1)&31,(c+1)&31
    m=lambda p,q,t:p+(q-p)*t
    return m(m(m(_T[a,b,c],_T[a1,b,c],u),m(_T[a,b1,c],_T[a1,b1,c],u),v),m(m(_T[a,b,c1],_T[a1,b,c1],u),m(_T[a,b1,c1],_T[a1,b1,c1],u),v),w)
def fbm(x,y,z): return ruido(x,y,z)*.65+ruido(x*2.1+5,y*2.1,z*2.1+9)*.35
def acaso(*n): # por célula
    h=np.zeros_like(np.asarray(n[0],f32))
    for i,k in enumerate(n): h=h+np.asarray(k)*(12.9898,78.233,37.719)[i]
    return np.modf(np.abs(np.sin(h)*43758.5453))[0]
# formas
L=lambda *a:np.sqrt(sum(q*q for q in a))
mn,mx=np.minimum,np.maximum
def caixa(x,y,z,a,b,c,r=0):
    p,q,s=np.abs(x)-a+r,np.abs(y)-b+r,np.abs(z)-c+r
    return L(mx(p,0),mx(q,0),mx(s,0))+mn(mx(p,mx(q,s)),0)-r
def cil(x,y,z,r,h): # em pé, h = meia altura
    p,q=L(x,z)-r,np.abs(y)-h
    return mn(mx(p,q),0)+L(mx(p,0),mx(q,0))
def hexa(x,y,z,r,h):
    p,q=np.abs(x),np.abs(z)
    return mx(mx(p*.866+q*.5,q)-r,np.abs(y)-h)
def cone(x,y,z,r,h): # base em y=0, ponta em h
    return (L(x,z)-r*(1-y/h))*h/np.hypot(r,h)*.95 if False else mx((L(x,z)-r*(1-y/h))*(h/np.hypot(r,h)),-y)
def capsula(x,y,z,a,b,r):
    a=np.array(a,f32);d=np.array(b,f32)-a
    t=np.clip(((x-a[0])*d[0]+(y-a[1])*d[1]+(z-a[2])*d[2])/(d@d),0,1)
    return L(x-a[0]-d[0]*t,y-a[1]-d[1]*t,z-a[2]-d[2]*t)-r
def bola(x,y,z,r): return L(x,y,z)-r
def elip(x,y,z,a,b,c): return (L(x/a,y/b,z/c)-1)*min(a,b,c)
def gira(x,z,g): c,s=np.cos(g),np.sin(g);return c*x-s*z,s*x+c*z
def suave(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def rep(z,p): return np.mod(z+p/2,p)-p/2
def ogiva(x,y,meia,reto,k=1.25): # vão de arco ogival: negativo por dentro
    r=meia*k*1.0
    X=np.abs(x);c=r-meia
    arco=L(X+c,mx(y-reto,0))-r
    return mx(arco,-y-9)
# materiais
_tex={}
def tex(nome):
    if nome not in _tex:
        _tex[nome]=np.stack([np.asarray(Image.open(f'{ARTE}/{nome}{i}.png').convert('RGB'),f32)/255 for i in range(4)])
    return _tex[nome]
class Mat:
    def __init__(s,cor=(1,1,1),t=None,lado=1.6,luz=None,pinta=None,brilho=0,espelho=0):
        s.cor=np.array(cor,f32);s.t=t;s.lado=lado;s.luz=luz;s.pinta=pinta;s.brilho=brilho;s.espelho=espelho
    def em(s,P,Ns):
        x,y,z=P.T;n=np.abs(Ns)
        cor=np.ones((len(x),3),f32)*s.cor
        if s.t:
            ay=(n[:,1]>.6);ax=~ay&(n[:,0]>n[:,2])
            u=np.where(ax,z,x);v=np.where(ay,z,-y)
            u,v=u/s.lado,v/s.lado
            i,j=np.floor(u),np.floor(v)
            k=(acaso(i,j,ax*3.+ay)*4).astype(int)&3
            cor=cor*tex(s.t)[k,((v-j)*32).astype(int)&31,((u-i)*32).astype(int)&31]
        if s.pinta: cor=cor*s.pinta(x,y,z,Ns)
        return cor
def tri(a):return np.stack(a,-1).astype(f32)
def tabua(x,y,z,N):
    g=np.where(np.abs(N[:,1])>.6,x,y*0+x+z)
    f=acaso(np.floor(g*7),np.floor(y*1.3))*.4+.62
    return tri([f*(np.mod(g*3.5,1)>.12)]*3)*np.array([.62,.42,.25],f32)
def tora(x,y,z,N):
    f=.55+.55*ruido(x*9,y*2,z*9);return tri([f*.52,f*.36,f*.22])
def lava(x,y,z,N):
    q=fbm(x*.9,y*.9,z*.9);e=np.abs(q-.5)*6
    a=np.clip(1.15-e,0,1);b=np.clip(a*1.6-.55,0,1)
    return tri([.42+.75*a,.07+.42*a+.42*b,.02+.05*a+.32*b])
def metal(x,y,z,N): f=.7+.45*ruido(x*6,y*6,z*6);return tri([f]*3)
def osso(x,y,z,N): f=.75+.35*ruido(x*5,y*5,z*5);return tri([f*.86,f*.79,f*.62])
def ouro(x,y,z,N): f=.45+.9*acaso(np.floor(x*14),np.floor(y*14),np.floor(z*14));return tri([f*1.1,f*.78,f*.26])
def facetas(x,y,z,N): f=.6+.7*acaso(np.round(N[:,0]*4),np.round(N[:,1]*4),np.round(N[:,2]*4));return tri([f]*3)

def render(c,nome,esc=1):
    w,h=W//esc,H//esc
    X,Y=np.meshgrid((np.arange(w)+.5)*esc,(np.arange(h)+.5)*esc)
    D=np.stack([(X-W/2)/F,(HOR-Y)/F,np.ones_like(X)],-1).reshape(-1,3).astype(f32)
    D/=np.linalg.norm(D,axis=1,keepdims=True)
    O=np.zeros_like(D)+np.array([c.get('olhoX',0),OLHO,0],f32)
    longe=c.get('longe',45)
    objs=c['objs']
    def cena(P):
        x,y,z=P.T
        d=objs[0][1](x,y,z)
        for _,f in objs[1:]: d=mn(d,f(x,y,z))
        return d
    def qual(P):
        x,y,z=P.T
        return np.argmin(np.stack([f(x,y,z) for _,f in objs]),0)
    def marcha(O,D,passos,longe,t0=.05):
        t=np.full(len(D),t0,f32);viva=np.arange(len(D));bateu=np.zeros(len(D),bool)
        for _ in range(passos):
            if not len(viva):break
            d=cena(O[viva]+D[viva]*t[viva,None])
            ok=d<.0025*t[viva]+.002
            bateu[viva[ok]]=True
            t[viva]+=np.where(ok,0,d*.82).astype(f32)
            viva=viva[~ok&(t[viva]<longe)]
        return t,bateu
    E=np.array([[1,-1,-1],[-1,-1,1],[-1,1,-1],[1,1,1]],f32)
    def normal(P,e=.02):
        n=sum(k*cena(P+k*e)[:,None] for k in E)
        return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
    amb,ceu=np.array(c['ambiente'],f32),np.array(c.get('deCima',c['ambiente']),f32)
    nevoa=np.array(c['nevoa'],f32);dens=c['densidade']
    fundo=c.get('fundo')
    def cor_de(O,D,passos,volta=0):
        t,b=marcha(O,D,passos,longe)
        S=np.zeros_like(D)+nevoa
        if fundo is not None: S=fundo(D,O).astype(f32)
        i=np.where(b)[0]
        if len(i):
            P=O[i]+D[i]*t[i,None];N=normal(P);q=qual(P)
            alb=np.ones_like(P);lum=np.zeros_like(P);bri=np.zeros(len(i),f32);esp=np.zeros(len(i),f32)
            for k,(m,_) in enumerate(objs):
                s=q==k
                if s.any():
                    alb[s]=m.em(P[s],N[s]);bri[s]=m.brilho;esp[s]=m.espelho
                    if m.luz is not None: lum[s]=alb[s]*np.array(m.luz,f32)
            ao=np.ones(len(i),f32)
            for a in (.12,.35,.8): ao-=np.clip(a-cena(P+N*a),0,a)/a*.26
            ao=np.clip(ao,.12,1)
            R=(amb*(.5-.5*N[:,1:2])+ceu*(.5+.5*N[:,1:2]))*ao[:,None]
            G=np.zeros_like(P)
            for l in c['luzes']:
                v=np.array(l['p'],f32)-P;d=np.linalg.norm(v,axis=1);v/=d[:,None]+1e-6
                g=np.clip((N*v).sum(1)*.8+.2,0,1)*np.clip(1-d/l['r'],0,1)**2
                if l.get('sombra') :
                    s=np.where(g>.01)[0];tt=np.full(len(s),.08,f32);k=np.ones(len(s),f32)
                    for _ in range(26):
                        dd=cena(P[s]+N[s]*.03+v[s]*tt[:,None]);k=mn(k,np.clip(9*dd/tt,0,1));tt+=np.clip(dd,.05,1.2)
                        k=np.where(tt>d[s]-l.get('folga',.4),mx(k,0),k)
                        tt=mn(tt,d[s]-l.get('folga',.4)+.0)
                    g[s]*=.12+.88*k
                g=g*(.45+.55*ao)
                R+=g[:,None]*np.array(l['c'],f32)
                if bri.any():
                    hv=v-D[i];hv/=np.linalg.norm(hv,axis=1,keepdims=True)
                    G+=(bri*np.clip((N*hv).sum(1),0,1)**24*np.clip(1-d/l['r'],0,1)*(g>.02))[:,None]*np.array(l['c'],f32)
            C=alb*R+G+lum
            if volta==0 and esp.any():
                s=np.where(esp>0)[0];Dr=D[i][s];Nr=N[s].copy()
                Rf=Dr-2*(Dr*Nr).sum(1)[:,None]*Nr
                Cr,_=cor_de(P[s]+Nr*.05,Rf,70,1)
                fr=esp[s]*(.35+.65*(1-np.clip(-(Dr*Nr).sum(1),0,1))**2)
                C[s]=C[s]*(1-fr[:,None]*.6)+Cr*fr[:,None]
            k=np.exp(-dens*mx(t[i]-c.get('limpo',5),0))[:,None]
            S[i]=C*k+nevoa*(1-k)
        t=np.where(b,t,longe)
        # clarão no ar em volta das luzes
        for l in c['luzes']:
            if not l.get('halo'):continue
            v=O-np.array(l['p'],f32);bb=(v*D).sum(1);hh=np.sqrt(np.clip((v*v).sum(1)-bb*bb,.02,None))
            S=S+((np.arctan((t+bb)/hh)-np.arctan(bb/hh))/hh*l['halo']*.03)[:,None]*np.array(l['c'],f32)
        return S,t
    C,t=cor_de(O,D,c.get('passos',130))
    im=C.reshape(h,w,3);prof=t.reshape(h,w)
    if c.get('depois'): im=c['depois'](im,prof,X,Y)
    for ch in c.get('chamas',[]): chama(im,prof*D[:,2].reshape(h,w),esc,c.get('olhoX',0),*ch)
    if c.get('ciscos'): ciscos(im,esc,**c['ciscos'])
    im=im*c.get('expo',1);im=np.where(im>.7,.7+(1-np.exp(-(im-.7)*1.6))*.3,im)
    im=np.clip(im,0,1)**(1/c.get('gama',1.12))
    # beiradas mais escuras
    vx,vy=(X-W/2)/(W/2),(Y-H*.47)/(H*.55);im*=np.clip(1.12-.42*(vx*vx*.6+vy*vy),.25,1)[...,None]
    base=Image.fromarray((np.clip(im,0,1)*255).astype('uint8'))
    if esc==1:
        base=base.filter(ImageFilter.UnsharpMask(1,55,2))
        base=base.quantize(72,method=Image.Quantize.MEDIANCUT,kmeans=2,dither=0)
    base.save(nome+'.png',optimize=True)

def chama(im,prof,esc,ox,x,y,z,tam,cor='fogo',sem=0):
    pal={'fogo':[(.95,.32,.08),(1,.62,.16),(1,.88,.42),(1,.98,.8)],'roxa':[(.45,.16,.85),(.7,.38,1),(.88,.68,1),(1,.93,1)],'verde':[(.1,.5,.2),(.3,.85,.3),(.7,1,.5),(.95,1,.85)]}[cor]
    h,w=prof.shape;cx=(x-ox)/z*F+W/2;py=HOR-(y-OLHO)/z*F;a=tam/z*F;l=a*.36
    for j in range(max(0,int((py-a)/esc)),min(h,int(py/esc)+1)):
        for i in range(max(0,int((cx-l*1.4)/esc)),min(w,int((cx+l*1.4)/esc)+1)):
            if prof[j,i]<z-.35:continue
            v=(py-j*esc)/a;u=(i*esc+.5-cx-np.sin(v*5+sem+x*3)*l*.35*v)/l
            larg=np.sin(np.clip(v*.86+.14,0,1)*np.pi)**.8*(1-v*.35)
            q=1-abs(u)/(larg+1e-3)
            if q<=0:continue
            q=q*(1.15-v*.6);k=0 if q<.28 else 1 if q<.5 else 2 if q<.72 else 3
            im[j,i]=pal[k]
def ciscos(im,esc,n,cor,sem=1,y0=0,y1=H,tam=1):
    r=np.random.default_rng(sem)
    for _ in range(n):
        x,y=int(r.integers(0,W)/esc),int(r.integers(y0,y1)/esc);f=r.random()*.7+.3
        for a in range(tam if r.random()<.35 else 1):
            if y<im.shape[0] and x+a<im.shape[1]: im[y,x+a]=im[y,x+a]*(1-f)+np.array(cor)*f
