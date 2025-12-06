'use client';

import { useState } from 'react';
import { RefreshCw, Zap, Play } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function BriefingTrigger() {
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'generating' | 'complete' | 'error'>('idle');
  const router = useRouter();

  const handleGenerate = async () => {
    setLoading(true);
    setStatus('generating');
    try {
      const res = await fetch('/api/trigger', { method: 'POST' });
      if (!res.ok) throw new Error('Generation failed');
      
      setStatus('complete');
      // Reload the page to fetch the new data
      router.refresh();
      // Force a hard reload to ensure data is picked up if router.refresh is stuck
      setTimeout(() => window.location.reload(), 500);
    } catch (e) {
      console.error(e);
      setStatus('error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 mt-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <button
        onClick={handleGenerate}
        disabled={loading}
        className={`
          group relative px-6 py-3 rounded-full font-medium text-sm transition-all duration-300
          flex items-center gap-2
          ${loading 
            ? 'bg-gray-800/50 text-gray-400 cursor-wait' 
            : 'bg-cyan-500 hover:bg-cyan-400 text-black shadow-[0_0_20px_-5px_rgba(6,182,212,0.5)] hover:shadow-[0_0_30px_-5px_rgba(6,182,212,0.7)]'
          }
        `}
      >
        {loading ? (
          <>
            <RefreshCw className="w-4 h-4 animate-spin" />
            <span>Generating Intelligence...</span>
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-current" />
            <span>Initialize System</span>
          </>
        )}
      </button>

      {status === 'generating' && (
        <p className="text-xs text-cyan-400 animate-pulse">
          Parsing RSS feeds, running classification, and analyzing trends...
        </p>
      )}
      
      {status === 'error' && (
        <p className="text-xs text-red-400">
          Initialization failed. Please check logs or try again.
        </p>
      )}
    </div>
  );
}

