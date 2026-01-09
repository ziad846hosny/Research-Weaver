import { useState, useEffect, useCallback } from 'react';
import { fetchResearches, type Research } from '@/lib/api';

// Demo data for when backend is not available
const DEMO_RESEARCHES: Research[] = [
  {
    thread_id: 1,
    topic: 'The Impact of Artificial Intelligence on Modern Healthcare',
    created_at: '2026-01-08T14:30:00',
    status: 'completed',
  },
  {
    thread_id: 2,
    topic: 'Climate Change Mitigation Strategies in Urban Environments',
    created_at: '2026-01-07T10:15:00',
    status: 'completed',
  },
  {
    thread_id: 3,
    topic: 'Blockchain Technology and Financial Systems',
    created_at: '2026-01-06T09:00:00',
    status: 'generating',
  },
];

export function useResearches() {
  const [researches, setResearches] = useState<Research[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDemo, setIsDemo] = useState(false);

  const loadResearches = useCallback(async () => {
    try {
      const data = await fetchResearches();
      setResearches(data);
      setError(null);
      setIsDemo(false);
    } catch (err) {
      console.error('Failed to fetch researches:', err);
      // Fall back to demo mode
      setResearches(DEMO_RESEARCHES);
      setError(null);
      setIsDemo(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    loadResearches();
  }, [loadResearches]);

  // Poll for updates if any research is generating
  useEffect(() => {
    if (isDemo) return; // Don't poll in demo mode
    
    const hasGenerating = researches.some((r) => r.status === 'generating');
    if (!hasGenerating) return;

    const interval = setInterval(() => {
      loadResearches();
    }, 30000); // Check every 30 seconds

    return () => clearInterval(interval);
  }, [researches, loadResearches, isDemo]);

  const addResearch = useCallback((research: Research) => {
    setResearches((prev) => [research, ...prev]);
  }, []);

  const refresh = useCallback(() => {
    loadResearches();
  }, [loadResearches]);

  return {
    researches,
    isLoading,
    error,
    isDemo,
    addResearch,
    refresh,
  };
}
