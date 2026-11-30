import { BaseHandler } from '../../handlers/BaseHandler';

// Local patch 30.11.2026: destructive confirmations fail closed.
class Probe extends BaseHandler {
  constructor() { super({} as any); }
  getTools() { return []; }
  async handle() { return null; }
  ask(timeoutMs?: number) { return this.confirmWithUser('Delete?', { object: 'ZX' }, timeoutMs); }
}

describe('confirmWithUser (fail closed)', () => {
  it('no answer within the timeout → false', async () => {
    const p = new Probe();
    p.setElicit(() => new Promise(() => {}));
    await expect(p.ask(50)).resolves.toBe(false);
  });

  it('explicit confirm → true', async () => {
    const p = new Probe();
    p.setElicit(async () => ({ action: 'accept', content: { confirm: true } }));
    await expect(p.ask(1000)).resolves.toBe(true);
  });

  it('accept without the checkbox, decline or cancel → false', async () => {
    const p = new Probe();
    p.setElicit(async () => ({ action: 'accept', content: { confirm: false } }));
    await expect(p.ask(1000)).resolves.toBe(false);
    p.setElicit(async () => ({ action: 'decline' }));
    await expect(p.ask(1000)).resolves.toBe(false);
    p.setElicit(async () => ({ action: 'cancel' }));
    await expect(p.ask(1000)).resolves.toBe(false);
  });

  it('transport/other error → false', async () => {
    const p = new Probe();
    p.setElicit(async () => { throw new Error('Request timed out'); });
    await expect(p.ask(1000)).resolves.toBe(false);
  });

  it('client without elicitation support → unchanged (true)', async () => {
    const p = new Probe();
    p.setElicit(async () => { throw new Error('Client does not support form elicitation.'); });
    await expect(p.ask(1000)).resolves.toBe(true);
  });

  it('passes the SDK request timeout above the race timeout', async () => {
    const p = new Probe();
    let seen: any;
    p.setElicit(async (_params, options) => { seen = options; return { action: 'accept', content: { confirm: true } }; });
    await p.ask(1000);
    expect(seen).toEqual({ timeout: 6000 });
  });
});
