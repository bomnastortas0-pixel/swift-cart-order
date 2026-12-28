import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RotateCcw, Move, Layers, Plus, Minus } from "lucide-react";
import { Button } from "@/components/ui/button";

type CakePreview3DProps = {
  sizeIndex: number;
  massa: "Branca" | "Chocolate";
  fillings: string[];
  finish: string;
  model: "simples" | "color";
  colors: string[];
  phrase: string;
};
const FILLINGS: Record<string, string> = {
  Abacaxi: "#efd290", Ameixa: "#713d50", Amendoim: "#bd8650",
  "Beijinho de coco": "#f4e6ce", Bombom: "#6b3929", Brigadeiro: "#563126",
  Chocolate: "#4b2b25", "Musse de chocolate": "#754738", Crocante: "#bb7d3d",
  "Doce de leite": "#c28a50", "Doce de leite com coco": "#d5a56c",
  "Leite condensado": "#f4e8d4", Limão: "#e7d878", Maracujá: "#efc35b", Morango: "#d86272",
};
const FINISHES: Record<string, string> = {
  Morango: "#ed9ba7", Maracujá: "#ebc665", Chocolate: "#583228", "Toda branca": "#fff5e6",
};
const COLORS: Record<string, string> = {
  Rosa: "#df7890", Vermelho: "#c83e39", Azul: "#6796d0", Verde: "#72a66c",
  Amarelo: "#f0c845", Lilás: "#a88bc1", Laranja: "#e28a42", Preto: "#38302f",
  Branco: "#fff5e5", Chocolate: "#654034",
};

// Deterministic micro-relief: no painted noise in the color map.
function texture(kind: "cream" | "crumb") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(512, 512);
  let seed = 731;
  for (let i = 0; i < image.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const n = seed / 4294967296;
    const value = kind === "crumb" ? (n > 0.83 ? 45 : 160 + n * 65) : 180 + n * 38;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(kind === "crumb" ? 3 : 2, 2);
  return map;
}

function dispose(root: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    geometries.add(object.geometry);
    (Array.isArray(object.material) ? object.material : [object.material]).forEach((material) => {
      materials.add(material);
      Object.values(material).forEach((value: unknown) => {
        if (value instanceof THREE.Texture) textures.add(value);
      });
    });
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  textures.forEach((t) => t.dispose());
}

