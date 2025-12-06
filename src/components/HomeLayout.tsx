'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useUser, UserButton } from '@clerk/nextjs';
import { Zap, Brain, Sliders, Play, LayoutGrid, ArrowRight, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { Briefing } from "@/agents/types";
import FeedView from '@/components/views/FeedView';
import LearningView from '@/components/views/LearningView';
import PersonalityView from '@/components/views/PersonalityView';
import MemorySidebar from "@/components/MemorySidebar";
import { motion, AnimatePresence } from 'framer-motion';

// Using a layout wrapper to handle the client-side tabs
export default function HomeLayout({ briefing, onGenerate }: { briefing: Briefing | null, onGenerate: () => void }) {
  const [activeTab, setActiveTab] = useState<'feed' | 'learning' | 'personality'>('feed');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const { user } = useUser();

  if (!briefing) {
      return (
          <div className="h-screen flex items-center justify-center text-gray-500 flex-col gap-6 p-8 text-center">
              <div className="relative w-16 h-16">
                  <div className="absolute inset-0 border-4 border-gray-800 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-cyan-500 rounded-full border-t-transparent animate-spin"></div>
                  <div className="absolute inset-0 flex items-center justify-center">
                      <Zap className="w-6 h-6 text-cyan-500 animate-pulse" />
                  </div>
              </div>
              
              <div className="space-y-2">
                  <h2 className="text-xl font-bold text-white">Initializing TechIntel OS...</h2>
                  <p className="text-sm text-gray-400 max-w-md mx-auto">
                      Analyzing global tech signals, processing trends, and generating insights. 
                      This might take a minute for the first run.
                  </p>
              </div>

              <div className="flex flex-col gap-2">
                  <p className="text-xs text-gray-600 font-mono">System Status: <span className="text-yellow-500">COLD START</span></p>
                  <button
                    onClick={onGenerate}
                    className="group relative px-6 py-2 rounded-full font-medium text-sm transition-all duration-300 bg-cyan-500 hover:bg-cyan-400 text-black flex items-center justify-center gap-2 mx-auto"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Initialize System</span>
                  </button>
              </div>
          </div>
      );
  }

  return (
    <div className="h-screen w-full bg-[#050505] text-white flex overflow-hidden relative">
      
      {/* MAIN CONTENT AREA (Left & Center) */}
      <motion.div 
        className="flex-1 flex flex-col min-w-0 relative z-10 h-full"
        animate={{ marginRight: isSidebarOpen ? 400 : 0 }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
      >
        
        {/* Top Navigation Tabs */}
        <header className="h-16 border-b border-white/5 flex items-center justify-between px-8 shrink-0 bg-[#050505]/80 backdrop-blur-md z-20">
            <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-cyan-500/20 rounded-lg flex items-center justify-center border border-cyan-500/30">
                    <Zap className="w-5 h-5 text-cyan-400" />
                </div>
                <span className="font-bold tracking-tight text-lg bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-500 hidden sm:block">
                    TechIntel OS
                </span>
            </div>

            <nav className="flex bg-white/5 p-1 rounded-full">
                {[
                    { id: 'feed', label: 'Daily Brief', icon: LayoutGrid },
                    { id: 'learning', label: 'AI Growth', icon: Brain },
                    { id: 'personality', label: 'Persona', icon: Sliders },
                ].map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id as any)}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium transition-all duration-300 ${
                            activeTab === tab.id 
                            ? 'bg-white/10 text-white shadow-sm' 
                            : 'text-gray-500 hover:text-gray-300'
                        }`}
                    >
                        <tab.icon className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">{tab.label}</span>
                    </button>
                ))}
            </nav>

            <div className="flex items-center gap-4">
                {/* Sidebar Toggle */}
                <button 
                    onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                    className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
                    title={isSidebarOpen ? "Close Sidebar" : "Open Intelligence Hub"}
                >
                    {isSidebarOpen ? <PanelRightClose className="w-5 h-5" /> : <PanelRightOpen className="w-5 h-5" />}
                </button>

                {/* User Profile / Auth */}
                <div className="flex items-center gap-3 pl-4 border-l border-white/10">
                    {user ? (
                        <>
                          <div className="hidden md:flex flex-col items-end">
                              <span className="text-xs font-medium text-gray-300">{user.fullName || 'User'}</span>
                              <span className="text-[10px] text-gray-600">Free Plan</span>
                          </div>
                          <UserButton 
                              afterSignOutUrl="/"
                              appearance={{
                                  elements: {
                                      avatarBox: "w-8 h-8"
                                  }
                              }}
                          />
                        </>
                    ) : (
                        <div className="flex items-center gap-2">
                            <Link
                              href="/sign-in"
                              className="px-4 py-2 rounded-lg border border-white/15 text-white/80 hover:text-white hover:border-cyan-500/50 transition-colors text-xs font-medium"
                            >
                              Sign in
                            </Link>
                            <Link
                              href="/sign-up"
                              className="px-4 py-2 rounded-lg bg-cyan-500 text-black font-semibold hover:bg-cyan-400 transition-colors text-xs"
                            >
                              Sign up
                            </Link>
                        </div>
                    )}
                </div>
            </div>
        </header>

        {/* Content Viewport */}
        <main className="flex-1 overflow-hidden relative p-8 md:p-10 max-w-7xl mx-auto w-full">
            <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="h-full"
            >
                {activeTab === 'feed' && <FeedView briefing={briefing} />}
                {activeTab === 'learning' && <LearningView />}
                {activeTab === 'personality' && <PersonalityView />}
            </motion.div>
        </main>

      </motion.div>

      {/* RIGHT SIDEBAR (Chat) - Collapsible */}
      <AnimatePresence>
        {isSidebarOpen && (
            <motion.div 
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: "spring", damping: 30, stiffness: 300 }}
                className="fixed right-0 top-0 bottom-0 w-[400px] border-l border-white/10 bg-[#080808] z-30 flex flex-col shadow-2xl"
            >
                <MemorySidebar />
            </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
