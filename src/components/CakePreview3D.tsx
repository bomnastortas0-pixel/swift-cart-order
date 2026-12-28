import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RotateCw } from "lucide-react";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

let realisticCakePromise: Promise<THREE.Group> | null = null;

function loadRealisticCake() {
  if (!realisticCakePromise) {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    realisticCakePromise = loader
      .loadAsync("/models/torta-personalizavel-referencia.glb")
      .then((gltf) => gltf.scene);
  }
  return realisticCakePromise;
}

const FILLING_COLORS: Record<string, string> = {
  Abacaxi: "#f2ca75",
  Ameixa: "#80516c",
  Amendoim: "#bd8650",
  "Beijinho de coco": "#f4e6ce",
  Bombom: "#6b3929",
  Brigadeiro: "#563126",
  Chocolate: "#4b2b25",
  "Musse de chocolate": "#754738",
  Crocante: "#bb7d3d",
  "Doce de leite": "#c28a50",
  "Doce de leite com coco": "#d5a56c",
  "Leite condensado": "#f4e8d4",
  Limão: "#e7d878",
  Maracujá: "#efc35b",
  Morango: "#d86272",
};

const FINISH_COLORS: Record<string, string> = {
  Morango: "#de7180",
  Maracujá: "#f0cd6c",
  Chocolate: "#694337",
  "Toda branca": "#fff3df",
};

const PALETTE: Record<string, string> = {
  Rosa: "#df7890",
  Vermelho: "#c83e39",
  Azul: "#6796d0",
  Verde: "#72a66c",
  Amarelo: "#f0c845",
  Lilás: "#a88bc1",
  Laranja: "#e28a42",
  Preto: "#38302f",
  Branco: "#fff5e5",
  Chocolate: "#654034",
};

type CakePreview3DProps = {
  sizeIndex: number;
  massa: "Branca" | "Chocolate";
  fillings: string[];
  finish: string;
  model: "simples" | "color";
  colors: string[];
  phrase: string;
};

