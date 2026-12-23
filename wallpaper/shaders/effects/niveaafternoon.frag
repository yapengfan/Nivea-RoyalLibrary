uniform sampler2D g_Texture0; // {"material":"framebuffer","label":"ui_editor_properties_framebuffer","hidden":true}
uniform sampler2D g_Texture1; // {"material":"cache","label":"V2","default":"afternoon/v2","hidden":true}
uniform sampler2D g_Texture2; // {"material":"visibility","label":"Occlusion","default":"afternoon/occlusion","hidden":true}
uniform sampler2D g_Texture3; // {"material":"spectrum","label":"Spectrum","default":"afternoon/spectrum","hidden":true}
uniform float g_Time;
varying vec2 v_TexCoord;
uniform float g_NvAngle; // {"material":"nvangle","label":"入射角","default":52,"range":[18,78]}
uniform float g_NvSpread; // {"material":"nvspread","label":"扩散角","default":34,"range":[0,56]}
uniform float g_NvPower; // {"material":"nvpower","label":"玫瑰窗亮度","default":88,"range":[0,100]}
uniform float g_NvFlame; // {"material":"nvflame","label":"吊灯烛光","default":100,"range":[0,100]}
uniform float g_NvGlint; // {"material":"nvglint","label":"铜环反光","default":100,"range":[0,100]}
uniform float g_NvDust; // {"material":"nvdust","label":"光中浮尘","default":100,"range":[0,100]}
uniform float g_NvMaster; // {"material":"nvmaster","label":"环境效果总强度","default":100,"range":[0,100]}

// Native scene details, evaluated before the user's depth-parallax pass.
// Coordinates are in 2048 x 1280 design pixels, measured from the top left.
float nvSoftSpot(vec2 q)
{
    float d = max(0.0, 1.0 - dot(q, q));
    return d * d * d;
}

// Local glow and core only. A shear measured from the wick keeps the
// existing painted flame in place. Different phases and rates per candle.
vec3 nvCandle(vec2 q, float t, float seed, float ht, float w, float lean)
{
    if (abs(q.x) > 34.0 || abs(q.y + 6.0) > 32.0)
        return vec3(0.0, 0.0, 0.0);
    float a = t * (3.21 + 0.13 * seed) + seed * 2.72;
    float b = t * (4.82 - 0.17 * seed) + seed * 4.93;
    float heat = 0.63 * sin(a) + 0.37 * cos(2.05 * b);
    float wind = 0.69 * cos(b) + 0.31 * sin(2.43 * a);
    float height = ht * (1.0 + 0.084 * heat);
    float y = -q.y / height;
    float x = q.x - y * (lean + 1.4 * wind);
    float radius = 25.5 + 3.8 * heat;
    vec2 d = vec2(x, q.y + 0.46 * height);
    float halo = nvSoftSpot(d / radius) * (0.15 + 0.065 * heat);
    halo += nvSoftSpot(d * 0.08333) * (0.235 + 0.075 * heat);
    float core = nvSoftSpot(vec2(x / (0.82 * w), (y - 0.5) * 1.56));
    core += 0.49 * nvSoftSpot(vec2(x / (0.52 * w), (y - 0.76) * 2.38));
    return vec3(1.0, 0.66, 0.32) * halo + vec3(1.0, 0.97, 0.81) * core * (0.57 + 0.15 * heat);
}

// Exact pulse centers in the 164-second cycle: 8, 34, 71, 93, 124, 143.
float nvBrass(vec2 q, float t)
{
    float s = t - floor(t / 164.0) * 164.0;
    float dt = min(abs(s - 8.0), abs(s - 34.0));
    dt = min(dt, min(abs(s - 71.0), abs(s - 93.0)));
    dt = min(dt, min(abs(s - 124.0), abs(s - 143.0)));
    float pulse = 1.0 - smoothstep(0.0, 1.2, dt);
    vec2 axes = vec2(0.97134 * q.x + 0.23770 * q.y, 0.97134 * q.y - 0.23770 * q.x);
    float shine = 0.24 * nvSoftSpot(q / 26.0);
    shine += 0.72 * nvSoftSpot(axes / vec2(26.0, 3.5));
    shine += 0.54 * nvSoftSpot(axes / vec2(2.0, 21.0));
    return pulse * min(1.0, shine);
}

