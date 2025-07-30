import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Key, 
  Server, 
  Shield, 
  Bell,
  Database,
  Activity,
  CheckCircle,
  AlertTriangle,
  Eye,
  EyeOff
} from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function Settings() {
  const [showApiKey, setShowApiKey] = useState(false);
  const [newApiKey, setNewApiKey] = useState({
    name: '',
    provider: 'openai',
    key: '',
  });
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: apiKeys, isLoading: keysLoading } = useQuery({
    queryKey: ['/api/api-keys'],
    queryFn: () => api.getApiKeys(),
  });

  const createApiKeyMutation = useMutation({
    mutationFn: (data: any) => api.createApiKey(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/api-keys'] });
      setNewApiKey({ name: '', provider: 'openai', key: '' });
      toast({
        title: 'API key saved',
        description: 'Your API key has been securely stored.',
      });
    },
    onError: () => {
      toast({
        title: 'Failed to save API key',
        description: 'There was an error saving your API key.',
        variant: 'destructive',
      });
    },
  });

  const handleSaveApiKey = () => {
    if (!newApiKey.name || !newApiKey.key) return;
    createApiKeyMutation.mutate(newApiKey);
  };

  const systemHealthItems = [
    {
      name: 'Database',
      status: 'healthy',
      icon: Database,
      details: 'Response: 12ms',
      color: 'green',
    },
    {
      name: 'API Server',
      status: 'online',
      icon: Server,
      details: 'Uptime: 99.9%',
      color: 'green',
    },
    {
      name: 'Webhooks',
      status: 'active',
      icon: Activity,
      details: '3 endpoints',
      color: 'green',
    },
    {
      name: 'AI Services',
      status: 'rate_limited',
      icon: Shield,
      details: 'API quota: 89%',
      color: 'amber',
    },
  ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Settings" 
        description="Configure your platform settings and integrations"
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6">
          <Tabs defaultValue="api-keys" className="space-y-6">
            <TabsList>
              <TabsTrigger value="api-keys">API Keys</TabsTrigger>
              <TabsTrigger value="notifications">Notifications</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="system">System Health</TabsTrigger>
            </TabsList>

            {/* API Keys Tab */}
            <TabsContent value="api-keys" className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Add New API Key */}
                <Card>
                  <CardHeader>
                    <CardTitle>Add API Key</CardTitle>
                    <p className="text-sm text-slate-600">Configure your AI provider credentials</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="key-name">Key Name</Label>
                      <Input
                        id="key-name"
                        placeholder="OpenAI Production"
                        value={newApiKey.name}
                        onChange={(e) => setNewApiKey(prev => ({ ...prev, name: e.target.value }))}
                      />
                    </div>

                    <div>
                      <Label htmlFor="provider">Provider</Label>
                      <Select 
                        value={newApiKey.provider} 
                        onValueChange={(value) => setNewApiKey(prev => ({ ...prev, provider: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="openai">OpenAI</SelectItem>
                          <SelectItem value="azure">Azure OpenAI</SelectItem>
                          <SelectItem value="anthropic">Anthropic</SelectItem>
                          <SelectItem value="cohere">Cohere</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="api-key">API Key</Label>
                      <div className="relative">
                        <Input
                          id="api-key"
                          type={showApiKey ? 'text' : 'password'}
                          placeholder="sk-..."
                          value={newApiKey.key}
                          onChange={(e) => setNewApiKey(prev => ({ ...prev, key: e.target.value }))}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-2 top-1/2 transform -translate-y-1/2 h-7 w-7 p-0"
                          onClick={() => setShowApiKey(!showApiKey)}
                        >
                          {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>

                    <Button 
                      onClick={handleSaveApiKey}
                      disabled={createApiKeyMutation.isPending || !newApiKey.name || !newApiKey.key}
                      className="w-full"
                    >
                      {createApiKeyMutation.isPending ? 'Saving...' : 'Save API Key'}
                    </Button>
                  </CardContent>
                </Card>

                {/* Existing API Keys */}
                <Card>
                  <CardHeader>
                    <CardTitle>Saved API Keys</CardTitle>
                    <p className="text-sm text-slate-600">Manage your stored credentials</p>
                  </CardHeader>
                  <CardContent>
                    {keysLoading ? (
                      <div className="text-center py-8">
                        <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                        <p className="text-sm text-slate-600">Loading...</p>
                      </div>
                    ) : apiKeys && apiKeys.length > 0 ? (
                      <div className="space-y-3">
                        {apiKeys.map((key: any) => (
                          <div key={key.id} className="flex items-center justify-between p-3 border border-slate-200 rounded-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                                <Key className="w-4 h-4 text-blue-600" />
                              </div>
                              <div>
                                <p className="font-medium text-slate-900">{key.name}</p>
                                <p className="text-sm text-slate-600 capitalize">{key.provider}</p>
                              </div>
                            </div>
                            <Badge variant="outline">Active</Badge>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <Key className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                        <p className="text-sm text-slate-500">No API keys configured</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Notifications Tab */}
            <TabsContent value="notifications" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Notification Settings</CardTitle>
                  <p className="text-sm text-slate-600">Configure how you receive alerts and updates</p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900">Escalation Alerts</h4>
                        <p className="text-sm text-slate-600">Get notified when conversations are escalated</p>
                      </div>
                      <Button variant="outline" size="sm">Configure</Button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900">System Health</h4>
                        <p className="text-sm text-slate-600">Alerts for system downtime or issues</p>
                      </div>
                      <Button variant="outline" size="sm">Configure</Button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900">Daily Reports</h4>
                        <p className="text-sm text-slate-600">Daily summary of bot performance</p>
                      </div>
                      <Button variant="outline" size="sm">Configure</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <p className="text-sm text-slate-600">Manage security and compliance settings</p>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900">Webhook Security</h4>
                        <p className="text-sm text-slate-600">Secret token validation for webhooks</p>
                      </div>
                      <Badge className="bg-green-100 text-green-700">Enabled</Badge>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900">Data Retention</h4>
                        <p className="text-sm text-slate-600">Automatically delete old conversations</p>
                      </div>
                      <Button variant="outline" size="sm">Configure</Button>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium text-slate-900">Audit Logging</h4>
                        <p className="text-sm text-slate-600">Track all admin actions and changes</p>
                      </div>
                      <Badge className="bg-green-100 text-green-700">Active</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* System Health Tab */}
            <TabsContent value="system" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>System Health</CardTitle>
                  <p className="text-sm text-slate-600">Monitor system status and performance</p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {systemHealthItems.map((item) => (
                      <div key={item.name} className="p-4 border border-slate-200 rounded-lg">
                        <div className="flex items-center gap-3 mb-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                            item.color === 'green' ? 'bg-green-100' : 'bg-amber-100'
                          }`}>
                            <item.icon className={`w-4 h-4 ${
                              item.color === 'green' ? 'text-green-600' : 'text-amber-600'
                            }`} />
                          </div>
                          <span className="font-medium text-slate-900">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-2 mb-1">
                          <div className={`w-2 h-2 rounded-full ${
                            item.color === 'green' ? 'bg-green-500' : 'bg-amber-500'
                          }`}></div>
                          <span className={`text-sm font-medium ${
                            item.color === 'green' ? 'text-green-600' : 'text-amber-600'
                          }`}>
                            {item.status === 'healthy' ? 'Healthy' :
                             item.status === 'online' ? 'Online' :
                             item.status === 'active' ? 'Active' :
                             'Rate Limited'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">{item.details}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
