/**
 * The museum, ray-traced per pixel. Distances are in metres: x to the right,
 * y up, z forward down the hall.
 *
 * A dark foyer (z < 0) opens through an archway into a long vaulted hall with a
 * skylight, pictures on both walls and a polished parquet floor. The hall ends
 * in another archway into the next room, or in a wall with one lit sheet.
 */
export const HALF_WIDTH = 3.2;
export const EYE_HEIGHT = 1.6;
/** Middle of every picture. */
export const HANG_HEIGHT = 1.68;
export const WALL_THICKNESS = 0.7;

export const VERTEX_SHADER =
  "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export const FRAGMENT_SHADER = `precision highp float;
uniform vec2 eye;      // where the viewer looks, in pixels from the bottom left
uniform float f;       // focal length in pixels
uniform vec3 cam;
uniform vec2 yaw;      // cos, sin
uniform float endZ;    // where the hall ends
uniform float solid;   // 1 when it ends in a wall with the sheet
uniform float count;
uniform float firstZ;
uniform float gap;
uniform float at;      // the piece in front of the viewer
uniform float reach;   // how far down the hall the lights are on
uniform float dim;
uniform float lit;     // 1 by day
uniform float veil;
uniform vec2 art;      // half size of a picture
uniform vec2 sheet;    // half size of the sheet
uniform vec3 here;     // wall colour of this room
uniform vec3 next;     // and of the next one
uniform sampler2D tx;  // pictures
uniform sampler2D mp;  // lights

const float W=3.2,SPRING=3.5,EYE=1.6,HANG=1.68,TH=.7;

float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float band(float v,float a,float b,float px){return smoothstep(a-px,a+px,v)*(1.-smoothstep(b-px,b+px,v));}
vec3 warm(float gold){return mix(mix(vec3(1.,.90,.74),vec3(1.,.72,.34),gold),mix(vec3(1.,.97,.92),vec3(1.,.84,.55),gold),lit);}
float arch(vec2 p){float x=abs(p.x);return (p.y<2.5?x:length(vec2(x,p.y-2.5)))-1.5;}

/** How bright the light over piece i is, and whether it is gold. */
vec2 lamp(float i){
  if(i<-.5||i>count-.5)return vec2(0.);
  vec4 m=texture2D(mp,vec2((clamp(i,0.,255.)+.5)/256.,.5));
  float d=(i-at)*gap;
  return vec2(m.r*smoothstep(0.,3.,reach-(firstZ+i*gap))*(.5+.5*exp(-d*d*.035)),m.g);
}

vec3 sideWall(vec3 p,float side,float px,float fine){
  bool foyer=p.z<0.,beyond=p.z>endZ;
  vec3 base=foyer?mix(vec3(.085,.085,.095),vec3(.46,.45,.44),lit):beyond?next:here;
  float up=p.y/SPRING;
  vec3 c=base*mix(foyer?.6:.52+.16*up,foyer?1.25:.80+.12*up,lit);
  if(!foyer){
    float P=0.,G=0.,zi=0.,i=-9.;
    if(beyond){zi=endZ+3.2+floor((p.z-endZ-1.1)/4.2)*4.2;}
    else{
      float u=(p.z-firstZ)/gap;
      i=side<0.?2.*floor(u*.5+.5):2.*floor((u-1.)*.5+.5)+1.;
      zi=firstZ+i*gap;
    }
    vec2 L=beyond?vec2(.62*smoothstep(0.,4.,reach-endZ+4.),0.):lamp(i);
    // A lamp on the ceiling: a soft oval, with its beam fanning down onto the picture.
    vec2 q=vec2(p.z-zi,p.y-HANG);
    float o=length(q/vec2(1.45,1.72));
    P=L.x*(.82*smoothstep(1.2,.25,o)+.18*exp(-o*o*.8));
    G=L.y;
    vec3 plaster=mix(base*2.1+.13,base*.5+.15,lit);
    c*=mix(vec3(1.),vec3(1.,.84,.5),G*min(1.,P));
    vec3 gilt=mix(vec3(.60,.42,.17)+base*vec3(.5,.45,.1),vec3(.42,.30,.10),lit);
    c+=mix(plaster*warm(0.),gilt,G)*P*dim;
    if(!beyond&&L.x>0.){
      vec2 e=abs(q)-art;
      float sd=max(e.x,e.y);
      vec2 s=abs(q+vec2(0.,.07))-art;
      c*=1.-.5*(1.-smoothstep(-.02,.17,max(s.x,s.y)))*smoothstep(0.,.3,P);
      float edge=1.-smoothstep(.05-px,.05+px,sd);
      if(edge>0.){
        float bevel=smoothstep(0.,.05,sd);
        vec3 wood=mix(vec3(.60,.43,.20),vec3(.20,.13,.06),bevel)*(.28+.95*P);
        vec2 a=vec2(-side*q.x,-q.y)/art*.5+.5;
        float m=mod(i,32.);
        vec3 pic=texture2D(tx,(vec2(mod(m,8.),floor(m/8.))+clamp(a,.012,.988))/vec2(8.,4.)).rgb;
        pic*=.30+.78*min(1.,P*1.15);
        c=mix(c,mix(pic,wood,smoothstep(-px,px,sd)),edge);
      }
    }
  }
  c*=1.-.55*(1.-smoothstep(.20-px,.20+px,p.y));
  c*=1.+.5*band(p.y,.17,.20,px)*fine;
  c*=1.+mix(.55,.10,lit)*(band(p.y,3.12,3.16,px)+band(p.y,3.36,3.50,px))*fine;
  c*=1.-.35*band(p.y,3.08,3.12,px)*fine;
  return c;
}

