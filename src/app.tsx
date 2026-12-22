import {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {fixture, HEADER, PAGE_SIZE, total, type Mode, type Row} from './data.ts';

type Report = { status: number; count: string | null; rows: Row[] };
const api = document.body.dataset.api;
const isLive = Boolean(api);
function pages(value: string|null) {
  if (value === null || !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value))) return null;
  return Math.ceil(Number(value)/PAGE_SIZE);
}
function App() {
  const [mode, setMode] = useState<Mode>('hidden');
  const [page, setPage] = useState(1);
  const [run, setRun] = useState(0);
  const [report, setReport] = useState<Report|null>(null);
  const [error, setError] = useState('');
  function choose(next: Mode) {
    if (next === mode && page === 1) return;
    setReport(null); setMode(next); setPage(1);
  }
  function navigate(next: number) {
    setReport(null); setPage(next);
  }
  useEffect(() => {
    const controller = new AbortController();
    async function read(): Promise<Report> {
      if (!api) return {status:200,count:mode==='exposed'?String(total):null,rows:fixture(page)};
      const reply = await fetch(api + '/orders?page='+page+'&mode='+mode,
        {signal:controller.signal, mode:'cors', credentials:'omit'});
      if (!reply.ok) throw new Error('The local API returned HTTP '+reply.status+'.');
      return {status:reply.status,count:reply.headers.get(HEADER),rows:await reply.json()};
    }
    setError('');
    read().then(value => {
      if(!controller.signal.aborted) setReport(value);
    }).catch(() => {
      if(!controller.signal.aborted) setError('Could not read the loopback API. Check the local server, then retry.');
    });
    return () => controller.abort();
  }, [mode,page,run]);
  const pageCount = pages(report?.count ?? null);
  const shown = report !== null;
  const hasCount = pageCount !== null;
  return <main>
    <div className="top"><span className="mark" aria-hidden="true">▦</span><span>Frontend contract labs / 01</span><span className="pill">{isLive ? 'Live loopback' : 'Offline simulation'}</span></div>
    <header>
      <p className="eyebrow">BROWSER ↔ API CONTRACT</p>
      <h1>Pagination<br/>Header Check<span>.</span></h1>
      <p className="intro">A successful response can still leave your table without a total. Change one response header and watch what browser JavaScript can read.</p>
    </header>
    <aside className="notice">{isLive ? <>Real fetch in your browser. The demo and mock API run on separate loopback ports.</> : <>This portable preview simulates the result; it makes no HTTP requests. Run the source ZIP for a real browser check on two local origins.</>}</aside>
    <section className="cases" aria-label="Select fixture">
      <button type="button" aria-pressed={mode==='hidden'} onClick={()=>choose('hidden')}><span>01</span><strong>Header not exposed</strong><small>Baseline fixture</small></button>
      <button type="button" aria-pressed={mode==='exposed'} onClick={()=>choose('exposed')}><span>02</span><strong>Header exposed</strong><small>One-header change</small></button>
    </section>
    <section className="metrics" aria-label="Observed result" aria-live="polite">
      <article><span>HTTP status</span><strong data-testid="http">{report?.status ?? '…'}</strong></article>
      <article><span>Count visible to JavaScript</span><strong data-testid="browser-count">{shown ? report.count ?? 'null' : '…'}</strong></article>
      <article><span>Total pages</span><strong data-testid="total-pages">{shown ? pageCount ?? 'Unknown' : '…'}</strong></article>
    </section>
    <div className="detail">
      <section className="panel" aria-labelledby="orders">
        <h2 id="orders">Orders <span>SYNTHETIC DATA</span></h2>
        {error ? <div role="alert">{error} <button className="nav" onClick={()=>setRun(run+1)}>Retry</button></div> : null}
        <table aria-label="Synthetic orders"><thead><tr><th scope="col">Order</th><th scope="col">Customer</th><th scope="col">Status</th></tr></thead><tbody>
          {report?.rows.map(row=><tr key={row.id}><td>{row.id}</td><td>{row.customer}</td><td>{row.state}</td></tr>)}
        </tbody></table>
        <div className="controls">
          <button type="button" className="nav" disabled={!shown || page<=1} onClick={()=>navigate(page-1)}>Previous</button>
          <span data-testid="position">Page {page}{hasCount ? ' of '+pageCount : ''}</span>
          <button type="button" className="nav" disabled={!shown || !hasCount || page>=pageCount} onClick={()=>navigate(page+1)}>Next</button>
        </div>
      </section>
      <section className="panel" aria-labelledby="why">
        <h2 id="why">What changed?</h2>
        <p>Both fixtures send the same order data and count for a given page. The exposed fixture explicitly lists the custom header for this allowed origin.</p>
        <pre data-testid="fixture-headers" aria-label="Expected fixture response headers"><code>X-Total-Count: {total}{mode==='exposed' ? '\nAccess-Control-Expose-Headers: X-Total-Count' : '\n# No expose-headers entry'}</code></pre>
        <small>Expected server configuration, not raw headers read by the dashboard.</small>
        <p data-testid="diagnosis">{!shown ? 'Waiting for the local fixture…' : hasCount ? 'Browser JavaScript can now read the total. The paginator computes actual page count, including a partial last page.' : 'The first page loaded, but no readable count is available. The lab leaves total pages unknown instead of guessing.'}</p>
      </section>
    </div>
    <footer>Built for a reproducible local test. No proxy, login, telemetry, or production endpoints.</footer>
  </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
