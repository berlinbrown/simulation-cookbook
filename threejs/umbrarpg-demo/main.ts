import * as T from "three";
import { Water } from "three/addons/objects/Water.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
const renderer = new T.WebGLRenderer({ antialias: true }),
  scene = new T.Scene(),
  camera = new T.PerspectiveCamera(58, 1, 0.08, 250);
document.body.prepend(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
scene.fog = new T.FogExp2(0xb58889, 0.015);
const V = T.Vector3,
  pi = Math.PI,
  sin = Math.sin,
  cos = Math.cos;
let seed = 728;
function r() {
  return (seed = (seed * 16807) % 2147483647) / 2147483647;
}
const sunDir = new V(0.135, 0.155, -1).normalize(),
  sun = new T.DirectionalLight(0xffaa54, 5);
sun.position.set(0.38, 0.42, -1).normalize().multiplyScalar(60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 18, bottom: -12, near: 1, far: 105 });
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.00025;
scene.add(sun, new T.HemisphereLight(0xbacdee, 0x91789e, 1.65));
const sky = new T.Mesh(
  new T.SphereGeometry(188, 48, 32),
  new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: { sun: { value: sunDir } },
    vertexShader: `
varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
uniform vec3 sun; varying vec3 v;
float hash(vec2 p){return fract(sin(dot(p,vec2(23.71,78.33)))*43758.54);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
void main(){vec3 d=normalize(v);float h=max(0.,d.y),s=distance(sun,d);
vec3 col=mix(vec3(2.6,.64,.19),vec3(.065,.088,.21),smoothstep(.04,.62,h));
vec2 p=d.xz/(h+.095)*vec2(1.7,4.);
float n=0.,a=.53;for(int i=0;i<7;i++){n+=a*noise(p);a*=.51;p=p*2.07+3.;}
col=mix(col,mix(vec3(1.6,.35,.13),vec3(.13,.078,.18),smoothstep(.43,.76,n)+.25*h),smoothstep(.4,.57,n)*smoothstep(.02,.23,h));
col+=vec3(1.,.57,.17)*(.09/(s+.02)+12.*(1.-smoothstep(.031,.033,s)));
gl_FragColor=vec4(col,1.);}`,
  }),
);
scene.add(sky);
function texture(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  draw(canvas.getContext("2d")!);
  const t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
function surface(kind: string) {
  const map = texture((c) => {
    c.fillStyle = "#bbb";
    c.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 42000; i++) {
      c.fillStyle = r() < 0.5 ? "#24191922" : "#fff8de33";
      const k = r() ** 4 * 11;
      c.fillRect(r() * 512, r() * 512, kind === "wood" ? r() * 130 : k, kind === "wood" ? 1 : k);
    }
    if (kind === "wall" || kind === "roof") {
      const roof = kind === "roof",
        h = roof ? 32 : 64;
      for (let j = 0; j < 512 / h; j++)
        for (let i = -1; i < 5; i++) {
          const x = i * 128 + (j % 2) * 64,
            y = j * h;
          c.fillStyle = "rgba(24,16,19," + r() * 0.38 + ")";
          c.fillRect(x, y, 128, h);
          c.strokeStyle = "#251921bb";
          c.lineWidth = 5;
          c.strokeRect(x, y, 128, h);
          c.fillStyle = "#ffffff55";
          c.fillRect(x, y + 3, 128, 3);
        }
    }
  });
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.13, roughness: 0.87 });
}
const wood = surface("wood"),
  rock = surface("rock"),
  wall = surface("wall"),
  roof = surface("roof"),
  plain = new T.MeshStandardMaterial(),
  lit = new T.MeshBasicMaterial();
const cube = new T.BoxGeometry(),
  block = new RoundedBoxGeometry(1, 1, 1, 1, 0.12),
  boulder = new T.DodecahedronGeometry(0.58),
  cone = new T.ConeGeometry(0.5, 1, 9),
  pole = new T.CylinderGeometry(0.46, 0.5, 1, 10);
type Paint = number | T.Color;
// Share draw calls across static scenery with matching material and geometry.
const batches = new Map<T.Material, Map<T.BufferGeometry, { m: T.Matrix4; c: Paint }[]>>(),
  temp = new T.Object3D();
