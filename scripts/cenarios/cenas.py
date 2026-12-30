"""Os cenários da luta em src/ui/arte/lutas: sala, corredor e guardião de cada bioma.

Só precisa rodar quando uma cena daqui muda. Exige Python com Pillow e numpy (~2 min para as 30):
    python scripts/cenarios/cenas.py                 todas
    python scripts/cenarios/cenas.py gelo-sala       só essa
"""
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from motor import *
C={}
def luz(p,c,r,halo=0,sombra=False,**k): return dict(p=p,c=c,r=r,halo=halo,sombra=sombra,**k)
def chaoDe(b,**k): return Mat(t=f'{b}/chao',lado=1.7,**k)
def muroDe(b,**k): return Mat(t=f'{b}/parede',lado=k.pop('lado',2.0),**k)
FOGO=(1.7,.95,.42)

# ---------------- GOBLINS
def gobs():
    chao=chaoDe('goblins',cor=(1.5,1.4,1.25));muro=muroDe('goblins',cor=(1.25,1.15,1.05))
    mad=Mat(pinta=tabua,cor=(1.3,1.25,1.2));tor=Mat(pinta=tora,cor=(1.3,1.25,1.2));ferro=Mat((.4,.4,.44),pinta=metal,brilho=.5)
    pano=Mat((.75,.15,.11),pinta=lambda x,y,z,N:tri([.7+.4*ruido(x*8,y*1.2,z*8)]*3));oss=Mat(pinta=osso,cor=(1.1,1.1,1.1));our=Mat(pinta=ouro,brilho=1.2)
    solo=lambda x,y,z:y-.16*fbm(x*.7,x*0,z*.7)
    # Salão do saque
    def gruta(rx,ry,rz,cz):
        return lambda x,y,z:-(L(x/rx,(y-.5)/ry,(z-cz)/rz)-1)*3.2-1.5*(fbm(x*.55,y*.55,z*.55)-.5)
    def caixas(x,y,z):
        d=np.full_like(x,9)
        for a,b,c,s,g in ((-3.5,.55,10.2,.55,.3),(-4.6,.6,9.6,.6,-.2),(-3.9,1.55,10,.45,.7),(4.5,.6,9.4,.6,.5),(-4.2,.42,8.2,.42,.1)):
            p,q=gira(x-a,z-c,g);d=mn(d,caixa(p,y-b,q,s,s,s,.03))
        return d
    barris=lambda x,y,z:np.minimum.reduce([cil(x-a,y-.65,z-c,.45+.09*np.cos((y-.65)*2.2),.65) for a,c in ((3.4,10.4),(4.3,10.8),(5,8.2))])
    monte=lambda x,y,z:(L(x-2.1,(y+.2)*1.7,z-12)-1.7)*.55-.12*ruido(x*5,y*5,z*5)
    postes=lambda x,y,z:mn(cil(np.abs(x)-2.75,y-3,z-13,.2,3.2),capsula(x,y,z,(-3.3,5.0,13),(3.3,5.2,13),.17))
    faixas=lambda x,y,z:caixa(rep(x,1.9),y-4.1+.25*np.abs(rep(x,1.9)),z-13-.08*np.sin(x*9),.5,.95,.03)
    faixas2=lambda x,y,z:mx(faixas(x,y,z),np.abs(x)-2.5)
    esta=lambda x,y,z:np.minimum.reduce([cone(x-a,-(y-9+b),z-c,.55,h) for a,b,c,h in ((-1.4,1.7,11,2.2),(.9,1.4,12,2.8),(2.6,2.2,10,2.),(-3.,2.6,10.5,1.9),(-.2,1.2,10,1.6))])
    fogu=lambda x,y,z:np.minimum.reduce([capsula(x,y,z,(-1.2+np.cos(a)*.5,.15,12+np.sin(a)*.5),(-1.2-np.cos(a)*.12,.75,12-np.sin(a)*.1),.09) for a in np.arange(5)*1.257])
    C['goblins-sala']=dict(objs=[(chao,solo),(muro,gruta(8,8.8,11,8)),(mad,caixas),(mad,barris),(our,monte),(tor,postes),(pano,faixas2),(muro,esta),(tor,fogu)],
        luzes=[luz((-1.2,1.5,11.7),(2.6,1.35,.5),13,1.2,True,folga=1),luz((0,4.5,3),(.95,.75,.5),13),luz((5.3,3,11),(1.4,.75,.3),6,.5)],
        chamas=[(-1.2,.35,12,1.7),(5.1,2.5,11,.6)],ambiente=(.08,.1,.15),deCima=(.15,.19,.27),nevoa=(.03,.035,.05),densidade=.03,limpo=9,ciscos=dict(n=26,cor=(1,.6,.2),y0=60,y1=190))
    # Túnel da mina
    curva=lambda z:.012*mx(z-6,0)**2*1.3
    tunel=lambda x,y,z:-(L((x-curva(z))/3.1,(y-1.2)/3.9)-1)*2.6-1.1*(fbm(x*.8,y*.8,z*.8)-.5)
    def esc(x,y,z):
        X=x-curva(z);Z=rep(z-1.2,4.4);p=caixa(np.abs(X)-2.35-.06*(4-y),y-1.9,Z,.19,2.2,.19)
        return mn(p,caixa(X,y-4.1,Z,2.8,.2,.22))*.9
    trilho=lambda x,y,z:caixa(np.abs(x-curva(z))-.62,y-.24,z*0,.055,.07,9)*.9
    dorm=lambda x,y,z:caixa(x-curva(z),y-.1,rep(z,.95),1.0,.09,.17)*.85
    lamp=lambda x,y,z:mx(cil(x-curva(z)-1.4,y-3.2,rep(z-1.2,8.8),.13,.2),-(z-4))
    def carro(x,y,z):
        a=x+3.0*0-1.9;return a
    def vagao(x,y,z):
        z=z-10.2;x=x-curva(10.2);e=caixa(x,y-1.05,z,.85+.12*(y-1),.55,1.0,.04);i=caixa(x,y-1.4,z,.72,.6,.85)
        r=np.minimum.reduce([L(mx(np.abs(np.abs(x)-.62)-.05,0),mx(L(y-.42,np.abs(z)-.6)-.24,0))-.01])
        return mn(mx(e,-i),r)*.85
    carga=lambda x,y,z:(L((x-curva(10.2))/1,(y-1.2)*1.3,(z-10.2)/1.1)-.72)*.7-.1*ruido(x*6,y*6,z*6)
    lz=[];ch=[]
    for z in (5.6,14.4,23.2):
        lz.append(luz((curva(z)+1.4,3.05,z-.35),(2.0,1.15,.45),8.5,.6 if z>6 else .15,z>6 and z<15,folga=.6))
    C['goblins-corredor']=dict(objs=[(chao,solo),(muro,tunel),(tor,esc),(ferro,trilho),(tor,dorm),(Mat((1,.75,.3),luz=(1.6,1.6,1.6)),lamp),(mad,vagao),(our,carga)],
        luzes=lz+[luz((0,3,1),(.7,.58,.42),10)],ambiente=(.07,.085,.13),deCima=(.13,.16,.22),nevoa=(.022,.026,.04),densidade=.05,limpo=9,longe=40)
    # Trono
    degr=lambda x,y,z:np.minimum.reduce([caixa(x,y,z-15,a,b,c,.08) for a,b,c in ((4.4,.45,4.2),(3.5,.9,3.2),(2.6,1.35,2.3))])-.07*ruido(x*3,y*3,z*3)
    trono=lambda x,y,z:np.minimum.reduce([caixa(x,y-2.0,z-14.4,.95,.7,.7,.05),caixa(x,y-3.6,z-15.1,1.1+.12*(y-3),2.0,.2,.05),caixa(np.abs(x)-1.05,y-2.7,z-14.4,.17,.3,.75,.05)])*.9
    def chifres(x,y,z):
        X=np.abs(x);d=capsula(X,y,z,(.9,5.3,15.1),(2.0,6.0,15),.2);d=mn(d,capsula(X,y,z,(2.0,6.0,15),(2.35,7.3,14.8),.13))
        for k in range(3): d=mn(d,capsula(X,y,z,(1.15,3.2+k*.8,15.1),(1.75+.1*k,3.8+k*.85,14.7),.08))
        return d
    def cranio(x,y,z):
        X=np.abs(x);d=suave(elip(x,y-6.0,z-14.9,.85,.75,.7),caixa(x,y-5.35,z-14.55,.42,.42,.4,.12),.25)
        d=mx(d,-bola(X-.36,y-5.95,z-14.2,.25));return mx(d,-caixa(rep(x,.2),y-5.02,z-14.1,.03,.2,.3))
    cran2=lambda x,y,z:np.minimum.reduce([mx(suave(bola(np.abs(x)-a,y-b,z-c,.27),caixa(np.abs(x)-a,y-b+.22,z-c+.12,.14,.14,.13,.04),.1),-bola(np.abs(np.abs(x)-a)-.1,y-b,z-c+.25,.085)) for a,b,c in ((3.9,.72,11.9),(3.2,1.14,12.4),(4.3,.25,10.5))])
    brase=lambda x,y,z:mn(mx(cone(np.abs(x)-3.7,-(y-1.75)+.0,z-10.6,.62,1.0),-bola(np.abs(x)-3.7,y-2.05,z-10.6,.5)),np.minimum.reduce([capsula(np.abs(x),y,z,(3.7+a*.5,0,10.6+b*.5),(3.7-a*.15,1.6,10.6-b*.15),.06) for a,b in ((1,.3),(-1,.3),(0,-1))]))*.9
    band=lambda x,y,z:mx(caixa(np.abs(x)-3.9,y-6,z-17.1-.12*np.sin(x*5),.95,2.5,.04),-(y-4.2+np.abs(np.abs(x)-3.9)*.0+.8*np.abs(np.modf(np.abs(x)*1.1)[0]-.5)))*.8
    ourop=lambda x,y,z:np.minimum.reduce([(L(x-a,(y-b)*1.8,z-c)-r)*.55 for a,b,c,r in ((-2.9,.5,11.9,1.0),(2.6,.45,11.6,.8),(1.7,.95,12.4,.6))])-.1*ruido(x*6,y*6,z*6)
    C['goblins-guardiao']=dict(objs=[(chao,solo),(muro,gruta(9.5,11.5,13.5,8)),(muro,degr),(mad,trono),(oss,chifres),(oss,cranio),(oss,cran2),(ferro,brase),(pano,band),(our,ourop)],
        luzes=[luz((-3.7,2.9,10.4),(2.5,1.25,.45),11,1.1,True,folga=.9),luz((3.7,2.9,10.4),(2.5,1.25,.45),11,1.1,True,folga=.9),luz((0,6,8.5),(1.1,.7,.45),12),luz((0,4,2),(.6,.5,.4),11)],
        chamas=[(-3.7,1.75,10.6,1.5),(3.7,1.75,10.6,1.5,'fogo',2)],ambiente=(.08,.09,.14),deCima=(.15,.17,.25),nevoa=(.045,.035,.045),densidade=.025,limpo=11,ciscos=dict(n=34,cor=(1,.6,.2),y0=20,y1=190))