// One mote per irregularly offset moving cell. A margin around each cell
// contains the entire sprite and its sway, so no neighbors need sampling.
float nvMote(vec2 p, float t, float pitch, float r)
{
    vec2 grid = p / pitch;
    vec2 id = floor(grid);
    vec2 f = (grid - id) * pitch;
    vec2 seed = vec2(id.x * 0.1031 + id.y * 0.1137, id.x * 0.1379 - id.y * 0.0973);
    seed -= floor(seed);
    float h = dot(seed, vec2(seed.y + 19.19, seed.x + 37.41));
    seed = vec2((seed.x + h) * (seed.y + h), (seed.x + h) * (seed.x + h));
    seed -= floor(seed);
    vec2 d = f - vec2(6.0, 5.0) - seed * vec2(pitch - 12.0, pitch - 10.0);
    if (abs(d.x) > 6.0 || abs(d.y) > 4.0)
        return 0.0;
    d.x += 2.8 * sin(t * 0.38 + seed.y * 32.1);
    d.y += 1.1 * cos(t * 0.29 + seed.x * 23.5);
    float radius = r * (0.8 + 0.4 * seed.y);
    float grain = 1.0 - smoothstep(0.08, 1.0, dot(d, d) / (radius * radius));
    return grain * (0.61 + 0.38 * sin(t * 0.89 + seed.x * 17.63));
}

vec3 addDetails(vec3 lit, vec2 p, vec3 shafts, float time, float flameAmt, float glintAmt, float dustAmt)
{
    vec3 fx = vec3(0.0, 0.0, 0.0);
    if (flameAmt > 0.0 && p.x > 492.0 && p.x < 878.0 && p.y > 19.0 && p.y < 159.0)
    {
        vec3 fire = vec3(0.0, 0.0, 0.0);
        if (p.x < 608.0)
        {
            fire += nvCandle(p - vec2(527.5, 130.0), time, 0.0, 12.0, 5.8, -1.0);
            fire += nvCandle(p - vec2(539.5, 114.0), time, 1.0, 12.0, 4.5, -1.5);
            fire += nvCandle(p - vec2(550.5, 107.0), time, 2.0, 13.0, 4.7, -2.0);
            fire += nvCandle(p - vec2(572.0, 82.0), time, 3.0, 14.0, 5.0, -0.7);
        }
        else if (p.x < 713.0)
        {
            fire += nvCandle(p - vec2(662.0, 60.0), time, 4.0, 14.0, 6.8, -1.0);
        }
        else
        {
            fire += nvCandle(p - vec2(776.5, 60.0), time, 5.0, 14.0, 6.5, -2.0);
            fire += nvCandle(p - vec2(805.0, 79.0), time, 6.0, 13.0, 7.0, 0.3);
            fire += nvCandle(p - vec2(842.0, 70.0), time, 7.0, 12.0, 6.5, -1.0);
        }
        fx += fire * flameAmt;
    }
    if (glintAmt > 0.0 && abs(p.x - 357.0) < 29.0 && abs(p.y - 645.0) < 29.0)
    {
        fx += vec3(1.0, 0.85, 0.58) * nvBrass(p - vec2(357.0, 645.0), time) * glintAmt;
    }
    if (dustAmt > 0.0 && shafts.r > 0.008 && p.x > 332.0 && p.x < 1720.0 && p.y > 20.0 && p.y < 728.0)
    {
        float limitY = min(728.0, 470.0 + max(0.0, 950.0 - p.x) * 3.3);
        limitY = min(limitY, 425.0 + max(0.0, 1090.0 - p.x));
        limitY = min(limitY, 240.0 + max(0.0, 1380.0 - p.x) * 1.5);
        limitY = min(limitY, 182.0 + max(0.0, 1480.0 - p.x) * 0.68);
        if (p.y < limitY)
        {
            float fade = smoothstep(0.0, 35.0, limitY - p.y) * smoothstep(20.0, 64.0, p.y);
            float farDust = nvMote(p + vec2(0.99, -1.26) * time, time, 49.0, 1.32);
            float nearDust = nvMote(p + vec2(2.22, -2.84) * time + vec2(71.0, 91.0), time, 67.0, 2.14);
            float glow = min(1.0, shafts.r * 2.05) * fade * dustAmt;
            fx += vec3(1.0, 0.965, 0.86) * (farDust + nearDust) * glow;
        }
    }
    return lit + (vec3(1.0, 1.0, 1.0) - lit) * min(fx, vec3(1.0, 1.0, 1.0));
}

