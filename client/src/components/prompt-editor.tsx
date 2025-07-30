import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

interface PromptConfig {
  id?: string;
  name: string;
  systemPrompt: string;
  style: {
    brand: string;
    confidenceThreshold: number;
    maxContextSnippets: number;
    escalationKeywords: string[];
  };
  temperature: number;
  topP: number;
  maxTokens: number;
}

interface PromptEditorProps {
  config?: PromptConfig;
  onSave: (config: PromptConfig) => void;
}

export function PromptEditor({ config, onSave }: PromptEditorProps) {
  const [formData, setFormData] = useState<PromptConfig>(config || {
    name: 'Default Configuration',
    systemPrompt: 'You are a helpful support assistant. Be professional, concise, and friendly.',
    style: {
      brand: 'Support',
      confidenceThreshold: 0.6,
      maxContextSnippets: 6,
      escalationKeywords: ['refund', 'payment failed', 'cannot login'],
    },
    temperature: 0.7,
    topP: 1.0,
    maxTokens: 1000,
  });

  const handleSave = () => {
    onSave(formData);
  };

  const updateStyle = (key: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      style: {
        ...prev.style,
        [key]: value,
      }
    }));
  };

  const handleKeywordsChange = (value: string) => {
    const keywords = value.split(',').map(k => k.trim()).filter(k => k.length > 0);
    updateStyle('escalationKeywords', keywords);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Basic Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Basic Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="config-name">Configuration Name</Label>
            <Input
              id="config-name"
              value={formData.name}
              onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
            />
          </div>

          <div>
            <Label htmlFor="brand-name">Brand Name</Label>
            <Input
              id="brand-name"
              value={formData.style.brand}
              onChange={(e) => updateStyle('brand', e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="system-prompt">System Prompt</Label>
            <Textarea
              id="system-prompt"
              rows={6}
              value={formData.systemPrompt}
              onChange={(e) => setFormData(prev => ({ ...prev, systemPrompt: e.target.value }))}
              placeholder="Define how your AI assistant should behave..."
            />
          </div>

          <div>
            <Label htmlFor="escalation-keywords">Escalation Keywords</Label>
            <Textarea
              id="escalation-keywords"
              rows={3}
              value={formData.style.escalationKeywords.join(', ')}
              onChange={(e) => handleKeywordsChange(e.target.value)}
              placeholder="refund, payment failed, cannot login"
            />
          </div>
        </CardContent>
      </Card>

      {/* Advanced Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Advanced Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label>Confidence Threshold: {formData.style.confidenceThreshold}</Label>
            <Slider
              value={[formData.style.confidenceThreshold]}
              onValueChange={([value]) => updateStyle('confidenceThreshold', value)}
              min={0}
              max={1}
              step={0.1}
              className="mt-2"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>Low (0.0)</span>
              <span>High (1.0)</span>
            </div>
          </div>

          <div>
            <Label htmlFor="max-snippets">Max Context Snippets</Label>
            <Select 
              value={formData.style.maxContextSnippets.toString()} 
              onValueChange={(value) => updateStyle('maxContextSnippets', parseInt(value))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="3">3 snippets</SelectItem>
                <SelectItem value="6">6 snippets</SelectItem>
                <SelectItem value="10">10 snippets</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Temperature: {formData.temperature}</Label>
            <Slider
              value={[formData.temperature]}
              onValueChange={([value]) => setFormData(prev => ({ ...prev, temperature: value }))}
              min={0}
              max={2}
              step={0.1}
              className="mt-2"
            />
          </div>

          <div>
            <Label>Top P: {formData.topP}</Label>
            <Slider
              value={[formData.topP]}
              onValueChange={([value]) => setFormData(prev => ({ ...prev, topP: value }))}
              min={0}
              max={1}
              step={0.1}
              className="mt-2"
            />
          </div>

          <div>
            <Label htmlFor="max-tokens">Max Tokens</Label>
            <Input
              id="max-tokens"
              type="number"
              value={formData.maxTokens}
              onChange={(e) => setFormData(prev => ({ ...prev, maxTokens: parseInt(e.target.value) }))}
            />
          </div>

          <Button onClick={handleSave} className="w-full">
            Save Configuration
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