# ---------------- VULCÃO
def vulc():
    chao=chaoDe('vulcao',cor=(1.05,.95,.95));muro=Mat((.62,.6,.72),t='vulcao/teto',lado=2.6);bas=Mat((.42,.4,.5),pinta=lambda x,y,z,N:tri([.6+.7*ruido(x*3,y*1.2,z*3)]*3))
    lav=Mat(pinta=lava,luz=(1.25,1.2,1.1));oss=Mat(pinta=lambda x,y,z,N:osso(x,y,z,N)*(.55+.6*ruido(x*2.2,y*2.2,z*2.2)[:,None])*np.where(np.abs(fbm(x*2,y*2,z*2)-.5)<.018,.45,1)[:,None],cor=(.95,.88,.86))
    def queda(x,y,z,N):
        q=ruido(x*3.2+z,y*.28,z*1.5)*.7+ruido(x*7,y*.55,z*2)*.3;a=np.clip(q*2.6-.55,0,1);b=np.clip(a*1.7-.8,0,1)
        return tri([.62+.55*a,.13+.42*a+.4*b,.03+.06*a+.3*b])
    que=Mat(pinta=queda,luz=(1.1,1.05,1))
    LV=(2.4,.85,.22)
    # Lago de lava
    borda=lambda x,z:1.5*(fbm(x*.55,x*0,z*.55)-.5)
    plat=lambda x,y,z:mx(y-.12*fbm(x,x*0,z),L(x/1.25,z-3.5)-6.0-borda(x,z)*1.6)*.75
    lago=lambda x,y,z:y+1.05
    gru=lambda x,y,z:-(L(x/9.5,(y+.5)/10.5,(z-9)/14)-1)*4-2.*(fbm(x*.45,y*.45,z*.45)-.5)
    def colunas(x,y,z):
        d=np.full_like(x,9)
        for a,c,r,h in ((-3.9,11,.62,2.9),(-5.,11.6,.75,5.4),(-3.0,12.2,.55,1.3),(3.6,10.8,.62,2.3),(4.7,11.6,.78,5.),(3.0,12.4,.55,1.),(-1.2,16,.8,.4),(1.6,14.6,.9,.0),(0.4,18.,.8,1.2)): d=mn(d,hexa(x-a,y+2-h/2-.6,z-c,r,2+h/2))
        return d*.95
    fio=lambda x,y,z,a,c,l:(caixa(x-a-.12*np.sin(y*.9+a),y-6,z-c-.1*np.sin(x*6),l+.22*np.exp(-mx(y+.8,0)*.9)+.08*np.sin(y*1.7+a),9,.22,.15))*.75
    casc=lambda x,y,z:mn(fio(x,y,z,-2.35,17.2,.85),fio(x,y,z,2.5,17.5,.42))
    casc2=lambda x,y,z:fio(x,y,z,3.5,17.9,.2)
    esta=lambda x,y,z:np.minimum.reduce([cone(x-a,-(y-10.6+b),z-c,.75,h) for a,b,c,h in ((-2.4,1.7,13,3.4),(2.9,1.7,13,2.9),(-.3,1.,12,2.4),(-4.6,2.6,11,2.6),(5,2.6,11.5,3.))])*.9
    C['vulcao-sala']=dict(objs=[(chao,plat),(lav,lago),(muro,gru),(bas,colunas),(que,casc),(que,casc2),(bas,esta)],
        luzes=[luz((-2.3,3,15.6),(3.0,1.2,.34),14,1.3),luz((2.6,3,15.8),(2.2,.85,.24),12,.8),luz((0,-.3,12.6),(2.2,.75,.2),9,.5),luz((-7,-.2,7),LV,7,.4),luz((7,-.2,7),LV,7,.4),luz((0,5,3),(.95,.68,.58),12)],
        ambiente=(.3,.12,.1),deCima=(.17,.17,.25),nevoa=(.24,.075,.05),densidade=.028,limpo=10,expo=1.35,ciscos=dict(n=46,cor=(1,.55,.15),y0=20,y1=230,tam=2))
    # Ponte
    ponte=lambda x,y,z:mx(np.abs(x)-1.75-.5*(fbm(x*0,y*1.2,z*1.1)-.5)-.9*mx(3.5-z,0),mx(y-.1*fbm(x,x*0,z),-(y+.55-.0)-.5*(np.abs(rep(z-9,9))/4.5)**2*-1-.5))*.7
    pilar=lambda x,y,z:caixa(x,y+3,rep(z-4.5,9),1.1+.16*mx(-y,0),3,.7,.1)*.8
    gar=lambda x,y,z:-(np.abs(x)-6.4-.22*y*np.sign(4-y)*.6)*.75-2.*(fbm(x*.5,y*.4,z*.5)-.5)
    teto=lambda x,y,z:9.6-y-2.4*(fbm(x*.5,y*.5,z*.5)-.3)
    rio=lambda x,y,z:y+3.6
    marcos=lambda x,y,z:mx(np.minimum(hexa(np.abs(x)-1.6,y-.5,rep(z-1.5,4.5),.24,.6),mx(L(np.abs(x)-1.6,y-1.25,rep(z-1.5,4.5))-.27,-9)),4-z)*.9
    fim=lambda x,y,z:mx(caixa(x,y-4,z-26,9,9,1),-ogiva(x,y,1.7,2.4))*.9-.25*(fbm(x*.8,y*.8,z*.8)-.5)
    quedas=lambda x,y,z:caixa(rep(z-4.5,12)-.12*np.sin(y*.9),y-3,np.abs(x)-5.1,.75,9,.3,.15)*.7
    C['vulcao-corredor']=dict(objs=[(chao,ponte),(bas,pilar),(muro,gar),(muro,teto),(lav,rio),(bas,marcos),(muro,fim),(que,quedas)],
        luzes=[luz((-4.6,-2,8),LV,10,.5),luz((4.6,-2,8),LV,10,.5),luz((-4.6,2,18.4),LV,10,1),luz((4.6,2,18.4),LV,10,1),luz((0,3,29),(2.6,1.3,.5),9,1.3),luz((0,5,2),(1.,.75,.62),12)],
        ambiente=(.36,.13,.1),deCima=(.17,.17,.25),nevoa=(.26,.08,.05),densidade=.03,limpo=9,longe=50,expo=1.35,ciscos=dict(n=40,cor=(1,.55,.15),y0=20,y1=260,tam=2))
    # Cratera do dragão
    arena=lambda x,y,z:mx(y-.12*fbm(x,x*0,z),L(x/1.3,z-5)-8.2-borda(x,z)*1.4)*.75
    def costelas(x,y,z):
        X=np.abs(x);d=np.full_like(x,9)
        for k in range(6):
            zc=9.6+k*1.25;r=3.5+.75*np.sin((k+1.2)/6*3.1);e=1.15
            q=L(X/1,(y-1.4)/e)-r
            t=L(q,z-zc-.15*(y-2))-(.17+.05*np.clip(y/5,0,1))
            d=mn(d,mx(t,-(X-.0*y)-0))
        zz=np.clip(np.round((z-9.6)/1.25),0,5)*1.25+9.6;yy=5.0+.72*np.sin(((zz-9.6)/1.25+1.2)/6*3.1)
        d=mn(d,caixa(x,y-yy,z-zz,.3,.26,.34,.1));d=mn(d,capsula(x,y,z,(0,5.4,9.8),(0,5.5,16.5),.16));d=mn(d,mx(cone(x,(y-yy-.1),z-zz-.1,.2,1.15),-(y-yy)))
        return d*.75
    def cranio(x,y,z):
        k=1.45;x,y,z=(x-.35)/k,(y-1.75)/k,(z-12.7)/k;x,z=gira(x,z,-.72);X=np.abs(x);f=np.clip((-z-.3)/2.2,0,1)
        d=suave(elip(x,y-1.0,z-.1,.74,.56,.8),caixa(x,y-.78+.12*f,z+1.25,.46-.2*f,.27-.06*f,1.15,.12),.28)
        d=mx(d,-elip(X-.52,y-1.1,z+.5,.27,.2,.32));d=mx(d,-elip(X-.17,y-.98,z+2.25,.09,.08,.2));d=mx(d,-elip(X-.7,y-.85,z-.25,.2,.22,.3))
        d=mn(d,mx(caixa(X-.36+.17*f,y-.12,z+1.2,.33-.1*f,.1,1.35,.06),-caixa(x,y-.2,z+1.1,.2,.3,1.1))) # queixo
        dz=rep(z+1.3,.24);d=mn(d,mx(L(X-.36+.17*f,dz)-.085*np.clip((y-.24)/.3,0,1),mx(mx(y-.62,.24-y),np.abs(z+1.35)-.95)))
        d=mn(d,mn(capsula(X,y,z,(.45,1.4,.4),(.8,1.85,1.3),.17),capsula(X,y,z,(.8,1.85,1.3),(.78,2.5,2.0),.09)))
        return mn(d,capsula(X,y,z,(.62,1.0,.5),(1.15,1.15,1.1),.09))*.72*k
    rocha=lambda x,y,z:(L(x/1.9,(y+.2)/1.35,(z-12.8)/1.8)-1.5)*1.1-.9*(fbm(x,y,z)-.5)
    aros=lambda x,y,z:(mx(-(L(x,z-9)-13.5-.55*mx(y,0)-3.4*(fbm(x*.35,y*.35,z*.35)-.5)),y-8.6-4.5*fbm(x*.3,x*0,z*.3)-.9*np.sin(x*.7)))*.6
    fogos=lambda x,y,z:mn(caixa(x+5.6-.1*np.sin(y),y-3,z-18.4,.5+.12*np.exp(-y),5.6,.3,.2),caixa(x-5.4-.1*np.sin(y*1.2),y-3,z-18.6,.7+.12*np.exp(-y),4.6,.3,.2))*.75
    def ceu(D,O):
        x,y=D[:,0]/D[:,2],D[:,1]/D[:,2];n=fbm(x*5+3,y*7,x*0+2);n2=fbm(x*11,y*15,x*0+7);k=np.clip((n*.7+n2*.3)*1.8-.45,0,1);g=np.clip(1-(y-.3)*1.5,0,1)
        a=np.array([.1,.035,.055]);b=np.array([.95,.3,.1])
        return a+(b-a)*(k*g*.85+.15*g*g)[:,None]
    C['vulcao-guardiao']=dict(objs=[(chao,arena),(lav,lago),(muro,aros),(oss,costelas),(Mat(pinta=osso,cor=(1.3,1.2,1.1)),cranio),(muro,rocha),(que,fogos)],fundo=ceu,
        luzes=[luz((0,1,17.5),LV,14,1.3,True),luz((-8,.3,9),LV,9,.5),luz((8,.3,9),LV,9,.5),luz((-6,2,17.5),LV,8,.4),luz((5,2,18),LV,8,.4),luz((2.5,5.2,5),(1.9,1.25,.95),13,0,True),luz((-2.5,1,9),(1.8,.6,.2),6)],
        ambiente=(.28,.12,.11),deCima=(.28,.19,.24),nevoa=(.32,.1,.06),densidade=.02,limpo=12,expo=1.2,ciscos=dict(n=60,cor=(1,.6,.2),y0=0,y1=240,tam=2))

