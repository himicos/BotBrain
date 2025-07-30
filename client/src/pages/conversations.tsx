import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ConversationItem } from '@/components/conversation-item';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, Search, Filter, User, Bot } from 'lucide-react';
import { api } from '@/lib/api';
import { formatDistanceToNow } from 'date-fns';

export default function Conversations() {
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['/api/conversations'],
    queryFn: () => api.getConversations(),
  });

  const { data: messages } = useQuery({
    queryKey: ['/api/conversations', selectedConversation?.id, 'messages'],
    queryFn: () => api.getMessages(selectedConversation.id),
    enabled: !!selectedConversation,
  });

  const filteredConversations = conversations?.filter((conv: any) => {
    const matchesStatus = statusFilter === 'all' || conv.status === statusFilter;
    const matchesSearch = !searchQuery || 
      conv.userHandle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      conv.chatId.includes(searchQuery);
    return matchesStatus && matchesSearch;
  }) || [];

  const getMessageIcon = (role: string) => {
    switch (role) {
      case 'user':
        return <User className="w-4 h-4 text-blue-600" />;
      case 'assistant':
        return <Bot className="w-4 h-4 text-green-600" />;
      case 'agent':
        return <User className="w-4 h-4 text-purple-600" />;
      default:
        return <MessageSquare className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Conversations" 
        description="Monitor and manage customer conversations"
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6 space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex gap-4 items-center">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search by user or chat ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-48">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Conversations</SelectItem>
                    <SelectItem value="open">Open</SelectItem>
                    <SelectItem value="handoff">Escalated</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Conversations List */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Conversations</CardTitle>
              <p className="text-sm text-slate-600">
                {filteredConversations.length} conversation{filteredConversations.length !== 1 ? 's' : ''}
              </p>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-slate-600">Loading conversations...</p>
                </div>
              ) : filteredConversations.length > 0 ? (
                <div className="space-y-4">
                  {filteredConversations.map((conversation: any) => (
                    <div
                      key={conversation.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedConversation(conversation)}
                    >
                      <ConversationItem conversation={conversation} />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <MessageSquare className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2">No conversations found</p>
                  <p className="text-sm text-slate-400">
                    {searchQuery || statusFilter !== 'all' 
                      ? 'Try adjusting your filters'
                      : 'Conversations will appear here when users interact with your bots'
                    }
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Conversation Detail Modal */}
      <Dialog open={!!selectedConversation} onOpenChange={() => setSelectedConversation(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center justify-between">
              <span>Conversation with @{selectedConversation?.userHandle || 'Unknown'}</span>
              <Badge 
                className={
                  selectedConversation?.status === 'open' ? 'bg-blue-100 text-blue-700' :
                  selectedConversation?.status === 'handoff' ? 'bg-amber-100 text-amber-700' :
                  'bg-green-100 text-green-700'
                }
              >
                {selectedConversation?.status}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto space-y-4 py-4">
            {messages?.length > 0 ? (
              messages.map((message: any) => (
                <div key={message.id} className={`flex gap-3 ${
                  message.role === 'user' ? 'justify-start' : 'justify-end'
                }`}>
                  <div className={`flex gap-3 max-w-[80%] ${
                    message.role === 'user' ? 'flex-row' : 'flex-row-reverse'
                  }`}>
                    <div className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-100">
                      {getMessageIcon(message.role)}
                    </div>
                    <div className={`rounded-lg p-3 ${
                      message.role === 'user' 
                        ? 'bg-slate-100 text-slate-900'
                        : message.role === 'agent'
                        ? 'bg-purple-100 text-purple-900'
                        : 'bg-blue-100 text-blue-900'
                    }`}>
                      <p className="text-sm">{message.text}</p>
                      <p className="text-xs opacity-70 mt-1">
                        {formatDistanceToNow(new Date(message.createdAt))} ago
                      </p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-center text-slate-500 py-8">No messages found</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
