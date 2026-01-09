import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import debounce from 'lodash.debounce';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { SaveStatus, type SaveStatusType } from './SaveStatus';
import { StatusBadge } from './StatusBadge';
import {
  Download,
  RefreshCw,
  FileText,
  ArrowLeft,
  Edit3,
  Eye,
  Loader2,
} from 'lucide-react';
import { updateResearch, fetchResearch, type ResearchDetail } from '@/lib/api';

interface ResearchEditorProps {
  threadId: number | null;
  onRefresh: () => void;
  onBack?: () => void;
}

export function ResearchEditor({ threadId, onRefresh, onBack }: ResearchEditorProps) {
  const [research, setResearch] = useState<ResearchDetail | null>(null);
  const [content, setContent] = useState('');
  const [saveStatus, setSaveStatus] = useState<SaveStatusType>('saved');
  const [isLoading, setIsLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  // Load research when threadId changes
  useEffect(() => {
    if (!threadId) {
      setResearch(null);
      setContent('');
      return;
    }

    const loadResearch = async () => {
      setIsLoading(true);
      try {
        const data = await fetchResearch(threadId);
        setResearch(data);
        setContent(data.content);
        setSaveStatus('saved');
      } catch (error) {
        console.error('Failed to load research:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadResearch();
  }, [threadId]);

  // Debounced save function
  const debouncedSave = useMemo(
    () =>
      debounce(async (id: number, newContent: string) => {
        setSaveStatus('saving');
        try {
          await updateResearch(id, newContent);
          setSaveStatus('saved');
        } catch (error) {
          console.error('Failed to save:', error);
          setSaveStatus('error');
        }
      }, 2000),
    []
  );

  // Handle content change
  const handleContentChange = useCallback(
    (newContent: string) => {
      setContent(newContent);
      setSaveStatus('unsaved');
      if (threadId) {
        debouncedSave(threadId, newContent);
      }
    },
    [threadId, debouncedSave]
  );

  // Manual save (Ctrl+S)
  const handleManualSave = useCallback(async () => {
    if (!threadId || saveStatus === 'saving') return;
    
    debouncedSave.cancel();
    setSaveStatus('saving');
    try {
      await updateResearch(threadId, content);
      setSaveStatus('saved');
    } catch (error) {
      console.error('Failed to save:', error);
      setSaveStatus('error');
    }
  }, [threadId, content, saveStatus, debouncedSave]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        handleManualSave();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'p') {
        e.preventDefault();
        handleDownloadPDF();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleManualSave]);

  // Download PDF
  const handleDownloadPDF = async () => {
    if (!contentRef.current || !research) return;

    setIsDownloading(true);
    try {
      const canvas = await html2canvas(contentRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#FEFDFB',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const imgX = (pdfWidth - imgWidth * ratio) / 2;

      // Handle multiple pages if content is long
      const pageHeight = pdfHeight;
      let heightLeft = imgHeight * ratio;
      let position = 0;

      pdf.addImage(imgData, 'PNG', imgX, position, imgWidth * ratio, imgHeight * ratio);
      heightLeft -= pageHeight;

      while (heightLeft > 0) {
        position = heightLeft - imgHeight * ratio;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', imgX, position, imgWidth * ratio, imgHeight * ratio);
        heightLeft -= pageHeight;
      }

      const filename = research.topic.replace(/[^a-z0-9]/gi, '_').substring(0, 50);
      pdf.save(`${filename}_research.pdf`);
    } catch (error) {
      console.error('Failed to generate PDF:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  // Empty state
  if (!threadId) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center p-8">
          <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-xl font-medium text-muted-foreground mb-2">
            No research selected
          </h2>
          <p className="text-sm text-muted-foreground">
            Select a research from the sidebar or generate a new one
          </p>
        </div>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center">
          <Loader2 className="w-10 h-10 mx-auto mb-4 text-primary animate-spin" />
          <p className="text-muted-foreground">Loading research...</p>
        </div>
      </div>
    );
  }

  if (!research) {
    return (
      <div className="flex-1 flex items-center justify-center bg-background">
        <div className="text-center p-8">
          <FileText className="w-16 h-16 mx-auto mb-4 text-muted-foreground/30" />
          <h2 className="text-xl font-medium text-muted-foreground mb-2">
            Research not found
          </h2>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-background h-screen overflow-hidden">
      {/* Top Action Bar */}
      <header className="flex-shrink-0 border-b border-border bg-card px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            {onBack && (
              <Button variant="ghost" size="icon" onClick={onBack} className="md:hidden">
                <ArrowLeft className="w-5 h-5" />
              </Button>
            )}
            <div>
              <h1 className="font-semibold text-foreground line-clamp-1 max-w-md">
                {research.topic}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <StatusBadge status={research.status} />
                <SaveStatus status={saveStatus} />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {research.status === 'generating' && (
              <Button variant="outline" size="sm" onClick={onRefresh}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Refresh
              </Button>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsEditing(!isEditing)}
            >
              {isEditing ? (
                <>
                  <Eye className="w-4 h-4 mr-2" />
                  Preview
                </>
              ) : (
                <>
                  <Edit3 className="w-4 h-4 mr-2" />
                  Edit
                </>
              )}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={handleDownloadPDF}
              disabled={isDownloading || !content}
            >
              {isDownloading ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Download className="w-4 h-4 mr-2" />
              )}
              Download PDF
            </Button>
          </div>
        </div>
      </header>

      {/* Content Area */}
      <div className="flex-1 overflow-auto">
        <div className="max-w-4xl mx-auto p-8">
          {isEditing ? (
            <Textarea
              value={content}
              onChange={(e) => handleContentChange(e.target.value)}
              className="research-editor w-full min-h-[calc(100vh-200px)] border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 p-0"
              placeholder="Write your research content in Markdown..."
            />
          ) : (
            <div ref={contentRef} className="research-content animate-fade-in">
              {content ? (
                <ReactMarkdown>{content}</ReactMarkdown>
              ) : research.status === 'generating' ? (
                <div className="text-center py-16">
                  <Loader2 className="w-12 h-12 mx-auto mb-4 text-warning animate-spin" />
                  <h3 className="text-lg font-medium text-foreground mb-2">
                    Generating Your Research
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    This process takes 10-30 minutes due to thorough analysis.
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Feel free to close this page - your research will be ready when you return.
                  </p>
                </div>
              ) : (
                <p className="text-muted-foreground">No content available.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
