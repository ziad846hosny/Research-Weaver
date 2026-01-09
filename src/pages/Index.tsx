import { useState, useCallback } from 'react';
import { ResearchSidebar } from '@/components/ResearchSidebar';
import { ResearchEditor } from '@/components/ResearchEditor';
import { NewResearchModal } from '@/components/NewResearchModal';
import { useResearches } from '@/hooks/useResearches';
import { generateResearch, type Research } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Menu, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

const Index = () => {
  const { researches, isLoading, isDemo, addResearch, refresh } = useResearches();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { toast } = useToast();

  const handleSelectResearch = useCallback((id: number) => {
    setSelectedId(id);
    setSidebarOpen(false);
  }, []);

  const handleGenerate = useCallback(
    async (topic: string) => {
      try {
        const result = await generateResearch(topic);
        
        const newResearch: Research = {
          thread_id: result.thread_id,
          topic,
          status: 'generating',
          created_at: new Date().toISOString(),
        };
        
        addResearch(newResearch);
        setSelectedId(result.thread_id);

        toast({
          title: isDemo ? 'Demo Mode' : 'Research Generation Started',
          description: isDemo 
            ? 'Connect your Flask backend to generate real research.'
            : 'This will take 10-30 minutes. You can close this page and come back later.',
        });
      } catch (err) {
        console.error('Failed to start generation:', err);
        toast({
          title: 'Generation Failed',
          description: 'Unable to start research generation. Is the backend running?',
          variant: 'destructive',
        });
        throw err;
      }
    },
    [addResearch, toast, isDemo]
  );

  const handleRefresh = useCallback(() => {
    refresh();
    if (selectedId) {
      // Force reload the selected research
      const currentId = selectedId;
      setSelectedId(null);
      setTimeout(() => setSelectedId(currentId), 100);
    }
  }, [refresh, selectedId]);

  return (
    <div className="min-h-screen flex w-full bg-background">
      {/* Demo Mode Banner */}
      {isDemo && (
        <div className="fixed top-0 left-0 right-0 z-[60] bg-primary/10 border-b border-primary/20 px-4 py-2">
          <div className="flex items-center justify-center gap-2 text-sm text-primary">
            <Info className="w-4 h-4" />
            <span>
              <strong>Demo Mode:</strong> Connect your Flask backend at{' '}
              <code className="bg-primary/10 px-1.5 py-0.5 rounded text-xs">http://localhost:5000</code>{' '}
              to use the full app.
            </span>
          </div>
        </div>
      )}

      {/* Mobile Header */}
      <div className={`fixed left-0 right-0 z-50 md:hidden bg-card border-b border-border px-4 py-3 ${isDemo ? 'top-10' : 'top-0'}`}>
        <div className="flex items-center gap-3">
          <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="w-5 h-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="p-0 w-80">
              <ResearchSidebar
                researches={researches}
                selectedId={selectedId}
                onSelect={handleSelectResearch}
                onNewResearch={() => {
                  setSidebarOpen(false);
                  setIsModalOpen(true);
                }}
                isLoading={isLoading}
              />
            </SheetContent>
          </Sheet>
          <h1 className="font-semibold text-foreground">Research Generator</h1>
        </div>
      </div>

      {/* Desktop Sidebar */}
      <div className={`hidden md:block ${isDemo ? 'pt-10' : ''}`}>
        <ResearchSidebar
          researches={researches}
          selectedId={selectedId}
          onSelect={handleSelectResearch}
          onNewResearch={() => setIsModalOpen(true)}
          isLoading={isLoading}
        />
      </div>

      {/* Main Content */}
      <main className={`flex-1 ${isDemo ? 'md:pt-10 pt-24' : 'md:pt-0 pt-14'}`}>
        <ResearchEditor
          threadId={selectedId}
          onRefresh={handleRefresh}
          onBack={() => setSidebarOpen(true)}
        />
      </main>

      {/* New Research Modal */}
      <NewResearchModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        onGenerate={handleGenerate}
      />
    </div>
  );
};

export default Index;
