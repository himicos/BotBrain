import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Header } from '@/components/layout/header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { KnowledgeUpload } from '@/components/knowledge-upload';
import { FileText, Globe, Eye, Trash } from 'lucide-react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function Knowledge() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: knowledgeSources, isLoading } = useQuery({
    queryKey: ['/api/knowledge'],
    queryFn: () => api.getKnowledgeSources(),
  });

  const deleteSourceMutation = useMutation({
    mutationFn: async (sourceId: string) => {
      // This would be implemented in the backend
      throw new Error('Delete functionality not implemented yet');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/knowledge'] });
      toast({
        title: 'Source deleted',
        description: 'Knowledge source has been removed.',
      });
    },
    onError: () => {
      toast({
        title: 'Delete failed',
        description: 'Could not delete the knowledge source.',
        variant: 'destructive',
      });
    },
  });

  const getSourceIcon = (type: string) => {
    switch (type) {
      case 'telegram_export':
        return <FileText className="w-4 h-4 text-blue-600" />;
      case 'website':
        return <Globe className="w-4 h-4 text-green-600" />;
      case 'file':
        return <FileText className="w-4 h-4 text-purple-600" />;
      default:
        return <FileText className="w-4 h-4 text-slate-600" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const baseClasses = "text-xs font-medium";
    switch (status) {
      case 'active':
        return <Badge className={`${baseClasses} bg-green-100 text-green-700`}>Active</Badge>;
      case 'processing':
        return <Badge className={`${baseClasses} bg-amber-100 text-amber-700`}>Processing</Badge>;
      case 'error':
        return <Badge className={`${baseClasses} bg-red-100 text-red-700`}>Error</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTypeBadge = (type: string) => {
    const baseClasses = "text-xs font-medium";
    switch (type) {
      case 'telegram_export':
        return <Badge className={`${baseClasses} bg-blue-100 text-blue-700`}>Telegram</Badge>;
      case 'website':
        return <Badge className={`${baseClasses} bg-green-100 text-green-700`}>Website</Badge>;
      case 'file':
        return <Badge className={`${baseClasses} bg-purple-100 text-purple-700`}>Document</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <Header 
        title="Knowledge Base" 
        description="Manage your AI training data and sources"
      />

      <main className="flex-1 overflow-auto bg-slate-50">
        <div className="p-6 space-y-6">
          {/* Upload Section */}
          <Card>
            <CardHeader>
              <CardTitle>Upload Knowledge</CardTitle>
              <p className="text-sm text-slate-600">Add new data sources for your AI to learn from</p>
            </CardHeader>
            <CardContent>
              <KnowledgeUpload />
            </CardContent>
          </Card>

          {/* Knowledge Sources Table */}
          <Card>
            <CardHeader>
              <CardTitle>Knowledge Sources</CardTitle>
              <p className="text-sm text-slate-600">Manage your existing knowledge sources</p>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-slate-600">Loading knowledge sources...</p>
                </div>
              ) : knowledgeSources && knowledgeSources.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Source</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Type</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Status</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Documents</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Last Updated</th>
                        <th className="text-left py-3 px-4 font-medium text-slate-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {knowledgeSources.map((source: any) => (
                        <tr key={source.id} className="border-b border-slate-100">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              {getSourceIcon(source.type)}
                              <span className="font-medium text-slate-900">{source.name}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            {getTypeBadge(source.type)}
                          </td>
                          <td className="py-3 px-4">
                            {getStatusBadge(source.status)}
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {source.metadata?.chunkCount || 0} chunks
                          </td>
                          <td className="py-3 px-4 text-slate-600">
                            {new Date(source.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <Button size="sm" variant="ghost">
                                <Eye className="w-4 h-4" />
                              </Button>
                              <Button 
                                size="sm" 
                                variant="ghost"
                                onClick={() => deleteSourceMutation.mutate(source.id)}
                                disabled={deleteSourceMutation.isPending}
                                className="text-red-600 hover:text-red-800"
                              >
                                <Trash className="w-4 h-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="text-center py-12">
                  <FileText className="w-12 h-12 text-slate-400 mx-auto mb-4" />
                  <p className="text-slate-500 mb-2">No knowledge sources found</p>
                  <p className="text-sm text-slate-400">Upload your first knowledge source to get started</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