vec3 sky(vec2 p){
  vec3 night=mix(vec3(.10,.14,.25),vec3(.05,.08,.17),clamp(abs(p.x),0.,1.));
  return mix(night,vec3(.86,.92,.98),lit);
}

vec3 vault(vec3 p,float px){
  bool foyer=p.z<0.;
  vec3 base=foyer?mix(vec3(.045,.047,.055),vec3(.50,.49,.48),lit):p.z>endZ?next:here;
  base=mix(base,mix(vec3(.13),vec3(.86),lit),foyer?0.:.35);
  float x=abs(p.x);
  vec3 c=base*mix(foyer?.25:.42,foyer?.6:.86,lit);
  if(!foyer){
    float r=abs(mod(p.z-firstZ-1.05,4.2)-2.1);
    c*=1.+mix(.55,.09,lit)*(1.-smoothstep(.16-px,.16+px,r));
    c+=base*mix(.55,.08,lit)*exp(-max(0.,x-.95)*1.4);
    float s=1.-smoothstep(.95-px,.95+px,x);
    float m=abs(mod(p.z,1.05)-.525);
    float bar=max(smoothstep(.485-px,.485+px,m),1.-smoothstep(.02,.02+px*2.,x));
    c=mix(c,mix(sky(p.xz),mix(vec3(.03),vec3(.45),lit),bar*.9),s);
  }
  return c;
}

vec3 endWall(vec3 p,float px){
  vec3 base=solid>.5?here:next;
  vec3 c=base*mix(.45,.86,lit);
  vec2 hs=solid>.5?sheet:vec2(.95,1.25);
  float cy=solid>.5?EYE:1.9;
  vec2 q=vec2(p.x,p.y-cy);
  float on=smoothstep(0.,4.,reach-(solid>.5?endZ:endZ+3.));
  float o=length(q/(hs+vec2(1.05)));
  float P=on*(.85*smoothstep(1.25,.2,o)+.15*exp(-o*o*.6));
  c+=(base*mix(1.7,.5,lit)+mix(vec3(.13),vec3(.13),lit))*warm(0.)*P;
  c*=1.+mix(.5,.08,lit)*(band(p.y,3.12,3.16,px)+band(p.y,3.36,3.50,px));
  c*=1.-.55*(1.-smoothstep(.20-px,.20+px,p.y));
  if(hs.x>.02){
    vec2 e=abs(q)-hs;
    vec2 s=abs(q+vec2(0.,.09))-hs;
    c*=1.-.45*(1.-smoothstep(-.02,.2,max(s.x,s.y)));
    vec3 pic=solid>.5?texture2D(tx,vec2(.5/8.,.5/4.)).rgb:vec3(.80,.76,.68);
    c=mix(c,pic*mix(mix(.25,.85,lit),1.,on),1.-smoothstep(-px,px,max(e.x,e.y)));
  }
  return c;
}