# ---------------- ELFOS
def elf():
    chao=chaoDe('elfos',cor=(.72,.68,.85),espelho=.55);muro=muroDe('elfos',cor=(1.5,1.35,1.6));ped=Mat((.4,.31,.52),t='elfos/chao',lado=1.7,brilho=.3);ped.cor=np.array((.75,.6,.95),f32)
    cris=Mat((.62,.3,1),pinta=facetas,luz=(1.05,1.05,1.05),brilho=1);prata=Mat((.62,.58,.74),pinta=metal,brilho=1.2)
    pano=Mat((.36,.12,.5),pinta=lambda x,y,z,N:tri([.7+.4*ruido(x*8,y*1.2,z*8)]*3))
    RX=(1.35,.65,2.1);LUA=(.7,1.15,1.7)
    def cristal(x,y,z,lista):
        d=np.full_like(x,9)
        for a,b,c,r,h,i,j in lista:
            X=x-a-(y-b)*i;Z=z-c-(y-b)*j;p=np.abs(X)*.866+np.abs(Z)*.5
            q=mx(mx(p,np.abs(Z))-r,(mx(p,np.abs(Z))+(y-b-h)*.45)*.9);d=mn(d,mx(q,-(y-b)))
        return d*.75
    def feixe(x,y,z,r): # coluna em feixe
        a=np.arctan2(z,x);return L(x,z)-r-.06*np.cos(a*8)
    def coluna(x,y,z,r,alto):
        d=feixe(x,y,z,r);d=mn(d,cil(x,y-.25,z,r+.3,.3));return mn(d,mx(cil(x,y-alto,z,r+.1+.0,.25),-9))*.85
    def lua(D,O):
        x,y=D[:,0]/D[:,2],D[:,1]/D[:,2];b=np.array([.05,.04,.13])+np.array([.16,.1,.34])*np.clip(1-np.abs(y-.1)*1.3,0,1)[:,None]
        b=b+np.array([.2,.12,.4])*np.clip(fbm(x*5,y*8,x*0)*1.7-.7,0,1)[:,None]
        s=acaso(np.floor(x*200),np.floor(y*200))>.985;b[s]+=np.array([.6,.55,.85])
        return b
    def fundoLua(cx,cy,r):
        def f(D,O):
            b=lua(D,O);x,y=D[:,0]/D[:,2]-cx,D[:,1]/D[:,2]-cy;d=L(x,y)
            b+=np.array([.5,.45,.85])*np.clip(1-d/(r*3.4),0,1)[:,None]**2*.8
            m=d<r;q=fbm(x*22,y*22,x*0);b[m]=np.array([.93,.9,1.05])*(.72+.4*q[m])[:,None];return b
        return f
    piso=lambda x,y,z:y+0*x
    # Salão
    par=lambda x,y,z:mx(caixa(x,y-5,z-17,12,9,.6),-ogiva(rep(x,3.7),y-1.1,1.15,3.0,1.6))*.9
    lados=lambda x,y,z:mx(7.4-np.abs(x),z-17.4)
    grade=lambda x,y,z:mx(mn(np.abs(rep(x,3.7))-.05,np.abs(rep(y-1.1,1.5))-.05),mx(np.abs(z-17)-.08,ogiva(rep(x,3.7),y-1.1,1.15,3.0,1.6)))*.9
    cols=lambda x,y,z:coluna(np.abs(x)-4.4,y,mn(np.abs(z-13.2),np.abs(z-8.2)),.48,7.5)
    def aboba(x,y,z): # nervuras do teto
        X=np.abs(x);return mn(mx(np.abs(L(X-.0,mx(y-6.0,0))-4.6)-.2,mx(np.abs(np.minimum(np.abs(z-13.2),np.abs(z-8.2)))-.26,5.6-y)),9.8-y+.0*x)*.85
    cr1=lambda x,y,z:cristal(x,y,z,[(-3.3,0,11.2,.36,2.5,-.1,.0),(-3.85,0,10.9,.28,1.6,-.3,0),(-2.8,0,10.9,.22,1.2,.25,-.1),(3.4,0,11.4,.38,2.7,.1,0),(2.85,0,11.0,.25,1.4,-.25,-.1),(3.9,0,10.9,.24,1.2,.3,-.1)])
    fonte=lambda x,y,z:np.minimum.reduce([mx(cil(x,y-.35,z-13.5,1.7,.35),-cil(x,y-.75,z-13.5,1.45,.3)),cil(x,y-.8,z-13.5,.2,.9),mx(cone(x,-(y-2),z-13.5,.9,.6),-bola(x,y-2.35,z-13.5,.6))])*.9
    cr2=lambda x,y,z:cristal(x,y,z,[(0,1.7,13.5,.27,1.5,0,0),(.32,1.7,13.4,.17,.8,.25,0),(-.3,1.7,13.4,.17,.9,-.25,0)])
    C['elfos-sala']=dict(objs=[(chao,piso),(muro,par),(muro,lados),(prata,grade),(ped,cols),(ped,aboba),(cris,cr1),(ped,fonte),(cris,cr2)],fundo=lambda D,O:fundoLua(.215,.2,.05)(D,O)*np.array([1.5,2.1,2.3]),
        luzes=[luz((-3.2,1.8,10.2),RX,8,.6),luz((3.2,1.8,10.4),RX,8,.6),luz((0,2.7,12.9),RX,9,.9,True,folga=1.2),luz((0,5.5,14.5),LUA,13,.5),luz((0,4.5,3),(.72,.62,.92),12)],
        ambiente=(.15,.1,.23),deCima=(.17,.13,.27),nevoa=(.06,.035,.12),densidade=.03,limpo=10,ciscos=dict(n=26,cor=(.8,.6,1),y0=60,y1=220))
    # Galeria
    P=5.0
    arcos=lambda x,y,z:mx(mx(np.abs(rep(z-2.5,P))-.3,-ogiva(x,y,2.6,3.0,1.35)),-(z-2))*.85
    pcol=lambda x,y,z:coluna(np.abs(x)-2.75,y,rep(z-2.5,P),.34,3.1)
    lad=lambda x,y,z:mx(mx(-(np.abs(x)-3.3),np.abs(x)-4.),-ogiva(rep(z,P),y-.9,1.2,1.9,1.6))*.85
    fechado=lambda x,y,z:mx(-(np.abs(x)-3.8),-9+0*x)
    nich=lambda x,y,z:mx(cristal(np.abs(x)-3.55,y,rep(z,P),[(0,.9,0,.23,1.5,0,0),(-.05,.9,.33,.15,.8,0,.25),(-.05,.9,-.33,.15,.9,0,-.25)]),-(z-3))
    cab=lambda x,y,z:7.4-y
    tapete=lambda x,y,z:caixa(x,y-.0,z-20,.95,.03,30)
    fimg=lambda x,y,z:mx(caixa(x,y-4,z-31,9,9,.5),-ogiva(x,y,1.5,2.4,1.5))
    C['elfos-corredor']=dict(objs=[(chao,piso),(ped,arcos),(ped,pcol),(muro,lad),(muro,fechado),(cris,nich),(muro,cab),(Mat((1,1,1),pinta=lambda x,y,z,N:np.where((np.abs(np.abs(x)-.78)<.07)[:,None]|((np.abs(rep(z,1.8))*1.0+np.abs(x))<.3)[:,None],np.array([.85,.72,.5],f32),np.array([.42,.1,.4],f32)*(.75+.4*ruido(x*8,y,z*8))[:,None])),tapete),(muro,fimg)],fundo=fundoLua(0,.05,.04),
        luzes=[luz((s*3.,1.9,z),RX,5.2,.35) for z in (5,10,15,20) for s in (-1,1)]+[luz((0,2.5,34),LUA,12,1.),luz((0,3.5,1.5),(.75,.62,.95),9)],
        ambiente=(.12,.08,.18),deCima=(.14,.1,.22),nevoa=(.075,.045,.15),densidade=.04,limpo=9,longe=48)
    # Altar da lua
    rosa=lambda x,y,z:mx(caixa(x,y-6,z-18.5,13,11,.5),-(L(x,y-7.4)-3.3))*.95
    def raios(x,y,z):
        X,Y=x,y-7.4;r=L(X,Y);a=np.arctan2(Y,X);s=np.abs(rep(a,np.pi/4))*r-.09
        d=mn(mn(s,np.abs(r-1.25)-.09),np.abs(r-3.25)-.16)
        q=np.abs(L(X-np.cos(np.round(a/(np.pi/4)-.5)*np.pi/4+np.pi/8)*2.25,Y-np.sin(np.round(a/(np.pi/4)-.5)*np.pi/4+np.pi/8)*2.25)-.62)-.06
        return mx(mn(d,q),mx(np.abs(z-18.3)-.14,r-3.4))*.8
    esc=lambda x,y,z:np.minimum.reduce([caixa(x,y,z-17,3.9-.55*k,.28*(k+1),5.0-.75*k,.03) for k in range(5)])
    altar=lambda x,y,z:mn(caixa(x,y-1.95,z-15.6,1.25,.55,.45,.03),caixa(x,y-2.55,z-15.6,1.5,.1,.6,.03))
    def estatua(x,y,z): # guardiã encapuzada com lança
        X=np.abs(x)-4.3;Z=z-13.4;d=caixa(X,y-.45,Z,.85,.45,.85,.05)
        d=mn(d,mx(L(X,Z)-.62+.1*(y-.9)-.04*np.cos(np.arctan2(Z,X)*9),mx(.8-y,y-4.1)))
        d=suave(d,elip(X,y-3.85,Z,.62,.35,.42),.2);d=suave(d,elip(X,y-4.55,Z,.33,.45,.36),.15);d=mx(d,-elip(X+.0,y-4.5,Z+.33,.2,.3,.2))
        d=mn(d,capsula(X,y,Z,(-.72,.9,-.5),(-.72,5.6,-.5),.06));X2=np.abs(X+.72)
        return mn(d,mx(X2+np.abs(y-5.9)*.35-.2,np.abs(Z+.5)-.05))*.8
    pil=lambda x,y,z:mn(coluna(np.abs(x)-3.95,y,z-17.6,.42,10.6),coluna(np.abs(x)-7,y,z-15,.6,10))
    cr3=lambda x,y,z:cristal(np.abs(x),y,z,[(3.0,0,11.0,.24,1.5,.1,0),(3.35,0,10.8,.17,.9,.3,-.1),(2.75,0,10.8,.14,.7,-.25,-.1),(5.6,0,12.2,.4,2.4,.05,0),(6.1,0,11.8,.28,1.6,.2,0)])
    velas=lambda x,y,z:np.minimum.reduce([cil(np.abs(x)-a,y-2.65-h,z-15.5,.07,h) for a,h in ((1.25,.22),(1.05,.14),(.85,.18))])
    tap=lambda x,y,z:mx(esc(x,y,z)-.03,np.abs(x)-.8)
    def feixes(im,prof,X,Y): # luar que desce pela rosácea
        cx,cy=120,150-(7.4-OLHO)/18.5*F
        a=np.arctan2(X-cx,Y-cy);k=np.clip(1-np.abs(a)/.75,0,1)*(.55+.45*np.sin(a*26))*np.clip((Y-cy)/60,0,1)*np.clip(1-(Y-cy)/230,0,1)
        return im+k[...,None]*np.array([.17,.15,.3])
    C['elfos-guardiao']=dict(objs=[(chao,piso),(muro,rosa),(Mat((.5,.72,.85),pinta=metal,brilho=1.2),raios),(ped,esc),(ped,altar),(ped,estatua),(ped,pil),(cris,cr3),(Mat((.9,.85,.95)),velas),(pano,tap)],fundo=fundoLua(0,.27,.105),depois=feixes,
        luzes=[luz((0,8,15),(1.1,1.15,1.8),15,.4),luz((-3,1.5,10.4),RX,6.5,.5),luz((3,1.5,10.4),RX,6.5,.5),luz((-6.5,2,12),RX,8,.4),luz((6.5,2,12),RX,8,.4),luz((0,3.5,14.7),(1.4,.95,.75),4.5,.25),luz((0,6,3),(.7,.6,.95),14,0,True)],
        chamas=[(s*a,2.65+2*h,15.5,.42,'roxa') for s in (-1,1) for a,h in ((1.25,.22),(1.05,.14),(.85,.18))],
        ambiente=(.13,.09,.2),deCima=(.18,.14,.3),nevoa=(.06,.04,.13),densidade=.022,limpo=12,ciscos=dict(n=30,cor=(.85,.75,1),y0=60,y1=230))
# ---------------- CATACUMBAS
VERDE=(.55,1.5,.75);VELA=(1.7,1.15,.55)
def feixe_reto(x,y,z,r,alto): # coluna redonda com base e capitel
    d=mn(L(x,z)-r-.035*np.cos(np.arctan2(z,x)*10),caixa(x,y-.22,z,r+.22,.22,r+.22,.03));return mn(d,caixa(x,y-alto,z,r+.2,.2,r+.2,.03))*.85
def caveira(x,y,z,r): # olhando para a câmera
    d=mn(bola(x,y,z,r),caixa(x,y+r*.85,z-r*-.0+r*.15,r*.5,r*.42,r*.5,.02))
    d=mx(d,-bola(np.abs(x)-r*.4,y+r*.05,z+r*.85,r*.32));return mx(d,-bola(x,y+r*.45,z+r*.95,r*.14))
def catac():
    b='catacumbas';chao=chaoDe(b,cor=(2.1,2.05,2.2));muro=muroDe(b,cor=(1.05,1.05,1.1));lisa=Mat((.85,.88,.95),t=b+'/teto',lado=1.7)
    oss=Mat(pinta=osso,cor=(1.05,1.05,.95));cera=Mat((.95,.88,.7),luz=(.25,.2,.12));ferro=Mat((.35,.35,.4),pinta=metal,brilho=.5);bron=Mat((.75,.55,.3),pinta=metal,brilho=.8)
    piso=lambda x,y,z:y+0*x
    def tumba(x,y,z,g=0,aberta=0):
        x,z=gira(x,z,g);d=mx(caixa(x,y-.5,z,.72,.5,1.45,.03),-caixa(x,y-.8,z,.56,.6,1.28));d=mn(d,caixa(x,y-.12,z,.85,.12,1.6,.02))
        X,Z=gira(x-aberta,z,aberta*.35);return mn(d,mn(caixa(X,y-1.1,Z,.8,.1,1.52,.03),elip(X,y-1.2,Z,.42,.16,1.1)))*.9
    fundo=lambda x,y,z:mx(caixa(x,y-5,z-15.4,12,9,.7),-mx(np.abs(np.abs(x)-3.2)-.85,mx(np.abs(rep(y-1.6,1.7))-.55,y-6)))
    ocos=lambda x,y,z:z*0+16.6-z
    cran=lambda x,y,z:mx(caveira(rep(x-.2,.62),rep(y-1.35-.0,1.7)+.12,z-15.2,.25),mx(np.abs(np.abs(x)-3.2)-.8,mx(y-6,.6-y)))*.8
    arco=lambda x,y,z:mx(mx(np.abs(rep(z-4.6,5))-.32,-ogiva(x,y,4.4,3.2,1.12)),4.-z)*.85
    lado=lambda x,y,z:6.0-np.abs(x);teto=lambda x,y,z:8.6-y
    tums=lambda x,y,z:np.minimum.reduce([tumba(x-2.55,y,z-10.6,.45),tumba(x+2.6,y,z-10.9,-.5,.55),tumba(x,y,z-13.2,1.57)])
    vl=[(-1.2,0,12.0,.5),(-1.45,0,11.8,.32),(1.25,0,12.0,.42),(1.5,0,12.2,.6),(-.5,1.3,13.1,.25),(.55,1.3,13.1,.35)]
    velas=lambda x,y,z:np.minimum.reduce([cil(x-a,y-e-h/2,z-c,.085,h/2) for a,e,c,h in vl])
    C['catacumbas-sala']=dict(objs=[(chao,piso),(muro,fundo),(muro,ocos),(oss,cran),(lisa,arco),(muro,lado),(muro,teto),(lisa,tums),(cera,velas)],
        luzes=[luz((-1.3,1.2,11.3),VELA,10,.5,True,folga=.6),luz((1.4,1.3,11.4),VELA,10,.5),luz((0,2.6,12.6),VELA,9,.4),luz((-2.6,1.6,10.4),VERDE,6,.6),luz((0,5,4),(.95,1.,1.2),15),luz((0,4.5,13),(.5,.55,.75),7)],
        chamas=[(a,e+h,c,.42) for a,e,c,h in vl],ambiente=(.09,.1,.13),deCima=(.16,.18,.23),nevoa=(.035,.045,.05),densidade=.03,limpo=9,expo=1.4,ciscos=dict(n=18,cor=(.6,.8,.7),y0=60,y1=200))
    # Ossário
    par=lambda x,y,z:mx(3.35-np.abs(x),-mx(np.abs(rep(y-1.5,1.5))-.52,mx(np.abs(rep(z,4.4))-1.65,y-3.9)))
    prat=lambda x,y,z:4.1-np.abs(x)
    def crl(x,y,z):
        X=np.abs(x);k=caveira(rep(z,.5),rep(y-1.5,1.5)+.24,-(X-3.62)*-1,.23)
        return mx(k,mx(np.abs(rep(z,4.4))-1.6,y-3.9))*.75
    ossos=lambda x,y,z:mx(L(rep(y-.1,.17),rep(z,.17))-.07,mx(3.5-np.abs(x),mx(np.abs(rep(y-1.5,1.5)-.28)-.2,mx(y-3.9,np.abs(rep(z,4.4))-1.6))))*.8
    abob=lambda x,y,z:-(L(x,mx(y-3.0,0))-3.5)*.9
    arcs=lambda x,y,z:mx(mx(np.abs(rep(z-2.2,4.4))-.26,-(L(x,mx(y-3.0,0))-3.0)),2.-z)*.85
    lant=lambda x,y,z:mx(np.minimum(caixa(np.abs(x)-2.75,y-2.75,rep(z-2.2,4.4)+.45,.12,.18,.12,.02),9),3-z)
    fim=lambda x,y,z:mx(caixa(x,y-3,z-29,6,6,.4),-ogiva(x,y,1.1,2.1,1.2))
    C['catacumbas-corredor']=dict(objs=[(chao,piso),(muro,par),(muro,prat),(oss,crl),(oss,ossos),(muro,abob),(lisa,arcs),(Mat((1,.8,.4),luz=(1.5,1.5,1.5)),lant),(muro,fim)],
        luzes=[luz((s*2.5,2.7,z),VELA,6.2,.35) for z in (6,10.4,14.8,19.2) for s in (-1,1)]+[luz((0,2,31),VERDE,9,1.1),luz((0,3,1.5),(.75,.75,.85),9)],
        ambiente=(.08,.09,.12),deCima=(.13,.14,.18),nevoa=(.03,.045,.045),densidade=.045,limpo=9)
    # Ceifador
    estr=lambda x,y,z:np.minimum.reduce([caixa(x,y,z-15,4.2-.6*k,.3*(k+1),3.6-.6*k,.03) for k in range(4)])
    def ceif(x,y,z):
        Z=z-15.4;t=np.clip((y-1.2)/4.4,0,1);d=(L(x,Z*1.15)-(1.55-.75*t)-.07*np.cos(np.arctan2(Z,x)*11))*.75;d=mx(d,mx(1.1-y,y-5.6))
        d=suave(d,elip(x,y-5.5,Z,1.15,.5,.65),.35);d=suave(d,elip(x,y-6.5,Z,.62,.85,.62),.25);d=mx(d,-elip(x,y-6.35,Z+.5,.4,.58,.5))
        d=mn(d,capsula(np.abs(x),y,Z,(1.0,5.3,0),(1.45,3.9,-.75),.26));return d*.85
    rosto=lambda x,y,z:caveira(x,y-6.4,z-15.25,.36)
    foice=lambda x,y,z:mn(capsula(x,y,z,(1.55,1.2,14.4),(1.35,7.9,14.6),.08),mx(mx(L(x-.1,y-5.6)-2.55,-(L(x+.15,y-5.05)-2.6)),mx(np.abs(z-14.6)-.06,x-1.5)))*.8
    asas=lambda x,y,z:mx(caixa(x,y-5,z-18.4,11,9,.6),-ogiva(x,y-1,2.7,5.2,1.25))
    fds=lambda x,y,z:19.6-z
    cols=lambda x,y,z:mn(feixe_reto(np.abs(x)-4.3,y,z-16.8,.5,9.5),feixe_reto(np.abs(x)-4.9,y,z-11.8,.5,9.5))
    piras=lambda x,y,z:mn(mx(cone(np.abs(x)-2.75,-(y-1.65),z-11.4,.5,1.5),-bola(np.abs(x)-2.75,y-1.85,z-11.4,.4)),cil(np.abs(x)-2.75,y-.08,z-11.4,.42,.08))*.9
    pil=lambda x,y,z:np.minimum.reduce([caveira(np.abs(x)-a,y-b,z-c,.27) for a,b,c in ((3.5,.26,11.7),(4.0,.26,11.5),(3.75,.68,11.7),(3.3,.24,12.3),(4.4,.26,12))])
    C['catacumbas-guardiao']=dict(objs=[(chao,piso),(lisa,estr),(Mat((.62,.66,.74),pinta=metal),ceif),(oss,rosto),(ferro,foice),(muro,asas),(muro,fds),(lisa,cols),(bron,piras),(oss,pil),(muro,teto if 0 else (lambda x,y,z:12-y))],
        luzes=[luz((-2.75,2.6,11.1),VERDE,10,1,True,folga=.8),luz((2.75,2.6,11.1),VERDE,10,1,True,folga=.8),luz((0,4,18.7),(.5,1.4,.75),6,.7),luz((0,8.5,10),(.75,.85,1.1),12),luz((0,4,2),(.6,.65,.8),11)],
        chamas=[(s*2.75,1.6,11.4,1.35,'verde',s) for s in (-1,1)],ambiente=(.08,.1,.12),deCima=(.15,.18,.23),nevoa=(.03,.055,.05),densidade=.028,limpo=11,expo=1.25,ciscos=dict(n=26,cor=(.5,1,.65),y0=20,y1=200))

