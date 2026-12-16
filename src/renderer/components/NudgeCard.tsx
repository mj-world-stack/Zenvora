import { useEffect, useState } from 'react';

type Nudge = { file: string; line: number; problem: string; original: string; fix: string };

export default function NudgeCard() {
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const [note, setNote] = useState('');
  const [canUndo, setCanUndo] = useState(false);
  const [working, setWorking] = useState(false);
  const api = (window as any).electronAPI;

  useEffect(() => {
    api?.fixPending?.().then((n: Nudge | null) => {
      if (n) setNudge(n);
    });
    const off = api?.onCodeNudge?.((n: Nudge) => {
      setNudge(n);
      setNote('');
      setCanUndo(false);
    });
    const timer = setInterval(() => {
      api?.fixPending?.().then((n: Nudge | null) => {
        if (n) setNudge((cur) => cur ?? n);
      });
    }, 2000);
    return () => {
      off?.();
      clearInterval(timer);
    };
  }, []);

  const apply = async () => {
    if (working) return;
    setWorking(true);
    const res = await api.fixApply();
    setNote(res.msg);
    setCanUndo(!!res.ok);
    setNudge(null);
    setWorking(false);
  };

  const dismiss = async () => {
    await api.fixDismiss();
    setNudge(null);
    setNote('');
  };

  const undo = async () => {
    const res = await api.fixUndo();
    setNote(res.msg);
    setCanUndo(false);
  };

  if (!nudge && !note) return null;

  const box: React.CSSProperties = {
    border: '1px solid var(--line)',
    borderRadius: 12,
    padding: 12,
    margin: '8px 0',
    background: 'var(--input)',
    color: 'var(--fg)',
    fontSize: 13.5,
  };
  const code: React.CSSProperties = {
    fontFamily: 'ui-monospace, Menlo, monospace',
    fontSize: 12.5,
    padding: '4px 8px',
    borderRadius: 6,
    margin: '4px 0',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-all',
  };
  const btn: React.CSSProperties = {
    border: '1px solid var(--line)',
    borderRadius: 8,
    padding: '5px 12px',
    marginRight: 8,
    cursor: 'pointer',
    background: 'transparent',
    color: 'var(--fg)',
    fontSize: 13,
  };

  return (
    <div style={box}>
      {nudge && (
        <>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>
            {nudge.file} : line {nudge.line}
          </div>
          <div style={{ marginBottom: 6 }}>{nudge.problem}</div>
          <div style={{ ...code, background: 'rgba(220,60,60,0.15)' }}>- {nudge.original.trim()}</div>
          <div style={{ ...code, background: 'rgba(60,180,90,0.15)' }}>+ {nudge.fix.trim()}</div>
          <div style={{ marginTop: 8 }}>
            <button style={{ ...btn, fontWeight: 600 }} onClick={apply} disabled={working}>
              Fix chey
            </button>
            <button style={btn} onClick={dismiss}>
              Vaddu
            </button>
          </div>
        </>
      )}
      {note && (
        <div>
          {note}
          {canUndo && (
            <button style={{ ...btn, marginLeft: 8, marginRight: 0 }} onClick={undo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