function put(
  g: T.BufferGeometry,
  mat: T.Material,
  c: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  rz = 0,
  ry = 0,
  rx = 0,
) {
  temp.position.set(x, y, z);
  temp.scale.set(w, h, d);
  temp.rotation.set(rx, ry, rz, "YXZ");
  temp.updateMatrix();
  if (!batches.has(mat)) batches.set(mat, new Map());
  const batch = batches.get(mat)!;
  if (!batch.has(g)) batch.set(g, []);
  batch.get(g)!.push({ m: temp.matrix.clone(), c });
}
const beam = 0x482821,
  slate = 0x474454;
function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: Paint = beam,
  mat: T.Material = wood,
  angle = 0,
) {
  put(cube, mat, c, x, y, z, w, h, d, angle);
}
function glow(x: number, y: number, z: number, size: number, intensity: number) {
  const light = new T.PointLight(0xff842c, intensity, size, 1.7);
  light.position.set(x, y, z);
  scene.add(light);
}
const amber = new T.Color(4.7, 1.23, 0.145);
function lantern(x: number, y: number, z: number) {
  box(x, y, z, 0.22, 0.38, 0.22, amber, lit);
  for (const s of [-1, 1]) {
    box(x, y + s * 0.205, z, 0.3, 0.06, 0.3, 0x21181a);
    for (const t of [-1, 1]) box(x + s * 0.104, y, z + t * 0.104, 0.026, 0.4, 0.026);
  }
  put(cone, plain, 0x281c21, x, y + 0.32, z, 0.43, 0.21, 0.43);
}
function panes(x: number, y: number, z: number, w: number, h: number) {
  box(x, y, z, w + 0.21, h + 0.24, 0.13);
  box(
    x,
    y,
    z + 0.077,
    w,
    h,
    0.04,
    r() < 0.9 ? amber.clone().multiplyScalar(0.45 + r() * 0.55) : 0x443242,
    lit,
  );
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++)
      box(x + side * (w / 2 + 0.15 + k * 0.095), y, z + 0.07, 0.087, h, 0.068, 0x65392a);
    for (const dy of [-0.32, 0.32]) box(x + side * (w / 2 + 0.245), y + dy, z + 0.115, 0.31, 0.065, 0.042);
  }
  for (let i = -1; i <= 1; i++) box(x + (i * w) / 4, y, z + 0.12, 0.044, h, 0.055);
  for (const s of [-1, 1]) box(x, y + (s * h) / 6, z + 0.12, w, 0.045, 0.055);
  box(x, y - h / 2 - 0.12, z + 0.08, w + 0.35, 0.13, 0.36);
}
// Houses face +Z. The front wall is the local origin for facade details.
function house(x: number, z: number, w: number, d: number, h: number, inn = false) {
  const a = w / 2,
    H = w * 0.66,
    y = h + H,
    front = z + 0.1;
  box(x, h / 2, z - d / 2, w, h, d, 0xc79569, rock);
  box(x, 1.26, z - d / 2, w + 0.1, 2.62, d + 0.08, 0x94847b, wall);
  const tiles = inn ? 0x803c31 : slate;
  for (let i = 0; i < 26; i++)
    box(x, h + (H * (i + 0.5)) / 26, z - d / 2, w * (1 - i / 26), H / 26 + 0.01, d, 0xd7a879, rock);
  for (const s of [-1, 1]) {
    const angle = -s * Math.atan(H / a),
      len = Math.hypot(a, H) + 0.83;
    box(x + s * (a / 2 + 0.18), h + H / 2 - 0.23, z - d / 2, len, 0.23, d + 1, tiles, roof, angle);
    for (let i = 0; i < 17; i++) {
      const f = (i / 16) * 1.14;
      box(x + s * a * f, y - H * f + 0.095, z - d / 2, 0.12, 0.12, d + 1.06, tiles, wood, angle);
    }
    box(x + s * (a / 2 + 0.18), h + H / 2 - 0.23, z + 0.56, len + 0.24, 0.26, 0.23, beam, wood, angle);
    box(x + s * (a - 0.07), h / 2, front, 0.22, h, 0.24);
    for (let j = 0; j < 4; j++) box(x + s * a, h / 2, z - (j * d) / 3, 0.21, h, 0.23);
    for (const level of [2.65, h]) box(x + s * a, level, z - d / 2, 0.23, 0.21, d + 0.3);
    for (let j = 0; j < 3; j++) {
      if (h > 4) {
        const u = x + s * (a + 0.14),
          v = z - ((j + 0.5) * d) / 3;
        put(cube, wood, beam, u, 3.94, v, 0.13, 2.91, 0.14, 0, 0, j % 2 ? 0.62 : -0.62);
        if (j !== 1) {
          box(u, 3.87, v, 0.15, 1.48, 1.05);
          box(u + s * 0.09, 3.87, v, 0.06, 1.23, 0.88, amber, lit);
          box(u + s * 0.15, 3.87, v, 0.07, 1.27, 0.064);
          for (const k of [-1, 1]) box(u + s * 0.15, 3.87 + k * 0.22, v, 0.07, 0.065, 0.94);
        }
      }
      box(x + s * (a + 0.12), 1.55, z - 1.1 - (j * d) / 3, 0.06, 1, 1, amber, lit);
      for (let k = -1; k <= 1; k++)
        box(x + s * (a + 0.17), 1.55, z - 1.1 - (j * d) / 3 + k * 0.49, 0.08, 1.16, 0.07);
    }
    box(x + s * a * 0.49, h + H * 0.26, front, 0.17, H * 0.55, 0.16);
    box(x + s * a * 0.73, h + 0.59, front, 0.15, 1.52, 0.18, -s * 0.74);
    panes(x + s * a * 0.61, 1.55, front, w * 0.2, 1.18);
    if (h > 4) panes(x + s * a * 0.55, 3.93, front, w * 0.19, 1.36);
  }
  for (const level of [0.25, 2.68, h]) box(x, level, front, w + 0.32, 0.22, 0.24);
  box(x, y, z - d / 2, 0.27, 0.26, d + 1.28);
  box(x, h + H / 2, front, 0.17, H, 0.19);
  panes(x, h + H * 0.36, z + 0.24, 0.84, 1.22);
  if (h > 4) for (let i = -2; i <= 2; i++) box(x + i * w * 0.2, 3.91, z + 0.08, 0.15, 2.36, 0.17);
  if (inn) {
    for (let i = -3; i <= 3; i++) {
      box(x + i * 0.3, 3.65, z + 0.45, 0.054, 0.98, 0.054);
    }
    box(x, 4.12, z + 0.45, 2.07, 0.09, 0.1);
    box(x, 3.19, z + 0.32, 2.2, 0.14, 0.62);
    panes(x, 3.95, z + 0.15, 0.93, 1.37);
    for (const side of [-1, 1]) {
      box(x + side * 2.25, 2.45, z + 0.72, 0.12, 0.94, 0.13, beam, wood, -side * 0.78);
      box(x + side * 1.36, 5.85, z + 0.2, 0.15, 1.83, 0.17, beam, wood, side * 0.85);
    }
  }
  box(x, 1.21, z + 0.19, 1.46, 2.48, 0.25);
  for (let i = -3; i <= 3; i++) box(x + i * 0.165, 1.14, z + 0.34, 0.15, 2.23, 0.12, 0x80472b);
  for (const k of [0.42, 1.89]) box(x, k, z + 0.42, 1.15, 0.09, 0.06, 0x261f23);
  box(x, 0.11, z + 0.62, 1.93, 0.24, 1, 0x898080, rock);
  box(x - a * 0.76, h + H * 0.5 + 0.19, z - 1.55, 0.84, H + 1.23, 0.85, 0x926f63, wall);
  box(x - a * 0.76, y + 0.83, z - 1.55, 1, 0.22, 1, slate);
  if (inn) {
    smokeOrigin.set(x - a * 0.76, y + 0.95, z - 1.55);
    for (let i = -5; i <= 5; i++) box(x + i * 0.56, 2.83, z + 0.56, 0.55, 0.18, 1.28, tiles, roof);
    for (const s of [-1, 1]) {
      box(x + s * 2.6, 1.42, z + 1, 0.17, 2.84, 0.17);
      lantern(x + s * 0.96, 1.98, z + 0.63);
      glow(x + s * 1.45, 1.65, z + 1, 5, 9);
    }
    box(x + a + 0.6, 4.88, z + 0.39, 2.22, 0.14, 0.16);
    for (const s of [-1, 1]) box(x + a + 0.68 + s * 0.48, 4.56, z + 0.39, 0.046, 0.64, 0.05);
    const sign = texture((c) => {
      c.fillStyle = "#291923";
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = c.fillStyle = "#ffd285";
      c.lineWidth = 10;
      c.strokeRect(14, 14, 484, 484);
      c.beginPath();
      c.arc(256, 178, 112, 0, 2 * pi);
      c.fill();
      c.fillStyle = "#291923";
      c.beginPath();
      c.arc(298, 144, 92, 0, 2 * pi);
      c.fill();
      c.fillStyle = "#ffd285";
      c.textAlign = "center";
      c.font = "bold 61px Georgia";
      c.fillText("THE VEILED", 256, 369);
      c.font = "bold 80px Georgia";
      c.fillText("MOON", 256, 455);
    });
    box(x + a + 0.68, 3.81, z + 0.39, 1.49, 1.22, 0.12, 0xffffff, new T.MeshBasicMaterial({ map: sign }));
  }
}
const smokeOrigin = new V();
house(-5.25, 1, 6.5, 6, 5.25, true);
for (let i = 0; i < 6; i++) house(-6 - r() * 2, -7 - i * 7, 5 + r() * 2, 5, i % 2 ? 2.84 : 5);
for (let i = 0; i < 6; i++) house(14 + r() * 4, 3 - i * 7, 5 + r() * 2, 5, i % 2 ? 5 : 2.86);
rock.roughness = 0.58;
box(-19, -1.1, 0, 44, 2.12, 110, 0x514539, rock);
box(28, -1.1, 0, 35, 2.12, 110, 0x484733, rock);
for (let i = -125; i < 83; i++)
  for (let j = -6; j < 6; j++) {
    const x = j * 0.345 + (i % 2) * 0.16 + 0.36 * sin(i * 0.045);
    if (Math.abs(x) > 1.65 + r() * 0.45) continue;
    put(
      block,
      rock,
      new T.Color(0x9e9693).multiplyScalar(0.32 + r() * 0.74),
      x,
      0.003 + r() * 0.024,
      i * 0.25,
      0.305 + r() * 0.04,
      0.12 + r() * 0.032,
      0.205 + r() * 0.04,
      r() * 0.06,
      r() * 0.29 - 0.145,
      r() * 0.1,
    );
  }
