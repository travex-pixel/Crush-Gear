// Zero-backend base64url rival build sharing via URL hash (#rival=...).
(function (GC) {
  "use strict";

  function toBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = "";
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function fromBase64Url(token) {
    const pad = token.length % 4 === 0 ? "" : "=".repeat(4 - (token.length % 4));
    const bin = atob(token.replace(/-/g, "+").replace(/_/g, "/") + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  GC.Share = {
    encode(machineId, loadout, name) {
      const stock = GC.stockBuild ? GC.stockBuild() : {};
      const clean = {};
      for (const slot of GC.SLOTS || []) {
        const val = loadout?.[slot.id];
        clean[slot.id] = val && GC.PARTS?.[val] ? val : stock[slot.id];
      }
      const payload = {
        v: 1,
        m: machineId,
        l: clean,
        n: String(name || "").trim().slice(0, 24),
      };
      return toBase64Url(JSON.stringify(payload));
    },

    decode(hashOrToken) {
      if (!hashOrToken) return null;
      let raw = String(hashOrToken).trim();
      if (raw.startsWith("#")) raw = raw.slice(1);
      if (raw.startsWith("rival=")) raw = raw.slice(6);
      else if (raw.includes("rival=")) {
        const m = raw.match(/(?:^|&)rival=([^&]+)/);
        if (!m) return null;
        raw = m[1];
      }
      if (!raw || raw.length > 1024) return null;
      try {
        const parsed = JSON.parse(fromBase64Url(raw));
        if (!parsed || typeof parsed !== "object") return null;
        const machine = GC.MACHINES?.[parsed.m];
        if (!machine) return null;
        const stock = GC.stockBuild ? GC.stockBuild() : {};
        const loadout = { ...stock };
        if (parsed.l && typeof parsed.l === "object") {
          for (const slot of GC.SLOTS || []) {
            const candidate = parsed.l[slot.id];
            const part = GC.PARTS?.[candidate];
            if (part && part.slot === slot.id) loadout[slot.id] = part.id;
          }
        }
        return {
          machineId: machine.id,
          loadout,
          name: String(parsed.n || machine.pilot).trim().slice(0, 24) || machine.pilot,
          token: raw,
        };
      } catch {
        return null;
      }
    },

    buildUrl(machineId, loadout, name) {
      const token = this.encode(machineId, loadout, name);
      return `${location.origin}${location.pathname}#rival=${token}`;
    },

    summary(loadout) {
      const parts = (GC.SLOTS || [])
        .map((s) => GC.PARTS?.[loadout?.[s.id]])
        .filter((p) => p && !p.id.endsWith("_stock"));
      return parts.length ? parts.map((p) => p.name).join(", ") : "Factory setup";
    },
  };
})((window.GC = window.GC || {}));
