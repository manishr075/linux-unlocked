import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Play, RotateCcw } from 'lucide-react';
import { lessonChecks } from '../data/lessonChecks';
import { createInitialVfs, executeShellCommand } from '../engines/vfs';

export function LessonCheck({ moduleId }: { moduleId: string }) {
  const check = lessonChecks[moduleId];
  const [answer, setAnswer] = useState<number | null>(null);
  const [output, setOutput] = useState<string[] | null>(null);
  if (!check) return null;

  function run() {
    // Examples have a fresh filesystem so they also work after editing the shared playground.
    const { result } = executeShellCommand(check.command, {
      vfs: createInitialVfs(),
      cwd: '/home/learner',
      history: [],
    });
    setOutput(result.output);
  }

  return (
    <section className="lesson-check" aria-labelledby="check-question">
      <div className="chapter-label">Check your understanding</div>
      <h3 id="check-question">{check.question}</h3>
      <div className="check-options" role="group" aria-labelledby="check-question">
        {check.answers.map((option, i) => (
          <button
            key={option}
            type="button"
            aria-pressed={answer === i}
            data-result={answer !== i ? undefined : i === check.correct ? 'correct' : 'retry'}
            onClick={() => setAnswer(i)}
          >
            <span>{String.fromCharCode(65 + i)}</span>
            {option}
            {answer === i && (i === check.correct ? <Check size={17} /> : <RotateCcw size={16} />)}
          </button>
        ))}
      </div>
      <div role="status">
        {answer !== null && (
          <p>
            <strong>{answer === check.correct ? 'Correct. ' : 'Try again. '}</strong>
            {check.why}
          </p>
        )}
      </div>
      <div className="check-demo">
        <code>$ {check.command}</code>
        <button type="button" onClick={run}>
          <Play size={14} /> Run example
        </button>
      </div>
      <div aria-live="polite">
        {output && (
          <>
            <pre>{output.join('\n')}</pre>
            <p>{check.observe}</p>
            <Link className="inline-link" to={'/terminal?run=' + encodeURIComponent(check.command)}>
              Open in playground <ArrowUpRight size={16} />
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
