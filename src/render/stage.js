import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { asset, MURALS } from "./assetManifest.ts";
import { CrestIgnition, stadiumLED } from "./venueEffects.ts";

// Classic keeps its original geometry, race markings and collision boundaries.
(function (GC, T) {
  "use strict";
  const TAU = Math.PI * 2;
  const { R, gaps, half } = GC.Phys.Arena;
  const edge = R + 0.18;
  const ink = "#192937",
    ivory = "#e9dfc9",
    red = "#df3b25",
    blue = "#244fac";
  const steel = (color, metalness = 0.22, roughness = 0.66) =>
    new T.MeshStandardMaterial({
      color: new T.Color(color),
      metalness,
      roughness,
      envMapIntensity: 0.45,
    });
  const flat = (color, extra) =>
    new T.MeshBasicMaterial({
      color: new T.Color(color),
      ...extra,
    });
  const paint = (w, h, draw) => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  };
  function random(seed) {
    return () =>
      (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function label(ctx, value, x, y, size, align = "center", weight = 900) {
    ctx.font = weight + " " + size + "px Arial, sans-serif";
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
  }
  function bars(ctx, x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-31 + i * 18, 15);
      ctx.lineTo(-16 + i * 18, -15);
      ctx.lineTo(-5 + i * 18, -15);
      ctx.lineTo(-20 + i * 18, 15);
      ctx.fill();
    }
    ctx.restore();
  }
  function deckPrint(arena, mural) {
    const aR = arena.R || R,
      aEdge = aR + 0.18,
      aGaps = arena.gaps || gaps,
      aHalf = arena.half ?? half,
      theme = arena.theme || arena.id || "tokyo",
      pillars = arena.pillars || [];
    return paint(1536, 1536, (ctx, w) => {
      const unit = w / (2 * aEdge),
        mid = w / 2,
        rand = random(theme === "caldera" ? 7411 : theme === "foundry" ? 9127 : 2395);
      const baseBg =
        theme === "caldera" ? "#3a292d" : theme === "foundry" ? "#4e5864" : "#b8b6a7";
      ctx.fillStyle = baseBg;
      ctx.fillRect(0, 0, w, w);
      const light = ctx.createRadialGradient(
        mid * 0.85,
        mid * 0.8,
        0,
        mid,
        mid,
        mid * 1.3,
      );
      if (theme === "caldera") {
        light.addColorStop(0, "#684343");
        light.addColorStop(0.65, "#473035");
        light.addColorStop(1, "#2a1e24");
      } else if (theme === "foundry") {
        light.addColorStop(0, "#758291");
        light.addColorStop(0.7, "#596573");
        light.addColorStop(1, "#39424d");
      } else {
        light.addColorStop(0, "#e5dfcd");
        light.addColorStop(0.7, "#cfcab9");
        light.addColorStop(1, "#a7aa9f");
      }
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, w);
      ctx.translate(mid, mid);
      function circle(r, color, line = 2) {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = line;
        ctx.arc(0, 0, r * unit, 0, TAU);
        ctx.stroke();
      }
      for (let i = 0; i < 8500; i++) {
        const x = (rand() * 2 - 1) * mid,
          y = (rand() * 2 - 1) * mid,
          n = rand();
        ctx.fillStyle =
          n > 0.55 ? "rgba(255,255,248,.10)" : "rgba(18,22,28,.09)";
        ctx.fillRect(x, y, 1 + 6 * n, 1 + rand());
      }
      if (theme === "foundry") {
        ctx.strokeStyle = "rgba(255,255,255,0.09)";
        ctx.lineWidth = 2;
        for (let g = -10; g <= 10; g += 2.5) {
          ctx.beginPath();
          ctx.moveTo(g * unit, -mid);
          ctx.lineTo(g * unit, mid);
          ctx.moveTo(-mid, g * unit);
          ctx.lineTo(mid, g * unit);
          ctx.stroke();
        }
      }
      const seamA =
        theme === "caldera" ? "#ff7730" : theme === "foundry" ? "#e8a832" : "#989a8b";
      const seamB =
        theme === "caldera" ? "#ffd29b" : theme === "foundry" ? "#cad4df" : "#e9e7d6";
      for (const radius of [3.9, 7.25, 9.65]) {
        circle(radius, seamA, theme === "caldera" ? 3 : 2);
        circle(radius + 0.03, seamB, 1.5);
      }
      for (let i = 0; i < 24; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 24);
        ctx.fillStyle = theme === "caldera" ? "#754646" : "#929588";
        ctx.fillRect(7.25 * unit, -1, 3.8 * unit, 2);
        for (const r of [7.48, 9.42, 10.67]) {
          ctx.fillStyle = theme === "caldera" ? "#ffb067" : "#777e76";
          ctx.beginPath();
          ctx.arc(r * unit, 5, 2.8, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
      for (let i = 0; i < 180; i++) {
        ctx.save();
        ctx.rotate((i * TAU) / 180);
        ctx.fillStyle = theme === "tokyo" ? ink : "#e7edf5";
        ctx.fillRect(
          (aR - 0.55) * unit,
          0,
          (i % 5 ? 0.1 : 0.2) * unit,
          i % 5 ? 1.8 : 3.4,
        );
        ctx.restore();
      }
      circle(aR - 0.17, theme === "caldera" ? "#ff7d38" : ink, 8);
      circle(aR - 0.72, theme === "foundry" ? "#f0ba42" : "#818b82", 2.2);
      circle(6.55, theme === "caldera" ? "#c25838" : "#677b78", 5);
      circle(6.62, "#f0ead9", 2);
      circle(2.48, theme === "caldera" ? "#ff8b42" : "#67746e", 2);
      aGaps.forEach((angle) => {
        ctx.save();
        ctx.rotate(angle);
        ctx.beginPath();
        ctx.arc(0, 0, mid, -aHalf, aHalf);
        ctx.arc(0, 0, unit * (aR - 1.8), aHalf, -aHalf, true);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = theme === "caldera" ? "#ff5b26" : "#e8a62d";
        ctx.fillRect(0, -mid, mid, 2 * mid);
        ctx.fillStyle = ink;
        for (let i = -10; i < 11; i++) {
          const y = i * 31;
          ctx.beginPath();
          ctx.moveTo(unit * (aR - 2), y);
          ctx.lineTo(mid + 8, y + 70);
          ctx.lineTo(mid + 8, y + 85);
          ctx.lineTo(unit * (aR - 2), y + 15);
          ctx.fill();
        }
        ctx.restore();
        ctx.save();
        ctx.rotate(angle);
        ctx.fillStyle = red;
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo((aR - 2.4) * unit, i * 35 - 13);
          ctx.lineTo((aR - 2.1) * unit, i * 35);
          ctx.lineTo((aR - 2.4) * unit, i * 35 + 13);
          ctx.lineTo((aR - 2.3) * unit, i * 35);
          ctx.fill();
        }
        ctx.restore();
      });
      ctx.save();
      ctx.globalAlpha = theme === "caldera" ? 0.9 : 0.72;
      const radius = 5.15 * unit;
      ctx.drawImage(mural, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();
      for (const pl of pillars) {
        ctx.save();
        ctx.translate(pl.x * unit, pl.z * unit);
        ctx.strokeStyle = "#ffc038";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, 0, (pl.r + 0.32) * unit, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = "#1c2430";
        ctx.beginPath();
        ctx.arc(0, 0, (pl.r + 0.08) * unit, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      for (const [sign, color] of [
        [-1, blue],
        [1, red],
      ]) {
        ctx.save();
        ctx.translate(sign * 5.6 * unit, 0);
        ctx.scale(sign, 1);
        ctx.fillStyle = color;
        ctx.fillRect(-25, -83, 58, 7);
        ctx.fillRect(-25, 76, 58, 7);
        ctx.fillRect(-27, -83, 7, 165);
        ctx.restore();
      }
      const titleLabel =
        theme === "caldera"
          ? "CALDERA  BOWL"
          : theme === "foundry"
            ? "FOUNDRY  GAUNTLET"
            : "TOKYO  CIRCUIT";
      for (const sign of [-1, 1]) {
        ctx.save();
        ctx.rotate(sign > 0 ? 0 : Math.PI);
        ctx.translate(0, 8.1 * unit);
        ctx.fillStyle = theme === "tokyo" ? ink : "#eef4fa";
        label(ctx, titleLabel, 0, 0, 27);
        ctx.fillStyle = theme === "caldera" ? "#ff7730" : red;
        ctx.fillRect(-147, -9, 21, 4);
        ctx.fillRect(126, -9, 21, 4);
        ctx.restore();
      }
      for (let i = 0; i < 180; i++) {
        const x = (rand() * 2 - 1) * mid * 0.78,
          y = (rand() * 2 - 1) * mid * 0.78,
          r = 10 + rand() * 92,
          start = rand() * TAU;
        ctx.strokeStyle = "rgba(42,40,34," + (0.014 + rand() * 0.04) + ")";
        ctx.lineWidth = 1 + rand() * 5;
        ctx.beginPath();
        ctx.arc(x, y, r, start, start + 0.08 + rand() * 0.68);
        ctx.stroke();
      }
    });
  }
  // All repeated architecture sharing one material is submitted in one draw.
  function boxBatch(scene, material, entries) {
    if (!entries.length) return;
    const mesh = new T.InstancedMesh(
      new T.BoxGeometry(1, 1, 1),
      material,
      entries.length,
    );
    const node = new T.Object3D();
    entries.forEach(([x, y, z, w, h, d, yaw = 0, tilt = 0], i) => {
      node.position.set(x, y, z);
      node.scale.set(w, h, d);
      node.rotation.set(0, yaw, tilt, "YXZ");
      node.updateMatrix();
      mesh.setMatrixAt(i, node.matrix);
    });
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  }
  function cylinder(
    scene,
    r1,
    r2,
    height,
    y,
    material,
    sides = 80,
    open = false,
  ) {
    const mesh = new T.Mesh(
      new T.CylinderGeometry(r1, r2, height, sides, 1, open),
      material,
    );
    mesh.position.y = y;
    scene.add(mesh);
    return mesh;
  }
  function band(scene, radius, y, height, material) {
    material.side = T.DoubleSide;
    return cylinder(scene, radius, radius, height, y, material, 96, true);
  }
  function crowdMap(tier) {
    const map = paint(1024, 256, (ctx, w, h) => {
      const rand = random(791 + tier);
      ctx.clearRect(0, 0, w, h);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 47; i++) {
          if (i % 12 === 0) continue; // radial aisles
          const x = (i + 0.38 + rand() * 0.32) * 22,
            y = 40 + row * 71 + rand() * 11,
            scale = 0.79 + rand() * 0.25;
          const team = (Math.floor(i / 12) + tier) % 2;
          const coat = (
            team
              ? ["#95412e", "#d38450", "#5e6467", "#e4c9a2"]
              : ["#456c90", "#626d7e", "#8b9ca3", "#d8d2bd"]
          )[Math.floor(rand() * 4)];
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(scale, scale);
          ctx.fillStyle = coat;
          ctx.beginPath();
          ctx.moveTo(-11, 32);
          ctx.quadraticCurveTo(-10, 5, -5, 4);
          ctx.lineTo(6, 4);
          ctx.quadraticCurveTo(12, 8, 11, 32);
          ctx.fill();
          ctx.fillStyle = rand() < 0.65 ? "#c59879" : "#8d6d5b";
          ctx.beginPath();
          ctx.ellipse(0, -1, 6, 8, 0, 0, TAU);
          ctx.fill();
          ctx.fillStyle = "#232830";
          ctx.beginPath();
          ctx.arc(-0.5, -3, 6.5, Math.PI * 0.9, TAU);
          ctx.fill();
          if (rand() > 0.83) {
            ctx.strokeStyle = coat;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.moveTo(5, 8);
            ctx.lineTo(14, -8);
            ctx.stroke();
          }
          ctx.restore();
        }
        ctx.fillStyle = "#1b2732";
        ctx.fillRect(0, 72 + row * 71, w, 7);
      }
    });
    map.wrapS = T.RepeatWrapping;
    map.repeat.x = 8;
    return map;
  }
  class Stage {
    constructor(canvas, quality) {
      this.hi = quality !== "low";
      this.reducedMotion = matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      this.time = 0;
      this.excite = 0;
      this.lastDanger = 0;
      this.renderer = new T.WebGLRenderer({
        canvas,
        antialias: !this.hi,
        powerPreference: "high-performance",
      });
      // Software WebGL has no accelerated bloom or MSAA. Disable the
      // expensive full-screen passes before allocating render targets.
      const gl = this.renderer.getContext();
      const debug = gl.getExtension("WEBGL_debug_renderer_info");
      const fallback = debug && /SwiftShader|llvmpipe/i.test(
        gl.getParameter(debug.UNMASKED_RENDERER_WEBGL),
      );
      if (fallback) this.hi = false;
      this.renderer.setPixelRatio(
        Math.min(devicePixelRatio || 1, fallback ? 0.66 : this.hi ? 1.65 : 1.1),
      );
      this.renderer.outputColorSpace = T.SRGBColorSpace;
      this.renderer.toneMapping = this.hi
        ? T.NoToneMapping
        : T.ACESFilmicToneMapping;
      this.renderer.shadowMap.enabled = this.hi;
      this.renderer.shadowMap.type = T.PCFSoftShadowMap;
      this.scene = new T.Scene();
      this.camera = new T.PerspectiveCamera(53, 1, 0.12, 145);
      this.scene.fog = new T.Fog(0x263442, 29, 86);
      this.arenaId = "tokyo";
      this.arenaGroup = new T.Group();
      this.scene.add(this.arenaGroup);
      this.postfx = new GC.PostFX(this.renderer, this.scene, this.camera, {
        enabled: this.hi,
      });
      this.buildLights();
      this.buildFloor();
      this.buildStands();
      this.buildRig();
      if (!this.hi) this.simplifyStructuralMaterials();
      this.setSession("night");
      this.setScreen("Tokyo Circuit", "Gear Masters Cup", blue, red);
    }
    buildLights() {
      this.fill = new T.HemisphereLight(0xe5f0ff, 0xbbb4a0, 0.88);
      this.scene.add(this.fill);
      this.key = new T.DirectionalLight(0xffe4c3, 2.2);
      this.key.position.set(9, 17, 6);
      this.key.castShadow = this.hi;
      this.key.shadow.mapSize.set(1024, 1024);
      this.key.shadow.bias = -0.0005;
      this.key.shadow.normalBias = 0.018;
      Object.assign(this.key.shadow.camera, {
        left: -14,
        right: 14,
        top: 14,
        bottom: -14,
        near: 1,
        far: 48,
      });
      this.scene.add(this.key);
      this.rim = new T.DirectionalLight(0xb8d7ff, 0.94);
      this.rim.position.set(-10, 7, -8);
      this.scene.add(this.rim);
      this.ringSpot = new T.SpotLight(0xffdda9, 1.5, 42, 0.71, 0.86, 0);
      this.ringSpot.position.set(-3, 16, 4);
      this.scene.add(this.ringSpot, this.ringSpot.target);
      const pmrem = new T.PMREMGenerator(this.renderer);
      const envScene = new RoomEnvironment();
      this.scene.environment = pmrem.fromScene(envScene, 0.04).texture;
      this.scene.environmentIntensity = 0.72;
      pmrem.dispose();
      envScene.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose?.();
          if (Array.isArray(o.material)) o.material.forEach((m) => m?.dispose?.());
          else o.material?.dispose?.();
        }
      });
    }
    simplifyStructuralMaterials() {
      // The stadium's sheet metal is matte at camera distance. Keep the deck
      // and collectible models fully lit while sharing cheaper crowd-side shaders.
      const replacements = new Map();
      this.scene.traverse((object) => {
        const original = object.material;
        if (!original?.isMeshStandardMaterial || original === this.deckMat)
          return;
        if (!replacements.has(original)) {
          replacements.set(
            original,
            new T.MeshLambertMaterial({
              color: original.color.clone(),
              side: original.side,
            }),
          );
        }
        object.material = replacements.get(original);
      });
      for (const original of replacements.keys()) original.dispose();
    }
    setSession(session) {
      this.session = session === "day" ? "day" : "night";
      const day = this.session === "day",
        arena = GC.ARENAS?.[this.arenaId] || { theme: "tokyo" },
        theme = arena.theme || "tokyo";
      const sky =
        theme === "caldera"
          ? day
            ? 0x6b4744
            : 0x1c0f14
          : theme === "foundry"
            ? day
              ? 0x5c6b7c
              : 0x101622
            : day
              ? 0x8b9dae
              : 0x0f1928;
      this.scene.background = new T.Color(sky);
      this.scene.fog.color.copy(this.scene.background);
      this.key.color.setHex(
        theme === "caldera" ? 0xffcaa3 : day ? 0xffe5bb : 0xffe9d6,
      );
      this.scene.fog.near = day ? 30 : 16;
      this.scene.fog.far = day ? 90 : 66;
      this.key.intensity = day ? 1.95 : 0.92;
      this.ringSpot.intensity = day ? 0.14 : 2.1;
      if (this.deckMat) {
        const deckTint =
          theme === "caldera" || theme === "foundry"
            ? day
              ? 0xffffff
              : 0xdadce2
            : day
              ? 0xc0bcab
              : 0x9b998c;
        this.deckMat.color.setHex(deckTint);
      }
      for (const row of this.spectatorRows)
        row.material.color.setHex(day ? 0xcbd1d1 : 0x828b95);
      this.fill.intensity = day ? 0.96 : 0.34;
      this.rim.color.setHex(
        theme === "caldera"
          ? 0xff8b4d
          : theme === "foundry"
            ? 0xffb347
            : day
              ? 0xb8d7ff
              : 0x78acff,
      );
      this.rim.intensity = day ? 0.68 : 1.28;
      this.renderer.toneMappingExposure = day ? 1.04 : 1.0;
    }
    setArena(arenaId) {
      GC.Phys.Arena.setArena?.(arenaId);
      const id = GC.Phys.Arena.id || "tokyo";
      if (this.arenaId === id && this.arenaGroup.children.length) return;
      this.arenaId = id;
      this.buildArenaDeck();
      this.setSession(this.session);
      if (this.screenNames) {
        this.boardKey = "";
        this.drawBoard("CHAMPIONSHIP", this.screenNames[0], this.screenNames[1]);
      }
    }
    clearArenaDeck() {
      this.detachMural?.();
      this.crest?.reset();
      const geos = new Set();
      const mats = new Set();
      const texs = new Set();
      while (this.arenaGroup.children.length) {
        const child = this.arenaGroup.children.pop();
        this.arenaGroup.remove(child);
        child.traverse((obj) => {
          if (obj.isInstancedMesh) obj.dispose?.();
          if (obj.geometry) geos.add(obj.geometry);
          if (obj.material) {
            const list = Array.isArray(obj.material)
              ? obj.material
              : [obj.material];
            for (const m of list) {
              if (!m) continue;
              if (m.map && m !== this.deckMat) texs.add(m.map);
              mats.add(m);
            }
          }
        });
      }
      if (this.deckMat?.map) {
        texs.add(this.deckMat.map);
        this.deckMat.map = null;
      }
      for (const g of geos) g.dispose();
      for (const m of mats) if (m !== this.deckMat) m.dispose();
      for (const tx of texs) tx.dispose();
    }
    buildArenaDeck() {
      this.clearArenaDeck();
      const scene = this.arenaGroup;
      const arena = GC.Phys.Arena;
      const aR = arena.R || R,
        aEdge = aR + 0.18,
        aGaps = arena.gaps || gaps,
        aHalf = arena.half ?? half,
        theme = arena.theme || arena.id || "tokyo",
        pillars = arena.pillars || [];
      const mural = asset(MURALS[GC.ARENAS[arena.id].mural]);
      const map = deckPrint(arena, mural);
      const repaint = () => {
        const fresh = deckPrint(arena, mural);
        map.image = fresh.image;
        map.needsUpdate = true;
        fresh.dispose();
      };
      mural.addEventListener("assetready", repaint);
      this.detachMural = () => mural.removeEventListener("assetready", repaint);
      this.deckMat.map = map;
      this.deckMat.needsUpdate = true;
      const surface = new T.Mesh(new T.CircleGeometry(aEdge, 96), this.deckMat);
      surface.rotation.x = -Math.PI / 2;
      surface.receiveShadow = true;
      scene.add(surface);
      const metal = steel(0x35424b, 0.54, 0.45),
        black = steel(0x182632, 0.3, 0.58);
      cylinder(scene, aEdge, aEdge - 0.14, 0.72, -0.37, black);
      band(
        scene,
        aEdge + 0.012,
        -0.14,
        0.13,
        flat(theme === "caldera" ? 0xff6b24 : 0xb9b8a5),
      );
      cylinder(scene, aEdge - 0.18, aEdge - 1.15, 1.8, -1.6, metal);
      const plate = [],
        post = [],
        top = [],
        cap = [];
      for (let i = 0; i < 80; i++) {
        const a = (i * TAU) / 80,
          x = Math.cos(a),
          z = Math.sin(a),
          yaw = Math.PI / 2 - a;
        if (
          aGaps.some(
            (g) =>
              Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) <
              aHalf + 0.025,
          )
        )
          continue;
        const unit = (TAU * aR) / 80;
        plate.push([x * aR, 0.24, z * aR, unit * 0.98, 0.47, 0.18, yaw]);
        top.push([x * aR, 0.5, z * aR, unit, 0.09, 0.24, yaw]);
        if (i % 2 === 0) post.push([x * aR, 0.3, z * aR, 0.11, 0.64, 0.34, yaw]);
      }
      for (const a of aGaps)
        for (const side of [-1, 1]) {
          const n = a + side * (aHalf + 0.03);
          cap.push([
            Math.cos(n) * aR,
            0.37,
            Math.sin(n) * aR,
            0.23,
            0.74,
            0.34,
            Math.PI / 2 - n,
          ]);
        }
      boxBatch(
        scene,
        steel(theme === "caldera" ? 0x4b2a29 : 0x515d65, 0.5, 0.35),
        plate,
      );
      boxBatch(scene, steel(0xabb4ad, 0.6, 0.26), top);
      boxBatch(scene, black, post);
      boxBatch(scene, flat(theme === "caldera" ? 0xff6224 : 0xe79e35), cap);

      if (pillars.length) {
        const bodyMat = steel(0x3a4654, 0.72, 0.32);
        const capMat = steel(0x7c8a99, 0.8, 0.26);
        const glowMat = new T.MeshStandardMaterial({
          color: new T.Color(0xff7d29),
          emissive: new T.Color(0xff5e14),
          emissiveIntensity: 1.9,
          metalness: 0.3,
          roughness: 0.25,
        });
        for (const p of pillars) {
          const g = new T.Group();
          g.position.set(p.x, 0, p.z);
          const col = new T.Mesh(
            new T.CylinderGeometry(p.r * 0.94, p.r * 1.02, 1.5, 16),
            bodyMat,
          );
          col.position.y = 0.75;
          col.castShadow = col.receiveShadow = this.hi;
          const collar = new T.Mesh(
            new T.CylinderGeometry(p.r * 1.06, p.r * 1.08, 0.16, 16),
            capMat,
          );
          collar.position.y = 0.08;
          const topCap = new T.Mesh(
            new T.CylinderGeometry(p.r * 0.82, p.r * 0.98, 0.2, 16),
            capMat,
          );
          topCap.position.y = 1.55;
          const emberBand = new T.Mesh(
            new T.CylinderGeometry(p.r * 0.99, p.r * 0.99, 0.14, 16),
            glowMat,
          );
          emberBand.position.y = 0.85;
          g.add(col, collar, topCap, emberBand);
          scene.add(g);
        }
      }
    }
    buildFloor() {
      const scene = this.scene;
      this.deckMat = steel(0xbab5a5, 0.15, 0.77);
      this.crest = new CrestIgnition(this.deckMat);
      this.buildArenaDeck();
      const black = steel(0x182632, 0.3, 0.58);
      cylinder(scene, 6.2, 7.1, 4.2, -4.5, black);
      const floor = new T.Mesh(
        new T.CircleGeometry(40, 80),
        steel(0x343e44, 0.15, 0.8),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -4.8;
      scene.add(floor);
      this.stations = [];
      const stands = [],
        markings = [];
      for (let side = 0; side < 2; side++) {
        const sign = side ? 1 : -1;
        stands.push(
          [15.9 * sign, -0.35, 0, 5.9, 0.58, 4.9],
          [15.9 * sign, -2.5, 0, 1.4, 4, 2.8],
        );
        markings.push(
          [15.9 * sign, -0.06, -2.36, 5.9, 0.025, 0.12],
          [15.9 * sign, -0.06, 2.36, 5.9, 0.025, 0.12],
        );
        this.stations.push({
          side,
          x: 16 * sign,
          y: -0.07,
          z: 0,
          yaw: Math.atan2(-sign, 0),
        });
      }
      boxBatch(scene, black, stands);
      boxBatch(scene, flat(0xf0ce82), markings);
    }
    buildStands() {
      const scene = this.scene;
      const profile = [new T.Vector2(18, -4.9), new T.Vector2(18, 0.4)];
      this.spectatorRows = [];
      for (let i = 0; i < 6; i++) {
        const radius = 21.8 + i * 2.12,
          top = 0.85 + i * 1.45;
        profile.push(
          new T.Vector2(radius, top - 0.25),
          new T.Vector2(radius, top + 0.95),
        );
        const mat = flat(0xc5c8c6, {
          map: crowdMap(i % 3),
          alphaTest: 0.36,
          side: T.DoubleSide,
        });
        const row = band(scene, radius - 0.04, top + 0.45, 1.58, mat);
        row.rotation.y = i * 0.023;
        this.spectatorRows.push(row);
      }
      profile.push(new T.Vector2(37, 13), new T.Vector2(37, 17));
      const tribune = new T.Mesh(
        new T.LatheGeometry(profile, 96),
        steel(0x26313d, 0.18, 0.88),
      );
      tribune.material.side = T.DoubleSide;
      scene.add(tribune);
      // Negative repeats orient the 8:1 artwork for the inside of a cylinder.
      this.fascias = [];
      for (const [radius, y, height] of [[17.97, 0.16, 1.06], [36.7, 13.1, 1.4]]) {
        const led = stadiumLED(-Math.round((TAU * radius) / (8 * height)));
        this.fascias.push(led);
        band(scene, radius, y, height, led.material);
      }
      // The roof has a clear central opening for the overhead camera.
      const roof = new T.Mesh(
        new T.RingGeometry(25, 40, 96),
        steel(0x26313b, 0.45, 0.66),
      );
      roof.rotation.x = Math.PI / 2;
      roof.position.y = 16.12;
      scene.add(roof);
      band(scene, 25.1, 16.01, 0.46, steel(0x394653, 0.36, 0.6));
      const pennantMap = paint(256, 512, (ctx, w, h) => {
        ctx.fillStyle = "#b93527";
        ctx.fillRect(0, 0, w / 2, h);
        ctx.fillStyle = "#294a77";
        ctx.fillRect(w / 2, 0, w / 2, h);
        ctx.fillStyle = ivory;
        ctx.fillRect(0, 20, w, 5);
        ctx.fillRect(0, 485, w, 5);
        for (const x of [64, 192]) {
          bars(ctx, x, 93, 1.65, ivory);
          ctx.save();
          ctx.translate(x, 301);
          ctx.rotate(Math.PI * 0.5);
          ctx.fillStyle = ivory;
          label(ctx, "GMC   TOKYO", 0, 0, 36);
          ctx.restore();
        }
      });
      const flags = new T.InstancedMesh(
        new T.PlaneGeometry(3.8, 5.5),
        flat(0xffffff, { map: pennantMap, side: T.DoubleSide }),
        12,
      );
      const mount = new T.Object3D();
      for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * TAU) / 12;
        mount.position.set(32.4 * Math.cos(a), 11.55, 32.4 * Math.sin(a));
        mount.rotation.y = -Math.PI / 2 - a;
        mount.updateMatrix();
        flags.setMatrixAt(i, mount.matrix);
      }
      scene.add(flags);
      const ribs = [],
        lights = [],
        trim = [];
      for (let i = 0; i < 32; i++) {
        const a = (i * TAU) / 32,
          x = Math.cos(a),
          z = Math.sin(a),
          yaw = Math.PI / 2 - a;
        ribs.push([x * 36, 12.5, z * 36, 0.24, 10, 0.38, yaw]);
        if (i % 2 === 0) {
          ribs.push([x * 32.3, 15.4, z * 32.3, 0.42, 0.46, 8.2, yaw]);
          lights.push([x * 29.4, 15.27, z * 29.4, 2.9, 0.12, 1.3, yaw]);
          trim.push([x * 29.4, 15.56, z * 29.4, 3.1, 0.43, 1.46, yaw]);
          for (let j = 0; j < 3; j++)
            ribs.push([
              x * 29.4 - Math.sin(a) * (j - 1) * 1.03,
              15.17,
              z * 29.4 + Math.cos(a) * (j - 1) * 1.03,
              0.08,
              0.13,
              1.4,
              yaw,
            ]);
        }
      }
      boxBatch(scene, steel(0x253541, 0.5, 0.6), ribs);
      boxBatch(scene, steel(0x52616a, 0.5, 0.5), trim);
      boxBatch(
        scene,
        new T.MeshBasicMaterial({
          color: new T.Color(0xffedc7).multiplyScalar(1.52),
          toneMapped: false,
        }),
        lights,
      );
      const count = this.hi ? 84 : 40,
        poses = new Float32Array(count * 3),
        seeds = new Float32Array(count);
      const rand = random(88);
      for (let i = 0; i < count; i++) {
        const a = rand() * TAU,
          row = Math.floor(rand() * 6);
        const r = 21.6 + 2.12 * row;
        poses.set([Math.cos(a) * r, 1.45 + row * 1.45, Math.sin(a) * r], i * 3);
        seeds[i] = rand();
      }
      const flashes = new T.BufferGeometry();
      flashes.setAttribute("position", new T.BufferAttribute(poses, 3));
      flashes.setAttribute("seed", new T.BufferAttribute(seeds, 1));
      this.pressUniforms = {
        clock: { value: 0 },
        energy: { value: 0 },
        pixelScale: { value: 1 },
      };
      const bulbs = new T.ShaderMaterial({
        uniforms: this.pressUniforms,
        vertexShader: `attribute float seed; uniform float clock, energy, pixelScale;
          varying float light; void main() {
            vec4 p=modelViewMatrix*vec4(position,1.);
            gl_Position=projectionMatrix*p;
            float beat=fract(clock*(.24+seed*.48)+seed*53.);
            light=clamp(1.-beat*22.,0.,1.)*smoothstep(.15,.85,energy+seed*.24);
            gl_PointSize=pixelScale*(2.+light*8.);
          }`,
        fragmentShader: `varying float light; void main() {
          vec2 xy=abs(gl_PointCoord-.5)*2.;
          float ray=pow(1.-min(xy.x,xy.y),12.)*max(0.,1.-length(xy));
          gl_FragColor=vec4(1.,.94,.83,light*ray);
        }`,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      });
      this.pressFlashes = new T.Points(flashes, bulbs);
      this.pressFlashes.visible = false;
      scene.add(this.pressFlashes);
    }
    buildRig() {
      const scene = this.scene;
      const boardmap = paint(1024, 224, () => {});
      boardmap.generateMipmaps = false;
      boardmap.minFilter = T.LinearFilter;
      this.screenTex = boardmap;
      this.screenCanvas = boardmap.image;
      const display = new T.MeshBasicMaterial({
        map: boardmap,
        toneMapped: false,
      });
      const supports = [],
        frames = [];
      for (const a of [
        0.15,
        Math.PI + 0.15,
        Math.PI / 2 + 0.32,
        Math.PI * 1.5 + 0.32,
      ]) {
        const r = 24.4,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          yaw = -Math.PI / 2 - a;
        const board = new T.Mesh(new T.PlaneGeometry(11.5, 2.52), display);
        board.position.set(x, 6.3, z);
        board.rotation.y = yaw;
        scene.add(board);
        frames.push([x * 1.005, 6.3, z * 1.005, 11.79, 2.78, 0.2, yaw]);
        for (const sign of [-1, 1])
          supports.push([
            x - sign * Math.sin(a) * 4,
            4.1,
            z + sign * Math.cos(a) * 4,
            0.28,
            2.2,
            0.4,
            yaw,
          ]);
      }
      boxBatch(scene, steel(0x141d28, 0.45, 0.46), frames);
      boxBatch(scene, steel(0x53606b), supports);
    }
    setScreen(left, right, c1, c2) {
      if (!this.screenCanvas) return;
      if (left === "Gear Clash") {
        left = "Tokyo Circuit";
        right = "Gear Masters Cup";
      }
      this.screenNames = [left, right, c1 || blue, c2 || red];
      this.boardKey = "";
      this.drawBoard("CHAMPIONSHIP", left, right);
    }
    drawBoard(stamp, left, right) {
      const [, , a, b] = this.screenNames;
      const ctx = this.screenCanvas.getContext("2d");
      ctx.fillStyle = "#172430";
      ctx.fillRect(0, 0, 1024, 224);
      ctx.fillStyle = a;
      ctx.fillRect(0, 0, 512, 11);
      ctx.fillStyle = b;
      ctx.fillRect(512, 0, 512, 11);
      bars(ctx, 54, 64, 0.95, "#ffc052");
      ctx.fillStyle = "#f3e4c9";
      label(ctx, stamp, 104, 63, 32, "left", 700);
      ctx.fillStyle = "#b7c3c8";
      const arenaShort = (GC.ARENAS?.[this.arenaId]?.short || "TOKYO").toUpperCase();
      label(ctx, "GMC   /   " + arenaShort, 980, 63, 27, "right");
      ctx.fillStyle = "#e4ddce";
      label(ctx, String(left).toUpperCase(), 42, 150, 49, "left");
      label(ctx, String(right).toUpperCase(), 980, 150, 49, "right");
      this.screenTex.needsUpdate = true;
    }
    scoreboard(match) {
      if (!match || !match.f) return;
      if (match.bindTime >= 0.12) this.ignite();
      const t = Math.ceil(match.timeLeft),
        r = match.roundResult;
      const powering = match.f.find((f) => f.sp),
        featured = powering?.def.finisher.name;
      const key = [t, match.round, ...match.wins, r?.reason, featured].join(
        "/",
      );
      if (key !== this.boardKey) {
        this.boardKey = key;
        let stamp =
          "ROUND " +
          String(match.round).padStart(2, "0") +
          "     " +
          t +
          " SEC";
        if (featured) stamp = featured.toUpperCase();
        if (r)
          stamp = r.reason.toUpperCase() + "     " + match.wins.join("  –  ");
        const text = match.f.map((f) => f.def.short || f.def.name);
        this.drawBoard(stamp, text[0], text[1]);
      }
      if (
        this.time - this.lastDanger > 4 &&
        !r &&
        match.f.some(
          (f) => f.alive && GC.Phys.Arena.dangerDist(f.b.x, f.b.z) < 1.9,
        )
      ) {
        this.lastDanger = this.time;
        this.cheer(0.6);
        GC.Audio?.cheer(0.13);
      }
    }
    ignite() {
      if (GC.ARENAS[this.arenaId]?.mural === "manganji") this.crest.strike();
    }
    cheer(amount) {
      this.excite = Math.min(1.6, this.excite + amount);
    }
    update(dt) {
      this.time += dt;
      this.excite = Math.max(0, this.excite - dt * 0.46);
      this.crest.update(dt, false);
      for (const led of this.fascias) led.update(dt, this.excite);
      this.pressUniforms.clock.value = this.time;
      this.pressUniforms.energy.value = this.excite;
      this.pressFlashes.visible = this.excite > 0.24 && !this.reducedMotion;
      for (let i = 0; i < this.spectatorRows.length; i++) {
        const row = this.spectatorRows[i],
          wave = Math.sin(this.time * (4 + i * 0.11) + i * 1.3);
        row.position.y = 1.3 + i * 1.45 + (0.012 + this.excite * 0.11) * wave;
      }
      this.postfx?.update(dt);
    }
    render(scene, camera) {
      if (this.postfx) this.postfx.render(scene || this.scene, camera || this.camera);
      else this.renderer.render(scene || this.scene, camera || this.camera);
    }
    resize(w, h) {
      this.pressUniforms.pixelScale.value = Math.min(
        1.5,
        Math.max(0.65, h / 680),
      );
      this.renderer.setSize(w, h, false);
      this.camera.aspect = w / Math.max(h, 1);
      this.camera.updateProjectionMatrix();
      this.postfx?.setSize(w, h);
    }
  }
  GC.Stage = Stage;
})((window.GC = window.GC || {}), THREE);