/** Oak blocks laid in a herringbone. Returns the tone, and fades out before it can shimmer. */
float parquet(vec2 p,float px){
  p=mat2(.7071,.7071,-.7071,.7071)*p/.115;
  vec2 i=floor(p),u=fract(p);
  float k=mod(i.x-i.y,10.);
  vec2 id;float along,across;
  if(k<5.){id=vec2(i.x-k,i.y);along=k+u.x;across=u.y;}
  else{float j=9.-k;id=vec2(i.x,i.y-j)+.5;along=j+u.y;across=u.x;}
  float w=px/.115;
  float seam=min(min(across,1.-across),min(along,5.-along));
  float t=.74+.52*h2(id);
  t*=1.-.45*(1.-smoothstep(.02,.05+w,seam));
  return mix(t,.95,smoothstep(.35,1.4,w));
}

vec3 ground(vec3 p,float px){
  bool foyer=p.z<0.;
  vec3 oak=foyer?mix(vec3(.030,.031,.036),vec3(.34,.33,.32),lit):mix(vec3(.135,.082,.049),vec3(.50,.355,.225),lit);
  vec3 c=oak*parquet(p.xz,px)*mix(.55,.92,lit);
  if(foyer){
    // Light falling out through the archway.
    float w=1.5-p.z*.34;
    float spill=exp(p.z*.17)*smoothstep(w+.5-p.z*.12,w-.45,abs(p.x));
    c+=mix(vec3(.46,.35,.22),vec3(.30,.27,.22),lit)*spill*mix(1.,parquet(p.xz,px),.6)*smoothstep(0.,3.,reach);
  }else{
    float side=p.x<0.?-1.:1.;
    float u=(p.z-firstZ)/gap;
    float i=side<0.?2.*floor(u*.5+.5):2.*floor((u-1.)*.5+.5)+1.;
    vec2 L=p.z>endZ?vec2(0.):lamp(i);
    float dz=p.z-firstZ-i*gap;
    c+=oak*warm(L.y)*L.x*dim*mix(3.4,.55,lit)*exp(-dz*dz*.75-(W-abs(p.x))*1.15);
    // The skylight, laid on the floor pane by pane.
    float x=p.x+.35;
    float pane=smoothstep(1.05,.72,abs(x))*smoothstep(.03,.12,abs(x))*smoothstep(.50,.40,abs(mod(p.z+x*.35,1.05)-.525));
    pane=mix(pane,smoothstep(1.2,.5,abs(x))*.7,smoothstep(.02,.12,px));
    c+=mix(vec3(.030,.042,.075),vec3(.26,.235,.19),lit)*pane*parquet(p.xz,px);
  }
  c*=1.-.5*exp(-(W-abs(p.x))*9.);
  return c;
}

/** One archway in a wall of its own, painted over whatever is behind it. */
vec3 doorway(vec3 c,vec3 o,vec3 d,float zk,float t,vec3 front,vec3 back){
  bool ahead=d.z>0.;
  float iz=1./(abs(d.z)<1e-4?(ahead?1e-4:-1e-4):d.z);
  float tn=((ahead?zk:zk+TH)-o.z)*iz,tf=((ahead?zk+TH:zk)-o.z)*iz;
  if(tf<=0.||tn>=t)return c;
  vec3 stone=mix(vec3(.25,.23,.205),vec3(.80,.78,.74),lit);
  vec3 q=o+d*tf;
  float pq=tf/f;
  float a=clamp(arch(q.xy)/pq+.5,0.,1.);
  if(a>0.){
    float r=tn>0.?clamp(1.-(arch(q.xy))/max(arch(q.xy)-arch((o+d*tn).xy),1e-3),0.,1.):.6;
    vec3 jamb=stone*mix(.55,1.55,ahead?r:1.-r)*warm(0.)*(.35+.65*smoothstep(-1.,3.,reach-zk));
    c=mix(c,jamb,a);
  }
  if(tn>0.){
    vec3 p=o+d*tn;float px=tn/f;
    float s=arch(p.xy);
    vec3 base=ahead?front:back;
    vec3 w=base*(.75+.25*clamp(p.y/4.,0.,1.));
    w*=1.-.55*(1.-smoothstep(.20-px,.20+px,p.y));
    w+=(base*mix(1.6,.22,lit)+mix(.05,.04,lit))*warm(0.)*exp(-max(s,0.)*1.05)*smoothstep(0.,3.,reach-zk+2.);
    float trim=1.-smoothstep(.20-px,.20+px,s);
    vec3 m=stone*(.62+.5*smoothstep(.2,.0,s)-.25*band(s,.13,.15,px));
    // Voussoirs: the joints between the stones of the arch.
    float ang=p.y>2.5?atan(p.y-2.5,abs(p.x))*4.3:(p.y-2.5)/.48;
    float jt=abs(fract(ang)-.5);
    m*=1.-.35*smoothstep(.485-px,.495,jt)*(1.-smoothstep(.01,.05,px));
    w=mix(w,m,trim);
    c=mix(c,w,clamp(s/px+.5,0.,1.));
  }
  return c;
}

