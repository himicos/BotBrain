import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PromptEditor } from '@/components/prompt-editor';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Edit, Plus, Star, Settings } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function Prompts() {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState<any>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: promptConfigs, isLoading } = useQuery({
    queryKey: ['/api/prompts'],
    queryFn: () => api.getPromptConfigs(),
  });

  const createConfigMutation = useMutation({
    mutationFn: (data: any) => api.createPromptConfig(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/prompts'] });
      setIsEditorOpen(false);
      setEditingConfig(null);
      toast({
        title: 'Configuration saved',
        description: 'Prompt configuration has been created successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Save failed',
        description: 'Could not save the prompt configuration.',
        variant: 'destructive',
      });
    },
  });

  const updateConfigMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => 
      api.updatePromptConfig(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/prompts'] });
      setIsEditorOpen(false);
      setEditingConfig(null);
      toast({
        title: 'Configuration updated',
        description: 'Prompt configuration has been updated successfully.',
      });
    },
    onError: () => {
      toast({
        title: 'Update failed',
        description: 'Could not update the prompt configuration.',
        variant: 'destructive',
      });
    },
  });

  const handleSave = (config: any) => {
    if (editingConfig) {
      updateConfigMutation.mutate({ id: editingConfig.id, data: config });
    } else {
      createConfigMutation.mutate(config);
    }
  };

  const handleEdit = (config: any) => {
    setEditingConfig(config);
    setIsEditorOpen(true);
  };

  const handleCreate = () => {
    setEditingConfig(null);
    setIsEditorOpen(true);
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Prompt Configuration" 
        description="Customize AI behavior and response patterns"
        action={{
          label: 'New Configuration',
          onClick: handleCreate,
        }}
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6 space-y-6">
          {/* Current Configurations */}
          <Card>
            <CardHeader>
              <CardTitle>Prompt Configurations</CardTitle>
              <p className="text-sm text-slate-600">Manage your AI assistant behavior settings</p>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-slate-600">Loading configurations...</p>
                </div>
              ) : promptConfigs && promptConfigs.length > 0 ? (
                <div className="space-y-4">
                  {promptConfigs.map((config: any) => (
                    <div key={config.id} className="border border-slate-200 rounded-lg p-6">
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                            <Settings className="w-5 h-5 text-blue-600" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold text-slate-900">{config.name}</h3>
                              {config.isDefault && (
                                <Badge className="bg-green-100 text-green-700">
                                  <Star className="w-3 h-3 mr-1" />
                                  Default
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm text-slate-600">
                              Brand: {config.style?.brand || 'Not set'}
                            </p>
                          </div>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleEdit(config)}
                        >
                          <Edit className="w-4 h-4 mr-2" />
                          Edit
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
                        <div>
                          <p className="font-medium text-slate-700">Temperature</p>
                          <p className="text-slate-600">{config.temperature}</p>
                        </div>
                        <div>
                          <p className="font-medium text-slate-700">Max Tokens</p>
                          <p className="text-slate-600">{config.maxTokens}</p>
                        </div>
                        <div>
                          <p className="font-medium text-slate-700">Confidence Threshold</p>
                          <p className="text-slate-600">{config.style?.confidenceThreshold || 'Not set'}</p>
                        </div>
                        <div>
                          <p className="font-medium text-slate-700">Context Snippets</p>
                          <p className="text-slate-600">{config.style?.maxContextSnippets || 'Not set'}</p>
                        </div>
                      </div>

                      <div className="mt-4">
                        <p className="font-medium text-slate-700 mb-2">System Prompt Preview</p>
                        <div className="bg-slate-50 rounded-lg p-3 text-sm text-slate-600">
                          {config.systemPrompt.length > 200 
                            ? `${config.systemPrompt.substring(0, 200)}...`
                            : config.systemPrompt
                          }
                        </div>
                      </div>

                      {config.style?.escalationKeywords && config.style.escalationKeywords.length > 0 && (
                        <div className="mt-4">
                          <p className="font-medium text-slate-700 mb-2">Escalation Keywords</p>
                          <div className="flex flex-wrap gap-2">
                            {config.style.escalationKeywords.map((keyword: string, index: number) => (
                              <Badge key={index} variant="outline" className="text-xs">
                                {keyword}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12">
                  <Settings className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2">No prompt configurations found</p>
                  <p className="text-sm text-slate-400 mb-4">Create your first configuration to customize AI behavior</p>
                  <Button onClick={handleCreate}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Configuration
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Editor Modal */}
      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>
              {editingConfig ? 'Edit Configuration' : 'Create New Configuration'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-auto">
            <PromptEditor 
              config={editingConfig}
              onSave={handleSave}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