// Film space. Only window scatter, ground and local effects are upstream of the original
// parallax material: the engine computes a single ray intersection for them.
float nvGauss(float x) {return exp(-0.5*x*x);}

uniform sampler2D g_Texture4; // {"material":"portrait","label":"人物微动态","default":"util/black","hidden":true}
uniform float g_NvEyes; // {"material":"nveyes","label":"眼睛 · 慢眨眼","default":1,"range":[0,1]}
uniform float g_NvBlinkMs; // {"material":"nvblinkms","label":"眨眼时长（毫秒）","default":1800,"range":[350,2000]}
uniform float g_NvIris; // {"material":"nviris","label":"虹膜微光","default":38,"range":[0,100]}
uniform float g_NvBreath; // {"material":"nvbreath","label":"呼吸","default":1,"range":[0,1]}
uniform float g_NvLift; // {"material":"nvlift","label":"呼吸幅度（%）","default":100,"range":[0,125]}
uniform float g_NvHair; // {"material":"nvhair","label":"发丝","default":1,"range":[0,1]}
uniform float g_NvSway; // {"material":"nvsway","label":"发丝幅度（%）","default":100,"range":[0,125]}
uniform float g_NvTempo; // {"material":"nvtempo","label":"呼吸与发丝速度（%）","default":100,"range":[60,150]}
// Portrait stage. All coordinates here are in the original 2560 by 1600 film.
// Composited inside the existing pass before light and depth. No second projection.
vec3 nvSample(vec2 p){
    return texSample2D(g_Texture4,p/vec2(1280.0,1024.0)).rgb;
}
bool nvBox(vec2 p,float x,float y,float w,float h){
    return p.x>=x && p.x<x+w && p.y>=y && p.y<y+h;
}
// Start once per 15 s, with up to 1.5 s of jitter either way.
// Consecutive starts are 12–18 s apart, even at the longest lid duration.
float nvLid(float t){
    const float period=15.0;
    float slot=floor(t/period);
    float z=(slot+1.0)*.754877666;
    z-=floor(z);
    float rnd=z*(z+19.71)*(z+4.19);
    float dt=(t-slot*period)-(.5*period+3.0*((rnd-floor(rnd))-.5));
    float span=clamp(g_NvBlinkMs,350.0,2000.0)*.001;
    float phase=dt/span;
    return smoothstep(0.0,.332,phase)*(1.0-smoothstep(.475,1.0,phase));
}
float nvChest(float t){
    // A slowly changing rate without phase resets. Shorter inhalation.
    float u=t*.716+.324*sin(.141*t)+.102*sin(.266*t);
    return -cos(u+.236*(1.0-cos(u)));
}
vec3 nvEye(vec3 c,vec2 p,float time){
    float lid=nvLid(time);
    float idx=floor(48.0*lid+0.5);
    if(idx<.5 && g_NvIris<.001)return c;
    vec2 localPt=p-vec2(1864.0,496.0);
    float row=floor((idx+.01)/7.0);
    vec2 tile=vec2(128.0*(idx-row*7.0),96.0*row);
    vec3 eye=idx<.5 ? c : nvSample(tile+localPt);
    if(g_NvIris>0.0 && idx<47.5){
        float k=floor((idx+.01)/3.0);
        float lineNumber=floor((k+.01)/6.0);
        vec3 masks=nvSample(vec2(128.0*(k-6.0*lineNumber),704.0+lineNumber*96.0)+localPt);
        float ch=idx-3.0*k;
        float iris=ch<.5?masks.x:(ch<1.5?masks.y:masks.z);
        float gleam=.61+.21*sin(.932*time)+.15*cos(1.59*time);
        eye+=(1.0-eye)*vec3(.75,.65,1.0)*(.0033*g_NvIris*gleam*iris);
    }
    return eye;
}
// Inverse bending on isolated hair only; all other pixels remain on an unmoving plate.
vec2 nvDeflect(vec2 p,float time,float part){
    float u;
    float wave;
    if(part<.5){
        float lock=smoothstep(528.0,536.0,p.y);
        u=smoothstep(1.5,30.5,1793.0-p.x-lock);
        wave=.82*sin(.544*time+lock*.75-.49*u)+.18*cos(.359*time+lock);
        return vec2(-1.075,3.331)*u*wave;
    }
    if(part<1.5){
        u=smoothstep(2.2,21.4,length(p-vec2(1978.5,554.5)));
        wave=.81*sin(.591*time+1.67-.50*u)+.19*sin(.426*time-.36);
        return vec2(2.269,2.665)*u*wave;
    }
    u=smoothstep(2.5,47.0,568.5-p.y+.245*(p.x-2250.5));
    wave=.83*sin(.462*time+2.91-.67*u)+.17*cos(.58*time-.53*u);
    return vec2(10.42,3.524)*u*wave;
}
vec3 nvStrand(vec3 c,vec2 p,float time,float part,vec2 origin){
    vec2 xy=p-origin;
    vec2 bend=nvDeflect(p,time,part)*(g_NvSway*.01);
    if(dot(bend,bend)<.0000001)return c;
    vec2 q=clamp(xy-bend,vec2(.5,.5),vec2(63.5,79.5));
    vec3 a=nvSample(vec2(1120.0,400.0)+q);
    float coverage=part<.5?a.r:(part<1.5?a.g:a.b);
    vec3 plate=nvSample(vec2(928.0+64.0*part,400.0)+xy);
    vec3 strand=nvSample(vec2(928.0+64.0*part,496.0)+q);
    return plate*(1.0-coverage)+strand;
}
// Three broad locks. A phase delay travelling down each lock lets the ends
// follow the bend, while the outer supports remain stationary.
vec2 nvLongHair(vec2 p,float t) {
    vec3 w=nvSample(vec2(800.,688.)+(p.yx-vec2(304.,1776.))*.5);
    float u=clamp((p.x-2070.)/220.,0.,1.);
    float v=clamp((p.y-810.)/180.,0.,1.);
    float a=.82*sin(.528*t+.28-.78*u)+.18*sin(.715*t-.41*u);
    float b=.81*sin(.492*t-.51-.88*u)+.19*cos(.693*t-.49*u);
    float d=.84*sin(.447*t+.33-.81*v)+.16*cos(.63*t-.54*v);
    return (vec2(-2.4,7.8)*w.r*a+vec2(-3.7,10.3)*w.g*b+vec2(8.4,-3.15)*w.b*d)*(.01*g_NvSway);
}
vec3 nvPortrait(vec3 c,vec2 p,float time){
    if(g_NvEyes+g_NvBreath+g_NvHair<.5)return c;
    if(!nvBox(p,1744.0,422.0,620.0,610.0))return c;
    vec3 marker=nvSample(vec2(1208.5,648.5));
    if(length(marker-vec3(.215686,.788235,.435294))>.035)return c;
    float slowTime=time*(g_NvTempo*.01);
    if(g_NvHair>.5 && g_NvSway>0.0 && p.x>=2050.0){
        vec2 flow=nvLongHair(p,slowTime);
        vec2 localPixel=p-flow;
        if(dot(flow,flow)>.0000001)c=texSample2D(g_Texture0,localPixel/vec2(2560.,1600.)).rgb;
        if(nvBox(localPixel,2241.,514.,57.,65.))
            return nvStrand(c,localPixel,slowTime,2.0,vec2(2234.,506.));
    }
    if(p.y>=608.0){
        if(g_NvBreath>.5 && g_NvLift>0.0 && nvBox(p,1840.0,608.0,288.0,384.0)){
            float w=nvSample(p-vec2(1840.0,608.0)+vec2(928.0,0.0)).r;
            if(w>0.0){
                vec2 shift=vec2(1.20,5.05)*w*nvChest(slowTime)*(.01*g_NvLift);
                return texSample2D(g_Texture0,(p+shift)/vec2(2560.0,1600.0)).rgb;
            }
        }
        return c;
    }
    // The active eye contours and the moving strands have disjoint support.
    if(g_NvEyes>.5 && (nvBox(p,1933.0,512.0,49.0,40.0)||nvBox(p,1882.0,561.0,38.0,23.0)))
        c=nvEye(c,p,time);
    if(g_NvHair>.5 && g_NvSway>0.0){
        if(nvBox(p,1753.0,511.0,46.0,45.0))return nvStrand(c,p,slowTime,0.0,vec2(1744.0,492.0));
        if(nvBox(p,1955.0,552.0,32.0,26.0))return nvStrand(c,p,slowTime,1.0,vec2(1940.0,524.0));
    }
    return c;
}


