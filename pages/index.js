import Head from 'next/head';
import { useState } from 'react';
import { compare, defaults, formats } from '../fit.mjs';
import styles from '../fit.module.css';

const units = n => n.toFixed(2) + ' GiB';
const parts = [['weights', 'Weights'], ['cache', 'KV cache'], ['reserve', 'Overhead']];

function Row({ row, max }) {
  return (
    <article className={styles.row}>
      <div className={styles.line}>
        <strong>{row.name} <small>{row.paramsB}B</small></strong>
        <span className={row.fits ? styles.good : styles.bad}>
          {units(Math.abs(row.remaining))} {row.fits ? 'free' : 'over'}
        </span>
      </div>
      <div className={styles.line}>
        <div className={styles.track} aria-hidden="true">
          {parts.map(([key]) => <span key={key} className={styles[key]}
            style={{width: 100 * row[key] / max + '%'}} />)}
        </div>
        <b>{units(row.total)}</b>
      </div>
      <details>
        <summary>Memory breakdown</summary>
        <dl>{parts.map(([key, name]) => <div key={key}><dt>{name}</dt><dd>{units(row[key])}</dd></div>)}</dl>
      </details>
    </article>
  );
}

export default function Home() {
  const [applied, setApplied] = useState(defaults);
  const [rows, setRows] = useState(() => compare(defaults));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const max = Math.max(applied.memory, ...rows.map(row => row.total));

  async function submit(event) {
    event.preventDefault();
    const input = Object.fromEntries(Array.from(new FormData(event.currentTarget),
      ([key, value]) => [key, Number(value)]));
    setPending(true);
    setError('');
    try {
      const response = await fetch('/api/estimate', {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(input)
      });
      const data = await response.json();
      if (!response.ok) return setError(data.error || 'Check the settings.');
      setRows(data.results);
      setApplied(input);
    } catch {
      setError('Could not load estimates. Your last comparison is still visible.');
    } finally {
      setPending(false);
    }
  }

  return (
    <main className={styles.page}>
      <Head><title>Model Fit · GPU memory planner</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" /></Head>
      <header><b>◫ &nbsp; Model Fit</b><span>INFERENCE PLANNER</span></header>
      <h1>What fits on your GPU?</h1>
      <p>Compare four synthetic models. Estimate how context length and concurrent sessions change memory use.</p>
      <div className={styles.layout}>
        <form onSubmit={submit}>
          <fieldset disabled={pending}>
            <legend>Configuration</legend>
            <label>GPU memory (GiB)<input required name="memory" type="number" min="1" max="256" defaultValue={defaults.memory} /></label>
            <label>Weight precision<select name="bits" defaultValue={defaults.bits}>
              {formats.map(bits => <option key={bits} value={bits}>{bits} bit</option>)}
            </select></label>
            <label>Tokens per session<input required name="tokens" type="number" min="128" max="131072" defaultValue={defaults.tokens} /></label>
            <label>Concurrent sessions<input required name="sessions" type="number" min="1" max="32" defaultValue={defaults.sessions} /></label>
            <button>{pending ? 'Calculating…' : 'Compare models'}</button>
          </fieldset>
          {error && <p role="alert">{error}</p>}
        </form>
        <section aria-label="Model estimates">
          <h2 aria-live="polite">{rows.filter(r => r.fits).length} of {rows.length} fit in {applied.memory} GiB</h2>
          <small>{applied.bits}-bit weights · {applied.tokens} tokens · {applied.sessions} {applied.sessions === 1 ? 'session' : 'sessions'}</small>
          <div className={styles.legend}>
            {parts.map(([key, label]) => <span key={key}><i className={styles[key]} />{label}</span>)}
          </div>
          {rows.map(row => <Row key={row.name} row={row} max={max} />)}
        </section>
      </div>
      <footer>Estimates assume a 16-bit KV cache and reserve 1 GiB plus 10% of weight memory.
        Actual requirements depend on the inference engine, quantization format and workload.</footer>
    </main>
  );
}
