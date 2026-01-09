import { CheckCircle, Loader2, XCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: 'generating' | 'completed' | 'failed';
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'completed') {
    return (
      <span className="status-badge status-completed">
        <CheckCircle className="w-3 h-3" />
        Completed
      </span>
    );
  }

  if (status === 'generating') {
    return (
      <span className="status-badge status-generating">
        <Loader2 className="w-3 h-3 animate-spin" />
        Generating
        <span className="generating-dots">
          <span>.</span>
          <span>.</span>
          <span>.</span>
        </span>
      </span>
    );
  }

  return (
    <span className="status-badge status-failed">
      <XCircle className="w-3 h-3" />
      Failed
    </span>
  );
}
