import type { Session } from '../sim/game/session.ts';
import { outcome } from './outcome.ts';
import { Clip } from './clip.ts';

// Recording and file delivery are separate user actions. Keep only the
// current result's file and discard late encodes after a rematch.
export class ReplayClip {
  private recorder = new Clip();
  private version = 0;
  private file?: File;
  private saving = false;
  private failed = false;
  recording = false;

  controls() {
    if (!this.recorder.supported) return '';
    if (this.saving) return '<button disabled>Encoding…</button>';
    if (!this.file)
      return (
        '<button data-do="clip" title="Record a silent replay">' +
        (this.failed ? 'Retry clip' : 'Make clip') +
        '</button>'
      );
    return (
      '<button data-do="download">Save clip</button>' +
      (navigator.canShare?.({ files: [this.file] }) ? '<button data-do="share">Share</button>' : '')
    );
  }
  start(session: Session) {
    if (this.saving || this.recording || session.screen !== 'results' || session.paused) return;
    const { name, identity } = outcome(session);
    const label = name ? `Match winner · ${identity} · ${name}` : 'Match drawn';
    this.recording = this.recorder.start(label);
    this.failed = !this.recording;
    if (this.recording) session.watch(true);
  }
  frame(canvas: HTMLCanvasElement, fx: HTMLCanvasElement) {
    this.recorder.frame(canvas, fx);
  }
  async finish() {
    const job = ++this.version;
    this.recording = false;
    this.saving = true;
    const blob = await this.recorder.finish();
    if (job !== this.version) return;
    this.saving = false;
    this.failed = !blob;
    if (blob) {
      const extension = blob.type.startsWith('video/mp4') ? 'mp4' : 'webm';
      this.file = new File([blob], 'Crush-Gear-' + Date.now() + '.' + extension, {
        type: blob.type,
      });
    }
    const slot = document.getElementById('clipKeys');
    if (slot) slot.innerHTML = this.controls();
  }
  cancel() {
    this.version++;
    this.saving = this.recording = this.failed = false;
    this.file = undefined;
    this.recorder.cancel();
  }
  send(share: boolean) {
    const file = this.file;
    if (!file) return;
    if (share && navigator.canShare?.({ files: [file] })) {
      void navigator.share({ files: [file], title: 'Crush Gear Turbo' }).catch(() => {});
      return;
    }
    const link = document.createElement('a');
    link.download = file.name;
    link.href = URL.createObjectURL(file);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
}
