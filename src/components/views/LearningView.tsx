'use client';

import { motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { Brain, Calendar, Target } from 'lucide-react';

interface UserPreference {
  topics: string[];
  style: string;
  depth_level: number;
  proactivity_level: number;
  active_mode: string;
  sync_level?: number;
  skills_map?: Record<string, number | { level: number; exp: number }>;
  timeline?: { date: string; content: string }[];
}

const DEFAULT_PREFS: UserPreference = {
  topics: [],
  style: 'concise',
  depth_level: 50,
  proactivity_level: 50,
  active_mode: 'analyst',
  sync_level: 0,
  skills_map: {},
  timeline: [],
};

export default function LearningView() {
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState<UserPreference>(DEFAULT_PREFS);

  useEffect(() => {
    const fetchPrefs = async () => {
      try {
        const res = await fetch('/api/user/profile');
        const data = await res.json();
        if (data.profile) {
          setPrefs((prev) => ({ ...prev, ...data.profile }));
        }
      } catch (e) {
        console.error('Failed to load learning data', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPrefs();
  }, []);

  const skills = useMemo(() => {
    const map = prefs.skills_map || {};
    const entries = Object.entries(map);
    if (entries.length === 0) {
      return [
        { name: 'Tech Trends', level: 3, color: 'bg-cyan-500' },
        { name: 'AI Agents', level: 3, color: 'bg-purple-500' },
        { name: 'Macro News', level: 2, color: 'bg-blue-500' },
      ];
    }
    const colors = ['bg-cyan-500', 'bg-purple-500', 'bg-blue-500', 'bg-yellow-500', 'bg-green-500', 'bg-pink-500'];
    return entries.map(([name, val], idx) => {
      const info =
        typeof val === 'number'
          ? { level: val, exp: val }
          : { level: (val as any).level ?? 0, exp: (val as any).exp ?? 0 };
      const level = Math.min(Math.max(Number(info.level) || 0, 0), 99);
      return {
        name,
        level,
        color: colors[idx % colors.length],
      };
    });
  }, [prefs.skills_map]);

  if (loading) {
    return <div className="h-full flex items-center justify-center text-gray-500">Loading learning data...</div>;
  }

  const syncPercent = Math.min(Math.max(prefs.sync_level ?? 0, 0), 100);
  const timeline = prefs.timeline || [];

  return (
    <div className="h-full overflow-y-auto custom-scrollbar pr-2 pb-20 space-y-8">
      
      {/* Header */}
      <section>
        <h1 className="text-2xl font-bold text-white mb-2">AI Learning Journey</h1>
        <p className="text-gray-400 text-sm">Tracking how the system evolves to understand you better.</p>
      </section>

      {/* Hero Card: AI Status */}
      <section className="glass-panel p-6 rounded-2xl relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
         
         <div className="flex items-start gap-6 relative z-10">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-500 to-cyan-500 flex items-center justify-center shrink-0 shadow-lg shadow-purple-500/20">
                <Brain className="w-10 h-10 text-white" />
            </div>
            <div className="flex-1">
                <h2 className="text-lg font-medium text-white mb-2">"I'm getting to know your rhythm."</h2>
                <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                        <span className="text-gray-400">Sync Level</span>
                        <span className="text-purple-400 font-mono">{syncPercent}% <span className="text-green-400 text-xs ml-1"></span></span>
                    </div>
                    <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${syncPercent}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 rounded-full" 
                        />
                    </div>
                    <p className="text-xs text-gray-500">Auto-calculated from your interactions and saved memories.</p>
                </div>
            </div>
         </div>
      </section>

      {/* Module 1: Skills Map */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Target className="w-4 h-4" /> Domain Competence
        </h3>
        <div className="grid grid-cols-1 gap-3">
            {skills.map((skill) => (
                <div key={skill.name} className="bg-white/5 rounded-lg p-3 flex items-center gap-4">
                    <div className="w-32 text-sm text-gray-300 shrink-0">{skill.name}</div>
                    <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <motion.div 
                            initial={{ width: 0 }}
                            whileInView={{ width: `${(skill.level / 5) * 100}%` }}
                            transition={{ duration: 0.8 }}
                            className={`h-full ${skill.color} shadow-[0_0_10px_currentColor]`}
                        />
                    </div>
                    <div className="text-xs font-mono text-gray-500 w-12 text-right">LV.{skill.level}</div>
                </div>
            ))}
        </div>
        <p className="text-xs text-gray-600 mt-2 italic">
            * These levels represent my understanding of these topics in relation to YOU, not your own skill level.
        </p>
      </section>

      {/* Module 2: Learning Timeline */}
      <section>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> Growth Timeline
        </h3>
        <div className="space-y-6 border-l-2 border-white/10 pl-6 ml-2 relative">
            {(timeline.length > 0 ? timeline : [
                { date: new Date().toISOString(), content: "Auto-calculated timeline placeholder." }
            ]).map((item, i) => (
                <div key={i} className="relative">
                    <div className="absolute -left-[31px] top-1.5 w-3 h-3 rounded-full bg-gray-800 border-2 border-cyan-500/50" />
                    <div className="text-xs font-mono text-cyan-500 mb-1">{item.date ? new Date(item.date).toLocaleDateString() : ''}</div>
                    <div className="text-sm text-gray-300">{item.content}</div>
                </div>
            ))}
        </div>
      </section>

    </div>
  );
}

