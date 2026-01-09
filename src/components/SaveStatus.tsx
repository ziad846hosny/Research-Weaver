import { Check, Loader2, AlertCircle, Circle } from 'lucide-react';

export type SaveStatusType = 'saved' | 'saving' | 'unsaved' | 'error';

interface SaveStatusProps {
  status: SaveStatusType;
}

export function SaveStatus({ status }: SaveStatusProps) {
  if (status === 'saved') {
    return (
      <span className="save-status saved">
        <Check className="w-3.5 h-3.5" />
        Saved
      </span>
    );
  }

  if (status === 'saving') {
    return (
      <span className="save-status saving">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Saving...
      </span>
    );
  }

  if (status === 'unsaved') {
    return (
      <span className="save-status unsaved">
        <Circle className="w-3.5 h-3.5" />
        Unsaved changes
      </span>
    );
  }

  return (
    <span className="save-status error">
      <AlertCircle className="w-3.5 h-3.5" />
      Save failed
    </span>
  );
}
