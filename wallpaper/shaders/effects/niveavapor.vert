#include "common.h"
uniform mat4 g_ModelViewProjectionMatrix;
uniform vec2 g_ParallaxPosition;
uniform vec3 g_Screen;
uniform float g_TeaZoom; // {"material":"teazoom","label":"视差缩放","default":0.95,"range":[0.5,1.5]}
uniform float g_TeaPersp; // {"material":"teapersp","label":"视差透视","default":0.25,"range":[-1,1]}
attribute vec3 a_Position;
attribute vec2 a_TexCoord;
varying vec2 v_Tea;

// Simulate the plume on a small planar patch anchored to the surface of
// the tea, not to the changing depths of the stairs behind the steam.
void main(){
    const vec2 frame=vec2(2048.0,1280.0);
    const vec2 cup=vec2(1184.0,550.0);
    const float distanceToCup=1.0-59.0/255.0;
    float p=g_TeaPersp;
    float ctrl=saturate(p)+step(0.0001,-p);
    float zoom=max(0.1,(1.0+max(0.0,p)*0.2)*(0.5+g_TeaZoom*0.5));
    float invZ=1.0/zoom+0.1*ctrl*p*distanceToCup;
    vec2 pointer=(g_ParallaxPosition-vec2(0.5,0.5))*vec2(1.0,-1.0);
    vec2 offset=pointer*(2.0*step(0.0,p)-1.0)*(1.0-ctrl+ctrl*p)*(0.1*distanceToCup-0.05)*frame;
    vec4 clip=mul(vec4(a_Position,1.0),g_ModelViewProjectionMatrix);
    vec2 corner=sign(clip.xy);
    // 86 units of height at 180% plus a clear margin on every side.
    v_Tea=vec2(0.0,78.0)+corner*vec2(78.0,82.0);
    vec2 screen=(cup-0.5*frame+offset+v_Tea*vec2(1.0,-1.0))/invZ;
    float aspect=g_Screen.x/max(1.0,g_Screen.y);
    vec2 cover=max(vec2(1.0,1.0),vec2(1.6/aspect,aspect/1.6));
    clip.xy=screen/frame*vec2(2.0,-2.0)*clip.w*cover;
    gl_Position=clip;
}

