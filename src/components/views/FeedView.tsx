'use client';

import { Briefing, Trend } from "@/agents/types";
import NewsCard from "@/components/NewsCard";
import RadarChart from "@/components/RadarChart";
import AddToMemoryButton from "@/components/AddToMemoryButton";
import { Zap, TrendingUp, Building2, FlaskConical } from "lucide-react";

interface FeedViewProps {
  briefing: Briefing;
}

export default function FeedView({ briefing }: FeedViewProps) {
  return (
    <div className="h-full flex gap-6 overflow-hidden">
      {/* Left Column: The Feed (Scrollable) */}
      <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-8 pb-20">
        
        {/* 1. Hero Section (Daily Topic) */}
        <section className="space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/20 text-[10px] text-cyan-400 uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            Daily Intelligence
          </div>
          <h1 className="text-2xl md:text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-b from-white to-white/60 leading-tight">
            {briefing.dailyTopic}
          </h1>
          <p className="text-sm text-gray-400">{briefing.date}</p>
        </section>

        {/* 2. Opportunity Highlight (Insert early for visibility) */}
        <section>
             <div className="glass-panel rounded-2xl p-5 relative overflow-hidden group border-yellow-500/20 hover:border-yellow-500/40 transition-colors">
                 <div className="absolute -right-10 -top-10 w-32 h-32 bg-yellow-500/10 rounded-full blur-3xl group-hover:bg-yellow-500/20 transition-all" />
                 <div className="flex items-center gap-2 text-yellow-400 mb-3 relative z-10">
                    <Zap className="w-5 h-5" />
                    <h2 className="font-semibold tracking-wide text-sm">TOP OPPORTUNITY</h2>
                </div>
                
                <div className="flex justify-between items-start relative z-10">
                    <div className="space-y-2 flex-1 mr-4">
                        <h3 className="font-bold text-yellow-200 text-lg">{briefing.opportunities[0].sector}</h3>
                        <p className="text-sm text-yellow-100/80 leading-relaxed">{briefing.opportunities[0].description}</p>
                    </div>
                    <AddToMemoryButton 
                        content={`${briefing.opportunities[0].sector}: ${briefing.opportunities[0].description}`} 
                        title={briefing.opportunities[0].sector} 
                        category="opportunity" 
                        className="shrink-0 bg-yellow-500/20 hover:bg-yellow-500/30 text-yellow-400"
                    />
                </div>
            </div>
        </section>

        {/* 3. Radar (Inline Visualization) */}
        <section className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2 text-fuchsia-400 mb-6">
                <TrendingUp className="w-5 h-5" />
                <h2 className="font-semibold tracking-wide text-sm">TREND RADAR</h2>
            </div>
            <div className="w-full max-w-md mx-auto">
                <RadarChart trends={briefing.trends} />
            </div>
            {/* Trend List below radar */}
             <div className="mt-6 grid grid-cols-1 gap-3">
                {briefing.trends.map((trend, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-white/5 hover:bg-white/10 transition-colors border border-white/5">
                        <div className="flex-1 min-w-0 mr-4">
                            <div className="text-sm font-medium text-gray-200 truncate">{trend.name}</div>
                            <div className="text-[10px] text-gray-500 truncate">{trend.description}</div>
                        </div>
                         <AddToMemoryButton 
                            content={`${trend.name}: ${trend.description}`} 
                            title={trend.name} 
                            category="trend" 
                            className="shrink-0 w-8 h-8 p-1.5"
                        />
                    </div>
                ))}
            </div>
        </section>

        {/* 4. Big Tech Moves */}
        <section>
            <div className="flex items-center gap-2 text-purple-400 mb-4">
                <Building2 className="w-5 h-5" />
                <h2 className="font-semibold tracking-wide text-sm">GIANT MOVES</h2>
            </div>
            <div className="space-y-3">
                {briefing.giants.map((item, i) => (
                  <NewsCard
                    key={i}
                    title={item.title}
                    summary={item.summary}
                    url={item.url}
                    source={item.source}
                    category="giant"
                    insight={item.insight}
                  />
                ))}
            </div>
        </section>

        {/* 5. Research Frontier */}
        <section>
            <div className="flex items-center gap-2 text-cyan-400 mb-4">
                <FlaskConical className="w-5 h-5" />
                <h2 className="font-semibold tracking-wide text-sm">RESEARCH FRONTIER</h2>
            </div>
            <div className="space-y-3">
                {briefing.research.map((item, i) => (
                  <NewsCard
                    key={i}
                    title={item.title}
                    summary={item.summary}
                    url={item.url}
                    source={item.source}
                    category="research"
                    insight={item.insight}
                  />
                ))}
            </div>
        </section>

      </div>

      {/* Right Column: Chat & Context (Will be handled by the Layout wrapper, but we can leave space or structural hint here if needed. 
          However, based on the new design, the Right Column is a permanent fixture of the Home Page layout, not just this view.
          So FeedView strictly renders the LEFT column content.)
      */}
    </div>
  );
}

