'use client';

import { useState, useRef } from 'react';

type Status = 'idle' | 'loading' | 'streaming' | 'done' | 'error';

export default function AIInsightsPanel() {
  const [status, setStatus] = useState<Status>('idle');
  const [text, setText] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  async function generate() {
    if (status === 'loading' || status === 'streaming') {
      abortRef.current?.abort();
      setStatus('idle');
      return;
    }

    setText('');
    setStatus('loading');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/ai/insights', {
        method: 'POST',
        signal: controller.signal,
      });

      if (!res.ok) throw new Error('Failed to fetch insights');
      if (!res.body) throw new Error('No response body');

      setStatus('streaming');
      const reader = res.body.getReader();
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setText((prev) => prev + decoder.decode(value, { stream: true }));
      }

      setStatus('done');
    } catch (err) {
      if ((err as Error).name === 'AbortError') {
        setStatus('idle');
      } else {
        setStatus('error');
      }
    }
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-zinc-300">AI Daily Summary</h2>
          <p className="text-xs text-zinc-500 mt-0.5">Powered by Claude</p>
        </div>
        <button
          onClick={generate}
          disabled={false}
          className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
            status === 'loading' || status === 'streaming'
              ? 'bg-zinc-700 text-zinc-300 hover:bg-zinc-600'
              : 'bg-amber-500 text-black hover:bg-amber-400'
          }`}
        >
          {status === 'loading' ? 'Thinking…' :
           status === 'streaming' ? 'Stop' :
           status === 'done' ? 'Regenerate' :
           'Generate Summary'}
        </button>
      </div>

      {status === 'idle' && (
        <p className="text-sm text-zinc-500 italic">
          Click Generate to get an AI-powered summary of today's sales performance.
        </p>
      )}

      {status === 'error' && (
        <p className="text-sm text-red-400">
          Failed to generate insights. Check your API key and try again.
        </p>
      )}

      {(status === 'streaming' || status === 'done') && text && (
        <div className="relative">
          <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">{text}</p>
          {status === 'streaming' && (
            <span className="inline-block w-1.5 h-4 bg-amber-400 animate-pulse ml-0.5 align-middle" />
          )}
        </div>
      )}
    </div>
  );
}