/** Everything a ray meets, except reflections. gh is set to the distance when it meets the floor. */
vec3 trace(vec3 o,vec3 d,float fine,out float gh){
  gh=-1.;
  float side=d.x<0.?-1.:1.;
  float t=(side*W-o.x)/(abs(d.x)<1e-5?side*1e-5:d.x);
  vec3 p=o+d*t;
  float kind=0.;
  if(p.y>SPRING){
    float A=d.x*d.x+d.y*d.y,B=o.x*d.x+(o.y-SPRING)*d.y,C=o.x*o.x+(o.y-SPRING)*(o.y-SPRING)-W*W;
    t=(-B+sqrt(max(B*B-A*C,0.)))/A;kind=1.;
  }else if(p.y<0.){t=-o.y/d.y;kind=2.;}
  float far=solid>.5?endZ:endZ+13.;
  if(d.z>0.){float te=(far-o.z)/d.z;if(te<t){t=te;kind=3.;}}
  else{float te=(-16.-o.z)/min(d.z,-1e-5);if(te<t){t=te;kind=4.;}}
  p=o+d*t;
  float px=t/f;
  vec3 c;
  if(kind<.5)c=sideWall(p,side,px/max(abs(d.x),.12),fine);
  else if(kind<1.5)c=vault(p,px*1.4);
  else if(kind<2.5){c=ground(p,px/max(-d.y,.05)*.6);gh=t;}
  else if(kind<3.5)c=endWall(p,px);
  else c=mix(vec3(.02),vec3(.4),lit);
  vec3 foyer=mix(vec3(.030,.032,.040),vec3(.50,.49,.47),lit);
  vec3 room=here*mix(.55,.92,lit);
  vec3 g=c;
  if(d.z>0.){
    if(solid<.5)c=doorway(c,o,d,endZ,t,room,next*mix(.5,.9,lit));
    if(o.z<TH)c=doorway(c,o,d,-TH,t,foyer,room);
  }else{
    if(o.z>-TH)c=doorway(c,o,d,-TH,t,foyer,room);
    if(solid<.5&&o.z>endZ)c=doorway(c,o,d,endZ,t,room,next*mix(.5,.9,lit));
  }
  return c;
}

vec3 turn(vec3 v){return vec3(v.x*yaw.x+v.z*yaw.y,v.y,v.z*yaw.x-v.x*yaw.y);}

/** Is the floor in plain view here, or is a wall in the way? */
float open(vec3 o,vec3 d,float t,float zk){
  float a=1.;
  float t1=(zk-o.z)/d.z,t2=(zk+TH-o.z)/d.z;
  if(t1>0.&&t1<t)a*=clamp(.5-arch((o+d*t1).xy)*f/t1,0.,1.);
  if(t2>0.&&t2<t)a*=clamp(.5-arch((o+d*t2).xy)*f/t2,0.,1.);
  return a;
}

void main(){
  vec3 d=normalize(turn(vec3((gl_FragCoord.xy-eye)/f,1.)));
  float gh,skip;
  vec3 c=trace(cam,d,1.,gh);
  if(gh>0.){
    float v=open(cam,d,gh,-TH);
    if(solid<.5)v*=open(cam,d,gh,endZ);
    if(v>0.){
      vec3 p=cam+d*gh;
      float graze=1.-clamp(-d.y,0.,1.);
      float sheen=mix(.10,.62,graze*graze*graze)*(p.z<0.?.7:1.);
      vec3 k=vec3(0.);
      float j=h2(gl_FragCoord.xy+.7)-.5;
      for(int i=0;i<3;i++){
        float s=(float(i)-1.+j)*.05;
        vec3 r=normalize(vec3(d.x+s*.25,-d.y*(1.+s*1.6)+abs(s)*.02,d.z));
        k+=trace(vec3(p.x,.002,p.z),r,0.,skip);
      }
      c+=k/3.*sheen*v*mix(.85,.42,lit);
    }
  }
  c*=veil;
  c+=(h2(gl_FragCoord.xy+.5)-.5)/170.;
  gl_FragColor=vec4(c,1.);
}`;
