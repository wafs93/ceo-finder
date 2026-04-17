import { useState, useRef, useCallback } from 'react'
import Head from 'next/head'

const EXAMPLES = [
  'zachary@playvs.com',
  'mhaid@clinecellars.com',
  'ahunter@springboardhospitality.com',
  'julia.mccaffrey@clasp.com',
  'alexa.hughey@newedgegrowth.com',
  'ssieja@machnetworks.com',
  'scollins@hc-compliance-solutions.com',
  'sam.townsend@bweventstech.com',
  'ali.lashgari@miq.org',
]

const BATCH = 4

function getDomain(email) {
  return email.split('@')[1] || email
}

function parseEmails(raw) {
  return [...new Set(
    raw.split(/[\n,;]+/)
      .map(s => s.trim().toLowerCase())
      .filter(s => s.includes('@') && s.includes('.'))
  )]
}

function StatusDot({ status }) {
  const colors = {
    queued: '#555',
    running: '#f5c542',
    done: '#c8f560',
    error: '#ff4444',
  }
  return (
    <span style={{
      display: 'inline-block',
      width: 8,
      height: 8,
      borderRadius: '50%',
      background: colors[status] || '#555',
      boxShadow: status === 'running' ? '0 0 6px #f5c542' : status === 'done' ? '0 0 6px #c8f560' : 'none',
      flexShrink: 0,
      marginTop: 5,
      animation: status === 'running' ? 'pulse 1s ease-in-out infinite' : 'none'
    }} />
  )
}

