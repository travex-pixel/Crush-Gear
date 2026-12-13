export type EventKind =
  | 'launch'
  | 'setup'
  | 'ready'
  | 'go'
  | 'perfect'
  | 'win'
  | 'ko'
  | 'clash'
  | 'clash-win'
  | 'impact'
  | 'echo'
  | 'grind'
  | 'super-clash'
  | 'flip'
  | 'recover'
  | 'save'
  | 'rim'
  | 'counter'
  | 'evade'
  | 'snap'
  | 'telegraph'
  | 'vt'
  | 'signature'
  | 'phase'
  | 'reveal'
  | 'awakening'
  | 'whiff'
  | 'stealth'
  | 'boost'
  | 'ramp'
  | 'vault'
  | 'unpin';

export interface SimEvent {
  type: EventKind;
  actor: number;
  target: number;
  x: number;
  z: number;
  value: number;
  text: string;
  serial: number;
}
export class EventBus {
  slots: SimEvent[] = Array.from({ length: 256 }, () => ({
    type: 'launch',
    actor: 0,
    target: -1,
    x: 0,
    z: 0,
    value: 0,
    text: '',
    serial: 0,
  }));
  count = 0;
  emit(type: EventKind, actor: number, target = -1, x = 0, z = 0, value = 0, text = '') {
    const event = this.slots[this.count++ & 255];
    event.type = type;
    event.actor = actor;
    event.target = target;
    event.x = x;
    event.z = z;
    event.value = value;
    event.text = text;
    event.serial = this.count;
  }
}