for (let i = 0; i < 340; i++) {
  const z = r() * 68 - 41,
    x = (i % 2 ? 3 : 10.5) + r() - 0.5;
  put(boulder, rock, 0x726562, x, -0.33, z, 0.6 + r(), 0.8 + r() * 0.65, 0.7 + r(), r(), r());
}
const normals = texture((c) => {
  c.fillStyle = "#8080ff";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 27000; i++) {
    c.fillStyle = "rgba(" + Math.floor(255 * r()) + "," + Math.floor(255 * r()) + ",255,.52)";
    c.fillRect(r() * 512, r() * 512, 3 + r() * 25, 1 + r() * 3);
  }
});
const water = new Water(new T.PlaneGeometry(17, 100), {
  textureWidth: 768,
  textureHeight: 512,
  waterNormals: normals,
  sunDirection: sunDir,
  sunColor: 0xffb470,
  waterColor: 0x164349,
  distortionScale: 1.05,
});
water.material.fragmentShader = water.material.fragmentShader
  .replace("uv / 103.0", "uv / vec2(32.,17.)")
  .replace("uv / 107.0", "uv / vec2(24.,11.)")
  .replace("8907.0, 9803.0", "61.,40.")
  .replace("1091.0, 1027.0", "73.,49.")
  .replace("getNoise( worldPosition.xz", "getNoise( worldPosition.xz - vec2(0.,time*.42)");
