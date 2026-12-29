import {
  type CSSProperties,
  Fragment,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { TerminalStep } from '../data/harness';
import { useFrame, useLive } from '../hooks/useLive';
import { useMotionPaused } from '../hooks/useMotionPaused';
import { useI18n } from '../i18n/I18nProvider';
import {
  buildTimeline,
  headStart,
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
  if (line === '') return 'terminal__line terminal__line--blank';
  return 'terminal__line';
}

/** Soft break after every "/" inside a path, so a long run file name wraps
 *  at a directory boundary instead of being cut mid-token. Text unchanged. */
function withBreaks(text: string): ReactNode {
  // Split after each "/" (no lookbehind: older Safari can't parse one).
  const parts = text
    .split('/')
    .map((part, i, all) => (i < all.length - 1 ? `${part}/` : part));
  if (parts.length === 1) return text;
  return parts.map((part, i) => (
    // biome-ignore lint/suspicious/noArrayIndexKey: static split of a string
    <Fragment key={i}>
      {i > 0 ? <wbr /> : null}
      {part}
    </Fragment>
  ));
}

/**
 * One recorded output line. The leading run of spaces is its own span and the
 * line wraps with a hanging indent of the same width, so detail lines stay
 * under their verdict when they wrap. On phones the lead is hidden and the
 * indent capped (Harness.css): nothing is clipped at 390px. The trailing
 * newline is display:none, so the text (and a copy) stays verbatim.
 */
function OutputLine({ line, last }: { line: string; last: boolean }) {
  const lead = /^ */.exec(line)?.[0] ?? '';
  const rest = line.slice(lead.length);
  return (
    <span
      className={lineClass(line)}
      style={{ '--lead': `${lead.length}ch` } as CSSProperties}
    >
      {lead ? <span className="terminal__lead">{lead}</span> : null}
      {withBreaks(rest)}
      {last ? null : <span className="terminal__nl">{'\n'}</span>}
    </span>
  );
}

function Step({
  command,
  output,
  typing,
}: {
  command: string;
  output: string[];
  typing: boolean;
}) {
  return (
    <div className="terminal__step">
      <div className="terminal__command">
        <span className="terminal__prompt">{PROMPT}</span> {command}
        {typing ? <span className="terminal__caret amb" /> : null}
      </div>
      {output.length ? (
        <pre className="terminal__output">
          {output.map((line, lineIndex) => (
            <OutputLine
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed recording
              key={lineIndex}
              line={line}
              last={lineIndex === output.length - 1}
            />
          ))}
        </pre>
      ) : null}
    </div>
  );
}

/**
 * Types a recorded CLI session into a bare terminal once it scrolls into
 * view. `seek` (0–1) freezes the replay; reduced motion shows the final
 * transcript.
 *
 * The screen never scrolls under the visitor's finger: an invisible sizer
 * (the last step, laid out at the real width) gives the box exactly the
 * height of the eval check, and the live layer is clipped and pinned to its
 * newest line by script. So the finished (or frozen, or reduced-motion)
 * terminal always ends with both verdicts fully on screen, on any width.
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
  const paused = useMotionPaused();
  const frozen = reducedMotion || paused || seek !== null;
  const rootRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const [frame, setFrame] = useState<ReplayFrame>(() =>
    replayFrameAt(
      steps,
      timeline,
      frozen ? (seek ?? 1) * timeline.duration : headStart(timeline),
    ),
  );
  const elapsedRef = useRef(headStart(timeline));
  const currentRef = useRef(frame);
  currentRef.current = frame;

  // Mirrors data-live on the root so `.amb` carets blink only while on screen.
  useLive(rootRef);

  // Frozen output (reduced motion or ?replay=): show the requested frame.
  useEffect(() => {
    if (frozen) {
      elapsedRef.current = (seek ?? 1) * timeline.duration;
      setFrame(replayFrameAt(steps, timeline, elapsedRef.current));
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
    if (!currentRef.current.done) return;
    elapsedRef.current = 0;
    setFrame(replayFrameAt(steps, timeline, 0));
  };

  // Pin the live layer to its newest line (it is overflow: hidden, so only
  // this ever moves it), and fade its top edge once older lines are cut.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs per frame
  useEffect(() => {
    const live = liveRef.current;
    if (!live) return;
    live.scrollTop = live.scrollHeight;
    live.toggleAttribute('data-clipped', live.scrollTop > 0);
  }, [frame]);

  const shown = steps.slice(0, frame.step + 1);
  const lastStep = steps[steps.length - 1];
  const idleLine = (
    <div className="terminal__command terminal__idle" aria-hidden="true">
      <span className="terminal__prompt">{PROMPT}</span>{' '}
      <span className="terminal__caret amb" />
    </div>
  );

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
            // not `disabled`: that would drop the keyboard focus on press
            aria-disabled={!frame.done}
          >
            {t.terminal.replay}
          </button>
        ) : null}
      </div>
      <section
        className="terminal__screen"
        aria-label={t.terminal.transcript(title)}
        aria-busy={!frame.done}
      >
        {lastStep ? (
          <div className="terminal__sizer" aria-hidden="true">
            <Step
              command={lastStep.command}
              output={lastStep.output}
              typing={false}
            />
            {reducedMotion ? null : idleLine}
          </div>
        ) : null}
        <div ref={liveRef} className="terminal__live">
          {shown.map((step, index) => {
            const current = index === frame.step;
            return (
              <Step
                // biome-ignore lint/suspicious/noArrayIndexKey: fixed recording
                key={index}
                command={
                  current ? step.command.slice(0, frame.chars) : step.command
                }
                output={
                  current ? step.output.slice(0, frame.lines) : step.output
                }
                typing={current && !frame.done && frame.lines === 0}
              />
            );
          })}
          {frame.done && !reducedMotion ? idleLine : null}
        </div>
      </section>
    </div>
  );
}
