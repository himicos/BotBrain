import { Bot } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface BotStatusCardProps {
  bot: {
    id: string;
    publicUsername?: string;
    mode: string;
    isActive: boolean;
    lastSeen?: string;
  };
}

export function BotStatusCard({ bot }: BotStatusCardProps) {
  const isOnline = bot.isActive && bot.lastSeen && 
    new Date(bot.lastSeen).getTime() > Date.now() - 5 * 60 * 1000; // 5 minutes

  const statusColor = isOnline ? 'status-online' : 'bg-red-500';
  const statusText = isOnline ? 'Online' : 'Offline';
  const statusTextColor = isOnline ? 'text-green-600' : 'text-red-600';

  return (
    <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
          <Bot className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <p className="font-medium text-slate-900">@{bot.publicUsername}</p>
          <p className="text-sm text-slate-600">{bot.mode} mode</p>
        </div>
      </div>
      <div className="text-right">
        <div className="flex items-center gap-2 mb-1">
          <div className={`w-2 h-2 rounded-full ${statusColor}`}></div>
          <span className={`text-sm font-medium ${statusTextColor}`}>{statusText}</span>
        </div>
        <p className="text-xs text-slate-600">
          {bot.lastSeen ? `${formatDistanceToNow(new Date(bot.lastSeen))} ago` : 'Never'}
        </p>
      </div>
    </div>
  );
}