water.position.set(6, -0.54, 0);
water.rotation.x = -pi / 2;
scene.add(water);
const bridge = (x: number) => 0.8 * sin((pi * (x - 1.7)) / 10);
for (let i = 0; i < 30; i++) {
  const x = 1.7 + i / 3;
  box(x, bridge(x) - 0.15, -6, 0.36, 0.35, 2.8, 0x886652);
  for (const s of [-1, 1]) {
    box(x, bridge(x) + 0.8, -6 + s * 1.29, 0.39, 0.1, 0.13, beam, wood, 0.24 * cos((pi * i) / 30));
    if (i % 3 === 0) box(x, -0.24, -6 + s * 1.29, 0.21, 2.65 + bridge(x) * 2, 0.21);
  }
}
for (const [x, z] of [
  [2.3, 6],
  [2.4, -4.5],
  [11, -4.5],
  [-2, -9],
  [2, -16],
]) {
  box(x, 1.5, z, 0.14, 3, 0.14);
  box(x - 0.27, 2.91, z, 0.85, 0.1, 0.15);
  box(x - 0.22, 2.69, z, 0.08, 0.68, 0.08, beam, wood, -0.79);
  lantern(x - 0.56, 2.4, z);
  glow(x - 0.56, 2.24, z, 5, 11);
}
for (let j = 0; j < 3; j++) {
  const x = -2.35 - j * 0.78,
    z = 2.6 + r();
  put(pole, wood, 0x89522f, x, 0.52, z, 0.83, 1.04, 0.83);
  for (const y of [0.16, 0.82, 1.03]) put(pole, plain, 0x352626, x, y, z, 0.855, 0.065, 0.855);
}
// Distant ridges and broken keep
for (let j = 0; j < 2; j++)
  for (let i = -16; i <= 16; i++) {
    const x = i * 6,
      h = 9 + Math.min(24, Math.abs(x - 12) * 0.6) + r() * 12;
    put(boulder, rock, 0x514f67, x, -5, -66 - j * 19, 29, h * 1.55, 24, r() * 0.5, r());
  }
