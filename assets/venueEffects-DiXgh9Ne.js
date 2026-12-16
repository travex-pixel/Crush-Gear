var u=Object.defineProperty;var m=(r,s,e)=>s in r?u(r,s,{enumerable:!0,configurable:!0,writable:!0,value:e}):r[s]=e;var o=(r,s,e)=>m(r,typeof s!="symbol"?s+"":s,e);import{q as p,al as v,j as f,S as d,am as x,k as h,d as g}from"./zenith-Cx-vfQt1.js";var i;const t=(i=globalThis.matchMedia)==null?void 0:i.call(globalThis,"(prefers-reduced-motion: reduce)");class k{constructor(s){o(this,"pulse",{value:new g});s.onBeforeCompile=e=>{e.uniforms.crestPulse=this.pulse,e.vertexShader=e.vertexShader.replace("#include <common>",`#include <common>
varying vec2 vDeck;`).replace("#include <project_vertex>",`vDeck=(modelMatrix*vec4(transformed,1.)).xz;
#include <project_vertex>`),e.fragmentShader=e.fragmentShader.replace("#include <common>",`#include <common>
varying vec2 vDeck; uniform vec2 crestPulse;`).replace("#include <emissivemap_fragment>",`#include <emissivemap_fragment>
          if (crestPulse.x > .001 && dot(vDeck,vDeck) < 35.) {
            float radius = length(vDeck);
            float a = atan(vDeck.y, vDeck.x + .00001);
            float tongues = sin(a*16. + radius*2. - crestPulse.y)*.18
                          + sin(a*29. - radius*3. + crestPulse.y)*.25;
            float edge = 1.-smoothstep(.04, .46, abs(radius - 3.7 + tongues));
            float ember = 1.-smoothstep(2.8, 5.3, radius + tongues);
            float rune = smoothstep(.03,.36,diffuseColor.r - diffuseColor.b);
            totalEmissiveRadiance += crestPulse.x * (
                vec3(.42,.016,.003)*ember
              + vec3(1.12,.26,.012)*(edge*.65 + ember*rune));
          }`)}}get intensity(){return this.pulse.value.x}strike(){this.pulse.value.x=t!=null&&t.matches?.55:1}update(s,e){const a=this.pulse.value;if(t!=null&&t.matches){a.x=e?.55:Math.max(0,a.x-s);return}a.y=(a.y+s*7)%(2*Math.PI),a.x=e?.83+Math.sin(2*a.y)*.17:Math.max(0,a.x-s*1.45)}reset(){this.pulse.value.set(0,0)}}function D(r=1){const s=p(v.stadiumLed),e=new f(s);e.colorSpace=d,e.wrapS=x,e.repeat.x=r,e.anisotropy=4;const a=new h({map:e,toneMapped:!1}),n=()=>e.needsUpdate=!0;return s.addEventListener("assetready",n),e.addEventListener("dispose",()=>s.removeEventListener("assetready",n)),{map:e,material:a,update(l,c){t!=null&&t.matches||(e.offset.x=(e.offset.x+l*(.055+c*.145))%1),a.color.setScalar(.65+Math.min(1,c)*.46)}}}export{k as C,D as s};
