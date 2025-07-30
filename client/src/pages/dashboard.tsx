import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BotStatusCard } from '@/components/bot-status-card';
import { ConversationItem } from '@/components/conversation-item';
import { KnowledgeUpload } from '@/components/knowledge-upload';
import { Bot, MessageSquare, CheckCircle, AlertTriangle, ArrowUp, ArrowDown } from 'lucide-react';
import { api } from '@/lib/api';

export default function Dashboard() {
  const { data: stats } = useQuery({
    queryKey: ['/api/stats'],
    queryFn: () => api.getStats(),
  });

  const { data: bots } = useQuery({
    queryKey: ['/api/bots'],
    queryFn: () => api.getBots(),
  });

  const { data: conversations } = useQuery({
    queryKey: ['/api/conversations'],
    queryFn: () => api.getConversations(),
  });

  const { data: knowledgeSources } = useQuery({
    queryKey: ['/api/knowledge'],
    queryFn: () => api.getKnowledgeSources(),
  });

  const handleAddBot = () => {
    // Would open a modal or navigate to bot creation
    console.log('Add bot clicked');
  };

  const recentConversations = conversations?.slice(0, 3) || [];
  const activeBots = bots?.filter((bot: any) => bot.isActive) || [];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Dashboard" 
        description="Monitor your AI support bots and conversations"
        action={{ label: 'Add Bot', onClick: handleAddBot }}
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6 space-y-6">
          {/* Status Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Active Bots</p>
                    <p className="text-2xl font-bold text-slate-900">{stats?.activeBots || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Bot className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-xs text-green-600 font-medium">All Online</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Today's Messages</p>
                    <p className="text-2xl font-bold text-slate-900">{stats?.todayMessages || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <MessageSquare className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <ArrowUp className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-green-600 font-medium">+23% vs yesterday</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Open Conversations</p>
                    <p className="text-2xl font-bold text-slate-900">{stats?.openConversations || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-6 h-6 text-emerald-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <ArrowUp className="w-3 h-3 text-green-500" />
                  <span className="text-xs text-green-600 font-medium">+5% this week</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Human Escalations</p>
                    <p className="text-2xl font-bold text-slate-900">{stats?.escalations || 0}</p>
                  </div>
                  <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-xs text-slate-600">2 pending response</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Bot Status and Recent Conversations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Bot Status Panel */}
            <Card>
              <CardHeader>
                <CardTitle>Bot Status</CardTitle>
                <p className="text-sm text-slate-600">Real-time monitoring of your bots</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {activeBots.length > 0 ? (
                  activeBots.map((bot: any) => (
                    <BotStatusCard key={bot.id} bot={bot} />
                  ))
                ) : (
                  <p className="text-slate-500 text-center py-8">No active bots found</p>
                )}
              </CardContent>
            </Card>

            {/* Recent Conversations */}
            <Card>
              <CardHeader>
                <CardTitle>Recent Conversations</CardTitle>
                <p className="text-sm text-slate-600">Latest user interactions</p>
              </CardHeader>
              <CardContent className="space-y-4">
                {recentConversations.length > 0 ? (
                  recentConversations.map((conversation: any) => (
                    <ConversationItem key={conversation.id} conversation={conversation} />
                  ))
                ) : (
                  <p className="text-slate-500 text-center py-8">No conversations yet</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Knowledge Base Management */}
          <Card>
            <CardHeader>
              <CardTitle>Knowledge Base</CardTitle>
              <p className="text-sm text-slate-600">Manage your AI training data and sources</p>
            </CardHeader>
            <CardContent>
              <KnowledgeUpload />
              
              {/* Knowledge Sources Summary */}
              {knowledgeSources && knowledgeSources.length > 0 && (
                <div className="mt-6">
                  <h4 className="font-medium text-slate-900 mb-4">Recent Sources</h4>
                  <div className="space-y-2">
                    {knowledgeSources.slice(0, 3).map((source: any) => (
                      <div key={source.id} className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                        <div>
                          <p className="font-medium text-slate-900">{source.name}</p>
                          <p className="text-sm text-slate-600 capitalize">{source.type.replace('_', ' ')}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs rounded-full font-medium ${
                          source.status === 'active' 
                            ? 'bg-green-100 text-green-700'
                            : source.status === 'processing'
                            ? 'bg-amber-100 text-amber-700'
                            : 'bg-red-100 text-red-700'
                        }`}>
                          {source.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