// Star-nozzle piping follows a spiral and tapers into a real folded peak.
function rosetteGeometry() {
  const positions: number[] = [], indices: number[] = [];
  const steps = 100, sides = 12;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, angle = t * Math.PI * 4.8;
    const radius = 0.073 * (1 - t);
    const center = new THREE.Vector3(Math.cos(angle) * radius, 0.015 + t * 0.13, Math.sin(angle) * radius);
    const tangent = new THREE.Vector3(-Math.sin(angle), 0.45, Math.cos(angle)).normalize();
    const u = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3().crossVectors(tangent, u).normalize();
    for (let j = 0; j <= sides; j++) {
      const a = j / sides * Math.PI * 2;
      const thickness = (0.026 * Math.pow(1 - t, 0.45) + 0.002) * (j % 2 === 0 ? 1 : 0.62);
      const p = center.clone().addScaledVector(u, Math.cos(a) * thickness).addScaledVector(v, Math.sin(a) * thickness);
      positions.push(p.x, p.y, p.z);
      if (i < steps && j < sides) {
        const k = i * (sides + 1) + j;
        indices.push(k, k + sides + 1, k + 1, k + 1, k + sides + 1, k + sides + 2);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

function rectangularCake(width: number, depth: number, height: number, cut: boolean) {
  const x = width / 2, z = depth / 2, r = 0.055;
  const shape = new THREE.Shape();
  shape.moveTo(-x + r, -z);
  shape.lineTo(x - r, -z); shape.quadraticCurveTo(x, -z, x, -z + r);
  if (cut) {
    shape.lineTo(x, z * 0.15); shape.lineTo(x * 0.25, z * 0.15);
    shape.lineTo(x * 0.25, z); shape.lineTo(-x + r, z);
  } else {
    shape.lineTo(x, z - r); shape.quadraticCurveTo(x, z, x - r, z);
    shape.lineTo(-x + r, z);
  }
  shape.quadraticCurveTo(-x, z, -x, z - r);
  shape.lineTo(-x, -z + r); shape.quadraticCurveTo(-x, -z, -x + r, -z);
  const g = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 3, steps: 1 });
  g.rotateX(-Math.PI / 2); g.translate(0, -height / 2, 0);
  return g;
}

function makeCake(props: CakePreview3DProps, cut: boolean) {
  const { sizeIndex, massa, fillings, finish, model, colors, phrase } = props;
  const root = new THREE.Group();
  const radius = [0.87, 1, 1.13, 1.2][sizeIndex] ?? 1;
  const height = sizeIndex === 3 ? 0.72 : 0.96;
  const rectangular = sizeIndex === 3;
  const base = 0.09, top = height + base;
  const icingColor = model === "color" ? COLORS[colors[0] ?? "Branco"] ?? "#fff5e5" : FINISHES[finish] ?? "#fff5e6";
  const accentColor = model === "color" ? COLORS[colors[1] ?? colors[0] ?? "Branco"] ?? icingColor : icingColor;
  const bump = texture("cream"), crumb = texture("crumb");
  const cream = new THREE.MeshPhysicalMaterial({ color: icingColor, roughness: 0.48, bumpMap: bump, bumpScale: 0.009, sheen: 0.25, sheenColor: new THREE.Color("#fff4e5"), sheenRoughness: 0.8 });
  const accent = cream.clone(); accent.color.set(accentColor);
  const sponge = new THREE.MeshStandardMaterial({ color: massa === "Chocolate" ? "#472219" : "#dcb578", roughness: 0.94, bumpMap: crumb, bumpScale: 0.045 });
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, y = 0) => {
    const mesh = new THREE.Mesh(geometry, material); mesh.position.y = y;
    mesh.castShadow = true; mesh.receiveShadow = true; root.add(mesh); return mesh;
  };
  const start = cut ? 0.68 : 0, arc = cut ? Math.PI * 2 - 1.12 : Math.PI * 2;
  // Rounded profile with subtle horizontal spatula marks, not a hard cylinder.
  const profile: THREE.Vector2[] = [new THREE.Vector2(0, base), new THREE.Vector2(radius - 0.02, base)];
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    const rounding = 0.032 * (Math.pow(Math.abs(t - 0.5) * 2, 12));
    const ridges = Math.sin(t * Math.PI * 32) * 0.0012;
    profile.push(new THREE.Vector2(radius + ridges - rounding, base + t * height));
  }
  profile.push(new THREE.Vector2(radius - 0.05, top + 0.018), new THREE.Vector2(0, top + 0.018));
  if (rectangular) add(rectangularCake(1.8, 2.7, height, cut), cream, base + height / 2);
  else add(new THREE.LatheGeometry(profile, 160, start, arc), cream);
  if (cut) {
    const layerHeights = [0.28, 0.10, 0.22, 0.10, 0.26].map((h) => h * height / 0.96);
    let y = base;
    layerHeights.forEach((h, index) => {
      const mat = index % 2 === 0 ? sponge : new THREE.MeshStandardMaterial({ color: FILLINGS[fillings[index === 1 ? 0 : 1] ?? fillings[0] ?? ""] ?? "#ead4b2", roughness: 0.6, bumpMap: bump, bumpScale: 0.01 });
      const geo = rectangular ? rectangularCake(1.778, 2.678, h - 0.01, true) : new THREE.CylinderGeometry(radius - 0.016, radius - 0.016, h, 128, 1, false, start, arc);
      // Cylinder sectors are open at the radial ends: close each cut face.
      add(geo, mat, y + h / 2);
      for (const angle of rectangular ? [] : [start, start + arc]) {
        const face = add(new THREE.PlaneGeometry(radius - 0.016, h), mat, y + h / 2);
        face.position.x = Math.sin(angle) * (radius - 0.016) / 2;
        face.position.z = Math.cos(angle) * (radius - 0.016) / 2;
        face.rotation.y = angle + Math.PI / 2;
        (mat as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
      }
      y += h;
    });
  }
  // Real piped border; repeated geometry is shared by all rosettes.
  const rosette = rosetteGeometry();
  const count = Math.round(radius * 22);
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2;
    const edge = i / count * 4;
    const px = edge < 1 ? -0.8 + edge * 1.6 : edge < 2 ? 0.8 : edge < 3 ? 0.8 - (edge - 2) * 1.6 : -0.8;
    const pz = edge < 1 ? -1.25 : edge < 2 ? -1.25 + (edge - 1) * 2.5 : edge < 3 ? 1.25 : 1.25 - (edge - 3) * 2.5;
    if (cut && (rectangular ? px > 0.15 && pz < -0.1 : angle > start + arc || angle < start)) continue;
    const mesh = add(rosette, accent, top + 0.02);
    mesh.position.x = Math.sin(angle) * (radius - 0.115);
    mesh.position.z = Math.cos(angle) * (radius - 0.115);
    if (rectangular) { mesh.position.x = px; mesh.position.z = pz; }
    mesh.rotation.y = angle;
    const bottom = add(rosette, accent, base + 0.018);
    bottom.position.x = Math.sin(angle) * radius;
    bottom.position.z = Math.cos(angle) * radius;
    if (rectangular) { bottom.position.x = px * 1.1; bottom.position.z = pz * 1.065; }
    bottom.scale.set(0.72, 0.5, 0.72); bottom.rotation.y = angle;
  }
  // Chocolate ganache / fruit coulis has an uneven, naturally rounded drip edge.
  if (!rectangular && model === "simples" && finish !== "Toda branca") {
    const glaze = new THREE.MeshPhysicalMaterial({ color: icingColor, roughness: 0.26, clearcoat: 0.45, clearcoatRoughness: 0.25, bumpMap: bump, bumpScale: 0.003 });
    add(new THREE.CylinderGeometry(radius - 0.05, radius - 0.05, 0.012, 128, 1, false, start, arc), glaze, top + 0.026);
    const points: number[] = [], indexes: number[] = [];
    for (let i = 0; i <= 160; i++) {
      const a = start + i / 160 * arc;
      const drip = 0.05 + 0.13 * Math.pow(Math.max(0, Math.sin(a * 13 + 0.8)), 8);
      for (const y of [top + 0.021, top - drip]) points.push(Math.sin(a) * (radius + 0.006), y, Math.cos(a) * (radius + 0.006));
      if (i < 160) { const k = i * 2; indexes.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(points, 3)); g.setIndex(indexes); g.computeVertexNormals(); glaze.side = THREE.DoubleSide;
    add(g, glaze);
  }
  if (phrase.trim()) {
    const canvas = document.createElement("canvas"); canvas.width = 1024; canvas.height = 512;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = finish === "Chocolate" && model === "simples" || colors[0] === "Preto" ? "#fff2dc" : "#593325";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    let font = 104; ctx.font = `italic ${font}px Georgia`;
    while (ctx.measureText(phrase).width > 900 && font > 32) { font -= 2; ctx.font = `italic ${font}px Georgia`; }
    ctx.shadowColor = "#b9977066"; ctx.shadowBlur = 2; ctx.shadowOffsetY = 3;
    ctx.fillText(phrase, 512, 256);
    const map = new THREE.CanvasTexture(canvas); map.colorSpace = THREE.SRGBColorSpace;
    const writing = add(new THREE.PlaneGeometry(radius * 1.35, radius * 0.675), new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -1 }), top + 0.039);
    writing.rotation.x = -Math.PI / 2; writing.rotation.z = rectangular ? 0 : -0.5;
    if (rectangular) writing.position.y = top + 0.016;
  }
  const board = new THREE.MeshPhysicalMaterial({ color: "#d0a765", metalness: 0.65, roughness: 0.32 });
  add(rectangular ? rectangularCake(2.1, 3, 0.05, false) : new THREE.CylinderGeometry(radius + 0.18, radius + 0.18, 0.05, 128), board, 0.06);
  // Dispose even the unused sponge texture on a fully covered cake.
  root.userData["unused"] = cut ? [] : [sponge, crumb];
  return root;
}