# ---------------- GELO
AZUL=(.6,1.15,1.6)
def gelo():
    b='gelo';chao=chaoDe(b,cor=(1.35,1.3,1.25));neve=Mat((.62,.72,.84),pinta=lambda x,y,z,N:tri([.85+.2*ruido(x*6,y*6,z*6)]*3))
    muro=Mat((.6,.68,.82),t=b+'/chao',lado=2.6);lago_=Mat((.35,.62,.82),pinta=lambda x,y,z,N:tri([np.where(np.abs(fbm(x*.8,y,z*.8)-.5)<.012,1.9,.75+.3*fbm(x,y,z))]*3),espelho=.75)
    cri=Mat((.55,.85,1.05),pinta=facetas,luz=(.28,.32,.36),brilho=1.1);pal=Mat((.62,.8,.95),t=b+'/parede',lado=1.8,brilho=.4)
    def aurora(D,O):
        x,y=D[:,0]/D[:,2],D[:,1]/D[:,2];c=np.array([.03,.06,.15])+np.array([.05,.13,.22])*np.clip(1-y*1.3,0,1)[:,None]
        c[acaso(np.floor(x*200),np.floor(y*200))>.985]+=.55
        f=np.exp(-((y-.47-.1*np.sin(x*5+1)-.05*np.sin(x*13))/.12)**2)*(.6+.4*np.sin(x*60+np.sin(x*9)*3));g=np.exp(-((y-.68-.07*np.sin(x*4+3))/.09)**2)*(.6+.4*np.sin(x*48))
        return c+f[:,None]*np.array([.1,.75,.5])+g[:,None]*np.array([.4,.25,.75])
    def agulhas(l):
        return lambda x,y,z:np.minimum.reduce([mx(hexa(x-a-(y-0)*i,y,z-c,0,99)*0+mx(np.abs(x-a-y*i)*.866+np.abs(z-c)*.5,np.abs(z-c))-r*(1-y/h),-y)*.85 for a,c,r,h,i in l])
    solo=lambda x,y,z:y-.18*fbm(x*.7,x*0,z*.7)
    cav=lambda x,y,z:-(L(x/7.5,(y-.4)/9,(z-8)/11.5)-1)*3-1.7*(fbm(x*.5,y*.5,z*.5)-.5)
    furo=lambda f:lambda x,y,z:mx(f(x,y,z),-(L(x-.6,z-14.5)-1.5-.5*(fbm(x,y,z)-.5)))
    esta=lambda l:lambda x,y,z:np.minimum.reduce([cone(x-a,-(y-e),z-c,r,h) for a,e,c,r,h in l])*.9
    # Lago congelado
    marg=lambda x,y,z:(y-.32*np.clip((L(x/1.25,z-10.2)-2.9-.8*fbm(x*.9,x*0,z*.9))*1.4,-.4,1)-.04)*.7
    lag=lambda x,y,z:y-.02
    ag=agulhas([(-3.4,11,.55,3.4,-.12),(-4.1,10.6,.4,2.1,-.3),(-2.8,11.6,.34,1.7,.2),(3.3,11.6,.6,4.0,.1),(4.1,11,.42,2.4,.28),(2.7,12,.3,1.5,-.2),(.5,16,.7,2.4,.05),(-.8,16.2,.5,1.5,-.2)])
    C['gelo-sala']=dict(objs=[(neve,marg),(lago_,lag),(muro,furo(cav)),(cri,ag),(cri,esta([(-1.8,8.6,12,.5,3.),(.0,8.9,11,.4,2.2),(2.2,8.6,12.5,.55,3.4),(-3.5,7.9,10.5,.45,2.3),(3.9,7.8,10.5,.45,2.2),(1.1,8.9,10,.3,1.5)]))],fundo=lambda D,O:D*0+np.array([.75,.95,1.1]),
        luzes=[luz((.6,7.5,13.4),(1.5,1.9,2.2),14,1.1,True),luz((-3.4,1.6,10),AZUL,6,.4),luz((3.3,1.8,10.4),AZUL,6,.4),luz((0,4.5,3),(.75,.85,1.),12)],
        ambiente=(.12,.18,.27),deCima=(.22,.3,.42),nevoa=(.09,.16,.25),densidade=.03,limpo=9,expo=1.2,ciscos=dict(n=60,cor=(.9,.97,1),y0=0,y1=300))
    # Fenda
    cur=lambda z:.9*np.sin(z*.22)-.9*np.sin(.9)
    fen=lambda x,y,z:-(np.abs(x-cur(z)*np.clip((z-4)/8,0,1))-2.3-.1*y-.55*np.sin(y*1.1+z*.35))*.6-.9*(fbm(x*.6,y*.5,z*.6)-.5)
    bloc=agulhas([(-2.5,7.4,.5,2.0,-.15),(-2.9,8,.4,3.,.0),(2.7,9.4,.5,2.6,.12),(2.3,10,.35,1.4,-.1),(-1.9,13.5,.5,2.4,-.1),(3.1,15,.5,3,.1)])
    ponte=lambda x,y,z:mn(caixa(x,y-7.6-.08*x*x*-1,z-12,5,.35,.9,.2),caixa(x,y-6.6,z-19,5,.4,1.1,.2))*.7-.3*(fbm(x,y,z)-.5)
    pp=lambda x,y,z:np.minimum.reduce([cone(x-a,-(y-e),z-c,.22,h) for a,e,c,h in ((-1.6,7.4,11.6,1.9),(-.9,7.4,11.8,1.1),(.2,7.4,11.6,1.6),(1.1,7.4,11.8,2.2),(1.9,7.4,11.6,1.2),(-.4,6.3,18.6,1.8),(.8,6.3,18.6,1.4))])*.9
    C['gelo-corredor']=dict(objs=[(neve,solo),(muro,fen),(cri,bloc),(neve,ponte),(cri,pp)],fundo=lambda D,O:np.array([.3,.5,.72])+np.array([.45,.42,.35])*np.clip(1-D[:,1:2]/D[:,2:3]*1.2,0,1),
        luzes=[luz((0,9,8),(1.2,1.55,1.9),14,0,True),luz((0,3,24),(1.5,1.9,2.2),14,1.2),luz((-2.3,1.2,6.9),AZUL,5,.3),luz((2.4,1.2,8.9),AZUL,5,.3),luz((0,4,2),(.7,.8,.95),10)],
        ambiente=(.13,.2,.3),deCima=(.26,.35,.48),nevoa=(.26,.4,.55),densidade=.035,limpo=8,ciscos=dict(n=80,cor=(.95,1,1),y0=0,y1=320))
    # Trono da rainha
    degr=lambda x,y,z:np.minimum.reduce([hexa(x,y,z-15.2,4.4-.75*k,.32*(k+1)) for k in range(4)])*.95
    tro=lambda x,y,z:np.minimum.reduce([caixa(x,y-1.8,z-14.7,.85,.6,.7,.05),caixa(np.abs(x)-.95,y-2.3,z-14.7,.16,.45,.7,.04)])
    enc=lambda x,y,z:np.minimum.reduce([mx(mx(np.abs(np.abs(x)-a-(y-1.2)*i)*.9+np.abs(z-15.5)*.5,np.abs(z-15.5))-r*(1-(y-1.2)/h),1.2-y)*.85 for a,r,h,i in ((0,.62,6.4,0),(.62,.5,5.2,.09),(1.15,.42,4.1,.2),(1.6,.34,3.,.34),(2.0,.26,1.9,.55))])
    pils=lambda x,y,z:np.minimum.reduce([hexa(np.abs(x)-a,y,z-c,.5-.02*mn(y,8),9)*.9 for a,c in ((4.0,17),(4.3,12.2))])
    ag2=agulhas([(-5.4,15.5,.8,6,-.05),(5.4,15.5,.8,6.6,.05),(-7,18,1.2,9,-.05),(7,18,1.2,8,.05),(-3.1,11.3,.3,1.4,-.2),(-3.6,11.2,.3,2.0,-.1),(3.1,11.3,.3,1.6,.2),(3.6,11.1,.3,2.1,.1)])
    mont=lambda x,y,z:mx((y-3.2-4.5*fbm(x*.16+3,x*0,z*0)-1.5*fbm(x*.6,x*0,z*0)),26-z)*.55
    plano=lambda x,y,z:y+0*x
    C['gelo-guardiao']=dict(objs=[(Mat((.62,.8,.92),t=b+'/parede',lado=1.9,espelho=.45),plano),(pal,degr),(pal,tro),(cri,enc),(pal,pils),(cri,ag2),(neve,mont)],fundo=aurora,longe=60,
        luzes=[luz((0,3.6,13.6),AZUL,9,.8),luz((0,6,17),(.7,1.5,1.5),10,.6),luz((-3.3,1.5,10.6),AZUL,6,.35),luz((3.3,1.5,10.6),AZUL,6,.35),luz((3,8,4),(1.1,1.25,1.5),16,0,True)],
        ambiente=(.12,.17,.27),deCima=(.2,.32,.42),nevoa=(.08,.16,.24),densidade=.018,limpo=12,ciscos=dict(n=80,cor=(.95,1,1),y0=0,y1=320))

# ---------------- RUÍNAS
SOL=(1.7,1.6,1.15);TEAL=(.35,1.25,1.05)
def raiosDeLuz(cx,forca,cor):
    def f(im,prof,X,Y):
        a=np.arctan2(X-cx,Y+60);k=np.clip(1-np.abs(a)/.42,0,1)*(.5+.5*np.sin(a*38+1))*np.clip(1-Y/330,0,1)
        return im+(k*forca)[...,None]*np.array(cor)
    return f
