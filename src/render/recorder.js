// Client-side Canvas + MediaRecorder KO highlight exporter (.webm download).
(function (GC) {
  "use strict";

  function pickMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const list = [
      "video/webm;codecs=vp8",
      "video/webm;codecs=vp9",
      "video/webm",
    ];
    for (const mime of list) {
      try {
        if (MediaRecorder.isTypeSupported(mime)) return mime;
      } catch {}
    }
    return "";
  }

  GC.ClipRecorder = {
    recorder: null,
    stream: null,
    chunks: [],
    recording: false,
    _stopPromise: null,

    get supported() {
      return (
        typeof MediaRecorder !== "undefined" &&
        typeof HTMLCanvasElement !== "undefined" &&
        typeof HTMLCanvasElement.prototype.captureStream === "function"
      );
    },

    start(canvas, fps = 30) {
      if (!this.supported || !canvas || this.recording) return false;
      try {
        this.stream = canvas.captureStream(fps);
        const mimeType = pickMime();
        const opts = mimeType
          ? { mimeType, videoBitsPerSecond: 3_500_000 }
          : { videoBitsPerSecond: 3_500_000 };
        this.chunks = [];
        this.recorder = new MediaRecorder(this.stream, opts);
        this.recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) this.chunks.push(e.data);
        };
        this.recorder.start();
        this.recording = true;
        return true;
      } catch (err) {
        console.warn("ClipRecorder start failed:", err);
        this.cleanup();
        return false;
      }
    },

    stop(download = true) {
      if (!this.recording || !this.recorder) {
        return Promise.resolve({ ok: false, size: 0 });
      }
      if (this._stopPromise) return this._stopPromise;
      this._stopPromise = new Promise((resolve) => {
        const rec = this.recorder;
        rec.onstop = () => {
          const mime = rec.mimeType || "video/webm";
          const blob = new Blob(this.chunks, { type: mime });
          const filename = `crush-gear-ko-${Date.now()}.webm`;
          if (download && blob.size > 0) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 4000);
          }
          const result = { ok: blob.size > 0, size: blob.size, filename };
          this.cleanup();
          resolve(result);
        };
        try {
          if (rec.state !== "inactive") rec.stop();
          else rec.onstop();
        } catch {
          this.cleanup();
          resolve({ ok: false, size: 0 });
        }
      });
      return this._stopPromise;
    },

    cleanup() {
      if (this.stream) {
        for (const t of this.stream.getTracks()) {
          try {
            t.stop();
          } catch {}
        }
      }
      this.recorder = null;
      this.stream = null;
      this.chunks = [];
      this.recording = false;
      this._stopPromise = null;
    },
  };
})((window.GC = window.GC || {}));
