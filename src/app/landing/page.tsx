'use client';

import Link from "next/link";
import { ArrowRight, Brain, Bot, LineChart, ShieldCheck, Sparkles, Zap } from "lucide-react";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#050505] via-[#050910] to-[#050505] text-white">
      {/* Top bar */}
      <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center">
            <Zap className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="text-lg font-semibold tracking-tight">TechIntel OS</div>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <Link
            href="/sign-in"
            className="px-4 py-2 rounded-lg border border-white/15 text-white/80 hover:text-white hover:border-cyan-500/50 transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/sign-up"
            className="px-4 py-2 rounded-lg bg-cyan-500 text-black font-semibold hover:bg-cyan-400 transition-colors shadow-[0_0_20px_-10px_rgba(6,182,212,0.6)]"
          >
            Sign up
          </Link>
        </div>
      </div>
      {/* Hero */}
      <header className="max-w-6xl mx-auto px-6 py-16 flex flex-col md:flex-row items-center gap-12">
        <div className="flex-1 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            TechIntel OS
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold leading-tight">
            Your <span className="text-cyan-400">Daily Tech Brief</span>, Radar, and AI Analyst in one OS.
          </h1>
          <p className="text-gray-400 text-lg max-w-2xl">
            Stop doomscrolling. Get a 10-second overview, 10-minute deep dive, and personalized insights powered by
            multi-agent intelligence—always on, always contextual.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-cyan-500 text-black font-semibold hover:bg-cyan-400 transition-colors shadow-[0_0_30px_-10px_rgba(6,182,212,0.6)]"
            >
              Open App <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/sign-up"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/15 text-white/90 hover:border-cyan-500/50 hover:text-white transition-colors"
            >
              Get Daily Briefing
            </Link>
          </div>
          <div className="flex items-center gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-green-400" /> Private by design</span>
            <span className="flex items-center gap-1"><Sparkles className="w-4 h-4 text-yellow-300" /> Powered by Qwen / DeepSeek</span>
          </div>
        </div>
        <div className="flex-1 w-full">
          <div className="relative rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-cyan-500/10 via-purple-500/5 to-pink-500/10 blur-3xl" />
            <div className="relative space-y-4">
              <div className="flex items-center gap-2 text-gray-300 text-sm">
                <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                Live: Briefing + Radar + Persona
              </div>
              <div className="grid grid-cols-1 gap-3">
                <Card title="Daily Brief" icon={<Zap className="w-4 h-4 text-cyan-300" />} desc="Concise, critic-mode insights for Big Tech, Research, Trends, and Opportunities." />
                <Card title="Trend Radar" icon={<LineChart className="w-4 h-4 text-purple-300" />} desc="Novelty & Growth mapped visually. Add to context in one click." />
                <Card title="AI Persona" icon={<Bot className="w-4 h-4 text-amber-300" />} desc="Adjust depth, tone, and proactivity. Your analyst grows with you." />
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Value props */}
      <section className="max-w-6xl mx-auto px-6 py-12 grid md:grid-cols-3 gap-6">
        <Feature title="Seconds, not hours" icon={<Zap className="w-5 h-5 text-cyan-300" />}>
          10-second overview, 10-minute deep dive. No more doomscrolling.
        </Feature>
        <Feature title="Context that sticks" icon={<Brain className="w-5 h-5 text-purple-300" />}>
          Memories + Persona + Timeline. Your AI retains what matters to you.
        </Feature>
        <Feature title="Actionable, not fluffy" icon={<LineChart className="w-5 h-5 text-green-300" />}>
          Critic-mode insights and concrete micro-opportunities, not generic summaries.
        </Feature>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-6 py-16 text-center space-y-6">
        <h2 className="text-3xl md:text-4xl font-bold">Ready to get ahead of the curve?</h2>
        <p className="text-gray-400 max-w-2xl mx-auto">
          Fire up TechIntel OS, generate your first Daily Briefing, and let the AI analyst grow with you.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white text-black font-semibold hover:bg-gray-200 transition-colors"
        >
          Open TechIntel OS <ArrowRight className="w-4 h-4" />
        </Link>
      </section>
    </div>
  );
}

function Card({ title, icon, desc }: { title: string; icon: React.ReactNode; desc: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-black/30 p-4 backdrop-blur-md">
      <div className="flex items-center gap-2 text-sm text-gray-200 font-semibold mb-2">
        {icon}
        {title}
      </div>
      <p className="text-sm text-gray-400 leading-relaxed">{desc}</p>
    </div>
  );
}

function Feature({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-gray-200 font-semibold mb-2">
        {icon}
        {title}
      </div>
      <p className="text-sm text-gray-400 leading-relaxed">{children}</p>
    </div>
  );
}

