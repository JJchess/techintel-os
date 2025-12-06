'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, ChevronUp, ExternalLink, Zap, ArrowRight, Sparkles } from 'lucide-react';
import AddToMemoryButton from './AddToMemoryButton';

interface NewsCardProps {
  title: string;
  summary: string;
  url: string;
  source: string;
  category: string;
  insight?: string;
  date?: string;
}

export default function NewsCard({ title, summary, url, source, category, insight, date }: NewsCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <motion.div 
      layout
      className={`group relative p-4 rounded-xl border transition-all duration-300 ${
        isExpanded 
        ? 'bg-white/5 border-purple-500/30 shadow-[0_0_30px_-10px_rgba(168,85,247,0.15)]' 
        : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
      }`}
    >
      {/* Header / Main Content (Always Visible) */}
      <div 
        className="cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/10 text-gray-400 group-hover:text-cyan-400 transition-colors">
                {source}
              </span>
              {date && <span className="text-[10px] text-gray-600">{date}</span>}
            </div>
            <h3 className={`font-medium text-sm leading-relaxed transition-colors ${isExpanded ? 'text-white' : 'text-gray-200 group-hover:text-white'}`}>
              {title}
            </h3>
          </div>
          
          {/* Expand Toggle Icon */}
          <div className={`p-1 rounded-full transition-colors ${isExpanded ? 'bg-white/10 text-white' : 'text-gray-600 group-hover:text-gray-400'}`}>
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>

        {/* Short Summary (Visible when collapsed, hidden/replaced when expanded if needed, but let's keep it for context) */}
        {!isExpanded && (
            <p className="mt-2 text-xs text-gray-500 line-clamp-2 leading-relaxed">
                {summary}
            </p>
        )}
      </div>

      {/* Expanded Deep Dive Section */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="pt-4 mt-4 border-t border-white/10 space-y-4">
                
                {/* 1. The "Why it matters" Section (AI Insight Simulation) */}
                <div className="bg-purple-500/5 border border-purple-500/10 rounded-lg p-3">
                    <div className="flex items-center gap-2 mb-2">
                        <Sparkles className="w-3 h-3 text-purple-400" />
                        <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider">Why It Matters</span>
                    </div>
                    <p className="text-xs text-gray-300 leading-relaxed">
                        {insight || (summary.length > 50 ? summary : "Analyzing impact...")}
                    </p>
                </div>

                {/* 2. Action & Metadata */}
                <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2">
                        <AddToMemoryButton 
                            content={`${title}: ${summary}`} 
                            sourceUrl={url} 
                            category={category}
                            title={title}
                        />
                        <a 
                            href={url} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-400 hover:text-white transition-colors"
                        >
                            Read Source <ExternalLink className="w-3 h-3" />
                        </a>
                    </div>
                    
                    {/* Optional: "Analyze" button to trigger a deeper chat */}
                    {/* <button className="text-[10px] text-gray-500 hover:text-cyan-400 flex items-center gap-1 transition-colors">
                        Ask Analyst <ArrowRight className="w-3 h-3" />
                    </button> */}
                </div>

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

