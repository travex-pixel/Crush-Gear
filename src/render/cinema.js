// Fight coverage uses the same camera rig as the opening throw and the garage.
// Shot selection runs at 4 Hz; transforms remain continuous between decisions.
(function (GC) {
  "use strict";
  const app = GC.App;
  const modes = [
    ["director", "Director"],
    ["anime", "Classic anime"],
    ["broadcast", "Broadcast"],
    ["follow", "Gear follow"],
    ["weapon", "Weapon cam"],
    ["ringside", "Ringside"],
    ["overhead", "Tactical overhead"],
    ["free", "Free orbit"],
  ].map(([id, label]) => ({ id, label }));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const recorder = new GC.ReplayBuffer();
  const actors = GC.ReplayBuffer.actors();
  const room = { yaw: 0.88, pitch: 0.45, radius: 4.8, detail: false };
  const orbit = { yaw: 0.55, pitch: 0.7, radius: 13, panX: 0, panZ: 0 };
  const presets = {
    front: [0, 0.22, 4.8],
    rear: [Math.PI, 0.25, 4.8],
    side: [Math.PI / 2, 0.24, 4.8],
    overhead: [0, 1.52, 5.2],
    "three-quarter": [0.88, 0.45, 4.8],
    weapon: [0.62, 0.18, 2.4],
  };
  let mode = "director",
    shot = "broadcast",
    elapsed = 0,
    sinceChoice = 0,
    sinceCut = 0;
  let history = [],
    focus = 0,
    lastImpact = -10,
    endTime = 0;
  let lastClip = null,
    playback = null,
    hidden = false;
  let pendingMoment = null,
    nextCapture = 0;
  let highlights = [];
  let zenith = null;
  const floodlight = "ZENITH_FLOODLIGHT_KO";
  try {
    const saved = localStorage.getItem("gearClash.camera.v1");
    if (modes.some((m) => m.id === saved)) mode = saved;
  } catch (_) {}
  function notify() {
    window.dispatchEvent(new Event("gear-camera"));
  }
  function selectShot(next) {
    if (next === shot) return;
    history = [shot, ...history].slice(0, 2);
    shot = next;
    sinceCut = 0;
    app.cam?.cut();
    notify();
  }
  function setMode(next) {
    if (!modes.some((m) => m.id === next)) return;
    mode = next;
    zenith = null;
    try {
      localStorage.setItem("gearClash.camera.v1", next);
    } catch (_) {}
    selectShot(mode === "director" ? "broadcast" : mode);
    app.cam?.cut();
    notify();
  }
  function resetDirector() {
    zenith = null;
    elapsed = 0;
    sinceChoice = 0;
    sinceCut = 0;
    lastImpact = -10;
    focus = 0;
    history = [];
    shot = mode === "director" ? "broadcast" : mode;
  }
  function applyPose(rig, dt, fov, speed, shake) {
    const weight = rig.cutNext ? 1 : -Math.expm1(-dt * speed);
    rig.pos.lerp(rig.dp, weight);
    rig.look.lerp(rig.dl, weight);
    rig.fov += (fov - rig.fov) * weight;
    rig.cutNext = false;
    rig.cam.position.copy(rig.pos);
    if (shake && !reduced.matches) {
      const amplitude = rig.shake * rig.shake * shake * 0.12;
      rig.cam.position.x += amplitude * Math.sin(elapsed * 113);
      rig.cam.position.y += amplitude * Math.sin(elapsed * 147);
    }
    rig.shake *= Math.exp(-8 * dt);
    rig.fovKick *= Math.exp(-7 * dt);
    rig.cam.lookAt(rig.look);
    const lens = rig.fov - (shake && !reduced.matches ? rig.fovKick : 0);
    if (Math.abs(rig.cam.fov - lens) > 0.01) {
      rig.cam.fov = lens;
      rig.cam.updateProjectionMatrix();
    }
  }
  function sensibleCloseup(rig, x, z) {
    // Test the projected camera-to-subject line against the two launcher stations.
    const dx = rig.dp.x - x,
      dz = rig.dp.z - z;
    for (const station of app.stage.stations) {
      const t = clamp(
        ((station.x - x) * dx + (station.z - z) * dz) /
          (dx * dx + dz * dz || 1),
        0,
        1,
      );
      if (Math.hypot(x + t * dx - station.x, z + t * dz - station.z) < 1.9)
        return false;
    }
    return Math.hypot(rig.dp.x, rig.dp.z) < 18;
  }
  // Fit a conservative sphere around each machine into the actual camera frustum.
  // Horizontal FOV is much narrower than vertical FOV on a portrait phone.
  const forward = new THREE.Vector3(),
    right = new THREE.Vector3(),
    up = new THREE.Vector3(),
    subject = new THREE.Vector3();
  function fitPair(rig, pair, fov) {
    const { dp, dl } = rig;
    forward.subVectors(dl, dp);
    const distance = forward.length();
    forward.divideScalar(distance || 1);
    right.set(-forward.z, 0, forward.x).normalize();
    up.crossVectors(right, forward);
    const tanY = Math.tan((fov * Math.PI) / 360),
      tanX = tanY * rig.cam.aspect;
    let required = distance;
    for (const f of pair) {
      const b = f.b;
      subject.set(b.x, b.y + 0.5, b.z).sub(dl);
      const depth = subject.dot(forward);
      const x = Math.abs(subject.dot(right)),
        y = Math.abs(subject.dot(up));
      const radius = 1.85;
      required = Math.max(
        required,
        (x + radius * Math.hypot(1, tanX)) / (tanX * 0.94) - depth,
        (y + radius * Math.hypot(1, tanY)) / (tanY * 0.78) - depth,
      );
    }
    if (required > distance) dp.addScaledVector(forward, distance - required);
  }
  function place(rig, id, pair, side, dt, replay) {
    const p = pair[side].b,
      q = pair[1 - side].b;
    const dx = q.x - p.x,
      dz = q.z - p.z,
      distance = Math.hypot(dx, dz);
    const midX = (p.x + q.x) * 0.5,
      midZ = (p.z + q.z) * 0.5;
    const midY = 0.42 + Math.max(0, p.y, q.y) * 0.52;
    const aspect = rig.cam.aspect,
      portrait = aspect < 1;
    const fit = Math.min(2.15, Math.max(1, 1.28 / aspect));
    const look = rig.dl,
      pos = rig.dp;
    const heading = p.a,
      sx = Math.sin(heading),
      sz = Math.cos(heading);
    const zoom = portrait ? 1.18 : 1;
    let fov = 47,
      spring = 7;
    look.set(midX, midY, midZ);
    if (id === "overhead") {
      const altitude = (11 + distance * 0.72) * fit;
      pos.set(midX, altitude, midZ + 0.15 * altitude);
      fov = 50;
      spring = 4;
    } else if (id === "anime") {
      // Respect one screen direction throughout the exchange, even as the pair cross.
      let shoulderX = replay ? -0.82 : 0.82,
        shoulderZ = 0.58;
      // Move sideways when the fighters would stack up on screen. Use the current
      // lens side to avoid crossing the action axis during a tracking shot.
      if (distance > 0.8) {
        const px = dz / distance,
          pz = -dx / distance;
        const alignment = px * shoulderX + pz * shoulderZ;
        const side =
          Math.abs(alignment) > 0.22
            ? Math.sign(alignment)
            : Math.sign(px * (rig.pos.x - midX) + pz * (rig.pos.z - midZ)) || 1;
        if (Math.abs(alignment) < 0.73) {
          shoulderX = 0.22 * shoulderX + 0.78 * px * side;
          shoulderZ = 0.22 * shoulderZ + 0.78 * pz * side;
        }
      }
      // Pull back and tilt up through the arc of an aerial signature to keep the
      // landing point and the airborne machine in the same vertical composition.
      const airborne = Math.max(0, p.y, q.y);
      const pull = Math.max(4.5 + distance * 0.57, 4.5 + airborne * 1.15) * fit;
      pos.set(
        midX + shoulderX * pull,
        1.1 + distance * 0.14 + midY + airborne * 0.14,
        midZ + shoulderZ * pull,
      );
      fov = 51;
      spring = 7.5;
    } else if (id === "follow") {
      const yaw = distance > 2 ? Math.atan2(dx, dz) : heading;
      rig.rateYaw(yaw, dt, 3, 5);
      const fx = Math.sin(rig.yaw),
        fz = Math.cos(rig.yaw);
      pos.set(
        p.x - fx * 4.4 * zoom + fz * 0.85,
        p.y + 1.65,
        p.z - fz * 4.4 * zoom - fx * 0.85,
      );
      look.set(p.x + fx * 2.4, p.y + 0.5, p.z + fz * 2.4);
      fov = 63 + Math.min(7, (p.speed || 0) * 0.4);
      spring = 11;
    } else if (id === "weapon") {
      // A low boom outside the leading wheel looking across both the tool and chassis.
      const nearWheel = dx * sz - dz * sx;
      const flank =
        Math.abs(nearWheel) > 0.2 && distance < 3.8 ? -Math.sign(nearWheel) : 1;
      pos.set(
        p.x + flank * sz * 2.22 + sx * 1.48,
        p.y + 0.83,
        p.z - flank * sx * 2.22 + sz * 1.48,
      );
      look.set(p.x + sx * 0.35, p.y + 0.37, p.z + sz * 0.35);
      fov = 57;
      spring = 16;
    } else if (id === "ringside") {
      // Fixed camera bay near the rail with room above the barrier for the lens.
      const bayX = midX > 2 ? 6.2 : midX < -2 ? -6.2 : 0;
      pos.set(bayX, 2.25, 13.2);
      const lensRange = Math.hypot(bayX - midX, 13.2 - midZ);
      fov = clamp(
        (2 * Math.atan(((2.4 + distance * 0.6) * fit) / lensRange) * 180) /
          Math.PI,
        31,
        77,
      );
      spring = 5;
    } else if (id === "free") {
      look.set(midX + orbit.panX, midY, midZ + orbit.panZ);
      const radius = orbit.radius * Math.cos(orbit.pitch);
      pos.set(
        look.x + Math.sin(orbit.yaw) * radius,
        look.y + orbit.radius * Math.sin(orbit.pitch),
        look.z + Math.cos(orbit.yaw) * radius,
      );
      fov = 48;
      spring = 11;
    } else {
      const pull = (6.2 + distance * 0.57) * (portrait ? 1.16 : fit);
      // On a phone, place the action axis up the screen to show the full approach.
      const azimuth = portrait ? 1.19 : 0.33;
      pos.set(
        midX + pull * 0.87 * Math.sin(azimuth),
        midY + pull * 0.84,
        midZ + pull * 0.87 * Math.cos(azimuth),
      );
      fov = 46;
      spring = 4.5;
    }
    if (
      ["follow", "weapon", "anime", "ringside"].includes(id) &&
      !sensibleCloseup(rig, look.x, look.z)
    ) {
      pos.y = Math.max(pos.y, 5.8);
    }
    if (["anime", "broadcast", "overhead", "ringside"].includes(id))
      fitPair(rig, pair, fov);
    return [fov, spring];
  }
  function choose(pair, rig) {
    const p = pair[0],
      q = pair[1],
      a = p.b,
      b = q.b;
    const dx = b.x - a.x,
      dz = b.z - a.z,
      d = Math.hypot(dx, dz) || 0.01;
    const approach = ((a.vx - b.vx) * dx + (a.vz - b.vz) * dz) / d;
    const eta = (d - 1.55) / Math.max(0.01, approach);
    const edge =
      Math.max(Math.hypot(a.x, a.z), Math.hypot(b.x, b.z)) / GC.Phys.Arena.R;
    const vulnerable = [p, q].some((f) =>
      ["down", "stagger", "rise", "out", "flipped"].includes(f.state),
    );
    const action = [p, q].findIndex((f) => f.sp || f.state === "strike_wind");
    if (action >= 0) focus = action;
    const scores = {
      broadcast: 2.6 + (d > 9 ? 2.5 : 0),
      overhead: 1 + (edge > 0.78 ? 4.8 : 0) + (d > 11 ? 1.5 : 0),
      anime:
        2 +
        (eta > 0 && eta < 1.15 ? 4 : 0) +
        (vulnerable ? 1.8 : 0) +
        (elapsed - lastImpact < 0.8 ? 1.8 : 0),
      follow:
        1.5 + (approach > 4 && d > 4 ? 2.9 : 0) + (action >= 0 ? 1.35 : 0),
      weapon: 0.5 + (action >= 0 && d < 4.4 ? 4 : 0),
      ringside:
        1.3 + (vulnerable ? 2.4 : 0) + (elapsed - lastImpact < 1.2 ? 1.7 : 0),
    };
    const signature = pair.find((f) => f.sp && f.sp.phase !== "end");
    if (signature?.sp.kind === "meteorDrop") scores.anime += 3.2;
    if (signature?.sp.kind === "oxRampage") scores.follow += 2.5;
    if (rig.cam.aspect < 1 || !app.spectator) scores.weapon -= 2.4;
    for (const id of Object.keys(scores)) {
      if (id !== shot && history.includes(id)) scores[id] -= 0.9;
      if (id === shot)
        scores[id] +=
          sinceCut < 4 ? 0.95 : -Math.min(2.8, (sinceCut - 4) * 0.45);
      if (id === "ringside" && ((a.z > 8 && b.z > 8) || d > 9)) scores[id] -= 3;
      if (id === "anime" && d > 9) scores[id] -= 2;
    }
    selectShot(
      Object.keys(scores).reduce((best, id) =>
        scores[best] >= scores[id] ? best : id,
      ),
    );
  }
  function finishShot(rig, dt) {
    const b = app.koFocus.b;
    const u = app.endT / 1.05;
    const radial = Math.hypot(b.x, b.z);
    // Shoot from inside the rail so an ejected gear stays visible.
    const angle = (radial > 1 ? Math.atan2(-b.x, -b.z) : b.a) + 0.33;
    const distance = Math.max(3.3, 1.9 / rig.cam.aspect) + u * 0.5;
    zenith.x = b.x;
    zenith.y = Math.max(0, b.y);
    zenith.z = b.z;
    zenith.u = u;
    rig.dp.set(
      b.x + distance * Math.sin(angle),
      0.32 + Math.max(0, b.y) * 0.25,
      b.z + distance * Math.cos(angle),
    );
    if (!sensibleCloseup(rig, b.x, b.z)) rig.dp.y = 3.1;
    rig.dl.set(b.x, zenith.y + 0.58 + 0.44 * Math.sin(u * Math.PI), b.z);
    applyPose(rig, dt, 58 - u * 7, 12, 0);
  }
  function film(dt, pair, scale, forced, side) {
    const rig = app.cam;
    elapsed += dt;
    sinceChoice += dt;
    sinceCut += dt;
    if (zenith) {
      if (!forced && mode === "director" && app.state === "roundEnd" &&
          !reduced.matches && app.endT < 1.05)
        return finishShot(rig, dt);
      zenith = null;
      if (shot === floodlight) selectShot("broadcast");
    }
    if (
      !forced &&
      mode === "director" &&
      sinceChoice > 0.25 &&
      sinceCut > (reduced.matches ? 3.8 : 1.55)
    ) {
      choose(pair, rig);
      sinceChoice = 0;
    }
    const id = forced || (mode === "director" ? shot : mode);
    const [fov, spring] = place(
      rig,
      id,
      pair,
      side ?? (mode === "director" ? focus : 0),
      dt,
      !!forced,
    );
    applyPose(rig, dt, fov, spring, scale);
  }
  let inspectLayout = {};
  function showroom(rig, dt) {
    const selected = app.showcase?.[app.sel];
    const yaw = (selected?.b.a || 0) + room.yaw;
    const pitch = room.pitch;
    if (
      inspectLayout.width !== innerWidth ||
      inspectLayout.height !== innerHeight ||
      inspectLayout.screen !== app.state
    ) {
      const panel = document
        .querySelector("#" + app.state + " .selWrap")
        ?.getBoundingClientRect();
      const below = matchMedia(
        "(max-width:720px) and (orientation:portrait)",
      ).matches;
      inspectLayout = {
        width: innerWidth,
        height: innerHeight,
        screen: app.state,
        below,
        panelRight: below ? 0 : panel?.right || innerWidth * 0.38,
      };
    }
    const portrait = inspectLayout.below;
    const visibleAspect = (innerWidth - inspectLayout.panelRight) / innerHeight;
    const radius =
      room.radius *
      (portrait
        ? clamp((room.detail ? 0.78 : 1.14) / rig.cam.aspect, 1.15, 3.4)
        : clamp((room.detail ? 1.04 : 1.35) / visibleAspect, 1, 2.6));
    const centerY = room.detail ? 0.4 : 0.55;
    const tip = room.detail ? 0.85 : 0;
    const centerX = tip * Math.sin(selected?.b.a || 0),
      centerZ = tip * Math.cos(selected?.b.a || 0);
    rig.dl.set(centerX, centerY, centerZ);
    rig.dp.set(
      centerX + Math.sin(yaw) * radius * Math.cos(pitch),
      centerY + radius * Math.sin(pitch),
      centerZ + Math.cos(yaw) * radius * Math.cos(pitch),
    );
    // Translate both camera and target in camera-space to preserve a straight inspection axis.
    const halfHeight = radius * Math.tan((36 * Math.PI) / 360);
    if (portrait) {
      const move = halfHeight * 0.46;
      const lift = Math.cos(pitch) * move,
        horizontal = Math.sin(pitch) * move;
      rig.dp.y -= lift;
      rig.dl.y -= lift;
      rig.dp.x += horizontal * Math.sin(yaw);
      rig.dl.x += horizontal * Math.sin(yaw);
      rig.dp.z += horizontal * Math.cos(yaw);
      rig.dl.z += horizontal * Math.cos(yaw);
    } else {
      const panelWidth = inspectLayout.panelRight;
      const shift = (halfHeight * rig.cam.aspect * panelWidth) / innerWidth;
      rig.dp.x -= Math.cos(yaw) * shift;
      rig.dl.x -= Math.cos(yaw) * shift;
      rig.dp.z += Math.sin(yaw) * shift;
      rig.dl.z += Math.sin(yaw) * shift;
    }
    applyPose(rig, dt, 36, 8, 0);
  }
  let badge, caption, previousClip, nextClip;
  function skipReplay() {
    if (!playback) return false;
    const done = playback.done;
    playback = null;
    document.body.classList.remove("in-replay");
    badge.hidden = true;
    GC.Audio.frame(0, null, false);
    app.cam.cut();
    app.fx.clearTrails();
    GC.Input.clear();
    done();
    window.dispatchEvent(new Event("gear-replay"));
    return true;
  }
  function beginClip(clip, done, playlist = null, index = 0) {
    if (!clip || playback) return false;
    playback = {
      clip,
      done,
      playlist,
      index,
      time: clip.start,
      cursor: 0,
      eventIndex: 0,
      cut: false,
    };
    app.state = "replay";
    GC.UI.clearMoments();
    GC.UI.show(null);
    GC.Input.clear();
    app.fx.clearTrails();
    app.fx.showMarker(false);
    app.fx.lightning(false, [], app.tmpV);
    // Clear live damage debris and re-create breaks at their recorded instant.
    app.pv.reset();
    app.ev.reset();
    app.cam.cut();
    document.body.classList.add("in-replay");
    const descriptions = {
      crush: "Part break",
      flip: "Flip finish",
      ringout: "Ring-out",
      double: "Double knockout",
      decision: "Judge’s decision",
      pinned: "Pinned at the rail",
      draw: "Draw",
    };
    caption.textContent =
      clip.label || descriptions[clip.result.reason] || "Last exchange";
    previousClip.hidden = !playlist || index === 0;
    nextClip.hidden = !playlist || index === playlist.length - 1;
    badge.hidden = false;
    window.dispatchEvent(new Event("gear-replay"));
    return true;
  }
  function replayTick(dt) {
    if (document.hidden || !playback) return;
    const r = playback,
      clip = r.clip;
    const relative = r.time - clip.moment;
    const slow = relative > -0.3 && relative < 0.34;
    const rate = slow ? 0.43 : 1.08;
    r.time = Math.min(clip.end, r.time + dt * rate);
    r.cursor = GC.ReplayBuffer.sample(clip, r.time, actors, r.cursor);
    for (let i = 0; i < 2; i++)
      (i === 0 ? app.pv : app.ev).update(
        dt * rate,
        actors[i],
        null,
        r.time * 1000,
      );
    while (
      r.eventIndex < clip.events.length &&
      clip.events[r.eventIndex].time <= r.time
    ) {
      const e = clip.events[r.eventIndex++];
      if (e.type === "parry") GC.Audio.parry();
      if (e.type === "special" && e.kind) GC.Audio.special(e.kind);
      if (e.type === "crushed" && e.part)
        (e.side === 0 ? app.pv : app.ev).detach(e.part);
      if (e.type === "impact" && Number.isFinite(e.x) && Number.isFinite(e.z)) {
        app.tmpV.set(e.x, 0.47, e.z);
        app.fx.impact(app.tmpV, Math.min(26, e.score), 0xffcc72, {
          finisher: e.score > 18,
        });
        if (e.score > 5) GC.Audio.clang(Math.min(18, e.score), 340);
      }
    }
    if (relative > -0.52 && !r.cut) {
      r.cut = true;
      app.cam.cut();
    }
    const replayAngle = r.cut
      ? clip.result.reason === "ringout"
        ? "overhead"
        : "anime"
      : "ringside";
    film(dt, actors, 0, replayAngle, clip.subject);
    app.fx.update(dt * rate);
    app.stage.update(dt * rate);
    GC.Audio.frame(dt, actors, true);
    if (r.time >= clip.end) skipReplay();
  }
  GC.Cinema = {
    modes,
    get zenith() {
      return app.state === "roundEnd" && !playback && mode === "director" ? zenith : null;
    },
    get mode() {
      return mode;
    },
    get shot() {
      return playback ? "replay" : shot;
    },
    get replaying() {
      return !!playback;
    },
    get hasReplay() {
      return !!lastClip;
    },
    get hudHidden() {
      return hidden;
    },
    get lastClip() {
      return lastClip;
    },
    setMode,
    skipReplay,
    skip: skipReplay,
    showroom,
    cycle() {
      setMode(
        modes[(modes.findIndex((m) => m.id === mode) + 1) % modes.length].id,
      );
    },
    toggleHud() {
      hidden = !hidden;
      document.body.classList.toggle("cinema-clean", hidden);
      notify();
      return hidden;
    },
    playLast() {
      if (app.state !== "results" || !lastClip) return false;
      const playlist = [...highlights, lastClip];
      return beginClip(
        lastClip,
        () => {
          app.state = "results";
          GC.UI.show("results");
          app.renderViews(0);
          app.cam.cut();
        },
        playlist,
        playlist.length - 1,
      );
    },
    inspectAngles: Object.keys(presets),
    inspect(id) {
      const preset = presets[id];
      if (!preset) return;
      [room.yaw, room.pitch, room.radius] = preset;
      room.detail = id === "weapon";
    },
    orbitGarage(dx, dy) {
      room.yaw += dx;
      room.pitch = clamp(room.pitch + dy, 0.07, 1.54);
    },
    zoomGarage(factor) {
      room.radius = clamp(room.radius * factor, 2.1, 7.5);
    },
  };

  app.frameCam = (dt, shake) => {
    if (playback) return;
    film(dt, app.match.f, shake);
  };
  const oldEvents = app.handleEvents;
  app.handleEvents = function (attract) {
    if (!attract && ["fight", "roundEnd"].includes(this.state)) {
      const world = this.match.world;
      recorder.push(world.time, this.match.f);
      for (const event of world.events) {
        const mark = recorder.mark(world.time, event);
        if (mark && this.state === "fight" && world.time >= nextCapture) {
          const worth =
            mark.type === "special" ||
            mark.type === "parry" ||
            mark.type === "down" ||
            mark.score > 12;
          if (worth && (!pendingMoment || mark.score > pendingMoment.score))
            pendingMoment = mark;
        }
        if (event.type === "impact" && event.strength >= 5) {
          lastImpact = elapsed;
          focus = event.attacker ?? 0;
        }
      }
      if (pendingMoment && world.time - pendingMoment.time >= 0.68) {
        const moment = pendingMoment;
        pendingMoment = null;
        nextCapture = world.time + 0.8;
        if (
          highlights.length < 3 ||
          highlights.some((c) => c.rank <= moment.score)
        ) {
          const clip = recorder.clip(
            {
              reason: "highlight",
              winner: moment.side,
              round: this.match.round,
            },
            moment.time,
          );
          if (clip) {
            clip.rank = moment.score;
            clip.label =
              {
                special: "Signature activation",
                parry: "Counter timing",
                down: "Knockdown",
                impact: "Heavy contact",
              }[moment.type] || "Battle highlight";
            if (highlights.length === 3)
              highlights.splice(
                highlights.findIndex(
                  (c) => c.rank === Math.min(...highlights.map((x) => x.rank)),
                ),
                1,
              );
            highlights.push(clip);
          }
        }
      }
    }
    return oldEvents.call(this, attract);
  };
  const startRound = app.startRound;
  app.startRound = function (first) {
    recorder.clear();
    resetDirector();
    pendingMoment = null;
    nextCapture = 0;
    if (first) {
      lastClip = null;
      highlights = [];
    }
    document.body.classList.toggle("cinema-clean", hidden);
    return startRound.call(this, first);
  };
  const roundOver = app.roundOver;
  app.roundOver = function (result) {
    endTime = this.match.world.time;
    const value = roundOver.call(this, result);
    if (mode === "director" && !reduced.matches && this.match.over &&
        (result.reason === "ringout" ||
          (result.reason === "crush" && this.match.f[result.winner]?.sp))) {
      zenith = { x: 0, y: 0, z: 0, u: 0 };
      this.slowK = 0.25;
      selectShot(floodlight);
    }
    return value;
  };
  const afterRound = app.afterRound;
  app.afterRound = function () {
    const clip = recorder.clip(this.match.roundResult, endTime);
    if (clip) lastClip = clip;
    if (
      !beginClip(clip, () => {
        this.state = "roundEnd";
        afterRound.call(this);
      })
    )
      afterRound.call(this);
  };
  const tickRelease = app.tickRelease;
  app.tickRelease = function (dt, shake) {
    tickRelease.call(this, dt, shake);
    if (this.state === "fight") {
      this.cam.cut();
      this.frameCam(dt, shake);
    }
  };
  const tick = app.tick;
  app.tick = function (dt) {
    if (playback) return replayTick(dt);
    return tick.call(this, dt);
  };
  const oldAction = app.onAction;
  app.onAction = function (type, key) {
    if (playback) return;
    if (
      (type === "key" && key === "KeyC") ||
      (type === "padbtn" && key === "cam")
    ) {
      if (this.inBattle()) {
        GC.Cinema.cycle();
        GC.UI.toast(modes.find((m) => m.id === mode).label);
      }
      return;
    }
    return oldAction.call(this, type, key);
  };
  function freeControls(canvas) {
    const pointers = new Map();
    let previousSpan = 0;
    const allow = () => mode === "free" && app.inBattle() && !playback;
    canvas.addEventListener("pointerdown", (e) => {
      if (!allow()) return;
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      canvas.setPointerCapture(e.pointerId);
      previousSpan = 0;
    });
    canvas.addEventListener("pointermove", (e) => {
      const previous = pointers.get(e.pointerId);
      if (!previous || !allow()) return;
      const dx = e.clientX - previous[0],
        dy = e.clientY - previous[1];
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 2 || e.shiftKey || e.buttons === 2) {
        if (pointers.size === 2) {
          const [a, b] = Array.from(pointers.values());
          const span = Math.hypot(a[0] - b[0], a[1] - b[1]);
          if (previousSpan > 4 && span > 4)
            orbit.radius = clamp((orbit.radius * previousSpan) / span, 2.8, 26);
          previousSpan = span;
        }
        const scale = orbit.radius * 0.0015,
          cs = Math.cos(orbit.yaw),
          sn = Math.sin(orbit.yaw);
        orbit.panX = clamp(orbit.panX + (-dx * cs + dy * sn) * scale, -8, 8);
        orbit.panZ = clamp(orbit.panZ + (dx * sn + dy * cs) * scale, -8, 8);
      } else {
        orbit.yaw -= dx * 0.008;
        orbit.pitch = clamp(orbit.pitch + dy * 0.006, 0.12, 1.54);
      }
    });
    for (const ev of ["pointercancel", "pointerup", "lostpointercapture"])
      canvas.addEventListener(ev, (e) => {
        pointers.delete(e.pointerId);
        previousSpan = 0;
      });
    canvas.addEventListener(
      "wheel",
      (e) => {
        if (allow()) {
          e.preventDefault();
          orbit.radius = clamp(
            orbit.radius * Math.exp(clamp(e.deltaY, -300, 300) * 0.0015),
            2.8,
            26,
          );
        }
      },
      { passive: false },
    );
    canvas.addEventListener("contextmenu", (e) => {
      if (allow()) e.preventDefault();
    });
  }
  // The document already contains the canvas when this script is evaluated.
  freeControls(document.getElementById("view"));
  const style = document.createElement("style");
  style.textContent = `
    .cinema-clean :is(#hud,#coach,#announce,#nameCard,#keys,#touch,#vignette,.call),
    .in-replay :is(#hud,#coach,#announce,#nameCard,#keys,#touch,#pauseBtn,#vignette,.call){visibility:hidden!important}
    #replayRibbon {position:fixed;z-index:35;top:max(15px,env(safe-area-inset-top));left:max(15px,env(safe-area-inset-left));display:flex;align-items:center;gap:11px;color:#fff9e8;background:#101c29ed;border-left:4px solid #eec555;padding:7px 9px 7px 13px;font:600 12px/1.1 system-ui;letter-spacing:.03em}
    #replayRibbon b{color:#ffcf57;letter-spacing:.13em;font-size:11px}
    #replayRibbon button{min-height:36px;padding:4px 10px;background:transparent;color:inherit;border:1px solid #8493a4;cursor:pointer;font:inherit}
    #replayRibbon[hidden],#replayRibbon button[hidden]{display:none}
  `;
  document.head.append(style);
  badge = document.createElement("div");
  badge.id = "replayRibbon";
  badge.hidden = true;
  const label = document.createElement("b");
  label.textContent = "REPLAY";
  caption = document.createElement("span");
  const skip = document.createElement("button");
  skip.type = "button";
  skip.textContent = "Skip ›";
  skip.onclick = skipReplay;
  function navigateClip(offset) {
    const r = playback,
      index = (r?.index ?? 0) + offset;
    if (!r?.playlist?.[index]) return;
    playback = null;
    beginClip(r.playlist[index], r.done, r.playlist, index);
  }
  function reelButton(text, description, offset) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = text;
    button.setAttribute("aria-label", description);
    button.onclick = () => navigateClip(offset);
    return button;
  }
  previousClip = reelButton("‹", "Previous highlight", -1);
  nextClip = reelButton("›", "Next highlight", 1);
  badge.append(label, caption, previousClip, nextClip, skip);
  document.body.append(badge);
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        playback &&
        (e.code === "Escape" ||
          (["Space", "Enter"].includes(e.code) &&
            !e.target.closest?.("#replayRibbon button")))
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
        skipReplay();
        return;
      }
    },
    true,
  );
})(window.GC);

