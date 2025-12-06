'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Trend } from '@/agents/types';

interface RadarChartProps {
  trends: Trend[];
}

export default function RadarChart({ trends }: RadarChartProps) {
  const [selectedTrend, setSelectedTrend] = useState<Trend | null>(null);

  return (
    <div className="relative w-full max-w-2xl mx-auto aspect-square flex items-center justify-center">
      {/* Radar Grid */}
      <div className="absolute inset-0 rounded-full border border-cyan-500/20" />
      <div className="absolute inset-[15%] rounded-full border border-cyan-500/20" />
      <div className="absolute inset-[30%] rounded-full border border-cyan-500/20" />
      <div className="absolute inset-0 bg-[radial-gradient(circle,rgba(0,255,255,0.05)_0%,transparent_70%)]" />
      
      {/* Scanning Line Animation */}
      <motion.div
        className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0deg,transparent_90deg,rgba(0,255,255,0.1)_360deg)]"
        animate={{ rotate: 360 }}
        transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
      />

      {/* Trends */}
      {trends.map((trend, index) => {
        // Angle distribution
        const angle = (index / trends.length) * 2 * Math.PI;
        
        // Radius calculation: High Total Score = Closer to center (Hotter)
        const totalScore = trend.totalScore || 50;
        const radiusPercent = 42 - (totalScore * 0.35); // 100 score -> ~7% radius, 0 score -> 42% radius
        
        const x = Math.cos(angle) * radiusPercent;
        const y = Math.sin(angle) * radiusPercent;

        // Visualization Mapping based on Novelty
        // High Novelty = Purple/Pink, Low Novelty = Cyan/Blue
        // High Novelty = Larger pulse
        const novelty = trend.noveltyScore || 50;
        const isHighNovelty = novelty > 80;
        
        const colorClass = isHighNovelty ? 'bg-fuchsia-400 shadow-[0_0_15px_fuchsia]' : 'bg-cyan-400 shadow-[0_0_10px_cyan]';
        const borderClass = isHighNovelty ? 'border-fuchsia-200' : 'border-cyan-200';

        return (
          <motion.div
            key={trend.name}
            className="absolute w-4 h-4 -ml-2 -mt-2 cursor-pointer z-10"
            style={{ 
              left: `${50 + x}%`, 
              top: `${50 + y}%` 
            }}
            whileHover={{ scale: 1.5 }}
            onClick={() => setSelectedTrend(trend)}
          >
            <div className="relative w-full h-full">
               {/* Ping Animation - Faster for high growth items? */}
               <span className={`absolute inset-0 rounded-full animate-ping opacity-75 ${isHighNovelty ? 'bg-fuchsia-500' : 'bg-cyan-500'}`} />
               <span className={`relative inline-flex rounded-full h-4 w-4 border-2 border-black ${colorClass}`} />
            </div>
            
            {/* Label */}
            <div className="absolute left-6 top-1/2 -translate-y-1/2 whitespace-nowrap hidden sm:block pointer-events-none">
                <span className={`text-xs font-medium px-2 py-1 rounded backdrop-blur-sm border ${borderClass} bg-black/60 ${isHighNovelty ? 'text-fuchsia-200' : 'text-cyan-200'}`}>
                    {trend.name}
                </span>
            </div>
          </motion.div>
        );
      })}

       {/* Detail Popup */}
       {selectedTrend && (
        <div className="absolute inset-0 z-20 flex items-center justify-center pointer-events-none">
            <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-black/80 backdrop-blur-xl border border-white/20 p-6 rounded-2xl max-w-xs pointer-events-auto text-center shadow-2xl"
            >
                <h3 className="text-xl font-bold text-white mb-2">{selectedTrend.name}</h3>
                <p className="text-sm text-gray-300 mb-4">{selectedTrend.description}</p>
                
                <div className="grid grid-cols-2 gap-3 text-xs mb-4">
                    <div className="bg-white/10 p-2 rounded flex flex-col gap-1">
                        <span className="text-gray-400 uppercase tracking-wider text-[10px]">Growth</span>
                        <span className="text-green-400 font-mono text-lg">{selectedTrend.growthScore}</span>
                    </div>
                    <div className="bg-white/10 p-2 rounded flex flex-col gap-1">
                        <span className="text-gray-400 uppercase tracking-wider text-[10px]">Novelty</span>
                        <span className={`font-mono text-lg ${selectedTrend.noveltyScore && selectedTrend.noveltyScore > 80 ? 'text-fuchsia-400' : 'text-cyan-400'}`}>
                            {selectedTrend.noveltyScore}
                        </span>
                    </div>
                </div>
                
                <button 
                    onClick={(e) => { e.stopPropagation(); setSelectedTrend(null); }}
                    className="w-full py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-gray-300 transition-colors"
                >
                    Close
                </button>
            </motion.div>
        </div>
       )}
    </div>
  );
}