type Viewer = { scene: THREE.Scene; renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera; controls: OrbitControls; draw: () => void };
export function CakePreview3D(props: CakePreview3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const viewer = useRef<Viewer | null>(null);
  const [cut, setCut] = useState(false);
  const [error, setError] = useState(false);
  const fillingKey = props.fillings.join("|"), colorKey = props.colors.join("|");
  useEffect(() => {
    const host = hostRef.current; if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" }); }
    catch { setError(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label", "Prévia 3D da torta personalizável");
    renderer.domElement.setAttribute("role", "img");
    renderer.domElement.style.touchAction = "none";
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04);
    scene.environment = environment.texture; scene.environmentIntensity = 0.65;
    room.dispose(); pmrem.dispose();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 30);
    camera.position.set(3.1, 2.8, 4.3);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.58, 0); controls.enablePan = false;
    controls.minDistance = 3.5; controls.maxDistance = 8;
    controls.minPolarAngle = 0.08; controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.update();
    const key = new THREE.DirectionalLight("#fff3df", 3);
    key.position.set(-3, 6, 4); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.normalBias = 0.018; key.shadow.bias = -0.0002;
    key.shadow.camera.left = key.shadow.camera.bottom = -3;
    key.shadow.camera.right = key.shadow.camera.top = 3; key.shadow.camera.far = 15;
    scene.add(key);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: "#efe6da", roughness: 0.95 }));
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const draw = () => { renderer.render(scene, camera); };
    viewer.current = { scene, renderer, camera, controls, draw };
    controls.addEventListener("change", draw);
    const resize = () => {
      const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
      renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); draw();
    };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    return () => {
      observer.disconnect(); controls.dispose(); dispose(scene); environment.dispose(); renderer.dispose();
      host.replaceChildren(); viewer.current = null;
    };
  }, []);

  useEffect(() => {
    const v = viewer.current; const host = hostRef.current; if (!v || !host) return;
    const cake = makeCake({ ...props, fillings: fillingKey ? fillingKey.split("|") : [], colors: colorKey ? colorKey.split("|") : [] }, cut);
    v.scene.add(cake); v.draw();
    host.setAttribute("data-scene-ready", "true");
    host.setAttribute("data-cake-configuration", JSON.stringify({ size: props.sizeIndex, massa: props.massa, fillings: fillingKey, finish: props.finish, model: props.model, colors: colorKey, phrase: props.phrase, cut }));
    return () => {
      v.scene.remove(cake); dispose(cake);
      (cake.userData["unused"] as (THREE.Material | THREE.Texture)[]).forEach((item) => item.dispose());
    };
  }, [props.sizeIndex, props.massa, fillingKey, props.finish, props.model, colorKey, props.phrase, cut]);

  const view = (top: boolean) => {
    const v = viewer.current; if (!v) return;
    v.camera.position.set(top ? 0 : 3.1, top ? 5.8 : 2.8, top ? 0.01 : 4.3);
    v.controls.target.set(0, 0.58, 0); v.controls.update(); v.draw();
  };
  const zoom = (factor: number) => {
    const v = viewer.current; if (!v) return;
    const offset = v.camera.position.clone().sub(v.controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, 3.5, 8));
    v.camera.position.copy(v.controls.target).add(offset); v.controls.update(); v.draw();
  };
  return (
    <section aria-label="Modelo 3D personalizado" className="overflow-hidden rounded-3xl border border-border bg-card shadow-soft">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Feita do seu jeito</p><p className="font-display text-lg font-semibold">Sua torta em 3D</p></div>
        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground"><Move className="h-3.5 w-3.5" /> Arraste para girar</span>
      </div>
      <div className="relative bg-secondary">
        <div ref={hostRef} data-testid="cake-viewer" className="h-[330px] w-full cursor-grab active:cursor-grabbing sm:h-[420px]" />
        {error && <p role="alert" className="absolute inset-0 grid place-items-center p-6 text-center text-sm">Seu navegador não conseguiu abrir a prévia 3D. Você pode continuar personalizando a torta abaixo.</p>}
        <div className="absolute bottom-3 right-3 flex gap-1 rounded-full border border-border bg-card/90 p-1">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="Aproximar torta" onClick={() => zoom(0.85)}><Plus className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label="Afastar torta" onClick={() => zoom(1.15)}><Minus className="h-4 w-4" /></Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 px-3 py-3">
        <Button variant="outline" size="sm" className="rounded-full text-xs" onClick={() => view(false)}><RotateCcw className="mr-1 h-3.5 w-3.5" /> Vista inicial</Button>
        <Button variant="outline" size="sm" className="rounded-full text-xs" onClick={() => view(true)}>Ver de cima</Button>
        <Button variant={cut ? "default" : "outline"} size="sm" className="rounded-full text-xs" aria-pressed={cut} onClick={() => setCut(!cut)}><Layers className="mr-1 h-3.5 w-3.5" />{cut ? "Fechar corte" : "Ver recheios"}</Button>
      </div>
      <p className="px-4 pb-4 text-center text-[11px] leading-relaxed text-muted-foreground">{cut ? "Corte ilustrativo para visualizar a massa e os recheios escolhidos." : "Escolha tamanho, cobertura, cores e frase abaixo. A prévia acompanha suas escolhas."}<br />A decoração final é artesanal e pode variar.</p>
    </section>
  );
}
