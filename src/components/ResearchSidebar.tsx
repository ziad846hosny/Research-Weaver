import { Plus, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { StatusBadge } from './StatusBadge';
import type { Research } from '@/lib/api';
import { format, parseISO } from 'date-fns';

interface ResearchSidebarProps {
  researches: Research[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  onNewResearch: () => void;
  isLoading: boolean;
}

function formatDate(dateString: string): string {
  try {
    const date = parseISO(dateString);
    return format(date, 'MMM d, yyyy');
  } catch {
    return dateString;
  }
}

function SkeletonItem() {
  return (
    <div className="p-4 border-b border-sidebar-border">
      <div className="skeleton-shimmer h-5 w-3/4 rounded mb-2" />
      <div className="skeleton-shimmer h-3 w-1/2 rounded mb-2" />
      <div className="skeleton-shimmer h-5 w-20 rounded-full" />
    </div>
  );
}

export function ResearchSidebar({
  researches,
  selectedId,
  onSelect,
  onNewResearch,
  isLoading,
}: ResearchSidebarProps) {
  return (
    <aside className="w-80 flex-shrink-0 bg-sidebar border-r border-sidebar-border flex flex-col h-screen">
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <h1 className="text-lg font-semibold text-sidebar-foreground mb-4 flex items-center gap-2">
          <FileText className="w-5 h-5" />
          Research Generator
        </h1>
        <Button
          onClick={onNewResearch}
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Research
        </Button>
      </div>

      {/* Research List */}
      <ScrollArea className="flex-1">
        {isLoading ? (
          <div>
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
            <SkeletonItem />
          </div>
        ) : researches.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-sm">No researches yet.</p>
            <p className="text-sm mt-1">Click "New Research" to get started!</p>
          </div>
        ) : (
          <div>
            {researches.map((research) => (
              <button
                key={research.thread_id}
                onClick={() => onSelect(research.thread_id)}
                className={`w-full text-left p-4 border-b border-sidebar-border transition-colors hover:bg-sidebar-accent ${
                  selectedId === research.thread_id
                    ? 'bg-sidebar-accent'
                    : ''
                }`}
              >
                <h3 className="font-medium text-sidebar-foreground line-clamp-2 mb-1">
                  {research.topic}
                </h3>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs text-muted-foreground">
                    {formatDate(research.created_at)}
                  </span>
                  <StatusBadge status={research.status} />
                </div>
                <span className="text-[10px] text-muted-foreground/60 mt-1 block">
                  ID: {research.thread_id}
                </span>
              </button>
            ))}
          </div>
        )}
      </ScrollArea>
    </aside>
  );
}
