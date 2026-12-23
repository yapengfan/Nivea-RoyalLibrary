#include "common.h"
#include "common_perspective.h"
uniform mat4 g_ModelViewProjectionMatrix;
uniform vec2 g_ParallaxPosition;
uniform vec3 g_Screen;
uniform float g_CastAngle; // {"material":"castangle","label":"入射角","default":52,"range":[18,78]}
uniform float g_CastZoom; // {"material":"castzoom","label":"视差缩放","default":0.95,"range":[0.5,1.5]}
uniform float g_CastPersp; // {"material":"castpersp","label":"视差透视","default":0.25,"range":[-1,1]}
uniform float g_CastMotion; // {"material":"castmotion","label":"光束反向视差","default":100,"range":[0,150]}
uniform float g_CastScale; // {"material":"castscale","label":"光束等比尺寸","default":100,"range":[50,150]}
uniform vec2 g_Point0; // {"material":"point0","label":"p0","default":"0 0","require":{"DIRECTDRAW":0}}
uniform vec2 g_Point1; // {"material":"point1","label":"p1","default":"1 0","require":{"DIRECTDRAW":0}}
uniform vec2 g_Point2; // {"material":"point2","label":"p2","default":"1 1","require":{"DIRECTDRAW":0}}
uniform vec2 g_Point3; // {"material":"point3","label":"p3","default":"0 1","require":{"DIRECTDRAW":0}}
attribute vec3 a_Position;
attribute vec2 a_TexCoord;
varying vec4 v_TexCoord;
varying vec3 v_TexCoordFx;

// Project the single stained-glass rosette through the same camera that
// the background depth pass uses. The entire center motif is R8 depth 6.
void main(){
    const vec2 frame=vec2(2048.0,1280.0);
    const vec2 rose=vec2(1165.0,171.0);
    const float distanceToPane=1.0-6.0/255.0;
    float p=g_CastPersp;
    float ctrl=saturate(p)+step(0.0001,-p);
    float zoom=max(0.1,(1.0+max(0.0,p)*0.2)*(0.5+g_CastZoom*0.5));
    float invZ=1.0/zoom+0.1*ctrl*p*distanceToPane;
    vec2 pointer=(g_ParallaxPosition-vec2(0.5,0.5))*vec2(1.0,-1.0);
    vec2 paneMove=pointer*(2.0*step(0.0,p)-1.0)*(1.0-ctrl+ctrl*p)*(0.1*distanceToPane-0.05)*frame/invZ;
    vec2 anchor=0.5*frame+(rose-0.5*frame)/invZ+paneMove;
    float a=g_CastAngle*0.01745329251994;
    vec2 axis=vec2(-cos(a),sin(a));
    // Counter-motion of the moving light plane relative to the far window.
    // Rotate the whole original fan about the aperture, preserving its shape.
    vec2 plane=-pointer*0.075*frame;
    vec2 aim=normalize(axis*490.0+(plane-paneMove)*(g_CastMotion*0.01));
    float cs=dot(aim,vec2(-0.6156614753,0.7880107536));
    float sn=dot(aim,vec2(-0.7880107536,-0.6156614753));
    vec4 clip=mul(vec4(a_Position,1.0),g_ModelViewProjectionMatrix);
    // The engine supplies a square in a 16:10 scene. Overscan the raster
    // surface only. Texture projection below is in absolute screen space.
    clip.xy*=2.25;
    gl_Position=clip;
    float aspect=g_Screen.x/max(1.0,g_Screen.y);
    vec2 cover=max(vec2(1.0,1.0),vec2(1.6/aspect,aspect/1.6));
    vec2 screen=(clip.xy/clip.w/cover*vec2(0.5,-0.5)+vec2(0.5,0.5))*frame;
    vec2 v=(screen-anchor)*(100.0/g_CastScale);
    vec2 samplePos=vec2(0.568847656,0.133593750)+vec2(cs*v.x+sn*v.y,-sn*v.x+cs*v.y)/frame;
    mat3 xform=inverse(squareToQuad(vec2(-0.616363649,1.026997805),vec2(0.568847656,0.133593750),vec2(0.999105980,0.913381543),vec2(-0.615717346,2.559472250)));
    v_TexCoord=a_TexCoord.xyxy;
    v_TexCoordFx=mul(vec3(samplePos,1.0),xform);
}

