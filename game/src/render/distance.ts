import { ShaderMaterial, type Scene } from "@babylonjs/core";
// Avoid full PBR, alpha and shadow variants for the coarse horizon.
// Directional rock strata remain visible instead of vanishing into white haze.
export function distanceMaterial(scene: Scene) {
  return new ShaderMaterial(
    "Distant escarpments",
    scene,
    {
      vertexSource: `precision highp float;
 attribute vec3 position; attribute vec3 normal; attribute vec4 color;
 uniform mat4 worldViewProjection;
 varying vec3 rock; varying vec3 n; varying vec3 p;
 void main(){p=position;n=normal;rock=color.rgb;gl_Position=worldViewProjection*vec4(position,1.);}`,
      fragmentSource: `precision highp float;
 varying vec3 rock; varying vec3 n; varying vec3 p;
 uniform vec3 sun; uniform vec3 haze; uniform vec3 eye;uniform vec4 params;
 void main(){
  vec3 N=normalize(n);
  float snow=smoothstep(172.,227.,p.y+sin(.1*p.x)*6.)*smoothstep(.35,.85,N.y);
  float a=max(0.,dot(N,sun));
  float bands=.044*sin(p.y*.54+p.x*.07)+.026*sin(p.y*1.42-p.z*.09);
  vec3 base=mix(sqrt(max(rock*.54,vec3(0.))),vec3(.43,.415,.40)+bands,smoothstep(.17,.77,1.-N.y));
  vec3 col=mix(base,vec3(.96,.98,1.),snow)*(vec3(.51,.59,.73)+vec3(.71,.61,.49)*a)*params.y;
  float fog=1.-exp(-distance(eye,p)*params.x*.85);
  vec3 mist=mix(haze*vec3(.59,.735,.90),haze,smoothstep(.55,1.,fog));
  gl_FragColor=vec4(mix(col,mist,fog),1.);
 }`,
    },
    {
      attributes: ["position", "normal", "color"],
      uniforms: ["worldViewProjection", "sun", "haze", "eye", "params"],
    }
  );
}