for (let i = 0; i < 18; i++)
  put(boulder, rock, 0x484052, 18 + r() * 16, 1, -38 + r() * 6, 9, 11 + r() * 10, 14, r() * 0.45, r());
for (const [x, h, z] of [
  [17, 14, -38],
  [21, 18, -39],
  [24, 22, -43],
  [28, 17, -39],
  [32, 13, -37],
]) {
  put(pole, wall, 0x645962, x, h / 2, z, 3, h, 3);
  put(pole, wall, 0x645962, x, h, z, 3.45, 1, 3.45);
  for (let i = 0; i < 12; i++)
    box(x + 1.45 * cos((i * pi) / 6), h + 0.8, z + 1.45 * sin((i * pi) / 6), 0.44, 0.86, 0.44, slate, rock);
  if (h > 15) put(cone, roof, 0x312535, x, h + 3.2, z, 3.9, 6.5, 3.9);
  for (let j = 0; j < 3; j++) box(x, h - 1.4 - j * 2, z + 1.44, 0.25, 0.86, 0.11, amber, lit);
}
box(24, 6, -39, 15, 12, 2, 0x554855, wall);
const needles = texture((c) => {
  c.strokeStyle = "white";
  c.lineCap = "round";
  function twig(x: number, y: number, a: number, len: number, n: number) {
    const X = x + cos(a) * len,
      Y = y + sin(a) * len;
    c.lineWidth = n * 2 + 1.5;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
    if (n)
      for (let j = 0; j < 16; j++) {
        const f = j / 16;
        twig(
          x + (X - x) * f,
          y + (Y - y) * f,
          a + (j % 2 ? 1 : -1) * (0.4 + r() * 0.85),
          len * (0.25 + r() * 0.23) * (1 - f * 0.72),
          n - 1,
        );
      }
  }
  twig(2, 260, 0, 501, 3);
});
const branch = new T.MeshStandardMaterial({ map: needles, alphaTest: 0.38, side: T.DoubleSide });
const sprig = new T.PlaneGeometry();
const foliage = new T.MeshStandardMaterial({ side: T.DoubleSide }),
  wind = { value: 0 };
