import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { BotStatusCard } from '@/components/bot-status-card';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { Link, Settings } from 'lucide-react';

export default function Bots() {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newBot, setNewBot] = useState({
    telegramBotToken: '',
    mode: 'showcase',
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: bots, isLoading } = useQuery({
    queryKey: ['/api/bots'],
    queryFn: () => api.getBots(),
  });

  const createBotMutation = useMutation({
    mutationFn: (data: any) => api.createBot(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/bots'] });
      setIsCreateDialogOpen(false);
      setNewBot({ telegramBotToken: '', mode: 'showcase' });
      toast({
        title: 'Bot created',
        description: 'Your bot has been added successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Failed to create bot',
        description: 'Please check your bot token and try again.',
        variant: 'destructive',
      });
    },
  });

  const setWebhookMutation = useMutation({
    mutationFn: ({ botId, url }: { botId: string; url: string }) => 
      api.setWebhook(botId, url),
    onSuccess: () => {
      toast({
        title: 'Webhook updated',
        description: 'Bot webhook has been configured successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Webhook failed',
        description: 'Failed to set webhook URL.',
        variant: 'destructive',
      });
    },
  });

  const handleCreateBot = () => {
    createBotMutation.mutate(newBot);
  };

  const handleSetWebhook = (botId: string) => {
    const baseUrl = window.location.origin;
    const webhookUrl = `${baseUrl}/api/telegram/webhook/${botId}`;
    setWebhookMutation.mutate({ botId, url: webhookUrl });
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Bot Management" 
        description="Configure and monitor your Telegram bots"
        action={{
          label: 'Add Bot',
          onClick: () => setIsCreateDialogOpen(true),
        }}
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6 space-y-6">
          {/* Bot Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {isLoading ? (
              <p>Loading bots...</p>
            ) : bots?.length > 0 ? (
              bots.map((bot: any) => (
                <Card key={bot.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-lg">@{bot.publicUsername}</CardTitle>
                      <Badge variant={bot.isActive ? "default" : "secondary"}>
                        {bot.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <BotStatusCard bot={bot} />
                    
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleSetWebhook(bot.id)}
                        disabled={setWebhookMutation.isPending}
                      >
                        <Link className="w-4 h-4 mr-2" />
                        Set Webhook
                      </Button>
                      <Button size="sm" variant="outline">
                        <Settings className="w-4 h-4 mr-2" />
                        Settings
                      </Button>
                    </div>

                    <div className="text-sm text-slate-600">
                      <p>Mode: <span className="font-medium capitalize">{bot.mode}</span></p>
                      <p>Created: {new Date(bot.createdAt).toLocaleDateString()}</p>
                    </div>
                  </CardContent>
                </Card>
              ))
            ) : (
              <Card className="col-span-full">
                <CardContent className="text-center py-12">
                  <p className="text-slate-500 mb-4">No bots configured yet</p>
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    Create your first bot
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Create Bot Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Bot</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="bot-token">Telegram Bot Token</Label>
              <Input
                id="bot-token"
                placeholder="1234567890:ABCdefGHIjklMNOpqrsTUVwxyz"
                value={newBot.telegramBotToken}
                onChange={(e) => setNewBot(prev => ({ ...prev, telegramBotToken: e.target.value }))}
              />
              <p className="text-xs text-slate-500 mt-1">
                Get your bot token from @BotFather on Telegram
              </p>
            </div>

            <div>
              <Label htmlFor="bot-mode">Bot Mode</Label>
              <Select 
                value={newBot.mode} 
                onValueChange={(value) => setNewBot(prev => ({ ...prev, mode: value }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="showcase">Showcase (Shared)</SelectItem>
                  <SelectItem value="dedicated">Dedicated</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex gap-2 pt-4">
              <Button 
                variant="outline" 
                onClick={() => setIsCreateDialogOpen(false)}
                className="flex-1"
              >
                Cancel
              </Button>
              <Button 
                onClick={handleCreateBot}
                disabled={createBotMutation.isPending || !newBot.telegramBotToken}
                className="flex-1"
              >
                {createBotMutation.isPending ? 'Creating...' : 'Create Bot'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
