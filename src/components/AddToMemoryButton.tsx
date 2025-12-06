'use client';

import { useState, useEffect } from 'react';
import { Bookmark, Check, Loader2 } from 'lucide-react';
// Actually I don't see sonner installed. I'll use local state for visual feedback.

interface AddToMemoryButtonProps {
  content: string;
  category?: string;
  sourceUrl?: string;
  title?: string;
  className?: string;
}

export default function AddToMemoryButton({ 
  content, 
  category = 'general', 
  sourceUrl, 
  title,
  className = '' 
}: AddToMemoryButtonProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Check localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && sourceUrl) {
      const savedItems = JSON.parse(localStorage.getItem('saved_memories') || '[]');
      if (savedItems.includes(sourceUrl)) {
        setIsSaved(true);
      }
    }
  }, [sourceUrl]);

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault(); // Prevent opening the card link if inside an <a>
    e.stopPropagation();

    if (isSaved) return;

    setIsLoading(true);
    try {
      const res = await fetch('/api/memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content,
          category,
          source_url: sourceUrl,
          title
        })
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.needsSchemaFix) {
             alert("System Upgrade Needed: Please run the Database Fix SQL in Supabase to enable memory storage.");
        } else {
             throw new Error(data.error || 'Failed to save');
        }
        return;
      }

      setIsSaved(true);
      
      // Update localStorage
      if (sourceUrl) {
        const savedItems = JSON.parse(localStorage.getItem('saved_memories') || '[]');
        if (!savedItems.includes(sourceUrl)) {
          savedItems.push(sourceUrl);
          localStorage.setItem('saved_memories', JSON.stringify(savedItems));
        }
      }

    } catch (error) {
      console.error('Failed to save memory:', error);
      alert('Failed to save memory. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleSave}
      disabled={isLoading || isSaved}
      className={`group flex items-center justify-center transition-all ${className}
        ${isSaved ? 'text-cyan-400' : 'text-white/20 hover:text-cyan-400'}
      `}
      title={isSaved ? "Saved to Memory" : "Add to Memory"}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin" />
      ) : isSaved ? (
        <Bookmark className="w-5 h-5 fill-current" />
      ) : (
        <Bookmark className="w-5 h-5" />
      )}
    </button>
  );
}

