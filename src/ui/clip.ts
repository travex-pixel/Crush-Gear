// Composite the WebGL drawing buffer while it is still valid. No second render,
// HUD capture, external upload, microphone or background recording loop.
const formats = [
  'video/webm;codecs=vp8',
  'video/mp4;codecs=avc1.42E01E',
  'video/mp4',
  'video/webm',
];

function format() {
  if (
    typeof MediaRecorder === 'undefined' ||
    typeof MediaRecorder.isTypeSupported !== 'function' ||
    typeof HTMLCanvasElement === 'undefined' ||
    typeof HTMLCanvasElement.prototype.captureStream !== 'function'
  )
    return;
  return formats.find((type) => MediaRecorder.isTypeSupported(type));
}

interface Recording {
  context: CanvasRenderingContext2D;
  label: string;
  first: number;
  last: number;
  recorder: MediaRecorder;
  result: Promise<Blob | null>;
  settle: (clip: Blob | null) => void;
}

export class Clip {
  private readonly mime = format();
  readonly supported = Boolean(this.mime);
  private recording?: Recording;

  get active() {
    return this.recording?.recorder.state === 'recording';
  }

  start(label: string): boolean {
    if (!this.mime || this.recording) return false;
    const canvas = document.createElement('canvas');
    // Fix the output dimensions for the entire clip, even across rotation.
    const scale = 960 / Math.max(1, innerWidth, innerHeight);
    canvas.width = Math.max(2, 2 * Math.round((innerWidth * scale) / 2));
    canvas.height = Math.max(2, 2 * Math.round((innerHeight * scale) / 2));
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) return false;
    let stream: MediaStream | undefined;
    try {
      stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType: this.mime,
        videoBitsPerSecond: 3_200_000,
      });
      const chunks: Blob[] = [];
      let bytes = 0;
      let resolve!: (clip: Blob | null) => void;
      const result = new Promise<Blob | null>((done) => {
        resolve = done;
      });
      const deadline = window.setTimeout(() => settle(null), 45_000);
      const settle = (clip: Blob | null) => {
        if (this.recording?.recorder !== recorder) return;
        this.recording = undefined;
        clearTimeout(deadline);
        recorder.ondataavailable = recorder.onstop = recorder.onerror = null;
        if (recorder.state !== 'inactive') recorder.stop();
        stream!.getTracks().forEach((track) => track.stop());
        resolve(clip);
      };
      const recording = (this.recording = {
        context,
        label: label.toUpperCase().slice(0, 80),
        first: -1,
        last: -Infinity,
        recorder,
        result,
        settle,
      });
      recorder.ondataavailable = ({ data }) => {
        bytes += data.size;
        if (bytes > 12 * 1024 * 1024) settle(null);
        else if (data.size) chunks.push(data);
      };
      recorder.onerror = () => settle(null);
      recorder.onstop = () =>
        settle(
          bytes && recording.first >= 0
            ? new Blob(chunks, { type: (chunks[0].type || recorder.mimeType).split(';')[0] })
            : null,
        );
      recorder.start(500);
      return true;
    } catch {
      this.cancel();
      stream?.getTracks().forEach((track) => track.stop());
      return false;
    }
  }

  frame(view: HTMLCanvasElement, fx: HTMLCanvasElement): void {
    const r = this.recording;
    if (!r || !this.active || !view.width || !view.height) return;
    const now = performance.now();
    if (now - r.last < 31) return;
    if (r.first < 0) r.first = now;
    r.last = now;
    const c = r.context;
    const { width, height } = c.canvas;
    const fit = Math.min(width / view.width, height / view.height);
    const w = view.width * fit,
      h = view.height * fit;
    const x = (width - w) / 2,
      y = (height - h) / 2;
    try {
      c.fillStyle = '#040c19';
      c.fillRect(0, 0, width, height);
      c.drawImage(view, x, y, w, h);
      if (!fx.hidden && fx.width && fx.height) c.drawImage(fx, x, y, w, h);
      const elapsed = now - r.first;
      if (elapsed >= 1000 || !r.label) return;
      const unit = Math.min(width, height) / 24;
      c.globalAlpha = Math.min(1, (1000 - elapsed) / 200);
      c.font = `italic 900 ${unit}px "Barlow Condensed", sans-serif`;
      c.textBaseline = 'middle';
      const length = Math.min(width - unit * 3, c.measureText(r.label).width);
      c.fillStyle = '#041026df';
      c.fillRect(unit * 0.7, unit * 0.7, length + unit, unit * 1.6);
      c.fillStyle = '#ffcd56';
      c.fillRect(unit * 0.7, unit * 0.7, unit * 0.13, unit * 1.6);
      c.fillStyle = '#f5faff';
      c.fillText(r.label, unit * 1.2, unit * 1.5, length);
      c.globalAlpha = 1;
    } catch {
      r.settle(null);
    }
  }

  finish(): Promise<Blob | null> {
    const r = this.recording;
    if (!r) return Promise.resolve(null);
    if (this.active) r.recorder.stop();
    return r.result;
  }

  cancel() {
    this.recording?.settle(null);
  }
}
