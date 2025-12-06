'use client';

import { useEffect, useMemo, useState } from 'react';
import { Sliders, MessageSquare, Zap, BookOpen, User, Save } from 'lucide-react';

type PersonaMode = 'analyst' | 'tutor' | 'briefing' | 'friend';

interface UserPreference {
  topics: string[];
  style: string;
  depth_level: number;
  proactivity_level: number;
  active_mode: PersonaMode;
  sync_level?: number;
  skills_map?: Record<string, number>;
  bio?: string;
}

const DEFAULT_PREFS: UserPreference = {
  topics: [],
  style: 'concise',
  depth_level: 50,
  proactivity_level: 50,
  active_mode: 'analyst',
  sync_level: 0,
  skills_map: {},
  bio: '',
};

export default function PersonalityView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<UserPreference>(DEFAULT_PREFS);

  const modes = useMemo(() => ([
    { id: 'analyst', name: 'Tech Analyst', icon: Zap, desc: 'Critical, sharp, focused on commercial viability.' },
    { id: 'tutor', name: 'AI Tutor', icon: BookOpen, desc: 'Patient, explanatory, uses analogies.' },
    { id: 'briefing', name: 'Briefing Bot', icon: MessageSquare, desc: 'Concise, bullet-points only, high density.' },
    { id: 'friend', name: 'Casual Friend', icon: User, desc: 'Conversational, uses emojis, relaxed tone.' },
  ]), []);

  // Fetch preferences
  useEffect(() => {
    const fetchPrefs = async () => {
      try {
        const res = await fetch('/api/user/profile');
        const data = await res.json();
        if (data.profile) {
          setPrefs((prev) => ({ ...prev, ...data.profile }));
        }
      } catch (e) {
        console.error('Failed to load persona prefs', e);
      } finally {
        setLoading(false);
      }
    };
    fetchPrefs();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topics: prefs.topics,
          style: prefs.style,
          depth_level: prefs.depth_level,
          proactivity_level: prefs.proactivity_level,
          active_mode: prefs.active_mode,
          sync_level: prefs.sync_level,
          skills_map: prefs.skills_map,
          bio: prefs.bio,
        }),
      });
      if (!res.ok) throw new Error('Failed to save');
    } catch (e) {
      console.error('Save failed', e);
      alert('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const setDepth = (val: number) => setPrefs((p) => ({ ...p, depth_level: val }));
  const setStyleVal = (val: number) => setPrefs((p) => ({ ...p, style: val <= 50 ? 'concise' : 'detailed' }));
  const setProactivity = (val: number) => setPrefs((p) => ({ ...p, proactivity_level: val }));

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        Loading persona...
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto custom-scrollbar pr-2 pb-20 space-y-8">
      
      <section className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white mb-2">Personality Settings</h1>
          <p className="text-gray-400 text-sm">Shape how the AI interacts with you. This doesn't define you; it defines your assistant.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white text-black text-sm font-medium hover:bg-gray-200 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save'}
        </button>
      </section>

      {/* Sliders */}
      <section className="glass-panel p-6 rounded-2xl space-y-8">
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider flex items-center gap-2">
            <Sliders className="w-4 h-4" /> Core Behaviors
        </h3>

        <div className="space-y-4">
            {/* Depth Slider */}
            <div>
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                    <span>Casual Surface</span>
                    <span>Deep Analysis</span>
                </div>
                <input 
                    type="range" 
                    min="0" max="100" 
                    value={prefs.depth_level} 
                    onChange={(e) => setDepth(parseInt(e.target.value))}
                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-500"
                />
            </div>

            {/* Style Slider */}
            <div>
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                    <span>Concise / Direct</span>
                    <span>Detailed / Explanatory</span>
                </div>
                <input 
                    type="range" 
                    min="0" max="100" 
                    value={prefs.style === 'concise' ? 25 : prefs.style === 'detailed' ? 75 : 50} 
                    onChange={(e) => setStyleVal(parseInt(e.target.value))}
                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-purple-500"
                />
            </div>

            {/* Proactivity Slider */}
            <div>
                <div className="flex justify-between text-xs text-gray-400 mb-2">
                    <span>Passive (Wait for ask)</span>
                    <span>Proactive (Suggest ideas)</span>
                </div>
                <input 
                    type="range" 
                    min="0" max="100" 
                    value={prefs.proactivity_level} 
                    onChange={(e) => setProactivity(parseInt(e.target.value))}
                    className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-green-500"
                />
            </div>
        </div>
      </section>

      {/* Modes */}
      <section>
         <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Active Persona</h3>
         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {modes.map((mode) => (
                <button
                    key={mode.id}
                    onClick={() => setPrefs((p) => ({ ...p, active_mode: mode.id as PersonaMode }))}
                    className={`p-4 rounded-xl border text-left transition-all ${
                        prefs.active_mode === mode.id 
                        ? 'bg-cyan-500/10 border-cyan-500 text-white shadow-[0_0_20px_-5px_rgba(6,182,212,0.3)]' 
                        : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/10'
                    }`}
                >
                    <div className="flex items-center gap-3 mb-2">
                        <mode.icon className={`w-5 h-5 ${prefs.active_mode === mode.id ? 'text-cyan-400' : 'text-gray-500'}`} />
                        <span className="font-medium">{mode.name}</span>
                    </div>
                    <p className="text-xs opacity-70 leading-relaxed">{mode.desc}</p>
                </button>
            ))}
         </div>
      </section>

      {/* Preview */}
      <section className="bg-black/20 rounded-xl p-4 border border-white/5">
        <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Response Preview</h4>
        <div className="flex gap-3">
            <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center shrink-0">
                <Zap className="w-4 h-4 text-cyan-500" />
            </div>
            <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-line">
                {prefs.active_mode === 'analyst' && "The acquisition of ARM by Nvidia would fundamentally shift the semiconductor landscape, creating a monopoly on both training (GPU) and inference (Edge) hardware. Regulatory headwinds are inevitable."}
                {prefs.active_mode === 'tutor' && "Think of Nvidia buying ARM like a car engine manufacturer buying the company that designs the blueprints for the wheels. It gives them control over the whole car."}
                {prefs.active_mode === 'briefing' && "• Nvidia bids for ARM.\n• Implications: Vertical integration of AI stack.\n• Risk: Antitrust probes likely."}
                {prefs.active_mode === 'friend' && "Woah, Nvidia might buy ARM! 🤯 That's huge for chips. Imagine if they control everything from servers to phones..."}
            </div>
        </div>
      </section>

    </div>
  );
}

