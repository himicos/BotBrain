import { useState } from 'react';
import { Upload, Globe, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export function KnowledgeUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [websiteUrl, setWebsiteUrl] = useState('');
  const { toast } = useToast();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const text = await file.text();
      let data;

      if (file.name.endsWith('.json')) {
        // Telegram export
        data = JSON.parse(text);
        await api.uploadTelegramExport(file.name, data);
      } else {
        // Regular document
        await api.uploadDocument(file.name, text);
      }

      toast({
        title: 'Upload successful',
        description: 'File has been uploaded and is being processed.',
      });
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: 'There was an error uploading your file.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleWebsiteCrawl = async () => {
    if (!websiteUrl) return;

    setIsUploading(true);
    try {
      await api.crawlWebsite(websiteUrl);
      setWebsiteUrl('');
      toast({
        title: 'Crawl started',
        description: 'Website is being crawled and processed.',
      });
    } catch (error) {
      toast({
        title: 'Crawl failed',
        description: 'There was an error crawling the website.',
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-blue-600" />
          </div>
          <CardTitle className="text-base">Telegram Export</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-sm text-slate-600 mb-4">Upload JSON/HTML chat exports</p>
          <Label htmlFor="telegram-upload" className="cursor-pointer">
            <Input
              id="telegram-upload"
              type="file"
              accept=".json,.html"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
            />
            <Button variant="outline" disabled={isUploading} className="w-full">
              <Upload className="w-4 h-4 mr-2" />
              {isUploading ? 'Uploading...' : 'Choose File'}
            </Button>
          </Label>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Globe className="w-6 h-6 text-green-600" />
          </div>
          <CardTitle className="text-base">Website Crawl</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600 text-center">Import from FAQ or support pages</p>
          <div className="space-y-2">
            <Label htmlFor="website-url">Website URL</Label>
            <Input
              id="website-url"
              type="url"
              placeholder="https://example.com/faq"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              disabled={isUploading}
            />
          </div>
          <Button 
            onClick={handleWebsiteCrawl} 
            disabled={isUploading || !websiteUrl}
            className="w-full"
          >
            {isUploading ? 'Crawling...' : 'Start Crawl'}
          </Button>
        </CardContent>
      </Card>

      <Card className="cursor-pointer hover:shadow-md transition-shadow">
        <CardHeader className="text-center">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-purple-600" />
          </div>
          <CardTitle className="text-base">Document Upload</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-sm text-slate-600 mb-4">PDF, DOCX, and markdown files</p>
          <Label htmlFor="document-upload" className="cursor-pointer">
            <Input
              id="document-upload"
              type="file"
              accept=".pdf,.docx,.md,.txt"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
            />
            <Button variant="outline" disabled={isUploading} className="w-full">
              <Upload className="w-4 h-4 mr-2" />
              {isUploading ? 'Uploading...' : 'Choose File'}
            </Button>
          </Label>
        </CardContent>
      </Card>
    </div>
  );
}
