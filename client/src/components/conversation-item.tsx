import { User } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface ConversationItemProps {
  conversation: {
    id: string;
    userHandle?: string;
    status: string;
    lastActivityAt: string;
  };
  lastMessage?: {
    text: string;
    role: string;
  };
}

export function ConversationItem({ conversation, lastMessage }: ConversationItemProps) {
  const getStatusBadge = (status: string) => {
    const baseClasses = "px-2 py-1 text-xs rounded-full font-medium";
    switch (status) {
      case 'open':
        return `${baseClasses} bg-blue-100 text-blue-700`;
      case 'handoff':
        return `${baseClasses} bg-amber-100 text-amber-700`;
      case 'closed':
        return `${baseClasses} bg-green-100 text-green-700`;
      default:
        return `${baseClasses} bg-slate-100 text-slate-700`;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'open':
        return 'Active';
      case 'handoff':
        return 'Escalated';
      case 'closed':
        return 'Resolved';
      default:
        return status;
    }
  };

  return (
    <div className="flex items-start gap-3 p-3 border border-slate-200 rounded-lg">
      <div className="w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center">
        <User className="w-4 h-4 text-slate-600" />
      </div>
      <div className="flex-1">
        <div className="flex items-center justify-between mb-1">
          <p className="font-medium text-slate-900">@{conversation.userHandle || 'Unknown'}</p>
          <span className="text-xs text-slate-500">
            {formatDistanceToNow(new Date(conversation.lastActivityAt))} ago
          </span>
        </div>
        {lastMessage && (
          <p className="text-sm text-slate-600 mb-2">{lastMessage.text}</p>
        )}
        <div className="flex items-center gap-2">
          <span className={getStatusBadge(conversation.status)}>
            {getStatusText(conversation.status)}
          </span>
          {conversation.status === 'handoff' && (
            <span className="text-xs text-slate-500">pending response</span>
          )}
        </div>
      </div>
    </div>
  );
}
