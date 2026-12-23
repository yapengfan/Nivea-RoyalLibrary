// Warm tea, in local coordinates. Three separate rising currents advect
// density into a spreading, translucent cap. No framebuffer distortion.
uniform float g_Time;
uniform float g_TeaAmount; // {"material":"teaamount","label":"茶气浓度","default":150,"range":[0,230]}
uniform float g_TeaSize; // {"material":"teasize","label":"茶气大小","default":150,"range":[75,180]}
uniform float g_TeaSpeed; // {"material":"teaspeed","label":"茶气流速","default":100,"range":[0,180]}
uniform float g_TeaMist; // {"material":"teamist","label":"茶气晕开","default":105,"range":[0,150]}
uniform float g_TeaMaster; // {"material":"teamaster","label":"环境效果总强度","default":100,"range":[0,100]}
varying vec2 v_Tea;

float teaSeed(vec2 id){
    vec2 s=id*vec2(0.1031,0.11369);
    s-=floor(s);
    s+=dot(s,s.yx+vec2(33.33,27.91));
    float f=(s.x+s.y)*s.y;
    return f-floor(f);
}
float teaNoise(vec2 q){
    vec2 cell=floor(q),t=q-cell;
    t=t*t*t*(t*(t*6.0-15.0)+10.0);
    float a=mix(teaSeed(cell),teaSeed(cell+vec2(1.0,0.0)),t.x);
    float b=mix(teaSeed(cell+vec2(0.0,1.0)),teaSeed(cell+vec2(1.0,1.0)),t.x);
    return mix(a,b,t.y)-0.5;
}
float teaFalloff(float x){return exp(-0.5*x*x);}
float teaCurrent(float x,float h,float age,float t,float k,float swirl,float mist){
    float phase=k*2.13;
    float pulse=t*(1.0+k*.068)-age;
    float q=pulse*1.52+phase;
    float lift=smoothstep(1.0,35.0,h);
    float hot=.5+.5*sin(q+.73*cos(pulse*.81+phase));
    float eddy=sin(1.63*q+.8*sin(.64*t+phase))+.43*cos(2.44*q+.7*phase);
    float middle=k*(8.0-2.6*lift)+lift*(3.0+.043*h)*eddy+swirl*(.6+.13*k);
    float width=1.48+.9*hot+h*(.026+mist*.031);
    float d=(x-middle)/width;
    float fine=teaFalloff(d)*(.028+.168*hot*hot);
    float curl=teaFalloff((d-.95*sin(q+1.6*lift))/.50)*.036*lift*(.4+.6*hot);
    float soft=teaFalloff(d*.47)*(.013+.042*hot)*mist;
    return (fine+curl+soft)*(1.0-smoothstep(23.0+4.0*k,82.0-5.0*k,h));
}
vec4 teaAt(vec2 pos,float t,float mist,float gain){
    // Isotropic size about the tea surface. Only constrain the mouth
    // of the plume. Wisps pass in front of the feather without deflection.
    vec2 q=pos/max(.75,g_TeaSize*.01);
    float h=q.y;
    float root=1.0-smoothstep(18.5,26.0,abs(pos.x))*(1.0-smoothstep(4.0,23.0,pos.y));
    float fade=smoothstep(1.0,10.0,h)*(1.0-smoothstep(56.0,86.0,h));
    float draft=smoothstep(2.0,52.0,h);
    float age=h/(14.8+.043*h);
    // Still room: upward advection only. No lateral wind, directional
    // bias or feather mask. Small internal eddies cancel as they rise.
    float x=q.x;
    vec2 field=vec2(x*.053,(age-t)*.78);
    float puff=teaNoise(field+vec2(11.4,2.1));
    float fold=teaNoise(field*2.16+vec2(.2*t+3.1,18.5)+vec2(1.83*puff,-1.1*puff));
    float fine=teaNoise(field*4.7+vec2(-.17*t,8.2)+vec2(fold,puff)*1.8);
    float swirl=draft*(9.2*puff+5.2*fold+2.4*fine);
    float wisps=teaCurrent(x,h,age,t,-1.0,swirl,mist)*.76
               +teaCurrent(x,h,age,t,0.0,swirl,mist)
               +teaCurrent(x,h,age,t,1.0,swirl,mist)*.76;
    float halo=teaFalloff((x-swirl)/(7.2+.145*h*mist));
    float fullness=smoothstep(-.39,.40,puff+.57*fold+.21*fine);
    float cloud=mist*halo*draft*(.042+.178*fullness);
    float widthGuard=1.0-smoothstep(16.0+draft*12.0,23.0+draft*18.0,abs(x));
    float tau=(wisps+cloud)*(.975+.26*fine)*fade*root*gain*widthGuard;
    float alpha=.78*(1.0-exp(-max(tau,0.0)/.78));
    vec3 warm=mix(vec3(1.0,.916,.794),vec3(.923,.922,.946),draft*.77);
    return vec4(warm*alpha,alpha);
}
void main(){
    gl_FragColor=teaAt(v_Tea,g_Time*g_TeaSpeed*.01,g_TeaMist*.01,g_TeaAmount*g_TeaMaster*.0001);
}

