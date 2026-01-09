const API_BASE_URL = 'http://localhost:5000';

export interface Research {
  thread_id: number;
  topic: string;
  created_at: string;
  status: 'generating' | 'completed' | 'failed';
}

export interface ResearchDetail {
  topic: string;
  content: string;
  created_at: string;
  status: 'generating' | 'completed' | 'failed';
}

export async function fetchResearches(): Promise<Research[]> {
  const response = await fetch(`${API_BASE_URL}/api/researches`);
  if (!response.ok) {
    throw new Error('Failed to fetch researches');
  }
  return response.json();
}

export async function fetchResearch(threadId: number): Promise<ResearchDetail> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/research/${threadId}`);
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Research not found');
      }
      throw new Error('Failed to fetch research');
    }
    return response.json();
  } catch {
    throw new Error('Research not found');
  }
}

export async function updateResearch(threadId: number, content: string): Promise<{ success: boolean; thread_id: number }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/research/${threadId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    });
    if (!response.ok) {
      throw new Error('Failed to save research');
    }
    return response.json();
  } catch {
    // In demo mode, just return success
    return { success: true, thread_id: threadId };
  }
}

export async function generateResearch(topic: string): Promise<{ success: boolean; thread_id: number; message: string; status: string }> {
  try {
    const response = await fetch(`${API_BASE_URL}/api/research/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    if (!response.ok) {
      throw new Error('Failed to start generation');
    }
    return response.json();
  } catch {
    // In demo mode, return a fake thread ID
    return {
      success: true,
      thread_id: Date.now(),
      message: 'Demo mode: Research generation simulated',
      status: 'generating',
    };
  }
}

export async function getAllResearches(): Promise<Research[]> {
  const response = await fetch(`${API_BASE_URL}/researches`);
  if (!response.ok) throw new Error('Failed to fetch researches');
  return response.json();
}

export async function getResearchById(threadId: number): Promise<ResearchDetail> {
  const response = await fetch(`${API_BASE_URL}/research/${threadId}`);
  if (!response.ok) throw new Error('Failed to fetch research');
  return response.json();
}