function makeNoiseTexture(base: string, fleck: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.fillStyle = base;
  context.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i += 1) {
    const size = Math.random() * 1.8 + 0.3;
    context.globalAlpha = Math.random() * 0.18;
    context.fillStyle = fleck;
    context.beginPath();
    context.ellipse(Math.random() * 256, Math.random() * 256, size, size * 0.7, 0, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makePhraseTexture(text: string) {
  if (!text.trim()) return null;
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 192;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#513529";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = "700 62px Georgia, serif";
  let fontSize = 62;
  while (context.measureText(text).width > 700 && fontSize > 24) {
    fontSize -= 2;
    context.font = `700 ${fontSize}px Georgia, serif`;
  }
  context.fillText(text, canvas.width / 2, canvas.height / 2, 700);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function CakePreview3D({
  sizeIndex,
  massa,
  fillings,
  finish,
  model,
  colors,
  phrase,
}: CakePreview3DProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const fillingKey = fillings.join("|");
  const colorKey = colors.join("|");

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const selectedFillings = fillingKey ? fillingKey.split("|") : [];
    const selectedColors = colorKey ? colorKey.split("|") : [];

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(3.1, 3.05, 4.0);
    camera.lookAt(0, 0.68, 0);

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-label", "Prévia 3D da torta personalizável");
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xfff5e8, 0x765442, 2.15));
    const keyLight = new THREE.DirectionalLight(0xfff1da, 3.2);
    keyLight.position.set(-3, 6, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -4;
    keyLight.shadow.camera.right = 4;
    keyLight.shadow.camera.top = 4;
    keyLight.shadow.camera.bottom = -4;
    scene.add(keyLight);
    const fillLight = new THREE.PointLight(0xffd58a, 38, 12);
    fillLight.position.set(3.5, 2.5, -2.5);
    scene.add(fillLight);

    const group = new THREE.Group();
    scene.add(group);

    const radii = [0.78, 0.94, 1.08, 0.98];
    const heights = [0.68, 0.76, 0.86, 0.62];
    const radius = radii[sizeIndex] ?? radii[1]!;
    const height = heights[sizeIndex] ?? heights[1]!;
    const cakeBase = massa === "Chocolate" ? "#70462f" : "#e8bd78";
    const cakeFleck = massa === "Chocolate" ? "#3f251e" : "#aa7340";
    const spongeTexture = makeNoiseTexture(cakeBase, cakeFleck);
    const spongeMaterial = new THREE.MeshStandardMaterial({
      color: cakeBase,
      ...(spongeTexture ? { map: spongeTexture, bumpMap: spongeTexture } : {}),
      roughness: 0.78,
      bumpScale: 0.018,
    });
    const alternateFilling = selectedFillings[1] ?? selectedFillings[0] ?? "Doce de leite";
    const firstFillingColor = FILLING_COLORS[selectedFillings[0] ?? ""] ?? "#dba46a";
    const secondFillingColor = FILLING_COLORS[alternateFilling] ?? "#dba46a";
    const icingColor =
      model === "simples"
        ? (FINISH_COLORS[finish] ?? "#fff3df")
        : (PALETTE[selectedColors[0] ?? ""] ?? "#fff3df");
    const accentColor =
      model === "color"
        ? (PALETTE[selectedColors[1] ?? selectedColors[0] ?? ""] ?? icingColor)
        : icingColor;
    const icingTexture = makeNoiseTexture(icingColor, "#ffffff");
    const icingMaterial = new THREE.MeshStandardMaterial({
      color: icingColor,
      ...(icingTexture ? { map: icingTexture, bumpMap: icingTexture } : {}),
      roughness: 0.42,
      metalness: 0,
      bumpScale: 0.004,
    });

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, 96, 1),
      spongeMaterial,
    );
    body.position.y = height / 2 + 0.1;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const shell = new THREE.Mesh(
      new THREE.CylinderGeometry(
        radius + 0.045,
        radius + 0.045,
        height * 0.91,
        96,
        1,
        true,
        0.7,
        4.88,
      ),
      icingMaterial,
    );
    shell.position.y = height / 2 + 0.1;
    shell.castShadow = true;
    shell.receiveShadow = true;
    group.add(shell);

    const stripeHeight = Math.max(0.055, height * 0.085);
    const bandMaterials = [firstFillingColor, secondFillingColor].map(
      (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.48 }),
    );
    for (let layer = 0; layer < 2; layer += 1) {
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(radius + 0.05, radius + 0.05, stripeHeight, 96),
        bandMaterials[layer]!,
      );
      band.position.y = 0.1 + height * (layer === 0 ? 0.37 : 0.67);
      band.castShadow = true;
      band.receiveShadow = true;
      group.add(band);
    }

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(radius + 0.06, radius + 0.06, 0.075, 96),
      icingMaterial,
    );
    cap.position.y = height + 0.14;
    cap.castShadow = true;
    group.add(cap);

    const topRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.025, 0.052, 12, 96),
      new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.38 }),
    );
    topRing.rotation.x = Math.PI / 2;
    topRing.position.y = height + 0.17;
    topRing.castShadow = true;
    group.add(topRing);

    const pipingMaterial = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.4 });
    const rosetteGeometry = new THREE.SphereGeometry(0.105, 20, 16);
    for (let i = 0; i < 10; i += 1) {
      const angle = (i / 10) * Math.PI * 2;
      const rosette = new THREE.Mesh(rosetteGeometry, pipingMaterial);
      rosette.position.set(
        Math.cos(angle) * radius * 0.78,
        height + 0.19,
        Math.sin(angle) * radius * 0.78,
      );
      rosette.scale.set(1, 0.55, 1);
      rosette.castShadow = true;
      group.add(rosette);
    }

    const cherryMaterial = new THREE.MeshStandardMaterial({
      color: "#bd2537",
      roughness: 0.24,
      metalness: 0.02,
    });
    const stemMaterial = new THREE.MeshStandardMaterial({ color: "#527243", roughness: 0.65 });
    const cherryCount = sizeIndex > 1 ? 3 : 1;
    for (let i = 0; i < cherryCount; i += 1) {
      const angle = (i / cherryCount) * Math.PI * 2 + 0.45;
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 20), cherryMaterial);
      cherry.position.set(
        Math.cos(angle) * radius * 0.3,
        height + 0.25,
        Math.sin(angle) * radius * 0.3,
      );
      cherry.scale.set(1, 0.9, 1);
      cherry.castShadow = true;
      group.add(cherry);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.15, 8), stemMaterial);
      stem.position.set(cherry.position.x + 0.025, height + 0.37, cherry.position.z);
      stem.rotation.z = -0.22;
      group.add(stem);
    }

    if (model === "color" && selectedColors.length > 1) {
      const accentStripe = new THREE.Mesh(
        new THREE.TorusGeometry(radius + 0.049, 0.024, 8, 96),
        new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45 }),
      );
      accentStripe.rotation.x = Math.PI / 2;
      accentStripe.position.y = height * 0.78 + 0.1;
      group.add(accentStripe);
    }

    const phraseTexture = makePhraseTexture(phrase);
    if (phraseTexture) {
      const label = new THREE.Mesh(
        new THREE.PlaneGeometry(radius * 1.18, 0.27),
        new THREE.MeshBasicMaterial({ map: phraseTexture, transparent: true, depthWrite: false }),
      );
      label.rotation.x = -Math.PI / 2;
      label.position.set(0, height + 0.185, -radius * 0.16);
      group.add(label);
    }

    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 1.38, 64),
      new THREE.MeshBasicMaterial({
        color: "#d8b16d",
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
      }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0.025;
    group.add(ground);

    const proceduralParts = [...group.children];
    let disposed = false;
    let loadedCake: THREE.Group | null = null;

    const fitCakeCamera = () => {
      if (!loadedCake) return;
      const bounds = new THREE.Box3().setFromObject(loadedCake);
      const dimensions = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      const viewDirection = new THREE.Vector3(0.46, 0.42, 0.78).normalize();
      const elevation = Math.asin(Math.abs(viewDirection.y));
      const diameter = Math.max(dimensions.x, dimensions.z);
      const projectedHeight = dimensions.y * Math.cos(elevation) + diameter * Math.sin(elevation);
      const projectedWidth = diameter + dimensions.y * 0.2;
      const aspect = host.clientWidth / Math.max(host.clientHeight, 1);
      const verticalTangent = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2);
      const horizontalTangent = verticalTangent * Math.max(0.5, aspect);
      const distance =
        Math.max(
          projectedHeight / (2 * verticalTangent),
          projectedWidth / (2 * horizontalTangent),
        ) * 1.16;
      camera.position.copy(center).addScaledVector(viewDirection, distance);
      camera.lookAt(center);
    };

    void loadRealisticCake()
      .then((source) => {
        if (disposed) return;
        loadedCake = source.clone(true);
        const originalBounds = new THREE.Box3().setFromObject(loadedCake);
        const originalSize = originalBounds.getSize(new THREE.Vector3());
        const modelScale = (radius * 2.15) / Math.max(originalSize.x, originalSize.z);
        loadedCake.scale.setScalar(modelScale);
        const scaledBounds = new THREE.Box3().setFromObject(loadedCake);
        const scaledCenter = scaledBounds.getCenter(new THREE.Vector3());
        loadedCake.position.set(-scaledCenter.x, 0.04 - scaledBounds.min.y, -scaledCenter.z);

        const icingTint = new THREE.Color(
          model === "simples"
            ? (FINISH_COLORS[finish] ?? "#fff3df")
            : (PALETTE[selectedColors[0] ?? ""] ?? "#fff3df"),
        );
        const fillingTint1 = new THREE.Color(firstFillingColor);
        const fillingTint2 = new THREE.Color(secondFillingColor);
        const spongeTint = new THREE.Color(massa === "Chocolate" ? "#70462f" : "#e8bd78");
        const shaderKey = [model, finish, colorKey, fillingKey, massa].join("|");

        loadedCake.traverse((object) => {
          if (!(object instanceof THREE.Mesh)) return;
          object.castShadow = true;
          object.receiveShadow = true;
          object.userData["sharedCakeGeometry"] = true;
          const customizeMaterial = (sourceMaterial: THREE.Material) => {
            if (!(sourceMaterial instanceof THREE.MeshStandardMaterial)) return sourceMaterial;
            const material = sourceMaterial.clone();
            material.onBeforeCompile = (shader) => {
              shader.uniforms["previewIcingTint"] = { value: icingTint };
              shader.uniforms["previewFillingTint1"] = { value: fillingTint1 };
              shader.uniforms["previewFillingTint2"] = { value: fillingTint2 };
              shader.uniforms["previewSpongeTint"] = { value: spongeTint };
              shader.vertexShader = shader.vertexShader
                .replace(
                  "#include <common>",
                  "#include <common>\nvarying vec3 vPreviewCakeNormal;\nvarying float vPreviewCakeY;",
                )
                .replace(
                  "#include <begin_vertex>",
                  "#include <begin_vertex>\nvPreviewCakeNormal = normal;\nvPreviewCakeY = position.y;",
                );
              shader.fragmentShader = shader.fragmentShader
                .replace(
                  "#include <common>",
                  "#include <common>\nuniform vec3 previewIcingTint;\nuniform vec3 previewFillingTint1;\nuniform vec3 previewFillingTint2;\nuniform vec3 previewSpongeTint;\nvarying vec3 vPreviewCakeNormal;\nvarying float vPreviewCakeY;",
                )
                .replace(
                  "#include <color_fragment>",
                  `#include <color_fragment>
                  float cakeMaximum = max(max(diffuseColor.r, diffuseColor.g), diffuseColor.b);
                  float cakeMinimum = min(min(diffuseColor.r, diffuseColor.g), diffuseColor.b);
                  float cakeNeutral = 1.0 - smoothstep(0.10, 0.30, cakeMaximum - cakeMinimum);
                  float cakeBright = smoothstep(0.46, 0.78, cakeMaximum);
                  float cakeSide = 1.0 - smoothstep(0.24, 0.58, abs(vPreviewCakeNormal.y));
                  float cakeAbovePlate = smoothstep(-0.18, -0.11, vPreviewCakeY);
                  float icingTop = smoothstep(0.82, 0.96, vPreviewCakeNormal.y) * smoothstep(0.10, 0.18, vPreviewCakeY);
                  float icingMask = cakeNeutral * cakeBright * cakeAbovePlate * clamp(cakeSide + icingTop, 0.0, 1.0);
                  diffuseColor.rgb = mix(diffuseColor.rgb, previewIcingTint, icingMask * 0.62);
                  float lowerFilling = 1.0 - smoothstep(0.018, 0.045, abs(vPreviewCakeY + 0.055));
                  float upperFilling = 1.0 - smoothstep(0.018, 0.045, abs(vPreviewCakeY - 0.055));
                  float fillingMask = cakeNeutral * cakeBright * cakeAbovePlate * cakeSide * max(lowerFilling, upperFilling);
                  vec3 selectedFilling = mix(previewFillingTint1, previewFillingTint2, step(0.0, vPreviewCakeY));
                  diffuseColor.rgb = mix(diffuseColor.rgb, selectedFilling, fillingMask * 0.72);
                  float spongeMask = smoothstep(0.10, 0.28, diffuseColor.r - diffuseColor.b) * smoothstep(0.05, 0.25, diffuseColor.g - diffuseColor.b) * cakeAbovePlate;
                  diffuseColor.rgb = mix(diffuseColor.rgb, previewSpongeTint, spongeMask * 0.48);`,
                );
            };
            material.customProgramCacheKey = () => `cake-preview-${shaderKey}`;
            material.userData["previewClone"] = true;
            return material;
          };
          object.material = Array.isArray(object.material)
            ? object.material.map(customizeMaterial)
            : customizeMaterial(object.material);
        });

        group.add(loadedCake);
        proceduralParts.forEach((part) => {
          part.visible = false;
        });
        fitCakeCamera();
      })
      .catch((error: unknown) => {
        console.error("Não foi possível carregar a torta 3D realista.", error);
      });

    const resize = () => {
      const width = Math.max(1, host.clientWidth);
      const heightPx = Math.max(1, host.clientHeight);
      renderer.setSize(width, heightPx);
      camera.aspect = width / heightPx;
      camera.updateProjectionMatrix();
      fitCakeCamera();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastInteraction = performance.now();
    const pointerDown = (event: PointerEvent) => {
      dragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      lastInteraction = performance.now();
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const pointerMove = (event: PointerEvent) => {
      if (!dragging) return;
      group.rotation.y += (event.clientX - lastX) * 0.012;
      group.rotation.x = THREE.MathUtils.clamp(
        group.rotation.x + (event.clientY - lastY) * 0.008,
        -0.18,
        0.18,
      );
      lastX = event.clientX;
      lastY = event.clientY;
      lastInteraction = performance.now();
    };
    const pointerUp = () => {
      dragging = false;
    };
    renderer.domElement.addEventListener("pointerdown", pointerDown);
    renderer.domElement.addEventListener("pointermove", pointerMove);
    renderer.domElement.addEventListener("pointerup", pointerUp);
    renderer.domElement.addEventListener("pointercancel", pointerUp);

    let frame = 0;
    let previousTime = 0;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const render = (time: number) => {
      frame = window.requestAnimationFrame(render);
      if (previousTime) {
        const delta = Math.min((time - previousTime) / 1000, 0.04);
        if (!dragging && !reducedMotion && time - lastInteraction > 1800) {
          group.rotation.y += delta * 0.16;
        }
      }
      previousTime = time;
      renderer.render(scene, camera);
    };
    render(0);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", pointerDown);
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerup", pointerUp);
      renderer.domElement.removeEventListener("pointercancel", pointerUp);
      renderer.dispose();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          if (object.userData["sharedCakeGeometry"]) {
            const materials = Array.isArray(object.material) ? object.material : [object.material];
            materials.forEach((material) => {
              if (material.userData["previewClone"]) material.dispose();
            });
            return;
          }
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach((material) => {
            if ("map" in material && material.map) material.map.dispose();
            if ("bumpMap" in material && material.bumpMap) material.bumpMap.dispose();
            material.dispose();
          });
        }
      });
      host.replaceChildren();
    };
  }, [sizeIndex, massa, fillingKey, finish, model, colorKey, phrase]);

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-amber-100 bg-[radial-gradient(ellipse_at_50%_45%,#fffdf6_0%,#fff5dc_60%,#f6e4bd_100%)] shadow-[0_16px_40px_-24px_rgba(91,54,30,0.42)]">
      <div className="flex items-center justify-between px-4 pt-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-amber-800/70">
            Sua criação
          </p>
          <p className="text-sm font-semibold text-amber-950">Prévia 3D ao vivo</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-white/70 px-3 py-1.5 text-[11px] font-semibold text-amber-950/70">
          <RotateCw className="h-3.5 w-3.5" /> Arraste para girar
        </span>
      </div>
      <div
        ref={hostRef}
        className="h-[290px] w-full cursor-grab active:cursor-grabbing sm:h-[360px]"
      />
      <p className="pb-3 text-center text-[11px] text-amber-950/55">
        A aparência é uma prévia ilustrativa da personalização.
      </p>
    </div>
  );
}
