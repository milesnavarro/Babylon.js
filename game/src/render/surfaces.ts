import {
  PBRMaterial,
  MaterialPluginBase,
  Texture,
  StandardMaterial,
  ShaderMaterial,
  Material,
  type Scene,
  type UniformBuffer,
} from "@babylonjs/core";
export const texture = (s: Scene, name: string) => new Texture("/land/" + name + ".webp", s);
export function surface(s: Scene, name: string) {
  const m = new PBRMaterial(name, s);
  m.metallic = 0;
  m.roughness = 0.88;
  m.backFaceCulling = false;
  m.twoSidedLighting = true;
  m.albedoTexture = texture(s, name + "_diff");
  m.bumpTexture = texture(s, name + "_nor_gl");
  m.bumpTexture.level = 0.53;
  return m;
}
class Splat extends MaterialPluginBase {
  maps: Texture[];
  constructor(m: PBRMaterial, s: Scene, detail: boolean) {
    super(m, "Soil", 200, {}, true, true);
    this.maps = ["brown_mud_diff", "rock_face_03_diff", "forrest_ground_01_diff"].map((k) => texture(s, k));
    m.albedoTexture = texture(s, "leafy_grass_diff");
    if (detail) {
      m.bumpTexture = texture(s, "leafy_grass_nor_gl");
      m.bumpTexture.level = 0.38;
    }
  }
  getSamplers(names: string[]) {
    names.push("earthMap", "cliffMap", "duffMap");
  }
  bindForSubMesh(b: UniformBuffer) {
    b.setTexture("earthMap", this.maps[0]);
    b.setTexture("cliffMap", this.maps[1]);
    b.setTexture("duffMap", this.maps[2]);
  }
  getCustomCode(stage: string): Record<string, string> {
    return stage === "vertex"
      ? {
          CUSTOM_VERTEX_DEFINITIONS: "varying vec2 weights;",
          CUSTOM_VERTEX_MAIN_BEGIN: "",
          CUSTOM_VERTEX_UPDATE_POSITION: "weights=uvUpdated; uvUpdated=position.xz*0.41;",
        }
      : {
          CUSTOM_FRAGMENT_DEFINITIONS:
            "varying vec2 weights; uniform sampler2D earthMap; uniform sampler2D cliffMap; uniform sampler2D duffMap;",
          CUSTOM_FRAGMENT_BEFORE_LIGHTS: `
        vec2 slopeUV=vPositionW.xz*.19+vPositionW.y*vec2(.22,.33);
        float grit=texture2D(earthMap,vPositionW.xz*.39).r;
        float stone=texture2D(cliffMap,slopeUV).r;
        float leaf=texture2D(duffMap,vPositionW.zx*.23).r;
        float soil=mix(leaf,grit,smoothstep(.42,.84,weights.x));
        float shade=mix(soil,stone,weights.y);
        surfaceAlbedo=mix(surfaceAlbedo,vColor.rgb*shade*shade,max(weights.x,weights.y));
        surfaceAlbedo*=.84+.23*leaf;`,
        };
  }
}
export function terrain(s: Scene, detail: boolean) {
  const mat = new PBRMaterial("soil", s, true);
  mat.roughness = 0.92;
  mat.metallic = 0;
  new Splat(mat, s, detail);
  return mat;
}
export class Wind extends MaterialPluginBase {
  time = 0;
  speed = 1;
  constructor(
    m: Material,
    public range: number
  ) {
    super(m, "Wind", 201, {}, true, true);
  }
  getUniforms() {
    return {
      ubo: [
        { name: "breeze", size: 4, type: "vec4" },
        { name: "windEye", size: 3, type: "vec3" },
      ],
    };
  }
  bindForSubMesh(b: UniformBuffer, s: Scene) {
    b.updateVector3("windEye", s.activeCamera!.position);
    b.updateFloat4("breeze", this.time, this.speed, this.range, 0);
  }
  getCustomCode(stage: string): Record<string, string> | null {
    if (stage !== "vertex")
      return {
        CUSTOM_FRAGMENT_UPDATE_ALPHA: `
      if(vDiffuseUV.x<.018 && vDiffuseUV.y>.98){baseColor=vec4(1.);alpha=1.;}
    `,
      };
    return {
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
      #ifdef INSTANCES
      float wave=sin(dot(worldPos.xz,vec2(.37,.21))+breeze.x*1.8)+.35*sin(worldPos.x*.73+breeze.x*3.);
      float blade=step(0.1,breeze.z);
      worldPos.x+=wave*breeze.y*mix(.011,.158,blade)*max(position.y,0.);
      if(blade>0.)worldPos.y-=(max(position.y,0.)+.15)*smoothstep(.66*breeze.z,breeze.z+.001,distance(windEye,worldPos.xyz));
      #endif`,
    };
  }
}
export function foliage(s: Scene, range: number) {
  const m = new StandardMaterial("leaves", s, true);
  m.diffuseTexture = texture(s, "sprays");
  m.diffuseTexture.hasAlpha = true;
  m.useAlphaFromDiffuseTexture = true;
  m.transparencyMode = Material.MATERIAL_ALPHATEST;
  m.alphaCutOff = 0.36;
  m.backFaceCulling = false;
  m.specularColor.setAll(0);
  m.ambientColor.setAll(0.18);
  const wind = new Wind(m, range);
  return { m, wind };
}
export function shader(s: Scene, name: string, vertexSource: string, fragmentSource: string, alpha = false) {
  const m = new ShaderMaterial(
    name,
    s,
    { vertexSource, fragmentSource },
    {
      attributes: ["position", "uv"],
      uniforms: ["worldViewProjection", "eye", "clock", "sun", "sky", "haze", "params", "storm"],
      samplers: name === "river" ? ["ripples"] : [],
      needAlphaBlending: alpha,
    }
  );
  m.backFaceCulling = false;
  return m;
}
const vary = `precision highp float;
varying vec3 w; varying vec2 mask;
uniform vec3 eye; uniform vec3 sun; uniform vec3 haze; uniform vec3 sky; uniform vec4 params;
uniform float clock; uniform float storm;`;
const vertex =
  vary +
  `
attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection;
void main(){w=position;mask=uv;gl_Position=worldViewProjection*vec4(position,1.);}`;
export function water(s: Scene, quality: number) {
  const m = shader(
    s,
    "river",
    vertex,
    vary +
      `
  uniform sampler2D ripples;
  void main(){
    vec2 q=w.xz*.119;
    vec2 flow=vec2(.012,.068)*clock;
    vec2 n=texture2D(ripples,q+flow).rg-.5;
    ${quality > 0 ? "n+=texture2D(ripples,q.yx*1.7+flow.yx*.64).gr-.5;" : ""}
    vec3 N=normalize(vec3(n.x*.37,1.,n.y*.42));
    vec3 V=normalize(eye-w);
    float f=pow(clamp(1.-dot(V,N),0.,1.),3.);
    float depth=smoothstep(.0,1.48,mask.x);
    vec3 color=mix(vec3(.21,.59,.52),vec3(.035,.237,.302),depth)*params.y;
    color=mix(color,mix(haze,sky,clamp(reflect(-V,N).y,0.,1.)),.18+.61*f);
    ${quality > 1 ? "color+=.065*vec3(.83,.92,1.)*smoothstep(.52,.78,cos(22.*reflect(-V,N).x+clock*.12))*f;" : ""}
    color+=pow(max(0.,dot(reflect(-V,N),sun)),112.)*1.6*params.y;
    color+=(1.-smoothstep(.0,.21,mask.x+n.x*.48))*.27*params.y;
    gl_FragColor=vec4(mix(color,haze,1.-exp(-distance(eye,w)*params.x)),.56+.34*depth+.1*f);
  }`,
    true
  );
  m.setTexture("ripples", texture(s, "rock_face_03_nor_gl"));
  return m;
}
export function skyMaterial(s: Scene) {
  const mat = shader(
    s,
    "sky",
    vertex,
    vary +
      `
    float hash(vec2 p){vec3 k=fract(vec3(p.xyx)*.1031);k+=dot(k,k.yzx+33.33);return fract((k.x+k.y)*k.z);}
    float noise(vec2 p){
      vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
      return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
    }
    void main(){
      vec3 d=normalize(w);float y=max(0.,d.y);
      vec3 col=mix(haze,sky,1.-exp(-y*3.8));
      float alignment=dot(d,sun);
      col+=vec3(1.,.72,.42)*(pow(max(alignment,0.),14.)*.41+smoothstep(.99935,.9996,alignment));
      col+=vec3(.7,.77,.89)*smoothstep(.99938,.9996,-alignment);
      vec2 p=d.xz/(y+.06);
      col+=smoothstep(.998,1.,hash(floor(p*180.)))*(1.-params.y)*smoothstep(0.,.4,y);
      vec2 q=p*1.96+vec2(clock*.009,0.);
      float cloud=.5*noise(q)+.25*noise(q*2.1)+.15*noise(q*4.3)+.07*noise(q*9.)+.03*noise(q*19.);
      col=mix(col,mix(haze,vec3(1.,.978,.91)*params.y,clamp(1.5-cloud*1.29-storm*.46,0.,1.)),smoothstep(.54-storm*.38,.71-storm*.28,cloud)*smoothstep(.015,.19,y));
      gl_FragColor=vec4(col,1.);
    }`
  );
  mat.disableDepthWrite = true;
  return mat;
}
