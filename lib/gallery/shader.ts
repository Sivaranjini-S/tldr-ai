/**
 * The room, ray-traced per pixel: a curved wall with a pool of light behind
 * every piece, a rippled floor that reflects it, and stars above the wall.
 */
export const VERTEX_SHADER =
  "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

export const FRAGMENT_SHADER = `precision highp float;uniform vec2 eye;uniform float H,f,top,bot,sp,pos,N,on,amb,lit,T,dim;uniform vec2 art,pool;uniform float ay;uniform sampler2D mp;uniform sampler2D tx;
const float R=1000.,C=420.;
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(h2(i),h2(i+vec2(1,0)),u.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),u.x),u.y);}
float lamp(float i){float d=abs(i-pos);return step(-.5,i)*step(i,N-.5)*smoothstep(0.,1.,on*2.4-d*.28)*(.66+.34*exp(-d*d*1.4));}
vec3 wall(float th,float y,float re){float q=floor(th/sp+pos+.5);float P=0.,G=0.,Z=.0001;
for(int k=-1;k<=1;k++){float i=q+float(k);vec2 v=vec2((th-(i-pos)*sp)*R,y-ay)/pool;float d=length(v);vec4 m=texture2D(mp,vec2((clamp(i,0.,255.)+.5)/256.,.5));float z=lamp(i)*m.r*(smoothstep(1.18,.45,d)*.86+.14*smoothstep(1.9,.2,d));P=max(P,z);G+=z*z*m.g;Z+=z*z;}G/=Z;
float g=(y+bot)/(top+bot);
vec3 dk=mix(vec3(.052,.057,.070),vec3(.102,.108,.128),g);dk+=mix(vec3(.90,.855,.77),vec3(1.02,.66,.28),G)*P*dim;
vec3 lt=mix(vec3(.70,.70,.70),vec3(.80,.805,.81),g)+mix(vec3(.21,.205,.19),vec3(.21,.09,-.14),G)*P*dim;
vec3 c=mix(dk,lt,lit);c*=.72+.28*smoothstep(0.,.05,g);
if(re>.5){vec2 a=vec2((th-(q-pos)*sp)*R/art.x+.5,.5-(y-ay)/art.y);if(q>-.5&&q<N-.5&&a.x>0.&&a.x<1.&&a.y>0.&&a.y<1.){float m=mod(q,32.);vec2 t=vec2(mod(m,8.),floor(m/8.));a=a*.97+.015;c=mix(c,texture2D(tx,(t+a)/vec2(8.,4.)).rgb*(.45+.55*min(1.,P*1.2)),smoothstep(0.,.5,P));}}
return c;}
vec3 sky(vec3 d){float e=clamp(d.y*1.5,0.,1.);vec3 dk=mix(vec3(.052,.066,.108),vec3(.018,.024,.046),e);vec2 s=vec2(atan(d.x,d.z),d.y)*95.;vec2 i=floor(s);float r=h2(i);vec2 o=fract(s)-.5-(vec2(h2(i+3.),h2(i+7.))-.5)*.6;dk+=vec3(.75,.8,.95)*step(.972,r)*smoothstep(.10,.0,length(o))*(.25+.6*h2(i+9.));return mix(dk,mix(vec3(.80,.83,.87),vec3(.70,.75,.82),e),lit);}
void main(){vec2 p=vec2(gl_FragCoord.x-eye.x,gl_FragCoord.y-(H-eye.y))/f;vec3 d=vec3(p,1.);float A=p.x*p.x+1.;float t=(C+sqrt(C*C-A*(C*C-R*R)))/A;vec3 w=vec3(p.x*t,p.y*t,t-C);float px=t/f;
vec3 c=wall(atan(w.x,w.z),clamp(w.y,-bot,top),0.);
float up=clamp((w.y-top)/px+.5,0.,1.);if(up>0.)c=mix(c,sky(normalize(d)),up);
c+=mix(vec3(.10,.105,.12),vec3(.12),lit)*exp(-abs(top-w.y)/(px*1.3));
float dn=clamp((-bot-w.y)/px+.5,0.,1.);if(dn>0.){float s=min(bot/max(-p.y,1e-4),t);vec2 q=vec2(p.x*s,s-C);float rr=length(q);float near=clamp((1420.-s)/900.,0.,1.);
vec2 n=vec2(ns(q*vec2(.012,.030)+vec2(T*.22,T*.13)),ns(q*vec2(.016,.036)+vec2(9.-T*.15,T*.2)))-.5;n+=.22*(vec2(ns(q*.075+T*.35),ns(q*.082-T*.3+31.))-.5);
vec3 r=vec3(p.x+n.x*.085,-p.y+n.y*.075,1.);float a=dot(r.xz,r.xz),b=dot(q,r.xz),e=rr*rr-R*R;float u=(-b+sqrt(max(b*b-a*e,0.)))/a;vec3 v=vec3(q.x+r.x*u,-bot+r.y*u,q.y+r.z*u);
vec3 k=vec3(0.);float j=h2(gl_FragCoord.xy+.7)-.5;for(int i=0;i<5;i++){float o=(float(i)-2.+j)/2.;float vy=-bot+(v.y+bot)*2.1+o*(14.+70.*near);k+=vy>top?sky(normalize(r)):wall(atan(v.x,v.z)+o*.006*sin(float(i)*4.),max(vy,-bot),1.);}k/=5.;
float fr=mix(.70,.34,near);
vec3 base=mix(vec3(.022,.025,.034),vec3(.50,.505,.515),lit);vec3 fl=base+k*fr*mix(.92,.55,lit);
fl*=mix(1.,.55,exp(-(R-rr)/16.));c=mix(c,fl,dn);}
c+=(h2(gl_FragCoord.xy+.5)-.5)/170.;gl_FragColor=vec4(c,1.);}`;