def ruin():
    b='ruinas';chao=chaoDe(b,cor=(1.5,1.4,1.35));muro=muroDe(b,cor=(.95,1.,.98));ent=Mat((1.5,1.55,1.4),t=b+'/teto',lado=1.8);mar=Mat((.72,.78,.72),pinta=lambda x,y,z,N:tri([.55+.6*fbm(x*3,y*2,z*3)]*3)*np.where((fbm(x*1.4,y*1.1,z*1.4)>.56)[:,None],np.array([.45,.85,.45]),1))
    agua=Mat((.14,.42,.42),pinta=lambda x,y,z,N:tri([.7+.5*fbm(x*.7,y,z*1.6)]*3)*np.where(np.abs(ruido(x*1.6,y,z*4)-.5)<.02,1.8,1)[:,None],espelho=.8)
    fol=Mat((.42,.72,.3),pinta=lambda x,y,z,N:tri([.45+.95*acaso(np.floor(x*9),np.floor(y*9),np.floor(z*9))]*3));bron=Mat((.55,.62,.42),pinta=metal,brilho=.8)
    cai=Mat((.62,.95,.95),pinta=lambda x,y,z,N:tri([.55+.8*ruido(x*7,y*.6,z*7)]*3),luz=(.3,.36,.36))
    ceu=lambda D,O:np.array([.5,.82,.78])+np.array([.35,.2,.05])*np.clip(D[:,1:2]/D[:,2:3],0,1)
    cip=lambda l:lambda x,y,z:np.minimum.reduce([mx(L(x-a-.12*np.sin(y*2.3+a),z-c-.08*np.cos(y*2))-.09-.05*np.sin(y*9),y*0+mx(e-y,-9)) for a,c,e in l])*.7
    quebrada=lambda x,y,z,r,h:mx(feixe_reto(x,y,z,r,9),y-h-.35*np.sin(x*7)*np.cos(z*6)-.25*np.sin(x*3))*.9
    # Salão alagado
    agu=lambda x,y,z:y+.12
    lajes=lambda x,y,z:mx(y-.06*fbm(x*2,x*0,z*2),L(x*.85,z-2.8)-6.0-1.6*(fbm(x*.9,x*0,z*.9)-.5))*.8
    cols=lambda x,y,z:np.minimum.reduce([quebrada(x-a,y,z-c,.5,h) for a,c,h in ((-3.5,11,9),(3.6,11.4,4.0),(-3.9,16,9),(3.9,16.3,9),(1.5,14.6,1.5))])
    cai_=lambda x,y,z:(L(*(lambda X,Z:(y-.35,Z))(*gira(x+1.4,z-13.4,.5)))-.5-.03*np.cos(np.arctan2(y-.35,gira(x+1.4,z-13.4,.5)[1])*10))
    caid=lambda x,y,z:mx(cai_(x,y,z),np.abs(gira(x+1.4,z-13.4,.5)[0])-1.5)*.85
    fun=lambda x,y,z:mx(caixa(x,y-5,z-20,12,18,.7),-mn(ogiva(rep(x,4.4),y-.4,1.35,3.2,1.2),L(x-1.,y-9.2)-1.7-.5*fbm(x,y,z)))*.9
    lad=lambda x,y,z:7.2-np.abs(x)
    C['ruinas-sala']=dict(objs=[(chao,lajes),(agua,agu),(mar,cols),(mar,caid),(muro,fun),(muro,lad),(fol,cip([(-2.6,12,3.2),(-3.0,11.4,1.6),(2.6,14,4.6),(-1.3,19.2,4.9),(2.1,19.2,5.4),(3.2,15.6,3.4),(-4.6,11.3,2)]))],fundo=ceu,depois=raiosDeLuz(135,.3,(.8,.95,.7)),
        luzes=[luz((1.5,8,12.5),SOL,15,.5,True),luz((0,3,18.8),(.9,1.6,1.4),9,.9),luz((0,.6,12),TEAL,8,.2),luz((0,5,3),(.8,.88,.8),13)],
        ambiente=(.1,.17,.16),deCima=(.2,.27,.25),nevoa=(.09,.2,.19),densidade=.03,limpo=9,expo=1.3,ciscos=dict(n=24,cor=(.8,1,.8),y0=30,y1=210))
    # Aqueduto
    P=5.2
    cam=lambda x,y,z:mx(caixa(x,y+.6,z*0,1.75,.6,1,.04),-9)-.03*fbm(x*2,y,z*2)
    agb=lambda x,y,z:y+.75
    parA=lambda x,y,z:mx(4.6-np.abs(x),-ogiva(rep(z,P),y-1.6,1.1,1.8,1.2))*.9
    atr=lambda x,y,z:5.6-np.abs(x)
    arc=lambda x,y,z:mx(mx(np.abs(rep(z-2.6,P))-.35,-ogiva(x,y+.8,4.0,4.2,1.1)),4-z)*.85
    colA=lambda x,y,z:mx(feixe_reto(np.abs(x)-2.35,y+1,rep(z-2.6,P),.3,5.),4-z)
    qued=lambda x,y,z:mx(caixa(np.abs(x)-4.55,y-.9,rep(z,P),.1+.07*np.exp(-(y+.7)),1.8,.55+.1*np.exp(-(y+.7)*2),.08),3-z)*.75
    tet=lambda x,y,z:mx(8-y,-(L(x,rep(z,P))-1.2))
    fimA=lambda x,y,z:mx(caixa(x,y-3,z-30,7,8,.4),-ogiva(x,y,1.7,2.4,1.2))
    C['ruinas-corredor']=dict(objs=[(chao,cam),(agua,agb),(muro,parA),(muro,atr),(mar,arc),(mar,colA),(cai,qued),(muro,tet),(muro,fimA),(fol,cip([(-1.5,7.6,5.),(1.8,7.6,4.6),(.6,12.8,5.4),(-2.2,12.9,4.4)]))],fundo=ceu,
        luzes=[luz((0,7,z),SOL,8.5,.3,z<12) for z in (5.2,10.4,15.6)]+[luz((0,3,32),(1.2,1.9,1.6),12,1.2),luz((-3.8,1,10.4),TEAL,5,.3),luz((3.8,1,10.4),TEAL,5,.3),luz((0,4,1.5),(.75,.85,.78),9)],
        ambiente=(.09,.16,.15),deCima=(.17,.24,.22),nevoa=(.12,.25,.23),densidade=.035,limpo=9,expo=1.15)
    # Templo submerso: cabeça de pedra do deus do mar
    def cab(x,y,z):
        X=np.abs(x);Z=z-16.4;d=suave(elip(x,y-5.,Z,1.9,2.5,1.7),caixa(x,y-3.2,Z+.4,1.15,1.0,1.1,.3),.6)
        d=mx(d,-elip(X-.75,y-5.35,Z+1.75,.5,.27,.55));d=suave(d,caixa(X-.8,y-5.95,Z+1.62,.62,.17,.25,.1),.15);d=suave(d,mx(caixa(x,y-4.75,Z+1.75,.25+.05*(5.4-y),.75,.42,.1),-9),.15)
        d=mx(d,-elip(x,y-3.45,Z+1.6,.82,.5,.75))
        for k in range(5): d=suave(d,capsula(X,y,z,(.18+k*.28,3.0-.0*k,15.3+.12*k),(.3+k*.42+.12*np.sin(k*2),.6+.18*k,14.9+.2*k),.26),.12)
        for k in range(3): d=mn(d,capsula(X,y,z,(.0+k*.75,7.2-.25*k*k,16.2),(.0+k*1.0,8.9-.55*k,16.2),.2))
        return d*.8
    quei=lambda x,y,z:mx(caixa(x,y-1.8,z-14.55-.1*(y-1.8),.55+.1*np.exp(-y),1.75,.12,.08),y-3.35)*.7
    base=lambda x,y,z:mx(np.minimum.reduce([caixa(x,y+.2,z-16.5,4.6,.75,2.6,.04),caixa(x,y+.2,z-16.8,3.8,1.2,2.,.04)]),-9)
    tri_=lambda x,y,z:np.minimum.reduce([cil(np.abs(x)-3.5,y-3,z-13.2,.09,3.4),caixa(np.abs(x)-3.5,y-6.2,z-13.2,.55,.08,.07),cil(np.abs(np.abs(x)-3.5)-.5,y-6.7,z-13.2,.07,.55),cone(np.abs(np.abs(x)-3.5)-.5,y-7.2,z-13.2,.14,.4),cone(np.abs(x)-3.5,y-6.4,z-13.2,.16,1.4),caixa(np.abs(x)-3.5,y-.1,z-13.2,.4,.3,.4)])*.9
    fun2=lambda x,y,z:mx(caixa(x,y-5,z-20.5,13,18,.6),-ogiva(rep(x,5.2),y-1.5,1.6,4.6,1.2))
    C['ruinas-guardiao']=dict(objs=[(chao,lajes),(agua,agu),(mar,cab),(cai,quei),(ent,base),(bron,tri_),(muro,fun2),(muro,lambda x,y,z:9-np.abs(x)),(fol,cip([(-4.4,18,3),(4.5,18,2.4),(-2.8,19.8,5.6),(2.9,19.8,5)])),(Mat((.6,1,.9),luz=(1.6,1.7,1.6)),lambda x,y,z:bola(np.abs(x)-.75,y-5.32,z-15.05,.17))],fundo=ceu,depois=raiosDeLuz(120,.28,(.75,.95,.75)),
        luzes=[luz((2.5,9,10),SOL,15,.0,True),luz((-3,4,11),(.75,1.1,1.),10),luz((0,4,19.4),(.9,1.7,1.5),9,.9),luz((0,1,12.8),TEAL,7,.4),luz((0,5,3),(.72,.82,.76),12)],
        ambiente=(.1,.18,.17),deCima=(.18,.26,.25),nevoa=(.08,.2,.19),densidade=.025,limpo=11,expo=1.35,ciscos=dict(n=30,cor=(.75,1,.9),y0=30,y1=220))