void main(){
    vec2 uv=v_TexCoord.xy;
    vec2 p=uv*vec2(2048.0,1280.0);
    vec4 col=texSample2D(g_Texture0,uv);
    col.rgb=nvPortrait(col.rgb,uv*vec2(2560.0,1600.0),g_Time);
    vec2 a=clamp(uv,vec2(0.00050,0.00079),vec2(0.99950,0.99921))*0.5;
    vec3 rays=texSample2D(g_Texture1,a).rgb;
    vec3 haze=texSample2D(g_Texture1,a+vec2(0.5,0.0)).rgb;
    vec3 landing=texSample2D(g_Texture1,a+vec2(0.0,0.5)).rgb;
    // The 52/34 defaults directly sample the three retained V2 buffers.
    // Other settings use the original window's angle-indexed aperture profile.
    if(abs(g_NvAngle-52.0)+abs(g_NvSpread-34.0)>0.001){
        vec2 pos=p-vec2(1165.0,171.0);
        float t=g_NvAngle*0.01745329252;
        vec2 sun=vec2(-cos(t),sin(t));
        float v=dot(pos,sun);
        float u=dot(pos,vec2(sun.y,-sun.x));
        float slope=tan(g_NvSpread*0.00872664626);
        float q=93.0*u/(93.0+max(0.0,v)*slope);
        vec2 vis=texSample2D(g_Texture2,uv).rg;
        float edge=651.0-0.29*(p.x-785.0)-p.y;
        float bound=smoothstep(-53.0,37.0,edge)*(0.16+0.84*smoothstep(408.0,583.0,p.x));
        float air=smoothstep(4.0,107.0,v)*(1.0-smoothstep(644.0,919.0,v))*bound*vis.r;
        float trans=air*(1.0-0.12*smoothstep(188.0,723.0,v))*(0.95+0.05*sin(v*0.034+u*0.04));
        vec2 lookup=vec2((180.5+clamp(q,-115.0,115.0))/720.0,(g_NvAngle-17.5)/352.0);
        float gate=step(abs(q),115.0)*step(0.0,v);
        rays=saturate(texSample2D(g_Texture3,lookup).rgb*(512.0/255.0)*trans)*gate;
        haze=texSample2D(g_Texture3,lookup+vec2(0.5,0.0)).rgb*(96.0/255.0)*air;
        haze+=vec3(1.0,0.62,0.39)*(67.0/255.0)*nvGauss((v-97.0)/105.0)*nvGauss(q/72.0)*smoothstep(0.0,69.0,v);
        haze*=gate;
        float travel=clamp(370.0/max(0.1,sun.y+0.29*sun.x),470.0,750.0);
        vec2 delta=pos-sun*travel;
        float zoom=1.0+slope*travel/93.0;
        vec2 pane=vec2(0.38*delta.x-0.34*delta.y,0.245*delta.x+0.85*delta.y)/(0.4063);
        pane.x/=zoom;
        vec2 sheet=(pane+vec2(128.0,204.0))/vec2(720.0,352.0);
        landing=texSample2D(g_Texture3,sheet).rgb*vis.g*step(abs(pane.x),127.0)*step(abs(pane.y),139.0);
    }
    float gain=g_NvMaster*0.01;
    float lum=g_NvPower*0.01*gain*(0.947+0.054*sin(g_Time*0.27)+0.021*sin(g_Time*0.64));
    haze*=1.0-smoothstep(115.0,365.0,length(p-vec2(1165.0,171.0)));
    vec3 inv=(1.0-haze*saturate(lum*(0.86+0.12*sin(g_Time*0.41))))
        *(1.0-landing*saturate(lum*0.85));
    vec3 lit=1.0-(1.0-col.rgb)*inv;
    vec3 shafts=rays*saturate(lum);
    col.rgb=addDetails(lit,p,shafts,g_Time,g_NvFlame*0.01*gain,g_NvGlint*0.01*gain,g_NvDust*0.01*gain);
    gl_FragColor=col;
}
