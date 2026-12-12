import * as THREE from 'three';
import type { World } from '../sim/types.ts';

// One instanced soft contact patch per gear. Sample the deck height at each
// vertex so the patch follows the straight banks and curved ends equally.
export class ContactShadows {
  private mesh: THREE.InstancedMesh;
  private pose = new THREE.Object3D();
  constructor(scene: THREE.Scene) {
    const patch = new THREE.PlaneGeometry(3.25, 4.12, 10, 12).rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 st;varying float strength;
   void main(){
    st=uv*2.-1.;
    vec4 p=instanceMatrix*vec4(position,1.);
    vec2 delta=p.xz-vec2(clamp(p.x,-4.,4.),0.);
    float distanceToSpine=length(delta);
    float bank=clamp((distanceToSpine-6.5)/2.5,0.,1.);
    float floorY=.97*bank*bank;
    strength=clamp(.57-.19*max(0.,p.y-floorY),.12,.57)*(1.-smoothstep(8.65,9.,distanceToSpine));
    p.y=floorY+.033;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
      fragmentShader: `varying vec2 st;varying float strength;
   void main(){vec2 d=abs(st);float r=length(d*d);
   gl_FragColor=vec4(.016,.026,.048,strength*(1.-smoothstep(.04,.77,r)));}`,
    });
    this.mesh = new THREE.InstancedMesh(patch, material, 4);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }
  update(w: World) {
    this.mesh.count = w.fighters.length;
    for (const f of w.fighters) {
      this.pose.position.set(f.x, f.y, f.z);
      this.pose.rotation.y = f.yaw;
      this.pose.updateMatrix();
      this.mesh.setMatrixAt(f.id, this.pose.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
