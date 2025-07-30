import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertTriangle, MessageCircle, User, Clock } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { formatDistanceToNow } from 'date-fns';

export default function Escalations() {
  const [selectedConversation, setSelectedConversation] = useState<any>(null);
  const [agentReply, setAgentReply] = useState('');
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: conversations, isLoading } = useQuery({
    queryKey: ['/api/conversations'],
    queryFn: () => api.getConversations(),
  });

  const { data: messages } = useQuery({
    queryKey: ['/api/conversations', selectedConversation?.id, 'messages'],
    queryFn: () => api.getMessages(selectedConversation.id),
    enabled: !!selectedConversation,
  });

  const sendReplyMutation = useMutation({
    mutationFn: ({ conversationId, message }: { conversationId: string; message: string }) =>
      api.sendAgentReply(conversationId, message),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/conversations'] });
      setAgentReply('');
      setSelectedConversation(null);
      toast({
        title: 'Reply sent',
        description: 'Your response has been sent to the user.',
      });
    },
    onError: () => {
      toast({
        title: 'Failed to send reply',
        description: 'There was an error sending your response.',
        variant: 'destructive',
      });
    },
  });

  const escalatedConversations = conversations?.filter((conv: any) => conv.status === 'handoff') || [];

  const handleSendReply = () => {
    if (!selectedConversation || !agentReply.trim()) return;
    
    sendReplyMutation.mutate({
      conversationId: selectedConversation.id,
      message: agentReply.trim(),
    });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Escalations" 
        description="Handle conversations that require human intervention"
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6 space-y-6">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Pending Escalations</p>
                    <p className="text-2xl font-bold text-slate-900">{escalatedConversations.length}</p>
                  </div>
                  <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-amber-600" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Requires immediate attention</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Avg Response Time</p>
                    <p className="text-2xl font-bold text-slate-900">12m</p>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-6 h-6 text-blue-600" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Last 24 hours</p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-600">Resolved Today</p>
                    <p className="text-2xl font-bold text-slate-900">8</p>
                  </div>
                  <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                    <MessageCircle className="w-6 h-6 text-green-600" />
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-2">Great work!</p>
              </CardContent>
            </Card>
          </div>

          {/* Escalated Conversations */}
          <Card>
            <CardHeader>
              <CardTitle>Pending Escalations</CardTitle>
              <p className="text-sm text-slate-600">Conversations requiring human assistance</p>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-slate-600">Loading escalations...</p>
                </div>
              ) : escalatedConversations.length > 0 ? (
                <div className="space-y-4">
                  {escalatedConversations.map((conversation: any) => (
                    <div
                      key={conversation.id}
                      className="border border-amber-200 rounded-lg p-4 bg-amber-50 cursor-pointer hover:bg-amber-100 transition-colors"
                      onClick={() => setSelectedConversation(conversation)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="w-10 h-10 bg-amber-200 rounded-full flex items-center justify-center">
                            <User className="w-5 h-5 text-amber-700" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              <p className="font-medium text-slate-900">@{conversation.userHandle || 'Unknown'}</p>
                              <Badge className="bg-amber-100 text-amber-700">Escalated</Badge>
                            </div>
                            <p className="text-sm text-slate-600">Chat ID: {conversation.chatId}</p>
                            <p className="text-xs text-slate-500 mt-1">
                              Escalated {formatDistanceToNow(new Date(conversation.lastActivityAt))} ago
                            </p>
                          </div>
                        </div>
                        <Button 
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedConversation(conversation);
                          }}
                        >
                          Respond
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <AlertTriangle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2">No pending escalations</p>
                  <p className="text-sm text-slate-400">All conversations are being handled by AI</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Agent Response Modal */}
      <Dialog open={!!selectedConversation} onOpenChange={() => setSelectedConversation(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              Respond to @{selectedConversation?.userHandle || 'Unknown'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto space-y-4 py-4 border rounded-lg p-4 bg-slate-50 max-h-64">
            {messages?.slice(-5).map((message: any) => (
              <div key={message.id} className={`flex gap-3 ${
                message.role === 'user' ? 'justify-start' : 'justify-end'
              }`}>
                <div className={`flex gap-3 max-w-[80%] ${
                  message.role === 'user' ? 'flex-row' : 'flex-row-reverse'
                }`}>
                  <div className="w-6 h-6 rounded-full flex items-center justify-center bg-slate-200">
                    {message.role === 'user' ? 
                      <User className="w-3 h-3 text-slate-600" /> : 
                      <MessageCircle className="w-3 h-3 text-slate-600" />
                    }
                  </div>
                  <div className={`rounded-lg p-2 text-sm ${
                    message.role === 'user' 
                      ? 'bg-white text-slate-900'
                      : 'bg-blue-100 text-blue-900'
                  }`}>
                    <p>{message.text}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Your Response
              </label>
              <Textarea
                value={agentReply}
                onChange={(e) => setAgentReply(e.target.value)}
                placeholder="Type your response to the user..."
                rows={4}
              />
            </div>
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                onClick={() => setSelectedConversation(null)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleSendReply}
                disabled={sendReplyMutation.isPending || !agentReply.trim()}
                className="flex-1"
              >
                {sendReplyMutation.isPending ? 'Sending...' : 'Send Reply'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