# ---------------- BOSQUE
def bosq():
    b='bosque';chao=chaoDe(b,cor=(1.05,1.15,1.));casca=Mat((1.15,1.1,1.05),pinta=lambda x,y,z,N:tora(x,y,z,N)*np.where((fbm(x*1.2,y*.8,z*1.2)>.57)[:,None],np.array([.75,1.35,.7]),1))
    copa=Mat((.8,1.05,.75),t=b+'/parede',lado=2.2);fol=Mat((.36,.62,.27),pinta=lambda x,y,z,N:tri([.4+1.*acaso(np.floor(x*8),np.floor(y*8),np.floor(z*8))]*3))
    cog=Mat((.35,.95,.85),pinta=facetas,luz=(.75,.8,.8));talo=Mat((.8,.82,.7));ped=Mat((.62,.68,.62),pinta=lambda x,y,z,N:tri([.55+.6*fbm(x*3,y*3,z*3)]*3)*np.where((fbm(x*2.2,y*2,z*2.2)>.56)[:,None],np.array([.6,1.1,.5]),1))
    LUZC=(.45,1.35,1.15);LUAR=(1.05,1.35,1.3)
    solo=lambda x,y,z:(y-.28*fbm(x*.6,x*0,z*.6))*.85
    def tronco(x,y,z,r,inc=0):
        x=x-inc*y;a=np.arctan2(z,x);R=r*(1+.9*np.exp(-y*1.1)*(.65+.35*np.cos(a*5+r*9)))+.07*np.cos(a*9+y*.6);return (L(x,z)-R)*.6
    def mata(l): return lambda x,y,z:np.minimum.reduce([tronco(x-a,y,z-c,r,i) for a,c,r,i in l])
    longe_=lambda x,y,z:mx((L(rep(x+np.round(z/4)*1.3,2.7),rep(z,4))-.33)*.7,17.5-z)
    def cogs(l,parte):
        def f(x,y,z):
            d=np.full_like(x,9)
            for a,c,h,r in l:
                q=mx(elip(x-a,y-h,z-c,r,r*.62,r),h-.02-y) if parte else cil(x-a,y-h/2,z-c,r*.22,h/2)
                d=mn(d,q)
            return d*.85
        return f
    dossel=lambda x,y,z:(8.2-.03*(z-6)**2*0-y-2.6*(fbm(x*.5,y*.5,z*.5)-.35)-1.2*(fbm(x*1.7,y*1.7,z*1.7)-.5))*.55
    ceuV=lambda D,O:np.array([.1,.24,.22])+np.array([.25,.4,.33])*np.clip(1-np.abs(D[:,0:1]/D[:,2:3]-.12)*1.8,0,1)*np.clip(1-np.abs(D[:,1:2]/D[:,2:3]-.25)*1.6,0,1)
    arb=lambda l:lambda x,y,z:np.minimum.reduce([(bola(x-a,(y-.1)*1.1,z-c,r)-.45*(fbm(x*2.5,y*2.5,z*2.5)-.4))*.6 for a,c,r in l])
    lc=[(-2.7,11,.75,.55),(-3.3,10.6,.45,.36),(-2.2,10.6,.35,.26),(2.9,11.6,1.0,.7),(3.6,11,.55,.42),(2.3,11,.32,.25),(.3,16,.8,.6)]
    C['bosque-sala']=dict(objs=[(chao,solo),(casca,mata([(-4.6,12.5,1.0,-.04),(4.9,13,1.15,.05),(-2.2,17,.6,.03),(2.6,17.6,.7,-.02),(-6.5,9,1.1,0)])),(casca,longe_),(copa,dossel),(talo,cogs(lc,0)),(cog,cogs(lc,1)),(fol,arb([(-4.4,10.3,.8),(4.8,10.6,.9),(-1,17,1.),(1.4,18,.9),(-3.6,15,1.1),(3.8,15.6,1.1)]))],fundo=ceuV,depois=raiosDeLuz(140,.26,(.6,1,.75)),
        luzes=[luz((1.5,8,11),LUAR,14,0,True),luz((-2.7,1.2,10.4),LUZC,6.5,.5),luz((2.9,1.5,10.9),LUZC,7,.5),luz((.3,1.4,15.3),LUZC,5,.4),luz((1,4,20),(.6,1.2,.95),9,.6),luz((0,5,3),(.72,.82,.68),12)],
        ambiente=(.08,.14,.13),deCima=(.15,.24,.21),nevoa=(.07,.16,.14),densidade=.035,limpo=9,expo=1.45,ciscos=dict(n=34,cor=(.8,1,.45),y0=50,y1=230,tam=2))
    # Trilha das raízes
    def raiz(x,y,z):
        k=np.round((z-6.5)/3.4);k=np.clip(k,0,6);Z=z-6.5-k*3.4;j=np.sin(k*2.3)*.45;a=np.arctan2(y+.4,x-j)
        r=L(x-j,(y+.4)*.82)-3.15-.3*np.sin(k*4)-.15*np.sin(a*5+k);e=.3+.12*np.cos(a*3+k);return (L(r,Z-.5*np.sin(a*2+k))-e)*.62
    parV=lambda x,y,z:mx(-(L(x,(y+.4)*.8)-4.2)-1.3*(fbm(x*.9,y*.9,z*.9)-.45),3-z)*.6
    lt=[(-2.4,7.4,.5,.4),(-2.7,8,.32,.25),(2.5,9.6,.62,.48),(2.2,9.1,.3,.22),(-2.4,13,.6,.5),(2.4,16.5,.6,.5)]
    ped_=lambda x,y,z:(caixa(rep(x+.3*np.sin(np.round(z/1.5)*2),9),y-.13,rep(z,1.5),.72,.12,.5,.1)-.05*fbm(x*3,y,z*3))*.8
    C['bosque-corredor']=dict(objs=[(chao,solo),(casca,raiz),(copa,parV),(talo,cogs(lt,0)),(cog,cogs(lt,1)),(ped,ped_)],fundo=lambda D,O:D*0+np.array([.45,.78,.6]),longe=36,
        luzes=[luz((0,3,30),(1.1,2.,1.5),15,1.5),luz((-2.3,1,7),LUZC,5.5,.35),luz((2.3,1.1,9),LUZC,6,.4),luz((-2.2,1.1,12.6),LUZC,5.5,.35),luz((0,5,10),(.6,.85,.6),8),luz((0,3.5,1.5),(.85,.92,.75),10)],
        ambiente=(.07,.12,.11),deCima=(.13,.2,.17),nevoa=(.12,.25,.19),densidade=.04,limpo=8,expo=1.25,ciscos=dict(n=34,cor=(.85,1,.45),y0=40,y1=230,tam=2))
    # Árvore anciã
    def anc(x,y,z):
        X=np.abs(x);Z=z-16.5;a=np.arctan2(Z,x);R=2.35+2.3*np.exp(-y*.75)*(.6+.4*np.cos(a*7))+.13*np.cos(a*13+np.sin(y)*.8)+.05*(y-4)**2*(y>4)*.35
        d=(L(x,Z)-R)*.55
        d=mx(d,-elip(X-.85-.12*(y-4.9),y-4.75,Z+2.2,.55,.36,1.));d=mx(d,-(L(x/1.25,(y-2.6-.18*np.abs(x))/.72,(Z+2.4)/1.2)-1)*.7)
        d=suave(d,capsula(X,y,Z,(.3,5.1,-2.35),(1.6,5.7,-2.),.2),.2);d=suave(d,capsula(x,y,Z,(0,4.7,-2.3),(0,3.7,-2.75),.24),.25)
        for p,q,r in (((1.7,6.6,0),(4.6,8.6,-1.5),.5),((4.6,8.6,-1.5),(5.6,11,-2),.3),((2.5,1.0,-1.5),(4.4,.1,-4.),.42)): d=suave(d,capsula(X,y,Z,p,q,r),.35)
        return d*.9
    olh=lambda x,y,z:mn(bola(np.abs(x)-.88,y-4.72,z-14.75,.24),elip(x,y-2.6,z-15.6,1.1,.6,.3))
    menir=lambda x,y,z:(np.minimum.reduce([caixa(np.abs(x)-a,y-h/2,z-c,.36-.05*y,h/2,.25,.12) for a,c,h in ((3.3,11.4,2.1),(4.9,12.6,2.9))])-.1*fbm(x*2,y*2,z*2))*.8
    runa=lambda x,y,z:mx(mn(caixa(np.abs(x)-3.3,y-1.2,z-11.1,.04,.45,.09),caixa(np.abs(np.abs(x)-3.3)-.1,y-1.35+np.abs(np.abs(np.abs(x)-3.3)-.1),z-11.1,.1,.04,.09)),-9)
    lg=[(-2.5,12.2,.42,.35),(-2.1,12.4,.28,.2),(2.6,12.3,.5,.4)]
    C['bosque-guardiao']=dict(objs=[(chao,solo),(casca,anc),(Mat((.75,1,.35),luz=(1.5,1.6,1.4)),olh),(ped,menir),(cog,runa),(copa,lambda x,y,z:mx(dossel(x,y-1.6,z),-9)),(casca,longe_),(talo,cogs(lg,0)),(cog,cogs(lg,1)),(fol,arb([(-5.6,15,1.3),(5.8,15,1.4)]))],fundo=ceuV,depois=raiosDeLuz(120,.16,(.6,1,.75)),
        luzes=[luz((0,2.7,13.6),(1.1,1.7,.55),6,.5),luz((0,4.8,13.6),(1.1,1.7,.55),4,.3),luz((3,8.5,7),LUAR,15,0,True),luz((-3.4,1.5,10.5),LUZC,6,.35),luz((3.4,1.5,10.5),LUZC,6,.35),luz((0,5,3),(.68,.78,.65),12),luz((0,5,21),(.6,1.2,.95),9,.4)],
        ambiente=(.08,.14,.13),deCima=(.16,.25,.22),nevoa=(.06,.15,.13),densidade=.028,limpo=11,expo=1.45,ciscos=dict(n=40,cor=(.8,1,.45),y0=30,y1=230,tam=2))

# ---------------- CIDADELA
RAIO=(.75,1.2,1.9);FORJA=(2.3,1.05,.35)
def cida():
    b='cidadela';chao=chaoDe(b,cor=(1.05,1.08,1.15),brilho=.25);muro=Mat((1.5,1.55,1.7),t=b+'/parede',lado=2.2,brilho=.3);pla=Mat((1.3,1.32,1.45),t=b+'/teto',lado=1.7,brilho=.4)
    aco=Mat((.52,.56,.64),pinta=metal,brilho=1.1);cob=Mat((.78,.47,.27),pinta=metal,brilho=1.1);esc_=Mat((.2,.21,.25),pinta=metal,brilho=.5);fogo_=Mat(pinta=lava,luz=(1.4,1.35,1.2));ele=Mat((.6,.85,1),luz=(1.7,1.75,1.8))
    piso=lambda x,y,z:y+0*x
    def eng(x,y,z,cx,cy,cz,r,n,g=0,e=.16):
        X,Y=x-cx,y-cy;R=L(X,Y);a=np.arctan2(Y,X)+g;d=R-r-.13*r**.5*np.clip(np.cos(a*n)*3,-1,1);d=mx(d,-(mx(R-r*.72,r*.3-R)));d=mn(d,mx(np.abs(np.sin(a*2.5))*R-.1*r-.05,R-r*.8));return mx(mx(d,-(R-r*.12)),np.abs(z-cz)-e)*.75
    # Forja
    fun=lambda x,y,z:caixa(x,y-5,z-17.5,12,9,.5)
    en1=lambda x,y,z:np.minimum.reduce([eng(x,y,z,-2.35,6.7,16.6,1.75,14),eng(x,y,z,.55,8.0,16.5,1.25,10,.15),eng(x,y,z,2.6,6.5,16.6,1.3,11,.2)])
    forn=lambda x,y,z:mx(np.minimum.reduce([caixa(x,y-1.9,z-15.6,2.0,1.9,1.4,.08),caixa(x,y-4.1,z-15.8,1.4-.25*(y-4.1),.5,1.1,.05),cil(x,y-8,z-16,.55,4)]),-mx(ogiva(x,y-.6,1.15,1.1,1.1),z-15.9))*.9
    boca=lambda x,y,z:caixa(x,y-1.2,z-15.75,1.15,1.1,.15)-.15*fbm(x*3,y*3,z*3)
    grad=lambda x,y,z:mx(mn(np.abs(rep(x,.46))-.05,np.abs(y-1.6)-.05),mx(ogiva(x,y-.6,1.2,1.1,1.1),np.abs(z-14.15)-.06))
    big=lambda x,y,z:np.minimum.reduce([caixa(x-a,y-.35,z-c,.3,.35,.25,.03) for a,c in ((-2.8,11.2),(3.0,11.6))]+[caixa(x-a,y-.88,z-c,.62-.25*np.clip((.95-y)*3,0,1),.2,.27,.03) for a,c in ((-2.8,11.2),(3.0,11.6))]+[cone(*gira(x-a-.55*s,(y-.95),1.57*s)[:2],z-c,.18,.55)+0*x for a,c,s in ()])
    lam=lambda x,y,z:caixa(x+2.8,y-1.13,z-11.2,.42,.05,.08)
    tub=lambda x,y,z:np.minimum.reduce([cil(np.abs(x)-4.5,y-5,z-16,.34,6),cil(np.abs(x)-5.3,y-5,z-15.4,.24,6),L(y-9.3,z-15)-.26,cil(np.abs(x)-4.5,rep(y,2.2),z-16,.44,.1)])
    cor_=lambda l:lambda x,y,z:np.minimum.reduce([mx(mn(L(L(x-a,rep(y,.44))-.12,z-c)-.045,L(L(z-c,rep(y+.22,.44))-.12,x-a)-.045),e-y) for a,c,e in l])*.85
    C['cidadela-sala']=dict(objs=[(chao,piso),(muro,fun),(cob,en1),(pla,forn),(fogo_,boca),(esc_,grad),(aco,big),(fogo_,lam),(cob,tub),(esc_,cor_([(-1.7,12.5,4.4),(1.9,12.5,3.7),(3.3,12.8,5.2)])),(muro,lambda x,y,z:7.4-np.abs(x)),(pla,lambda x,y,z:10.5-y)],
        luzes=[luz((0,1.9,13.4),FORJA,12,1.2,True,folga=1),luz((-2.8,1.6,10.9),FORJA,4,.3),luz((-3,8,12),(.75,.95,1.3),11),luz((3,8,12),(.75,.95,1.3),11),luz((0,5,3),(.85,.92,1.05),13)],
        ambiente=(.11,.12,.16),deCima=(.17,.2,.27),nevoa=(.05,.05,.07),densidade=.028,limpo=10,ciscos=dict(n=30,cor=(1,.65,.25),y0=70,y1=200,tam=2))
    # Galeria de tubos
    P=4.2
    oct_=lambda x,y,z:-mx(np.abs(x)-3.3,mx(np.abs(y-2.8)-2.8,(np.abs(x)+np.abs(y-2.8))*.707-3.55))
    cos_=lambda x,y,z:mx(mx(np.abs(rep(z-2,P))-.24,-(mx(np.abs(x)-2.85,mx(np.abs(y-2.6)-2.6,(np.abs(x)+np.abs(y-2.6))*.707-3.2)))),3-z)
    tubs=lambda x,y,z:np.minimum.reduce([L(np.abs(x)-2.95,y-1.0)-.2,L(np.abs(x)-3.0,y-1.6)-.13,L(np.abs(x)-1.75,y-5.0)-.2,mx(L(np.abs(x)-2.95,y-1.0)-.28,np.abs(rep(z,1.4))-.07)])
    lamp=lambda x,y,z:mx(caixa(np.abs(x)-2.95,y-3.0,rep(z,P),.1,.5,.14,.04),4-z*0-0*z-4+(3-z)*0+(3-z))
    gr=lambda x,y,z:mx(mn(np.abs(rep(x,.3))-.035,np.abs(rep(z,.3))-.035),mx(np.abs(x)-1.0,np.abs(y-.02)-.03))
    fim=lambda x,y,z:mx(caixa(x,y-3,z-27,6,6,.4),-(L(x,y-2.6)-1.75))
    por=lambda x,y,z:eng(x,y,z,0,2.6,27.6,1.7,12)
    C['cidadela-corredor']=dict(objs=[(chao,piso),(muro,oct_),(pla,cos_),(cob,tubs),(ele,lamp),(aco,gr),(pla,fim),(cob,por)],fundo=lambda D,O:D*0+np.array([.5,.85,1.3]),
        luzes=[luz((s*2.6,3,z),RAIO,6,.3) for z in (4.2,8.4,12.6,16.8) for s in (-1,1)]+[luz((0,2.7,26),RAIO,9,.8),luz((0,3.4,1.5),(.85,.9,1.),9)],
        ambiente=(.09,.1,.14),deCima=(.13,.15,.2),nevoa=(.05,.075,.12),densidade=.038,limpo=9)
    # Reator
    bas=lambda x,y,z:np.minimum.reduce([cil(x,y-.0,z-15.5,3.9-.7*k,.35*(k+1)) for k in range(3)])
    pin=lambda x,y,z:np.minimum.reduce([capsula(np.abs(x),y,z,(1.9,.9,15.5),(2.35,3.2,15.5),.28),capsula(np.abs(x),y,z,(2.35,3.2,15.5),(1.35,5.0,15.5),.22),cil(x,y-1.35,z-15.5,.8,.35),mx(cone(x,-(y-9.2),z-15.5,1.1,1.9),-9),cil(x,y-10.5,z-15.5,1.1,1.4)])*.9
    orb=lambda x,y,z:bola(x,y-4.5,z-15.5,1.08)
    aneis=lambda x,y,z:np.minimum.reduce([L(L(x,(y-4.5)*np.cos(g)-(z-15.5)*np.sin(g))-r,(y-4.5)*np.sin(g)+(z-15.5)*np.cos(g))-.1 for g,r in ((1.25,1.65),(-.35,1.95))])
    tes=lambda x,y,z:np.minimum.reduce([cil(np.abs(x)-a,y-1.9,z-c,.2,1.9) for a,c in ((3.3,11.8),(4.6,15.5))]+[cil(np.abs(x)-a,y-.3,z-c,.5,.3) for a,c in ((3.3,11.8),(4.6,15.5))]+[mx(L(L(np.abs(x)-a,z-c)-.3,rep(y,.34))-.09,mx(.7-y,y-3.2)) for a,c in ((3.3,11.8),(4.6,15.5))])*.9
    pont=lambda x,y,z:np.minimum.reduce([bola(np.abs(x)-a,y-4.05,z-c,.33) for a,c in ((3.3,11.8),(4.6,15.5))])
    en2=lambda x,y,z:eng(x,y,z,0,5.2,18.6,4.6,24,0,.3)
    def raios(im,prof,X,Y):
        r=np.random.default_rng(5);im=im.copy()
        def p(x,y,z): return 120+x/z*F,HOR-(y-OLHO)/z*F
        for A,B in (((-3.3,4.05,11.8),(-1,4.7,15)),((3.3,4.05,11.8),(1,4.3,15)),((-4.6,4.05,15.5),(-1,5.,15.4)),((4.6,4.05,15.5),(1,5,15.4)),((0,5.5,15.5),(0,8.,15.5))):
            (x0,y0),(x1,y1)=p(*A),p(*B);n=9;pts=[(x0+(x1-x0)*i/n+(r.normal()*3.2 if 0<i<n else 0),y0+(y1-y0)*i/n+(r.normal()*3.2 if 0<i<n else 0)) for i in range(n+1)]
            for (a,b_),(c,d) in zip(pts,pts[1:]):
                q=np.clip(((X-a)*(c-a)+(Y-b_)*(d-b_))/((c-a)**2+(d-b_)**2+1e-6),0,1);D=np.hypot(X-a-(c-a)*q,Y-b_-(d-b_)*q)
                im+=(np.clip(1-D/5,0,1)**2*.35)[...,None]*np.array([.3,.6,1.1]);im[D<.75]=np.array([.9,.97,1.1])
        return im
    C['cidadela-guardiao']=dict(objs=[(chao,piso),(pla,bas),(aco,pin),(ele,orb),(cob,aneis),(cob,tes),(ele,pont),(cob,en2),(muro,lambda x,y,z:20-z),(muro,lambda x,y,z:7.6-np.abs(x)),(pla,lambda x,y,z:11.6-y)],depois=raios,
        luzes=[luz((0,4.6,13.8),RAIO,13,1.0,True),luz((-3.3,4.1,11),RAIO,6,.35),luz((3.3,4.1,11),RAIO,6,.35),luz((0,3,18),FORJA,7,.5),luz((0,6,3),(.82,.88,1.),13)],
        ambiente=(.1,.115,.16),deCima=(.16,.19,.26),nevoa=(.045,.06,.1),densidade=.024,limpo=11,ciscos=dict(n=26,cor=(.7,.9,1),y0=30,y1=220))

