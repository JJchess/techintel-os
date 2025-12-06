'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, X, MessageSquare, ChevronRight, Loader2, FileText, Link as LinkIcon, Send, Bot, Paperclip, Trash2, Zap, Sparkles, ChevronDown, Globe, ChevronUp, Lightbulb, Menu, Plus, User, RefreshCw } from 'lucide-react';
import { useStore } from '@/lib/store';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Memory } from '@/lib/store';

// --- Configuration ---
const MODELS = [
  { id: 'qwen-max', name: 'Qwen Max', icon: Bot, description: 'Best overall', supportsThinking: false },
  { id: 'deepseek-r1', name: 'DeepSeek R1', icon: Lightbulb, description: 'Deep Reasoning (Slow)', supportsThinking: true, alwaysThinking: true },
  { id: 'deepseek-v3.2', name: 'DeepSeek V3.2', icon: Zap, description: 'Hybrid Thinking', supportsThinking: true, alwaysThinking: false },
  { id: 'deepseek-v3', name: 'DeepSeek V3', icon: Zap, description: 'Fast & Capable', supportsThinking: false },
  { id: 'deepseek-r1-distill-qwen-32b', name: 'R1 Distill', icon: Sparkles, description: 'Efficient Reasoning', supportsThinking: true, alwaysThinking: true },
  { id: 'qwen-plus', name: 'Qwen Plus', icon: Bot, description: 'Balanced', supportsThinking: false },
  { id: 'qwq-plus', name: 'QWQ Plus', icon: Brain, description: 'Math & Logic', supportsThinking: false },
];

interface ChatSession {
    id: string;
    title: string;
    updated_at: string;
}

interface UserProfile {
    topics: string[];
    style: string;
}

// --- Sub-components for cleaner code ---

