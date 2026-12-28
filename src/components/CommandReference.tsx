import { useRef, useState } from 'react';
import { ArrowUpRight, Pencil, Play, Search, X } from 'lucide-react';
import { TERMINAL_COMMAND_DOCS, TERMINAL_COMMANDS_LIST } from '../engines/vfs';
import data from '../data/commandExamples.json';
import '../styles/commands.css';

const commands = TERMINAL_COMMANDS_LIST.map((name) => {
  const { description, usage } = TERMINAL_COMMAND_DOCS[name];
  const examples = data.examples.filter((item) => item.name === name);
  const keywords = [name, description, usage, ...examples.flatMap((x) => [x.task, x.command])]
    .join(' ')
    .toLowerCase();
  return { name, description, usage, examples, keywords };
});
const credits = import.meta.env.BASE_URL + 'community-credits.txt';

type Props = { run: (command: string) => void; prepare: (command: string) => void };

export function CommandReference({ run, prepare }: Props) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('ls');
  const search = useRef<HTMLInputElement>(null);
  const words = query.trim().toLowerCase().split(/\s+/);
  const matches = commands.filter((item) => words.every((word) => item.keywords.includes(word)));
  const active = matches.find((item) => item.name === selected) ?? matches[0];

  return (
    <section id="command-reference" aria-labelledby="reference-heading">
      <div className="reference-heading">
        <h2 id="reference-heading">Command reference</h2>
        <span>{data.examples.length} examples</span>
      </div>
      <div className="command-find">
        <Search size={18} />
        <input
          ref={search}
          type="search"
          placeholder="Find a command or task"
          aria-label="Search command reference"
          value={query}
          onChange={(e) => {
            const value = e.target.value;
            setQuery(value);
            setSelected(value.trim().toLowerCase() || 'ls');
          }}
        />
        {query && (
          <button
            aria-label="Clear command search"
            onClick={() => {
              setQuery('');
              setSelected('ls');
              search.current?.focus();
            }}
          >
            <X size={17} />
          </button>
        )}
      </div>
      <div role="status" className={matches.length ? 'sr-only' : 'reference-empty'}>
        {matches.length
          ? matches.length + ' commands found'
          : 'No match. Try “hidden files”, “memory” or “grep”.'}
      </div>
      {active && (
        <>
          <div className="reference-chips" role="group" aria-label="Select a command">
            {matches.map((item) => (
              <button
                key={item.name}
                title={item.description}
                aria-pressed={item === active}
                onClick={() => setSelected(item.name)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div className="command-guide">
            <div className="command-syntax">
              <code>{active.usage}</code>
              <button onClick={() => run('help ' + active.name)}>Show help</button>
            </div>
            <p>{active.description}</p>
            {active.examples.map(({ task, command }) => (
              <div className="command-example" key={command}>
                <p>{task}</p>
                <div>
                  <code>{command}</code>
                  <button
                    onClick={() => prepare(command)}
                    aria-label={'Edit ' + command}
                    title="Edit in the simulator"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    className="run-example"
                    onClick={() => run(command)}
                    aria-label={'Run ' + command}
                  >
                    <Play size={13} fill="currentColor" />
                    Run
                  </button>
                </div>
              </div>
            ))}
            {active.examples.length > 0 && (
              <div className="command-credit">
                <span>
                  Adapted for this simulator from{' '}
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      'https://github.com/tldr-pages/tldr/blob/' +
                      data.commit +
                      '/pages/' +
                      active.examples[0].source
                    }
                  >
                    tldr-pages <ArrowUpRight size={13} />
                  </a>
                </span>
                <a href={credits} target="_blank" rel="noreferrer">
                  CC BY 4.0
                </a>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