# ---------------- ABISMO
RUB=(1.9,.38,.28)
def abis():
    b='abismo';chao=chaoDe(b,cor=(.95,.85,.92));muro=Mat((1.35,1.1,1.25),t=b+'/teto',lado=2.4);tij=Mat((1.9,1.9,2.0),t=b+'/parede',lado=2.0);neg=Mat((.3,.25,.32),pinta=lambda x,y,z,N:tri([.55+.7*fbm(x*2.5,y*2.5,z*2.5)]*3),brilho=.4)
    oss=Mat(pinta=osso,cor=(1,.88,.82));fer=Mat((.4,.37,.42),pinta=metal,brilho=.8);bra=Mat((1,.25,.15),luz=(1.5,1.4,1.3));san=Mat((.42,.03,.05),pinta=lambda x,y,z,N:tri([.7+.5*fbm(x,y,z)]*3),espelho=.7)
    def espi(l): return lambda x,y,z:np.minimum.reduce([capsula(x,y,z,p,q,r)-.0+.0 if not t else mx((L(x-p[0]-(q[0]-p[0])*np.clip((y-p[1])/(q[1]-p[1]),0,1),z-p[2])-r*(1-np.clip((y-p[1])/(q[1]-p[1]),0,1)))*.8,mx(p[1]-y,y-q[1])) for p,q,r,t in l])*.85
    elos=lambda l:lambda x,y,z:np.minimum.reduce([mx(mn(L(L(x-a,rep(y,.6))-.17,z-c)-.06,L(L(z-c,rep(y+.3,.6))-.17,x-a)-.06),e-y) for a,c,e in l])*.85
    def ceuA(D,O):
        x,y=D[:,0]/D[:,2],D[:,1]/D[:,2];n=fbm(x*4+1,y*6,x*0+4);c=np.array([.07,.015,.05])+np.array([.42,.07,.09])*(np.clip(n*1.9-.6,0,1)*np.clip(1-np.abs(y-.15)*1.1,0,1))[:,None]
        return c
    def lua_(cx,cy,r):
        def f(D,O):
            c=ceuA(D,O);x,y=D[:,0]/D[:,2]-cx,D[:,1]/D[:,2]-cy;d=L(x,y);c+=np.array([.75,.12,.08])*(np.clip(1-d/(r*3),0,1)**2)[:,None];m=d<r;c[m]=np.array([1.,.33,.2])*(.6+.6*fbm(x*18,y*18,x*0)[m])[:,None];return c
        return f
    # Salão dos suplícios
    piso=lambda x,y,z:mx(y+0*x,-(L(x,z-13)-2.3))
    poc=lambda x,y,z:mx(mx(L(x,z-13)-2.75,-(L(x,z-13)-2.2)),np.abs(y)-.35)*.9
    sang=lambda x,y,z:y+.25
    par=lambda x,y,z:mx(caixa(x,y-5,z-18,12,10,.6),-ogiva(rep(x,3.6),y-1.6,1.0,3.4,1.5))*.9
    gra=lambda x,y,z:mx(np.minimum(np.abs(rep(x,.5))-.06,np.abs(rep(y,1.4))-.05),np.abs(z-17.8)-.07)
    col=lambda x,y,z:(caixa(np.abs(x)-3.9,y-5,rep(z-11.4,5)*1.,.5+.25*np.exp(-y*1.5),5,.5+.25*np.exp(-y*1.5),.08))
    gai=lambda x,y,z:np.minimum.reduce([mx(np.abs(L(x-a,z-c)-.55)-.05,mx(np.abs(np.sin(np.arctan2(z-c,x-a)*5))*.5-.09,np.abs(y-e)-.95)) for a,c,e in ((-1.75,12.6,5.2),(1.9,13.6,6.0))]+[cil(x-a,np.abs(y-e)-.95,z-c,.62,.07) for a,c,e in ((-1.75,12.6,5.2),(1.9,13.6,6.0))])*.8
    cg=lambda x,y,z:np.minimum.reduce([caveira(x-a,y-e,z-c,.22) for a,e,c in ((-1.75,4.6,12.6),(1.75,5.4,13.5),(2.1,5.35,13.7),(-3.0,.22,10.8),(3.0,.22,11.1),(2.65,.22,10.9))])
    lb=[(-3.9,3.4,10.6),(3.9,3.4,10.6)]
    C['abismo-sala']=dict(objs=[(chao,piso),(tij,poc),(san,sang),(tij,par),(fer,gra),(tij,col),(fer,gai),(oss,cg),(fer,elos([(-1.75,12.6,6.2),(1.9,13.6,7.),(-.3,15,5.5),(3.1,14.5,4.2)])),(muro,lambda x,y,z:7.5-np.abs(x)),(muro,lambda x,y,z:11-y-1.5*fbm(x*.6,y,z*.6))],fundo=lambda D,O:ceuA(D,O)*2.2+np.array([.28,.04,.03]),
        luzes=[luz((0,.9,13),RUB,9,.9),luz((-3.1,3.4,10.4),(2.3,.95,.4),7,.4,True,folga=.8),luz((3.1,3.4,10.4),(2.3,.95,.4),7,.4),luz((0,5,17),RUB,9,.5),luz((0,5.5,3),(.92,.72,.8),13),luz((0,9,12),(.6,.45,.7),9)],
        chamas=[(s*3.05,2.7,10.7,.85,'fogo',s) for s in (-1,1)],ambiente=(.14,.08,.11),deCima=(.2,.14,.2),nevoa=(.1,.025,.045),densidade=.028,limpo=10,ciscos=dict(n=30,cor=(1,.35,.2),y0=30,y1=220))
    # Ponte sobre o vazio
    pte=lambda x,y,z:mx(caixa(x,y+.45+.3*np.abs(np.sin(z*2.1)*.3),z*0,1.9+.35*(fbm(x*0,x*0,z*1.1)-.5),.45,1,.05),-(z*0+9))*.8
    lasc=lambda x,y,z:mx((L(x,rep(z,5)*.6)-1.3*(1+(y+.6)/4.2))*.6,y+.5)
    obe=lambda x,y,z:mx(mn(caixa(np.abs(x)-1.75,y-1.05,rep(z-1.4,5),.24-.045*y,1.05,.24-.045*y),9),4-z)*.9
    top=lambda x,y,z:mx(bola(np.abs(x)-1.75,y-2.4,rep(z-1.4,5),.17),4-z)
    ilha=lambda x,y,z:np.minimum.reduce([mx((L(x-a,z-c)-r*(1+(y-e)/h))*.55-.5*(fbm(x*.8,y*.8,z*.8)-.5),y-e-.25*fbm(x,y,z)) for a,e,c,r,h in ((-7.5,3.2,20,2.4,4.5),(8,1.8,17,2.2,4),(-6.2,7.5,27,2,3.6),(6.5,7,28,2.2,4))])
    porta=lambda x,y,z:mx(caixa(x,y-3,z-30,2.6,4.2,.6,.1),-ogiva(x,y,1.35,2.6,1.4))
    chi=lambda x,y,z:mn(capsula(np.abs(x),y,z,(2.2,7,30),(3.6,8.4,30),.4),capsula(np.abs(x),y,z,(3.6,8.4,30),(3.5,10.4,30),.22))
    cor2=lambda x,y,z:np.minimum.reduce([capsula(np.abs(x),y,z,p,q,.09)-.04*np.sin(L(x-p[0],y-p[1])*9) for p,q in (((1.9,-.3,11),(8,3.4,17.5)),((1.9,-.3,16),(6.5,7,26)))])*.7
    C['abismo-corredor']=dict(objs=[(chao,pte),(neg,lasc),(tij,obe),(bra,top),(neg,ilha),(tij,porta),(oss,chi),(fer,cor2)],fundo=lua_(.0,.33,.13),longe=48,
        luzes=[luz((s*1.6,2.4,z),RUB,5.5,.35) for z in (6.4,11.4,16.4) for s in (-1,1)]+[luz((0,2.5,31.5),(2.6,.7,.4),9,1.2),luz((0,8,20),(1.4,.45,.4),16),luz((0,5,2),(.95,.75,.85),12)],
        ambiente=(.17,.07,.1),deCima=(.24,.12,.17),nevoa=(.17,.03,.05),densidade=.022,limpo=10,ciscos=dict(n=44,cor=(1,.35,.2),y0=0,y1=330))
    # Portão do Senhor do Abismo: uma boca de demônio
    def dem(x,y,z):
        X=np.abs(x);Z=z-16.5;d=suave(elip(x,y-5.2,Z,3.4,3.5,2.),elip(X-1.6,y-2.6,Z+.3,1.7,2.6,1.6),.7)-.12*(fbm(x*1.6,y*1.6,z*1.6)-.5)
        d=mx(d,-(L(x/1.75,(y-1.9)/2.05,(Z+1.6)/2.6)-1)*1.5);d=mx(d,-elip(X-1.35-.25*(y-6),y-5.95-.3*(X-1.3),Z+1.9,.72,.36,1.))
        d=suave(d,capsula(X,y,Z,(.35,5.8,-2.1),(2.35,6.95,-1.4),.3),.25);d=mx(d,-elip(X-.3,y-4.85,Z+2.1,.17,.24,.5))
        return d*.7
    den=lambda x,y,z:np.minimum.reduce([mx((L(np.abs(x)-a,z-14.45-.15*a)-r*(1-(e-y)/h))*.85,y-e) for a,e,h,r in ((.3,3.95,.9,.17),(.85,3.75,1.7,.26),(1.35,3.2,.85,.18))]+[mx((L(np.abs(x)-a,z-14.3)-.2*(1-(y-.0)/h))*.85,-y) for a,h in ((.55,.8),(1.15,1.2))])
    chif=lambda x,y,z:np.minimum.reduce([capsula(np.abs(x),y,z,p,q,r) for p,q,r in (((2.2,7.6,16),(3.9,8.5,15.6),.55),((3.9,8.5,15.6),(4.7,9.9,15),.38),((4.7,9.9,15),(4.3,11.4,14.4),.2))])-.05*np.sin(L(x,y)*9)
    olh=lambda x,y,z:elip(np.abs(x)-1.3,y-5.9-.3*(np.abs(x)-1.3),z-15.1,.42,.17,.3)
    port=lambda x,y,z:16.4+0*x-z+mx(np.abs(x)-2.2,0)*9+mx(y-4.4,0)*9
    gar=lambda x,y,z:19-z
    red=Mat(pinta=lambda x,y,z,N:tri([.35+.9*np.clip(np.sin(np.arctan2(y-2,x)*3+L(x,y-2)*5+fbm(x*2,y*2,z)*3)*.5+.5,0,1)*q for q in (1.,.2,.12)]),luz=(1.5,1.4,1.3))
    est=lambda x,y,z:np.minimum.reduce([caixa(x,y,z-15.5,3.4-.45*k,.16*(k+1),3.6-.5*k,.03) for k in range(3)])
    pq=espi([((s*a,-.1,c),(s*(a+.4),h,c),r,1) for s in (-1,1) for a,c,h,r in ((3.4,11.2,2.2,.35),(3.0,11.6,1.2,.25),(4.0,11.8,3.2,.42),(5.4,14,6,.8))])
    C['abismo-guardiao']=dict(objs=[(chao,lambda x,y,z:y+0*x),(Mat((.55,.36,.42),pinta=lambda x,y,z,N:tri([.6+.6*fbm(x*2.2,y*2.2,z*2.2)]*3),brilho=.3),dem),(oss,den),(oss,chif),(bra,olh),(red,port),(tij,est),(neg,pq)],fundo=ceuA,
        luzes=[luz((0,2,14.6),(2.6,.55,.35),9,1.),luz((-3.2,6,9),(1.35,.75,.75),13,0,True),luz((3.4,3,9.5),(.75,.45,.75),11),luz((0,5.9,13.8),RUB,4,.2),luz((0,5,3),(.85,.65,.75),12)],
        ambiente=(.15,.07,.1),deCima=(.22,.13,.19),nevoa=(.13,.025,.045),densidade=.02,limpo=12,expo=1.3,ciscos=dict(n=50,cor=(1,.35,.2),y0=0,y1=230,tam=2))