foliage.onBeforeCompile = (s) => {
  s.uniforms.wind = wind;
  s.vertexShader =
    "uniform float wind;\n" +
    s.vertexShader.replace(
      "#include <project_vertex>",
      `
 transformed.x+=.16*(position.y+.5)*sin(wind*1.6+instanceMatrix[3].x+instanceMatrix[3].z);
 #include <project_vertex>`,
    );
};
function pine(x: number, z: number, h: number) {
  put(pole, wood, beam, x, h * 0.41, z, h * 0.043, h * 0.85, h * 0.043);
  const color = new T.Color(0x183731).multiplyScalar(0.6 + r());
  for (let j = 0; j < 7; j++) {
    const w = h * (0.34 - 0.037 * j);
    put(cone, plain, color, x, h * (0.31 + j * 0.096), z, w * 0.65, h * 0.335, w * 0.65, 0, r());
    if (Math.abs(x) < 24)
      for (let i = 0; i < (z > -26 ? 18 : 6); i++) {
        const a = i * 2.4 + j;
        const len = w * (0.45 + r() * 0.37);
        put(
          sprig,
          branch,
          color,
          x + cos(a) * len * 0.51,
          h * (0.26 + j * 0.096 + r() * 0.05),
          z - sin(a) * len * 0.51,
          len,
          len * 0.84,
          1,
          -0.2 - r() * 0.55,
          a,
          r() * pi,
        );
      }
  }
}
for (let i = 0; i < 420; i++) {
  const z = r() * 80 - 58,
    x = (r() < 0.5 ? -1 : 1) * (19 + r() * 33);
  pine(x, z, 5 + r() * 13);
}
for (const z of [-34, 27]) {
  box(0, -1.1, z, 40, 2.17, 10, 0x454330, rock);
  for (let i = 0; i < 100; i++) pine(r() * 42 - 22, z + r() * 9 - 4, 4 + r() * 8);
}
// Collapsed aqueduct crossing the upstream bank
for (let i = 0; i < 5; i++) {
  const x = -3 + i * 3.65;
  for (let j = 0; j < (i === 4 ? 6 : 13); j++)
    put(block, wall, 0x797379, x, j * 0.49, -28, 1.04, 0.51, 1.34, 0, r() * 0.08);
  if (i < 4)
    for (let j = 0; j < (i === 3 ? 4 : 15); j++) {
      const a = ((j + 0.5) * pi) / 15;
      put(block, rock, 0x93877b, x + 1.825 - 1.825 * cos(a), 4 + 1.825 * sin(a), -28, 0.81, 0.435, 1.19, -a);
    }
  if (i < 3) box(x + 1.825, 6.13, -28, 3.69, 0.51, 1.29, 0x766964, wall);
}
for (const x of [-6, 16]) house(x, 21, 6, 4, 5);
for (const [x, z, h] of [
  [-10, 3, 14],
  [-8, 7, 12],
  [12, 6, 11],
  [11, -10, 9],
  [13, 10, 14],
  [-3, -13, 8],
  [2, -21, 9],
])
  pine(x, z, h);
const blade = new T.BufferGeometry();
blade.setAttribute("position", new T.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.3, 0.5, 0], 3));
blade.computeVertexNormals();
for (let i = 0; i < 16000; i++) {
  const z = r() * 41 - 24,
    x = i % 3 ? 1.86 + r() * 1.4 : i % 2 ? -2 - r() * 8 : 10 + r() * 3;
  if (z < -4 && z > -8) continue;
  put(
    blade,
    foliage,
    r() < 0.18 ? 0xb18b44 : 0x62602d,
    x,
    0.1,
    z,
    0.04 + r() * 0.09,
    0.15 + r() * 0.55,
    0.08,
    r() * 1.3 - 0.65,
    r() * pi,
  );
  if (i % 21 === 0)
    put(boulder, plain, i % 2 ? 0xe6aa48 : 0x967498, x, 0.3 + r() * 0.2, z, 0.08, 0.095, 0.08);
}
for (const [mat, group] of batches)
  for (const [geo, items] of group) {
    const mesh = new T.InstancedMesh(geo, mat, items.length);
    items.forEach(({ m, c }, i) => {
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, new T.Color(c));
    });
    mesh.castShadow = mat !== lit && mat !== foliage && mat !== branch;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
batches.clear();
const puff = texture((c) => {
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 255);
  g.addColorStop(0, "white");
  g.addColorStop(1, "transparent");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
});
for (const l of [...scene.children])
  if (l instanceof T.PointLight) {
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: puff,
        color: 0xff8b24,
        transparent: true,
        opacity: 0.32,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    );
    aura.position.copy(l.position);
    aura.position.y += 0.15;
    aura.scale.setScalar(2.2);
    scene.add(aura);
  }
