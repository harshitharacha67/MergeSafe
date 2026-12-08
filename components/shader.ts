export const vertex = `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`;

// Ray-marched metaballs. Two entities (A, B), each made of duplicate records.
export const fragment = `
uniform vec2 uRes, uMouse, uOff; uniform float uTime, uP, uSpin, uBurst;
float smin(float a,float b,float k){ float h=clamp(.5+.5*(b-a)/k,0.,1.); return mix(b,a,h)-k*h*(1.-h); }
mat2 rot(float a){ return mat2(cos(a),-sin(a),sin(a),cos(a)); }

float entity(vec3 p, float side){
  float merge = smoothstep(.15,.5,uP);          // duplicates flow together
  float near  = smoothstep(.55,.75,uP);         // two entities approach
  vec3 home = vec3(side*mix(1.25,.72,near), 0., 0.);
  float d = 9.;
  for(int i=0;i<4;i++){
    float f=float(i), a=f*1.7+side+uTime*(.25+.06*f);
    vec3 c = home + vec3(cos(a), sin(a*1.3), sin(a)*.6)*mix(1.05,.18,merge);
    vec2 away = c.xy - (uMouse-uOff); c.xy += away*.35*exp(-dot(away,away)*3.); // cursor pushes
    d = smin(d, length(p-c)-(.24+.04*f), mix(.08,.45,merge));
  }
  return d;
}
float map(vec3 p){
  p.xy -= uOff;
  p.xz *= rot(uSpin);
  float a=entity(p,-1.), b=entity(p,1.);
  // Membrane: clip each entity to its own half-space, so a false merge is impossible.
  float wall = smoothstep(.45,.65,uP)*(1.-smoothstep(.9,1.,uP)*.5);
  float gap = mix(-2., .035, step(.01,wall));
  a=max(a, p.x+gap); b=max(b, gap-p.x);
  float ripple = sin(length(p)*14.-uBurst*16.)*.035*exp(-uBurst*2.5);
  return min(a,b)+ripple;
}
// Procedural studio: two softboxes and a lime strip, so no texture downloads.
vec3 env(vec3 r){
  float soft = smoothstep(.5,.95,r.y) + smoothstep(.75,.98,-r.x)*.7;
  float strip = smoothstep(.08,0.,abs(r.x-.7));
  return vec3(.025+.12*(r.y*.5+.5)) + soft*vec3(.95) + strip*vec3(.55,.8,.12);
}
void main(){
  vec2 uv=(gl_FragCoord.xy*2.-uRes)/uRes.y;
  float z = 5.*max(1., .95*uRes.y/uRes.x) - sin(uP*3.14159)*.8; // camera dolly
  vec3 ro=vec3(0,0,z), rd=normalize(vec3(uv,-1.9));
  float t=1.; vec3 col=vec3(0.); float glow=0.;
  for(int i=0;i<STEPS;i++){
    vec3 p=ro+rd*t; float d=map(p);
    if(d<.002){
      vec2 e=vec2(.003,0.);
      vec3 n=normalize(vec3(map(p+e.xyy)-d, map(p+e.yxy)-d, map(p+e.yyx)-d));
      vec3 r=reflect(rd,n);
      // chromatic fringe: sample each channel along a slightly different ray
      col=vec3(env(normalize(r+n*.02)).r, env(r).g, env(normalize(r-n*.02)).b);
      col+=pow(1.-max(dot(n,-rd),0.),3.)*.35;
      vec3 q=p; q.xy-=uOff; q.xz*=rot(uSpin);
      col+=vec3(.78,1.,.18)*smoothstep(.09,.03,abs(q.x))*step(.46,uP);
      break;
    }
    glow+=.0007/(.03+d*d); t+=d*.8; if(t>12.) break;
  }
  gl_FragColor=vec4(col+glow*vec3(.18,.2,.23), 1.);
}`;