# ---------------- DEUSES
def deus():
    b='deuses';chao=chaoDe(b,cor=(.78,.74,.68),espelho=.3);mar=Mat((.9,.87,.8),pinta=lambda x,y,z,N:tri([.82+.22*fbm(x*2,y*2,z*2)-.25*(np.abs(fbm(x*.9,y*.9,z*.9)-.5)<.012)]*3),brilho=.3);our=Mat((1,.72,.28),pinta=metal,brilho=1.5);muro=Mat((1.5,1.45,1.35),t=b+'/parede',lado=2.)
    nuv=Mat((1.,.97,.95),luz=(.22,.2,.2));azu=Mat((.2,.36,.66),pinta=lambda x,y,z,N:tri([.8+.3*ruido(x*8,y*1.4,z*8)]*3));SOLD=(1.5,1.25,.85)
    def ceuD(cx=0,cy=.3,r=0,noite=0):
        def f(D,O):
            x,y=D[:,0]/D[:,2],D[:,1]/D[:,2];t=np.clip(y*1.15+.12,0,1)[:,None];c=np.array([1.,.78,.52])*(1-t)+np.array([.2,.4,.72])*t
            n=fbm(x*3.4+2,y*8,x*0+1)*.65+fbm(x*9,y*18,x*0+3)*.35;k=np.clip((n-.47)*5,0,1)[:,None];c=c*(1-k*.75)+np.array([1.,.93,.84])*k*.75
            d=L(x-cx,y-cy);c+=np.array([1.,.8,.45])*(np.clip(1-d/.5,0,1)**2)[:,None]*.5
            if r: c[d<r]=np.array([1.25,1.15,.85])
            return c*.82
        return f
    mare=lambda e,k=1.:lambda x,y,z:(y-e-1.5*fbm(x*.45,y*.3,z*.45)*k-.7*fbm(x*1.3,y*1.3,z*1.3)*k)*.6
    piso=lambda x,y,z:mx(y+0*x,z-17.6)
    # Pátio das colunas
    cols=lambda x,y,z:np.minimum.reduce([feixe_reto(np.abs(x)-a,y,z-c,.5,7.6) for a,c in ((3.7,10.6),(3.7,16.2))])
    anel=lambda x,y,z:mx(np.minimum(np.abs(np.abs(y-.75)-.0)-.1,np.abs(y-7.1)-.1),mn(L(np.abs(x)-3.7,z-10.6),L(np.abs(x)-3.7,z-16.2))-.62)
    vig=lambda x,y,z:np.minimum.reduce([caixa(np.abs(x)-3.7,y-8.3,z-13,.75,.5,4.2,.04),caixa(x,y-8.3,z-16.4,4.5,.5,.75,.04)])
    fri=lambda x,y,z:np.minimum.reduce([caixa(np.abs(x)-3.7,y-8.95,z-13,.85,.13,4.4),caixa(x,y-8.95,z-16.4,4.6,.13,.85),mx(L(rep(x,.75),y-8.3)-.22,mx(np.abs(z-15.6)-.08,np.abs(x)-3.2))])
    est=lambda x,y,z:mn(caixa(x,y-.4,z-13.4,.75,.4,.75,.04),cil(x,y-.95,z-13.4,.55,.2))
    vaso=lambda x,y,z:np.minimum.reduce([L(x,z-13.4)-(.22+.5*np.exp(-((y-2.0)/.42)**2)),9+0*x]) if False else mx(L(x,z-13.4)-.2-.52*np.exp(-((y-1.95)/.45)**2)-.25*np.exp(-((y-2.75)/.12)**2),np.abs(y-1.95)-.85)*.7
    ban=lambda x,y,z:mx(caixa(np.abs(x)-1.9,y-6.1,z-16.1-.1*np.sin(x*6),.55,1.65,.04),-(y-4.7+.7*np.abs(np.abs(x)-1.9)))*.8
    C['deuses-sala']=dict(objs=[(chao,piso),(mar,cols),(our,anel),(mar,vig),(our,fri),(mar,est),(our,vaso),(azu,ban),(nuv,mare(-2.2))],fundo=ceuD(.05,.12),longe=60,
        luzes=[luz((2,6.5,7),(1.5,1.3,1.),16,0,True),luz((0,3,19),SOLD,11,.7),luz((0,3.4,12.8),SOLD,5,.3),luz((-3,3,5),(.5,.55,.7),10)],chamas=[(0,2.6,13.4,1.1)],
        ambiente=(.24,.22,.24),deCima=(.3,.34,.42),nevoa=(.72,.58,.46),densidade=.012,limpo=13,expo=.88,ciscos=dict(n=26,cor=(1,.92,.6),y0=30,y1=220))
    # Escada nas nuvens
    alt=lambda z:.32*np.clip(np.floor((z-7.5)/1.1),0,18)
    esca=lambda x,y,z:mx(caixa(x,y-alt(z)+1.2,z*0,2.0,1.2,1,.03),-9)*.45
    bor=lambda x,y,z:caixa(np.abs(x)-2.05,y-alt(z)-.08,z*0,.12,.14,1)*.45
    def arcs(x,y,z):
        d=np.full_like(x,9)
        for c in (9,14.5,20,25.5):
            h=.32*max(0,np.floor((c-7.5)/1.1));Y=y-h;R=L(x,mx(Y-3.2,0));d=mn(d,mx(np.abs(R-2.55)-.24,np.abs(z-c)-.26))
        return d*.9
    def arco2(x,y,z):
        d=np.full_like(x,9)
        for c in (9,14.5,20,25.5):
            h=.32*max(0,np.floor((c-7.5)/1.1));Y=y-h;R=L(x,mx(Y-3.2,0));d=mn(d,mx(np.abs(R-2.28)-.06,np.abs(z-c)-.3));d=mn(d,bola(x,Y-6.1,z-c,.28));d=mn(d,caixa(np.abs(x)-2.55,Y-3.2,z-c,.34,.12,.34))
        return d*.9
    tem=lambda x,y,z:np.minimum.reduce([mx(np.abs(rep(x,1.1))*0+L(rep(x,1.1),z-31)-.28,mx(np.abs(x)-3.4,np.abs(y-8)-2)),caixa(x,y-10.2,z-31,3.7,.3,1),mx(y-10.4-(3.8-np.abs(x))*.4,mx(10.3-y,np.abs(z-31)-.9))])*.8
    C['deuses-corredor']=dict(objs=[(chao,esca),(our,bor),(mar,arcs),(our,arco2),(mar,tem),(nuv,mare(-1.6))],fundo=ceuD(0,.35),longe=60,
        luzes=[luz((2.5,8,5),(1.5,1.3,1.),17,0,True),luz((0,9,29),SOLD,14,1.),luz((0,3,2),(.55,.55,.65),10),luz((0,6,16),SOLD,9)],
        ambiente=(.25,.23,.25),deCima=(.3,.35,.43),nevoa=(.75,.62,.5),densidade=.014,limpo=12,expo=.86,ciscos=dict(n=26,cor=(1,.92,.6),y0=20,y1=230))
    # Trono do sol
    deg=lambda x,y,z:np.minimum.reduce([cil(x,y,z-15.6,4.6-.65*k,.28*(k+1)) for k in range(5)])
    tro=lambda x,y,z:np.minimum.reduce([caixa(x,y-2.0,z-15.2,.95,.6,.75,.05),caixa(x,y-3.6,z-15.9,.95,2.1,.18,.06),caixa(np.abs(x)-1.05,y-2.55,z-15.1,.17,.5,.75,.05)])
    tro2=lambda x,y,z:np.minimum.reduce([cil(np.abs(x)-1.0,y-3.9,z-15.85,.15,2.1),bola(np.abs(x)-1.0,y-6.2,z-15.85,.25),bola(np.abs(x)-1.05,y-3.1,z-14.4,.22),mx(np.abs(L(x,y-4.6)-.5)-.09,np.abs(z-15.66)-.08)])
    def disco(x,y,z):
        X,Y=x,y-6.3;R=L(X,Y);a=np.arctan2(Y,X);r=mx(np.abs(rep(a,np.pi/8))*R-(.36-.085*(R-2.9)),mx(2.8-R,R-(4.5+.45*np.cos(a*8))));return mx(np.minimum.reduce([np.abs(R-2.6)-.2,r,np.abs(R-1.95)-.07]),np.abs(z-17)-.12)*.8
    cols3=lambda x,y,z:np.minimum.reduce([feixe_reto(np.abs(x)-a,y,z-c,.48,9.5) for a,c in ((4.2,12.6),(5.4,17))])
    pir=lambda x,y,z:np.minimum.reduce([mx(cone(np.abs(x)-2.9,-(y-1.7),z-11.3,.5,1.5),-bola(np.abs(x)-2.9,y-1.95,z-11.3,.42)),cil(np.abs(x)-2.9,y-.08,z-11.3,.45,.08)])*.9
    tap=lambda x,y,z:mx(np.minimum(deg(x,y,z),y)-.025,np.abs(x)-.8)
    C['deuses-guardiao']=dict(objs=[(chao,lambda x,y,z:mx(y+0*x,L(x,z-9)-11.5)),(mar,deg),(mar,tro),(our,tro2),(our,disco),(mar,cols3),(our,pir),(azu,tap),(nuv,mare(-3.2))],fundo=ceuD(0,.21,.095),longe=60,depois=raiosDeLuz(120,.1,(1,.85,.5)),
        luzes=[luz((2.5,8,6),(1.45,1.2,.9),16,0,True),luz((0,6.3,15.6),SOLD,8,.5),luz((-3,3,5),(.5,.55,.7),10),luz((-2.9,2.6,11),SOLD,5,.3),luz((2.9,2.6,11),SOLD,5,.3)],
        chamas=[(s*2.9,1.7,11.3,1.25,'fogo',s) for s in (-1,1)],ambiente=(.24,.21,.23),deCima=(.3,.33,.4),nevoa=(.74,.6,.46),densidade=.012,limpo=13,expo=.86,ciscos=dict(n=40,cor=(1,.92,.6),y0=0,y1=230))
for f in (gobs,catac,gelo,ruin,bosq,vulc,cida,elf,abis,deus): f()
SAIDA=Path(__file__).resolve().parents[2]/'src/ui/arte/lutas'
if __name__=='__main__':
    nomes=sys.argv[1:] or list(C)
    if len(nomes)==1:
        SAIDA.mkdir(parents=True,exist_ok=True);render(C[nomes[0]],str(SAIDA/nomes[0]))
    else:
        with ThreadPoolExecutor(6) as fila:
            feitas=fila.map(lambda n:subprocess.run([sys.executable,__file__,n]).returncode,nomes)
        if ruins:=[n for n,r in zip(nomes,feitas) if r]: raise SystemExit(f'Falharam: {ruins}')