export default function Home() {
  const [input, setInput] = useState('')
  const [results, setResults] = useState([])
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const abortRef = useRef(false)

  const updateResult = useCallback((i, patch) => {
    setResults(prev => {
      const next = [...prev]
      next[i] = { ...next[i], ...patch }
      return next
    })
  }, [])

  async function start() {
    const emails = parseEmails(input)
    if (!emails.length) return
    abortRef.current = false
    setRunning(true)
    setDone(false)

    const initial = emails.map(email => ({
      email,
      domain: getDomain(email),
      status: 'queued',
      company: '',
      ceo: '',
      title: '',
      confidence: ''
    }))
    setResults(initial)

    for (let i = 0; i < emails.length; i += BATCH) {
      if (abortRef.current) break
      const slice = emails.slice(i, i + BATCH)

      slice.forEach((_, j) => updateResult(i + j, { status: 'running' }))

      await Promise.all(slice.map(async (email, j) => {
        try {
          const res = await fetch('/api/lookup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
          })
          const data = await res.json()
          if (data.error) throw new Error(data.error)
          updateResult(i + j, {
            status: 'done',
            company: data.company_name || getDomain(email),
            ceo: data.ceo_name || 'Not found',
            title: data.title || '',
            confidence: data.confidence || 'high'
          })
        } catch {
          updateResult(i + j, { status: 'error', ceo: 'Not found', company: getDomain(email) })
        }
      }))
    }

    setRunning(false)
    setDone(true)
  }

  function stop() {
    abortRef.current = true
    setRunning(false)
  }

  function reset() {
    abortRef.current = true
    setRunning(false)
    setDone(false)
    setResults([])
    setInput('')
  }

  function getFirstName(email) {
    const local = email.split('@')[0]
    const name = local.split(/[._-]/)[0]
    return name.charAt(0).toUpperCase() + name.slice(1)
  }

  function getNotepadText() {
    return results
      .filter(r => r.status === 'done' || r.status === 'error')
      .map(r => `${r.ceo !== 'Not found' ? r.ceo : '(CEO not found)'}\n${getFirstName(r.email)}\n${r.email}`)
      .join('\n\n')
  }

  function copyNotepad() {
    navigator.clipboard.writeText(getNotepadText())
  }

  function downloadTxt() {
    const text = getNotepadText()
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'ceo-list.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  function copyCSV() {
    const header = 'Email,Domain,Company,CEO,Title,Confidence\n'
    const rows = results.map(r =>
      `"${r.email}","${r.domain}","${r.company}","${r.ceo}","${r.title}","${r.confidence}"`
    ).join('\n')
    navigator.clipboard.writeText(header + rows)
  }

  const total = results.length
  const foundCount = results.filter(r => r.status === 'done' && r.ceo !== 'Not found').length
  const errorCount = results.filter(r => r.status === 'error' || r.ceo === 'Not found').length
  const doneCount = results.filter(r => r.status === 'done' || r.status === 'error').length
  const pct = total ? Math.round((doneCount / total) * 100) : 0

  return (
    <>
      <Head>
        <title>CEO Finder — Email Intelligence</title>
        <meta name="description" content="Find the CEO behind any business email automatically" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
        @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes scanline { 0%{transform:translateY(-100%)} 100%{transform:translateY(100vh)} }
        .row-anim { animation: fadeIn 0.3s ease forwards; }
        .btn { cursor:pointer; border:none; font-family:var(--font-mono); font-size:13px; padding:10px 20px; border-radius:4px; transition:all 0.15s; }
        .btn-primary { background:var(--accent); color:#000; font-weight:500; }
        .btn-primary:hover { background:var(--accent2); transform:translateY(-1px); }
        .btn-primary:disabled { opacity:0.4; cursor:not-allowed; transform:none; }
        .btn-ghost { background:transparent; color:var(--text2); border:1px solid var(--border); }
        .btn-ghost:hover { border-color:var(--border2); color:var(--text); }
        .btn-red { background:transparent; color:var(--red); border:1px solid #ff444433; }
        .btn-red:hover { background:#ff444411; }
        textarea { width:100%; background:var(--surface); border:1px solid var(--border); border-radius:6px; color:var(--text); font-family:var(--font-mono); font-size:13px; padding:14px; resize:vertical; min-height:160px; outline:none; line-height:1.7; transition:border 0.2s; }
        textarea:focus { border-color:var(--border2); }
        textarea::placeholder { color:var(--text3); }
        .table-wrap { overflow-x:auto; }
        table { width:100%; border-collapse:collapse; font-size:13px; }
        th { text-align:left; color:var(--text3); font-weight:400; font-size:11px; letter-spacing:0.08em; padding:8px 12px; border-bottom:1px solid var(--border); }
        td { padding:10px 12px; border-bottom:1px solid var(--border); vertical-align:top; }
        tr:last-child td { border-bottom:none; }
        tr:hover td { background:var(--surface2); }
        .tag { display:inline-block; font-size:10px; padding:2px 7px; border-radius:3px; letter-spacing:0.04em; }
        .tag-high { background:#c8f56020; color:#c8f560; }
        .tag-low { background:#f5c54220; color:#f5c542; }
        .tag-err { background:#ff444420; color:#ff4444; }
      `}</style>

      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

        {/* Header */}
        <header style={{ borderBottom: '1px solid var(--border)', padding: '20px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, height: 32, background: 'var(--accent)', borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#000" strokeWidth="2.5" strokeLinecap="round">
                <circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
              </svg>
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-head)', fontSize: 18, fontWeight: 700, letterSpacing: '-0.02em', color: 'var(--text)' }}>CEO Finder</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>powered by OpenRouter + Perplexity</div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {done && results.length > 0 && (
              <button className="btn btn-ghost" onClick={copyCSV} style={{ fontSize: 12 }}>
                export CSV
              </button>
            )}
            {results.length > 0 && (
              <button className="btn btn-red" onClick={reset} style={{ fontSize: 12 }}>
                reset
              </button>
            )}
          </div>
        </header>

        <main style={{ flex: 1, maxWidth: 900, width: '100%', margin: '0 auto', padding: '40px 24px' }}>

          {/* Hero */}
          {results.length === 0 && (
            <div style={{ marginBottom: 40 }}>
              <h1 style={{ fontFamily: 'var(--font-head)', fontSize: 'clamp(32px,6vw,56px)', fontWeight: 800, lineHeight: 1.05, letterSpacing: '-0.03em', marginBottom: 16 }}>
                Find the CEO<br />
                <span style={{ color: 'var(--accent)' }}>behind any email.</span>
              </h1>
              <p style={{ color: 'var(--text2)', fontSize: 15, lineHeight: 1.7, maxWidth: 520 }}>
                Paste up to 400 business email addresses. The AI agent searches the web for each company's CEO and returns a clean report.
              </p>
            </div>
          )}

          {/* Input area */}
          {results.length === 0 && (
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <label style={{ fontSize: 12, color: 'var(--text3)', letterSpacing: '0.06em' }}>EMAIL ADDRESSES</label>
                <button className="btn btn-ghost" style={{ fontSize: 11, padding: '5px 12px' }} onClick={() => setInput(EXAMPLES.join('\n'))}>
                  load examples
                </button>
              </div>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder={'zachary@playvs.com\nmhaid@clinecellars.com\nahunter@springboardhospitality.com\n...'}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 }}>
                <span style={{ fontSize: 12, color: 'var(--text3)' }}>
                  {parseEmails(input).length > 0 ? `${parseEmails(input).length} emails detected` : 'one email per line'}
                </span>
                <button className="btn btn-primary" onClick={start} disabled={running || parseEmails(input).length === 0}>
                  {running ? 'searching...' : `find CEOs →`}
                </button>
              </div>
            </div>
          )}

          {/* Progress */}
          {results.length > 0 && (
            <>
              {/* Stats */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
                {[
                  { label: 'Total', val: total, color: 'var(--text)' },
                  { label: 'Found', val: foundCount, color: 'var(--accent)' },
                  { label: 'Not found', val: errorCount, color: 'var(--red)' },
                  { label: 'Progress', val: `${pct}%`, color: 'var(--yellow)' },
                ].map(s => (
                  <div key={s.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 6, padding: '12px 20px', minWidth: 90 }}>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4, letterSpacing: '0.06em' }}>{s.label}</div>
                    <div style={{ fontSize: 24, fontWeight: 700, fontFamily: 'var(--font-head)', color: s.color }}>{s.val}</div>
                  </div>
                ))}

                {running && (
                  <div style={{ display: 'flex', alignItems: 'center', marginLeft: 'auto' }}>
                    <button className="btn btn-red" onClick={stop} style={{ fontSize: 12 }}>stop</button>
                  </div>
                )}
              </div>

              {/* Progress bar */}
              {running && (
                <div style={{ height: 3, background: 'var(--border)', borderRadius: 2, marginBottom: 24, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${pct}%`, background: 'var(--accent)', borderRadius: 2, transition: 'width 0.4s ease', boxShadow: '0 0 8px var(--accent)' }} />
                </div>
              )}

              {/* Results table */}
              <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden' }}>
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: 28 }}>#</th>
                        <th>EMAIL</th>
                        <th>COMPANY</th>
                        <th>CEO / FOUNDER</th>
                        <th>TITLE</th>
                        <th style={{ width: 80 }}>CONF.</th>
                      </tr>
                    </thead>
                    <tbody>
                      {results.map((r, i) => (
                        <tr key={r.email} className="row-anim" style={{ animationDelay: `${Math.min(i * 30, 300)}ms` }}>
                          <td style={{ color: 'var(--text3)', fontSize: 11 }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                              <StatusDot status={r.status} />
                            </div>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text2)', maxWidth: 200, wordBreak: 'break-all' }}>{r.email}</td>
                          <td style={{ color: 'var(--text2)', fontSize: 13 }}>{r.company || r.domain}</td>
                          <td style={{ fontWeight: r.ceo && r.ceo !== 'Not found' ? 500 : 400, color: r.ceo === 'Not found' ? 'var(--text3)' : 'var(--text)', fontFamily: r.status === 'running' ? 'var(--font-mono)' : 'inherit', fontSize: r.status === 'running' ? 11 : 14 }}>
                            {r.status === 'running' ? (
                              <span style={{ color: 'var(--yellow)' }}>searching...</span>
                            ) : r.status === 'queued' ? (
                              <span style={{ color: 'var(--text3)' }}>queued</span>
                            ) : r.ceo || '—'}
                          </td>
                          <td style={{ fontSize: 12, color: 'var(--text3)' }}>{r.title}</td>
                          <td>
                            {r.status === 'done' && r.ceo !== 'Not found' && (
                              <span className={`tag tag-${r.confidence === 'high' ? 'high' : 'low'}`}>{r.confidence}</span>
                            )}
                            {(r.status === 'error' || r.ceo === 'Not found') && r.status !== 'queued' && r.status !== 'running' && (
                              <span className="tag tag-err">N/A</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {done && (
                <>
                  <div style={{ marginTop: 32 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                      <div>
                        <span style={{ fontSize: 12, letterSpacing: '0.06em', color: 'var(--text3)' }}>NOTEPAD FORMAT</span>
                        <span style={{ fontSize: 11, color: 'var(--text3)', marginLeft: 10 }}>CEO name on top · email below</span>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={copyNotepad}>copy all</button>
                        <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={downloadTxt}>download .txt</button>
                        <button className="btn btn-ghost" style={{ fontSize: 12 }} onClick={copyCSV}>export CSV</button>
                      </div>
                    </div>
                    <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '20px 24px', lineHeight: 1.8, maxHeight: 420, overflowY: 'auto', userSelect: 'text', cursor: 'text' }}>
                      {results.filter(r => r.status === 'done' || r.status === 'error').map((r, i) => (
                        <div key={r.email} style={{ marginBottom: 24 }}>
                          <div style={{ fontWeight: 700, color: r.ceo !== 'Not found' ? 'var(--text)' : 'var(--text3)', fontSize: 16, fontFamily: 'var(--font-head)', letterSpacing: '-0.01em' }}>
                            {r.ceo !== 'Not found' ? r.ceo : '(CEO not found)'}
                          </div>
                          <div style={{ color: 'var(--text2)', fontSize: 14 }}>
                            {r.email.split('@')[0].split(/[._-]/)[0].charAt(0).toUpperCase() + r.email.split('@')[0].split(/[._-]/)[0].slice(1)}
                          </div>
                          <div style={{ color: '#c8a84b', fontSize: 14, fontFamily: 'var(--font-mono)' }}>{r.email}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div style={{ marginTop: 16, display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
                    <button className="btn btn-primary" onClick={reset}>search new batch →</button>
                  </div>
                </>
              )}
            </>
          )}
        </main>

        <footer style={{ borderTop: '1px solid var(--border)', padding: '16px 32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontSize: 11, color: 'var(--text3)' }}>CEO Finder — AI-powered email intelligence</span>
          <span style={{ fontSize: 11, color: 'var(--text3)' }}>OpenRouter · Perplexity Sonar</span>
        </footer>
      </div>
    </>
  )
}
