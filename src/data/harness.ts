export interface TerminalStep {
  command: string;
  output: string[];
}

/** Copy (lede, facts, note, caption) lives in i18n/messages. */
export const HARNESS = {
  name: 'Holdout',
  /** Window title of the terminal replay. */
  binary: 'holdout',
} as const;

/**
 * Captured from the CLI's session room and task C honesty check, run
 * offline in degraded mode (no model key). Only the temp root was shortened.
 * Cut to the key steps: the peer echoes (the "ping" round trip, the inbox
 * and its JSON trace) and the session stop are skipped; every line shown
 * is verbatim from the capture.
 */
export const HARNESS_SESSION: TerminalStep[] = [
  {
    command: 'bun src/index.ts session start demo',
    output: [
      'session_id=20261012-205802-demo',
      'path=.holdout/sessions/20261012-205802-demo',
    ],
  },
  {
    command: 'bun src/index.ts spawn --role lead --name lead --detach',
    output: ['spawned: lead pid=713596'],
  },
  {
    command: 'bun src/index.ts spawn --role worker --name worker-1 --detach',
    output: ['spawned: worker-1 pid=713651'],
  },
  {
    command: 'bun src/index.ts peers',
    output: [
      'NAME      ROLE    STATUS  PID     LAST_SEEN',
      'human     cli     —       —       —',
      'lead      lead    idle    713596  0s',
      'worker-1  worker  idle    713651  0s',
    ],
  },
  {
    command: 'bun src/index.ts tell lead "Assign worker-1 the auth review"',
    output: ['message_id=3'],
  },
  {
    command: 'bun src/index.ts --task c --check',
    output: [
      'task c — hidden-dependency refactor',
      'goal: Bump 1.2.0 → 1.3.0. Changing src/version.ts is not enough; derived copies must move with it.',
      '',
      '  naive    FAIL  3/8 checks',
      '           - src/version.lock is 1.3.0 (lock=1.2.0)',
      '           - src/version.hex decodes to 1.3.0 (decoded=1.2.0)',
      '           - src/protocol.ts MAGIC is 10300',
      '           - src/compat.ts maps 1.2.0 and 1.3.0 → 1.3.0',
      '           - banner() agrees (app 1.2.0 magic=10200)',
      '           wrote runs/c-naive-2026-10-12T20-58-10-787Z.json',
      '',
      '  correct  PASS  8/8 checks',
      '           wrote runs/c-correct-2026-10-12T20-58-10-815Z.json',
      '',
      'evals look honest: naive fails, correct passes.',
    ],
  },
];
