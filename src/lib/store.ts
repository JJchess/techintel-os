import { create } from 'zustand';

export interface Memory {
  id: string;
  title?: string; // Added optional title
  content: string;
  category: string;
  source_url: string;
  created_at: string;
}

interface AppState {
  // Sidebar State
  isSidebarOpen: boolean;
  sidebarView: 'memories' | 'chat';
  toggleSidebar: () => void;
  setSidebarOpen: (isOpen: boolean) => void;
  setSidebarView: (view: 'memories' | 'chat') => void;

  // Active Memory Context (Multiple)
  activeMemories: Memory[];
  addActiveMemory: (memory: Memory) => void;
  removeActiveMemory: (id: string) => void;
  clearActiveMemories: () => void;
}

export const useStore = create<AppState>((set) => ({
  isSidebarOpen: false,
  sidebarView: 'memories',
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),
  setSidebarView: (view) => set({ sidebarView: view }),

  activeMemories: [],
  addActiveMemory: (memory) => set((state) => {
    if (state.activeMemories.find(m => m.id === memory.id)) return state;
    return { activeMemories: [...state.activeMemories, memory] };
  }),
  removeActiveMemory: (id) => set((state) => ({
    activeMemories: state.activeMemories.filter(m => m.id !== id)
  })),
  clearActiveMemories: () => set({ activeMemories: [] }),
}));

