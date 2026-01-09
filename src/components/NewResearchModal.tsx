import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Sparkles } from 'lucide-react';

interface NewResearchModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGenerate: (topic: string) => Promise<void>;
}

export function NewResearchModal({ open, onOpenChange, onGenerate }: NewResearchModalProps) {
  const [topic, setTopic] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSubmit = async () => {
    if (!topic.trim()) return;
    
    setIsGenerating(true);
    try {
      await onGenerate(topic.trim());
      setTopic('');
      onOpenChange(false);
    } catch {
      // Error handling done in parent
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && e.ctrlKey && topic.trim()) {
      handleSubmit();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            Generate New Research
          </DialogTitle>
          <DialogDescription>
            Enter a research topic and our AI will generate a comprehensive research paper.
            This process takes <strong>10-30 minutes</strong> due to thorough analysis.
          </DialogDescription>
        </DialogHeader>

        <div className="py-4">
          <Textarea
            placeholder="Enter your research topic..."
            value={topic}
            onChange={(e) => setTopic(e.target.value.slice(0, 200))}
            onKeyDown={handleKeyDown}
            className="min-h-[100px] resize-none font-sans"
            disabled={isGenerating}
          />
          <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground">
            <span>{topic.length}/200 characters</span>
            <span>Ctrl+Enter to submit</span>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isGenerating}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!topic.trim() || isGenerating}
            className="bg-primary hover:bg-primary/90"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Starting...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Research
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