// 1. Memory List Component
const MemoryList = ({ 
    memories, 
    isLoading, 
    onSelect, 
    selectedId,
    onDelete // Add delete handler
}: { 
    memories: Memory[], 
    isLoading: boolean, 
    onSelect: (m: Memory) => void, 
    selectedId: string | null,
    onDelete: (id: string, e: React.MouseEvent) => void
}) => {
  if (isLoading) {
    return <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-purple-500" /></div>;
  }
  if (memories.length === 0) {
    return (
      <div className="text-center py-10 text-gray-500">
        <Brain className="w-12 h-12 mx-auto mb-4 opacity-20" />
        <p>No memories saved yet.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4 p-6">
       {memories.map((memory) => (
        <motion.div
            key={memory.id}
            layoutId={memory.id}
            className={`group relative p-4 rounded-xl border transition-all cursor-pointer
                ${selectedId === memory.id 
                ? 'bg-purple-500/10 border-purple-500/50 shadow-[0_0_20px_-5px_rgba(168,85,247,0.2)]' 
                : 'bg-white/5 border-white/5 hover:bg-white/10 hover:border-white/10'
                }
            `}
            onClick={() => onSelect(memory)}
        >
            <div className="flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-white/5 text-gray-400">
                    {memory.category}
                    </span>
                    <span className="text-[10px] text-gray-600">
                    {new Date(memory.created_at).toLocaleDateString()}
                    </span>
                </div>
                <p className="text-sm text-gray-300 line-clamp-3 leading-relaxed">
                    {memory.content}
                </p>
                </div>
                <button 
                    onClick={(e) => onDelete(memory.id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded-md hover:bg-red-500/20 text-gray-500 hover:text-red-400 transition-all"
                    title="Delete Memory"
                >
                    <Trash2 className="w-3 h-3" />
                </button>
            </div>
        </motion.div>
        ))}
    </div>
  );
};

// 2. Chat Component
const ChatView = ({ 
    memories, // Need full list for @ mentions
    activeMemories, 
    onRemoveMemory,
    onAddMemory
}: { 
    memories: Memory[], 
    activeMemories: Memory[], 
    onRemoveMemory: (id: string) => void,
    onAddMemory: (m: Memory) => void 
}) => {
    const [messages, setMessages] = useState<{role: 'user'|'assistant', content: string, reasoning_content?: string}[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [showMentions, setShowMentions] = useState(false);
    const [selectedModel, setSelectedModel] = useState(MODELS[0]);
    const [showModelSelector, setShowModelSelector] = useState(false);
    const [enableSearch, setEnableSearch] = useState(false); 
    const [enableThinking, setEnableThinking] = useState(false); // New State
    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    
    // Session State
    const [sessions, setSessions] = useState<ChatSession[]>([]);
    const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
    const [showHistory, setShowHistory] = useState(false);
    const [loadingHistory, setLoadingHistory] = useState(false);

    // Expanded states for thinking blocks (using index as key)
    const [expandedThoughts, setExpandedThoughts] = useState<number[]>([]);

    // --- Session Management ---

    // 1. Load Sessions on Mount
    useEffect(() => {
        fetchSessions();
    }, []);

    const fetchSessions = async () => {
        try {
            const res = await fetch('/api/chat/sessions');
            const data = await res.json();
            if (data.sessions) {
                setSessions(data.sessions);
            }
        } catch (e) {
            console.error("Failed to fetch sessions", e);
        }
    };

    // 2. Create New Session
    const createNewSession = async () => {
        setCurrentSessionId(null);
        setMessages([{ role: 'assistant', content: 'I am your Tech Analyst. How can I help you today?' }]);
        setShowHistory(false);
    };

    // 3. Load Session Messages
    useEffect(() => {
        if (currentSessionId) {
            loadSessionMessages(currentSessionId);
        } else {
            // Reset to default welcome message if no session
            setMessages([{ role: 'assistant', content: 'I am your Tech Analyst. How can I help you today?' }]);
        }
    }, [currentSessionId]);

    const loadSessionMessages = async (sessionId: string) => {
        setLoadingHistory(true);
        try {
            const res = await fetch(`/api/chat/messages?sessionId=${sessionId}`);
            const data = await res.json();
            if (data.messages) {
                // Transform to UI format
                const uiMessages = data.messages.map((m: any) => ({
                    role: m.role,
                    content: m.content,
                    reasoning_content: m.reasoning_content // Future proofing
                }));
                setMessages(uiMessages.length > 0 ? uiMessages : [{ role: 'assistant', content: 'Start the conversation...' }]);
            }
        } catch (e) {
            console.error("Failed to load messages", e);
        } finally {
            setLoadingHistory(false);
        }
    };

    const deleteSession = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if(!confirm("Delete this chat?")) return;
        try {
            await fetch(`/api/chat/sessions?id=${id}`, { method: 'DELETE' });
            setSessions(prev => prev.filter(s => s.id !== id));
            if (currentSessionId === id) {
                createNewSession();
            }
        } catch(e) {
            console.error("Delete failed", e);
        }
    }

    // --- Existing Logic ---

    const toggleThought = (index: number) => {
        setExpandedThoughts(prev => 
            prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
        );
    };

    // Filter memories for mention list
    const mentionFilter = input.split('@').pop()?.toLowerCase() || '';
    const filteredMemories = memories.filter(m => 
        m.content.toLowerCase().includes(mentionFilter) || 
        m.category.toLowerCase().includes(mentionFilter)
    ).slice(0, 5); // Limit to 5 suggestions

    // Auto-scroll
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, loadingHistory]);

    // Check for @ trigger
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setInput(val);
        if (val.endsWith('@')) {
            setShowMentions(true);
        } else if (showMentions && !val.includes('@')) {
            setShowMentions(false);
        }
    };

    const selectMention = (memory: Memory) => {
        onAddMemory(memory);
        // Remove the @ part from input
        const parts = input.split('@');
        parts.pop(); 
        setInput(parts.join('')); 
        setShowMentions(false);
        inputRef.current?.focus();
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        let activeSessionId = currentSessionId;

        // If no session ID, create one FIRST
        if (!activeSessionId) {
            try {
                const res = await fetch('/api/chat/sessions', { method: 'POST' });
                const data = await res.json();
                if (data.session) {
                    activeSessionId = data.session.id;
                    setCurrentSessionId(activeSessionId);
                    setSessions(prev => [data.session, ...prev]);
                } else {
                    throw new Error("Failed to init session");
                }
            } catch (e) {
                alert("Connection failed. Please try again.");
                return;
            }
        }

        const userMsg = input;
        const currentMemories = activeMemories; 

        setInput('');
        setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
        setLoading(true);

        try {
            let apiMessages = [...messages, { role: 'user', content: userMsg }].map(m => ({ role: m.role, content: m.content }));
            
            // Inject ALL Active Memory Contexts
            if (currentMemories.length > 0) {
                let memoryContext = `\n\n[Context References from User Memories]`;
                currentMemories.forEach((mem, idx) => {
                    memoryContext += `\n--- Reference ${idx + 1} ---\nCategory: ${mem.category}\nContent: ${mem.content}\nSource: ${mem.source_url}\n`;
                });
                memoryContext += `\n(User is asking specifically about these memories.)`;
                
                apiMessages[apiMessages.length - 1].content += memoryContext;
            }

            // Pass model, search, and thinking params AND sessionId
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    messages: apiMessages,
                    model: selectedModel.id,
                    enable_search: enableSearch,
                    enable_thinking: selectedModel.supportsThinking && !selectedModel.alwaysThinking ? enableThinking : undefined,
                    sessionId: activeSessionId
                }),
            });

            if (!response.ok) throw new Error('Failed to fetch');
            const data = await response.json();
            
            setMessages(prev => {
                // Auto-expand thought if it's a new message with reasoning
                const newIndex = prev.length;
                if (data.reasoning_content) {
                    setExpandedThoughts(current => [...current, newIndex]);
                }
                return [...prev, { 
                    role: 'assistant', 
                    content: data.content || "No response generated.",
                    reasoning_content: data.reasoning_content 
                }]
            });

            // Refresh sessions list to update title/timestamp
            fetchSessions();

        } catch (error) {
            setMessages(prev => [...prev, { 
                role: 'assistant', 
                content: "Connection error. Please try again." 
            }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-full relative bg-[#080808]">
            {/* Header / Toolbar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#050505]">
                <button 
                    onClick={() => setShowHistory(!showHistory)}
                    className={`p-2 rounded-lg transition-colors ${showHistory ? 'bg-white/10 text-white' : 'text-gray-400 hover:bg-white/5'}`}
                    title="History"
                >
                    <Menu className="w-4 h-4" />
                </button>
                <span className="text-xs font-medium text-gray-400 truncate max-w-[150px]">
                    {sessions.find(s => s.id === currentSessionId)?.title || 'New Chat'}
                </span>
                <button 
                    onClick={createNewSession}
                    className="p-2 rounded-lg text-gray-400 hover:bg-white/5 hover:text-purple-400 transition-colors"
                    title="New Chat"
                >
                    <Plus className="w-4 h-4" />
                </button>
            </div>

            {/* History Overlay */}
            <AnimatePresence>
                {showHistory && (
                    <motion.div 
                        initial={{ x: '-100%', opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: '-100%', opacity: 0 }}
                        className="absolute inset-0 top-[45px] bg-[#080808]/95 backdrop-blur-xl z-20 border-r border-white/10 flex flex-col"
                    >
                        <div className="p-4 flex-1 overflow-y-auto custom-scrollbar space-y-2">
                            <div className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Recent Chats</div>
                            {sessions.map(session => (
                                <div 
                                    key={session.id}
                                    onClick={() => {
                                        setCurrentSessionId(session.id);
                                        setShowHistory(false);
                                    }}
                                    className={`group flex items-center justify-between p-3 rounded-xl cursor-pointer border transition-all ${
                                        currentSessionId === session.id 
                                        ? 'bg-purple-500/10 border-purple-500/30 text-white' 
                                        : 'bg-transparent border-transparent hover:bg-white/5 text-gray-400 hover:text-gray-200'
                                    }`}
                                >
                                    <div className="flex flex-col min-w-0">
                                        <span className="text-sm font-medium truncate">{session.title}</span>
                                        <span className="text-[10px] opacity-50">{new Date(session.updated_at).toLocaleDateString()}</span>
                                    </div>
                                    <button
                                        onClick={(e) => deleteSession(session.id, e)}
                                        className="opacity-0 group-hover:opacity-100 p-1.5 hover:text-red-400 transition-opacity"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                            {sessions.length === 0 && (
                                <div className="text-center py-10 text-gray-600 text-sm">No history yet.</div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

             {/* Messages Area */}
             <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar" ref={scrollRef}>
                {loadingHistory ? (
                    <div className="flex justify-center py-20">
                        <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
                    </div>
                ) : (
                    messages.map((msg, i) => (
                        <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[90%] p-4 rounded-2xl text-sm leading-relaxed shadow-sm ${
                                msg.role === 'user' 
                                ? 'bg-[#2a2a2a] text-white rounded-br-sm' 
                                : 'bg-transparent text-gray-300 border border-white/5 rounded-bl-sm'
                            }`}>
                                {msg.role === 'assistant' && (
                                    <div className="flex items-center gap-2 mb-2 text-xs text-gray-500 font-medium uppercase tracking-wide">
                                        <Bot className="w-3 h-3" />
                                        Analyst AI
                                    </div>
                                )}
                                
                                {/* Thinking Process Block */}
                                {msg.reasoning_content && (
                                    <div className="mb-3 rounded-lg bg-white/5 border border-white/10 overflow-hidden">
                                        <button 
                                            onClick={() => toggleThought(i)}
                                            className="w-full flex items-center justify-between px-3 py-2 text-xs text-gray-400 hover:bg-white/5 transition-colors"
                                        >
                                            <div className="flex items-center gap-2">
                                                <Lightbulb className="w-3 h-3" />
                                                <span>Thinking Process</span>
                                            </div>
                                            {expandedThoughts.includes(i) ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                                        </button>
                                        <AnimatePresence>
                                            {expandedThoughts.includes(i) && (
                                                <motion.div
                                                    initial={{ height: 0, opacity: 0 }}
                                                    animate={{ height: 'auto', opacity: 1 }}
                                                    exit={{ height: 0, opacity: 0 }}
                                                    className="overflow-hidden"
                                                >
                                                    <div className="px-3 pb-3 pt-0 text-xs text-gray-500 font-mono leading-relaxed border-t border-white/5 border-dashed mt-1 pt-2">
                                                        <ReactMarkdown 
                                                            remarkPlugins={[remarkGfm]}
                                                            components={{
                                                                p: ({node, ...props}) => <p className="mb-2 last:mb-0" {...props} />,
                                                                code: ({node, ...props}) => <code className="bg-white/10 px-1 py-0.5 rounded text-[10px]" {...props} />
                                                            }}
                                                        >
                                                            {msg.reasoning_content}
                                                        </ReactMarkdown>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                )}

                                <div className="markdown-body text-sm leading-relaxed">
                                    <ReactMarkdown 
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            p: ({node, ...props}) => <p className="mb-3 last:mb-0" {...props} />,
                                            strong: ({node, ...props}) => <strong className="font-semibold text-purple-200" {...props} />,
                                            ul: ({node, ...props}) => <ul className="list-disc list-outside ml-4 mb-3 space-y-1" {...props} />,
                                            ol: ({node, ...props}) => <ol className="list-decimal list-outside ml-4 mb-3 space-y-1" {...props} />,
                                            li: ({node, ...props}) => <li className="" {...props} />,
                                            code: ({node, ...props}) => <code className="bg-black/30 px-1 py-0.5 rounded font-mono text-xs" {...props} />,
                                            pre: ({node, ...props}) => <pre className="bg-black/30 p-3 rounded-lg overflow-x-auto mb-3 border border-white/10" {...props} />,
                                            blockquote: ({node, ...props}) => <blockquote className="border-l-2 border-purple-500/50 pl-3 italic text-gray-400 mb-3" {...props} />,
                                            a: ({node, ...props}) => <a className="text-cyan-400 hover:underline" target="_blank" rel="noopener noreferrer" {...props} />
                                        }}
                                    >
                                        {msg.content}
                                    </ReactMarkdown>
                                </div>
                            </div>
                        </div>
                    ))
                )}
                {loading && (
                    <div className="flex justify-start">
                         <div className="bg-transparent border border-white/5 p-4 rounded-2xl rounded-bl-sm flex gap-1">
                            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce" />
                            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce delay-100" />
                            <span className="w-1.5 h-1.5 bg-gray-500 rounded-full animate-bounce delay-200" />
                        </div>
                    </div>
                )}
             </div>

             {/* Input Container (Cursor-style) */}
             <div className="p-4 bg-[#050505] shrink-0">
                <div className="relative bg-[#151515] border border-white/10 rounded-xl shadow-lg transition-colors overflow-visible">
                    
                    {/* 1. Active Memory Tags (Capsules) inside top of input area */}
                    {activeMemories.length > 0 && (
                        <div className="flex flex-wrap gap-2 px-3 pt-3 pb-1">
                            {activeMemories.map(mem => (
                                <motion.div 
                                    layout
                                    initial={{ scale: 0.8, opacity: 0 }}
                                    animate={{ scale: 1, opacity: 1 }}
                                    key={mem.id} 
                                    className="flex items-center gap-1.5 bg-purple-500/20 border border-purple-500/30 pl-2 pr-1 py-0.5 rounded-md text-[11px] text-purple-200 select-none group"
                                >
                                    <span className="truncate max-w-[120px]" title={mem.content}>
                                        {/* Display Title if available, else truncated content */}
                                        {mem.title || (mem.content.length > 15 ? mem.content.substring(0, 15) + '...' : mem.content)}
                                    </span>
                                    <button 
                                        onClick={() => onRemoveMemory(mem.id)} 
                                        className="p-0.5 hover:bg-purple-500/30 rounded transition-colors"
                                    >
                                        <X className="w-3 h-3" />
                                    </button>
                                </motion.div>
                            ))}
                        </div>
                    )}

                    {/* 2. Text Input */}
                    <form onSubmit={handleSubmit} className="flex flex-col">
                        <input
                            ref={inputRef}
                            type="text"
                            value={input}
                            onChange={handleInputChange}
                            onKeyDown={(e) => {
                                if (e.key === 'Backspace' && input === '' && activeMemories.length > 0) {
                                    onRemoveMemory(activeMemories[activeMemories.length - 1].id);
                                }
                            }}
                            placeholder={activeMemories.length > 0 ? "Ask about context..." : "Ask anything or type @..."}
                            className="w-full bg-transparent border-none px-4 py-3 text-sm text-white placeholder-gray-500 focus:ring-0 focus:outline-none"
                        />

                        {/* 3. Bottom Toolbar */}
                        <div className="flex justify-between items-center px-3 pb-2 pt-1 border-t border-white/5 mt-1">
                            {/* Model Selector */}
                            <div className="relative">
                                <button 
                                    type="button"
                                    onClick={() => setShowModelSelector(!showModelSelector)}
                                    className="flex items-center gap-1.5 px-2 py-1 rounded-lg hover:bg-white/5 text-xs text-gray-400 hover:text-white transition-colors"
                                >
                                    <selectedModel.icon className="w-3.5 h-3.5" />
                                    <span>{selectedModel.name}</span>
                                    <ChevronDown className="w-3 h-3 opacity-50" />
                                </button>

                                {/* Dropdown */}
                                <AnimatePresence>
                                    {showModelSelector && (
                                        <>
                                            <div className="fixed inset-0 z-10" onClick={() => setShowModelSelector(false)} />
                                            <motion.div
                                                initial={{ opacity: 0, y: 10 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                exit={{ opacity: 0, y: 10 }}
                                                className="absolute bottom-full left-0 mb-2 w-48 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-xl overflow-hidden z-20 py-1"
                                            >
                                                {MODELS.map(model => (
                                                    <button
                                                        key={model.id}
                                                        type="button"
                                                        onClick={() => {
                                                            setSelectedModel(model);
                                                            setShowModelSelector(false);
                                                        }}
                                                        className={`w-full text-left px-3 py-2 text-xs flex items-center gap-2 hover:bg-white/5 transition-colors ${
                                                            selectedModel.id === model.id ? 'text-purple-400 bg-white/5' : 'text-gray-400'
                                                        }`}
                                                    >
                                                        <model.icon className="w-3.5 h-3.5" />
                                                        <div>
                                                            <div className="font-medium">{model.name}</div>
                                                            <div className="text-[10px] opacity-50">{model.description}</div>
                                                        </div>
                                                    </button>
                                                ))}
                                            </motion.div>
                                        </>
                                    )}
                                </AnimatePresence>
                            </div>

                            <div className="flex items-center gap-2">
                                {/* Thinking Toggle (Only for supported models like v3.2) */}
                                {selectedModel.supportsThinking && !selectedModel.alwaysThinking && (
                                    <button
                                        type="button"
                                        onClick={() => setEnableThinking(!enableThinking)}
                                        className={`p-1.5 rounded-lg transition-colors ${
                                            enableThinking 
                                            ? 'bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30' 
                                            : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                                        }`}
                                        title={enableThinking ? "Thinking Mode Enabled" : "Enable Thinking Mode"}
                                    >
                                        <Lightbulb className="w-4 h-4" />
                                    </button>
                                )}

                                {/* Search Toggle */}
                                <button
                                    type="button"
                                    onClick={() => setEnableSearch(!enableSearch)}
                                    className={`p-1.5 rounded-lg transition-colors ${
                                        enableSearch 
                                        ? 'bg-cyan-500/20 text-cyan-400 hover:bg-cyan-500/30' 
                                        : 'text-gray-500 hover:text-gray-300 hover:bg-white/5'
                                    }`}
                                    title={enableSearch ? "Web Search Enabled" : "Enable Web Search"}
                                >
                                    <Globe className="w-4 h-4" />
                                </button>

                                <button 
                                    type="submit"
                                    disabled={loading || (!input.trim() && activeMemories.length === 0)}
                                    className="p-1.5 rounded-lg bg-white text-black hover:bg-gray-200 disabled:opacity-30 disabled:hover:bg-white transition-colors"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        </div>
                    </form>

                    {/* Mention Popup (Absolute) */}
                    {showMentions && (
                        <div className="absolute bottom-full left-4 mb-2 w-64 bg-[#1a1a1a] border border-white/10 rounded-xl shadow-xl overflow-hidden z-50 max-h-48 overflow-y-auto custom-scrollbar">
                            <div className="px-3 py-2 text-[10px] text-gray-500 uppercase tracking-wider font-bold bg-black/20">
                                Reference Memory
                            </div>
                            {filteredMemories.map(m => (
                                <button
                                    key={m.id}
                                    onClick={() => selectMention(m)}
                                    className="w-full text-left px-3 py-2 hover:bg-purple-600/20 hover:text-purple-300 transition-colors flex items-center gap-2 border-b border-white/5 last:border-0"
                                >
                                    <Brain className="w-3 h-3 text-gray-500 shrink-0" />
                                    <span className="text-xs text-gray-300 truncate">{m.content}</span>
                                </button>
                            ))}
                             {filteredMemories.length === 0 && (
                                <div className="px-3 py-2 text-xs text-gray-500 italic">No matching memories found</div>
                            )}
                        </div>
                    )}
                </div>
             </div>
        </div>
    );
}

// 3. Persona Component (New)
const UserPersona = ({ isSidebarOpen }: { isSidebarOpen: boolean }) => {
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [analyzing, setAnalyzing] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false); // Default collapsed for cleaner UI

    useEffect(() => {
        if (isSidebarOpen) {
            fetchProfile();
        }
    }, [isSidebarOpen]);

    const fetchProfile = async () => {
        try {
            const res = await fetch('/api/user/profile');
            const data = await res.json();
            if (data.profile) {
                setProfile(data.profile);
            }
        } catch (e) {
            console.error("Failed to fetch profile", e);
        }
    };

    const handleAnalyze = async (e: React.MouseEvent) => {
        e.stopPropagation(); // Prevent toggle when clicking refresh
        setAnalyzing(true);
        try {
            const res = await fetch('/api/user/profile', { method: 'POST' });
            const data = await res.json();
            if (data.profile) {
                setProfile(data.profile);
                setIsExpanded(true); // Auto-expand on analysis
            }
        } catch (e) {
            console.error("Failed to analyze", e);
            alert("Failed to update persona");
        } finally {
            setAnalyzing(false);
        }
    }

    return (
        <div className="border-t border-white/10 bg-[#080808]">
            <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="w-full p-4 flex items-center justify-between hover:bg-white/5 transition-colors group"
            >
                <div className="flex items-center gap-2 text-gray-400">
                    <User className={`w-4 h-4 transition-colors ${isExpanded ? 'text-purple-400' : 'group-hover:text-white'}`} />
                    <span className={`text-xs font-bold uppercase tracking-wider transition-colors ${isExpanded ? 'text-purple-100' : 'group-hover:text-white'}`}>
                        User Persona
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {/* Show Refresh only when expanded or always? Let's keep it simple. */}
                    <div 
                        onClick={handleAnalyze} // Handle click separately
                        className={`p-1.5 rounded-lg transition-all ${analyzing ? 'animate-spin text-purple-400' : 'text-gray-500 hover:text-purple-400 hover:bg-white/10'} ${!isExpanded && 'opacity-0 pointer-events-none'}`} // Hide when collapsed to avoid mis-clicks
                        title="Update Persona Analysis"
                    >
                        <RefreshCw className="w-5 h-5" />
                    </div>
                    {isExpanded ? <ChevronDown className="w-5 h-5 text-gray-500" /> : <ChevronUp className="w-3 h-3 text-gray-500" />}
                </div>
            </button>
            
            <AnimatePresence>
                {isExpanded && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                    >
                        <div className="px-4 pb-4 pt-0 space-y-3">
                             {profile && profile.topics.length > 0 ? (
                                <>
                                    {/* Style Badge */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-[10px] text-gray-500">Style:</span>
                                        <span className="text-[10px] font-mono bg-purple-900/20 text-purple-300 px-2 py-0.5 rounded border border-purple-500/20 capitalize">
                                            {profile.style}
                                        </span>
                                    </div>
                                    
                                    {/* Topics Cloud */}
                                    <div className="flex flex-wrap gap-1.5">
                                        {profile.topics.map((topic, i) => (
                                            <span key={i} className="text-[10px] bg-white/5 text-gray-300 px-2 py-0.5 rounded-full border border-white/5">
                                                {topic}
                                            </span>
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <div className="text-center py-2 text-xs text-gray-600 italic">
                                    {analyzing ? "Analyzing your patterns..." : "No persona data yet. Chat more!"}
                                </div>
                            )}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

// --- Main Component ---

export default function IntelligenceSidebar() {
  // Global State
  const { 
      isSidebarOpen, // Can be toggled via this prop/state
      setSidebarOpen, 
      sidebarView, 
      setSidebarView, 
      activeMemories, // Multi
      addActiveMemory,
      removeActiveMemory,
      clearActiveMemories
  } = useStore();

  // Since this is now a permanent column, we might ignore "isSidebarOpen" logic or treat it differently.
  // But for compatibility with store, we assume it's always open on desktop or handled by layout.
  // Actually, in the new layout, this component is mounted in a fixed div.
  // We should probably remove the "fixed" positioning if it's used inside a layout container, 
  // or just ensure it fits.
  // The previous implementation had a Backdrop and Slide-over animation.
  // In the new HomeLayout, it is a static column.
  // We should adapt it to be "just the content" without the modal wrapper if possible, OR make it responsive.
  
  // Let's make it responsive: Static on desktop, Modal on mobile?
  // For now, let's just render the content directly without the modal wrapper for the Desktop View.

  const [memories, setMemories] = useState<Memory[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch memories on mount
  useEffect(() => {
      fetchMemories();
  }, []);

  const fetchMemories = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/memory');
      const data = await res.json();
      if (data.data) {
        setMemories(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch memories:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  // Delete handler
  const handleDelete = async (id: string, e: React.MouseEvent) => {
      e.stopPropagation();
      if(!confirm("Delete this memory?")) return;
      
      const previousMemories = [...memories];
      setMemories(prev => prev.filter(m => m.id !== id));

      try {
          const res = await fetch(`/api/memory?id=${id}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Failed to delete');
          
          const deletedMemory = previousMemories.find(m => m.id === id);
          if (deletedMemory?.source_url) {
              const savedItems = JSON.parse(localStorage.getItem('saved_memories') || '[]');
              const newSavedItems = savedItems.filter((url: string) => url !== deletedMemory.source_url);
              localStorage.setItem('saved_memories', JSON.stringify(newSavedItems));
          }

      } catch (error) {
          console.error('Delete failed:', error);
          alert('Failed to delete memory');
          setMemories(previousMemories); 
      }
  };

  const handleMemorySelect = (memory: Memory) => {
      addActiveMemory(memory);
      setSidebarView('chat');
  };

  return (
    <div className="flex flex-col h-full bg-[#080808] border-l border-white/10">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex flex-col gap-4 bg-[#080808]">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20">
                        <Brain className="w-4 h-4 text-purple-400" />
                    </div>
                    <h2 className="font-bold text-md text-white">Intelligence Hub</h2>
                </div>
                {/* Close button only needed on mobile */}
                <button 
                    onClick={() => setSidebarOpen(false)}
                    className="md:hidden p-1.5 rounded-full hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Tabs */}
            <div className="flex p-1 bg-white/5 rounded-lg">
                <button
                    onClick={() => setSidebarView('memories')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                        sidebarView === 'memories' 
                        ? 'bg-purple-600 text-white shadow-lg' 
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                    Memories
                </button>
                <button
                    onClick={() => setSidebarView('chat')}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-all ${
                        sidebarView === 'chat' 
                        ? 'bg-cyan-600 text-white shadow-lg' 
                        : 'text-gray-400 hover:text-gray-200'
                    }`}
                >
                    Analyst Chat
                </button>
            </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden bg-[#080808]">
            {sidebarView === 'memories' ? (
                <div className="h-full overflow-y-auto custom-scrollbar">
                    <MemoryList 
                        memories={memories} 
                        isLoading={isLoading} 
                        onSelect={handleMemorySelect}
                        selectedId={null} 
                        onDelete={handleDelete}
                    />
                </div>
            ) : (
                <ChatView 
                    memories={memories}
                    activeMemories={activeMemories} 
                    onRemoveMemory={removeActiveMemory}
                    onAddMemory={addActiveMemory}
                />
            )}
        </div>

            {/* Footer: Persona Analysis */}
            <UserPersona isSidebarOpen={true} />
    </div>
  );
}
