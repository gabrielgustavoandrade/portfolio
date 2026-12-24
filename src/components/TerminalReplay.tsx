import { useEffect, useMemo, useRef, useState } from 'react';
import type { TerminalStep } from '../data/harness';
import { useFrame, useLive } from '../hooks/useLive';
import { useI18n } from '../i18n/I18nProvider';
import {
  buildTimeline,
  type ReplayFrame,
  replayFrameAt,
  sameFrame,
} from '../utils/terminalReplay';

const PROMPT = '$';

/** Verdict lines of an eval check ("  naive    FAIL  3/8 checks"). */
const VERDICT = /^\s*\S+\s+(PASS|FAIL)\s+\d+\/\d+/;

function lineClass(line: string) {
  const verdict = VERDICT.exec(line)?.[1];
  if (verdict === 'FAIL') return 'terminal__line terminal__line--fail';
  if (verdict === 'PASS') return 'terminal__line terminal__line--pass';
  return 'terminal__line';
}

/**
 * Types a recorded CLI session into a bare terminal once it scrolls into
 * view. `seek` (0–1) freezes the replay; reduced motion shows the final
 * transcript.
 */
export function TerminalReplay({
  steps,
  title,
  reducedMotion,
  seek = null,
}: {
  steps: TerminalStep[];
  title: string;
  reducedMotion: boolean;
  seek?: number | null;
}) {
  const { t } = useI18n();
  const timeline = useMemo(() => buildTimeline(steps), [steps]);
  const frozen = reducedMotion || seek !== null;
  const rootRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLElement>(null);
  const followRef = useRef(true);
  const [frame, setFrame] = useState<ReplayFrame>(() =>
    replayFrameAt(
      steps,
      timeline,
      frozen ? (seek ?? 1) * timeline.duration : 0,
    ),
  );
  const elapsedRef = useRef(0);
  const currentRef = useRef(frame);
  currentRef.current = frame;

  // Mirrors data-live on the root so `.amb` carets blink only while on screen.
  useLive(rootRef);

  // Frozen output (reduced motion or ?replay=): show the requested frame.
  useEffect(() => {
    if (frozen) {
      setFrame(replayFrameAt(steps, timeline, (seek ?? 1) * timeline.duration));
    }
  }, [frozen, seek, steps, timeline]);

  // The shared frame only runs while the terminal is on screen, so time
  // accumulates (and the replay starts) once it first comes into view.
  useFrame(
    rootRef,
    (dt) => {
      elapsedRef.current += dt * 1000;
      const next = replayFrameAt(steps, timeline, elapsedRef.current);
      if (!sameFrame(next, currentRef.current)) {
        currentRef.current = next;
        setFrame(next);
      }
    },
    !frozen && !frame.done,
  );

  const restart = () => {
    elapsedRef.current = 0;
    followRef.current = true;
    setFrame(replayFrameAt(steps, timeline, 0));
  };

  // Keep the newest line in view unless the visitor scrolled up. The screen
  // is sized to hold the whole last step, so the finished (or frozen, or
  // reduced-motion) transcript always ends with both verdicts on screen.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per frame
  useEffect(() => {
    const screen = screenRef.current;
    if (!screen) return;
    if (followRef.current) screen.scrollTop = screen.scrollHeight;
  }, [frame]);

  const onScroll = () => {
    const screen = screenRef.current;
    if (!screen) return;
    followRef.current =
      screen.scrollHeight - screen.scrollTop - screen.clientHeight < 24;
  };

  const shown = steps.slice(0, frame.step + 1);

  return (
    <div
      ref={rootRef}
      className="terminal"
      data-r="rise"
      data-state={frame.done ? 'done' : 'typing'}
    >
      <div className="terminal__chrome">
        <span className="terminal__id">
          <span className="terminal__led amb" aria-hidden="true" />
          <span className="terminal__title">{title}</span>
        </span>
        {!frozen ? (
          <button
            type="button"
            className="terminal__replay"
            onClick={restart}
            disabled={!frame.done}
          >
            {t.terminal.replay}
          </button>
        ) : null}
      </div>
      <section
        ref={screenRef}
        className="terminal__screen"
        onScroll={onScroll}
        aria-label={t.terminal.transcript(title)}
        aria-busy={!frame.done}
      >
        {shown.map((step, index) => {
          const current = index === frame.step;
          const command = current
            ? step.command.slice(0, frame.chars)
            : step.command;
          const output = current
            ? step.output.slice(0, frame.lines)
            : step.output;
          const typing = current && !frame.done && frame.lines === 0;
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: fixed recording
            <div key={index} className="terminal__step">
              <div className="terminal__command">
                <span className="terminal__prompt">{PROMPT}</span> {command}
                {typing ? <span className="terminal__caret amb" /> : null}
              </div>
              {output.length ? (
                <pre className="terminal__output">
                  {output.map((line, lineIndex) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: fixed recording
                      key={lineIndex}
                      className={lineClass(line)}
                    >
                      {line}
                      {lineIndex < output.length - 1 ? '\n' : null}
                    </span>
                  ))}
                </pre>
              ) : null}
            </div>
          );
        })}
        {frame.done && !reducedMotion ? (
          <div className="terminal__command terminal__idle" aria-hidden="true">
            <span className="terminal__prompt">{PROMPT}</span>{' '}
            <span className="terminal__caret amb" />
          </div>
        ) : null}
      </section>
    </div>
  );
}