const smoke = Array.from({ length: 32 }, () => {
  const sprite = new T.Sprite(new T.SpriteMaterial({ map: puff, color: 0x57485b, depthWrite: false }));
  scene.add(sprite);
  return sprite;
});
const motes = new T.BufferGeometry(),
  dust = Array.from({ length: 420 }, () => [r() * 24 - 12, r() * 9, r() * 33 - 16]).flat();
motes.setAttribute("position", new T.Float32BufferAttribute(dust, 3));
const sparks = new T.Points(
  motes,
  new T.PointsMaterial({
    map: puff,
    color: new T.Color(4, 1.7, 0.38),
    size: 0.069,
    transparent: true,
    depthWrite: false,
  }),
);
scene.add(sparks);
function villager(i: number) {
  const body = new T.Group(),
    coat = [0x823427, 0x30535a, 0x604061, 0x6c492f][i % 4];
  function part(
    g: T.BufferGeometry,
    c: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    parent: T.Object3D = body,
  ) {
    const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
    m.position.set(x, y, z);
    m.scale.set(w, h, d);
    m.castShadow = true;
    parent.add(m);
    return m;
  }
  part(pole, coat, 0, 1.12, 0, 0.43, 0.64, 0.34);
  part(pole, beam, 0, 1, 0, 0.46, 0.09, 0.39);
  part(boulder, 0xbd8060, 0, 1.59, 0.065, 0.28, 0.34, 0.28);
  part(boulder, coat, 0, 1.64, -0.036, 0.39, 0.44, 0.38);
  part(cone, coat, 0, 1.38, -0.02, 0.66, 0.34, 0.51);
  const limbs = [-1, 1].map((s) => {
    const leg = new T.Group(),
      arm = new T.Group();
    leg.position.set(0.11 * s, 0.89, 0);
    arm.position.set(0.24 * s, 1.36, 0);
    body.add(leg, arm);
    part(pole, 0x312530, 0, -0.23, 0, 0.177, 0.47, 0.18, leg);
    const knee = new T.Group();
    leg.add(knee);
    knee.position.y = -0.44;
    part(pole, beam, 0, -0.19, 0, 0.15, 0.4, 0.15, knee);
    part(block, 0x24181b, 0, -0.38, 0.043, 0.16, 0.14, 0.26, knee);
    part(pole, coat, 0, -0.27, 0, 0.15, 0.56, 0.16, arm);
    part(boulder, 0xad7451, 0, -0.58, 0.03, 0.12, 0.18, 0.12, arm);
    return { leg, knee, arm, s };
  });
  scene.add(body);
  return (t: number) => {
    const u = (t + i * 6.2) % 38,
      p = t * 6.3 + i;
    body.position.set(
      i === 0 ? -1.04 : i === 1 ? 0.76 : sin(i * 8) * 1.4,
      0.11 + 0.027 * cos(p * 2),
      4 - Math.max(0, Math.min(u - 0.4, 37.6 - u)) * 1.18,
    );
    body.rotation.y = pi * (T.MathUtils.smoothstep(u, 0, 0.8) + T.MathUtils.smoothstep(u, 19, 19.8));
    limbs.forEach(({ leg, knee, arm, s }) => {
      leg.rotation.x = s * 0.39 * sin(p);
      knee.rotation.x = 0.47 * Math.max(0, s * cos(p));
      arm.rotation.x = -s * 0.33 * sin(p) - 0.13;
    });
  };
}
const walkers = [0, 1, 2, 3].map(villager);
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const depth = new T.DepthTexture(1, 1);
composer.readBuffer.depthTexture = depth;
// Sample camera depth in a spiral for short-range contact shading before bloom.
const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, depth: { value: depth } },
  vertexShader:
    "varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `
 varying vec2 v;uniform sampler2D tDiffuse,depth;
 float z(vec2 p){return .08/(1.-texture2D(depth,p).r*.99968);}
 void main(){
 float d=z(v),ao=0.;
 for(int i=0;i<12;i++){
 float a=float(i)*2.4;vec2 o=vec2(cos(a)*.57,sin(a))*.021*(1.+float(i))/max(d,2.);
 float delta=d-z(v+o);
 ao+=smoothstep(.02,.14,delta)*(1.-smoothstep(.18,.9,delta));
 }
 vec3 c=texture2D(tDiffuse,v).rgb;
 c*=1.-ao*.047;
 c=mix(c*vec3(.74,.96,1.33),c,smoothstep(.04,.65,c.r));
 gl_FragColor=vec4(c*(1.09-1.08*dot(v-.5,v-.5)),1.);
 }`,
});
composer.addPass(grade);
composer.addPass(new UnrealBloomPass(new T.Vector2(640, 360), 0.32, 0.65, 1.03));
composer.addPass(new OutputPass());
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1600 / innerWidth));
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(renderer.getPixelRatio());
}
onresize = resize;
resize();
let explore = false,
  yaw = 0,
  pitch = 0,
  t = 0,
  film = 0;
const keys = new Set<string>(),
  buttons = document.querySelectorAll("button");
function mode(on: boolean) {
  explore = on;
  buttons.forEach((b, i) => b.classList.toggle("on", i === +on));
  document.querySelector("aside")!.hidden = !on;
  camera.rotation.reorder("YXZ");
  yaw = camera.rotation.y;
  pitch = camera.rotation.x;
  if (!on) film = 0;
  else {
    const p = camera.position;
    if (p.x > 2.55 && p.x < 10.9 && Math.abs(p.z + 6) > 1.04) p.x = 2.42;
  }
}
buttons[0].onclick = () => mode(false);
buttons[1].onclick = () => mode(true);
onkeydown = (e) => {
  keys.add(e.code);
  if (e.code === "KeyH") document.body.classList.toggle("hide");
  if (e.code === "Escape") mode(false);
};
onkeyup = (e) => keys.delete(e.code);
onblur = () => keys.clear();
const canvas = renderer.domElement;
canvas.onpointerdown = (e) => {
  if (!explore) mode(true);
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (explore && canvas.hasPointerCapture(e.pointerId)) {
    yaw -= e.movementX * 0.004;
    pitch = T.MathUtils.clamp(pitch - e.movementY * 0.004, -1.44, 1.44);
  }
};
const startAngle = Number(new URLSearchParams(location.search).get("shot")) || 0;
const clock = new T.Clock();
function draw() {
  const dt = Math.min(0.1, clock.getDelta());
  t += dt;
  wind.value = t;
  water.material.uniforms.time.value = t * 0.68;
  smoke.forEach((s, i) => {
    const f = (t * 0.106 + i / 32) % 1;
    s.position.copy(smokeOrigin).add(new V(f * f * 5 + sin(i * 9 + t) * 0.2, f * 3.6, sin(i) * 0.32));
    s.scale.setScalar(0.8 + f * 3);
    s.material.opacity = 0.6 * (1 - f);
  });
  sparks.position.set(sin(t * 0.4), sin(t * 0.7) * 0.43, cos(t * 0.3));
  walkers.forEach((w) => w(t));
  if (!explore) {
    film += dt;
    const a = film * 0.105 + startAngle,
      k = (1 - cos(a)) * 0.5;
    camera.position.set(1.34 + 2.45 * sin(a) + 2.2 * k, 2.62 + 4.05 * k, 14.3 - 13 * k);
    camera.lookAt(-0.34 + 0.52 * k, 3.78 - 0.63 * k, -3 - 9 * k);
  } else {
    camera.rotation.set(pitch, yaw, 0, "YXZ");
    const key = (s: string) => +keys.has("Key" + s),
      speed = dt * (keys.has("ShiftLeft") ? 6 : 2.7);
    const move = new V(key("D") - key("A"), 0, key("S") - key("W"))
      .normalize()
      .applyAxisAngle(new V(0, 1, 0), yaw)
      .multiplyScalar(speed);
    const p = camera.position,
      q = p.clone().add(move);
    if (
      q.x >= -1.63 &&
      q.x <= 11.05 &&
      q.z >= -23 &&
      q.z <= 16 &&
      (q.x < 2.65 || q.x > 10.72 || Math.abs(q.z + 6) < 1.04)
    )
      p.copy(q);
    p.y = T.MathUtils.lerp(
      p.y,
      1.75 + (Math.abs(p.z + 6) < 1.6 ? Math.max(0, bridge(p.x)) : 0),
      1 - Math.exp(-3 * dt),
    );
  }
  sky.position.copy(camera.position);
  grade.uniforms.depth.value = composer.readBuffer.depthTexture;
  composer.render();
  requestAnimationFrame(draw);
}
draw();
