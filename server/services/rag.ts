import { storage } from '../storage';
import type { Chunk, PromptConfig } from '@shared/schema';

export interface EmbeddingProvider {
  embed(text: string): Promise<number[]>;
}

export interface LLMProvider {
  generate(prompt: string, config: PromptConfig): Promise<{
    content: string;
    finish_reason: string;
    usage?: {
      prompt_tokens: number;
      completion_tokens: number;
    };
  }>;
}

export class OpenAIEmbeddingProvider implements EmbeddingProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async embed(text: string): Promise<number[]> {
    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'text-embedding-ada-002',
          input: text,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      return data.data[0].embedding;
    } catch (error) {
      console.error('Embedding error:', error);
      throw new Error('Failed to generate embedding');
    }
  }
}

export class OpenAILLMProvider implements LLMProvider {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async generate(prompt: string, config: PromptConfig): Promise<{
    content: string;
    finish_reason: string;
    usage?: { prompt_tokens: number; completion_tokens: number; };
  }> {
    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: config.systemPrompt },
            { role: 'user', content: prompt },
          ],
          temperature: config.temperature,
          top_p: config.topP,
          max_tokens: config.maxTokens,
        }),
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.statusText}`);
      }

      const data = await response.json();
      const choice = data.choices[0];

      return {
        content: choice.message.content,
        finish_reason: choice.finish_reason,
        usage: data.usage,
      };
    } catch (error) {
      console.error('LLM generation error:', error);
      throw new Error('Failed to generate response');
    }
  }
}

export class RAGService {
  private embeddingProvider: EmbeddingProvider;
  private llmProvider: LLMProvider;

  constructor(embeddingProvider: EmbeddingProvider, llmProvider: LLMProvider) {
    this.embeddingProvider = embeddingProvider;
    this.llmProvider = llmProvider;
  }

  async retrieveRelevantChunks(tenantId: string, query: string, limit = 6): Promise<Chunk[]> {
    // For MVP, return empty array - would implement actual vector search here
    // const queryEmbedding = await this.embeddingProvider.embed(query);
    // return await storage.searchChunks(tenantId, queryEmbedding, limit);
    return [];
  }

  async generateResponse(
    tenantId: string,
    query: string,
    conversationHistory: string[],
    config: PromptConfig
  ): Promise<{
    response: string;
    shouldEscalate: boolean;
    confidence: number;
  }> {
    try {
      // Retrieve relevant chunks
      const chunks = await this.retrieveRelevantChunks(tenantId, query);
      
      // Build context
      const context = chunks.map(chunk => chunk.text).join('\n\n');
      const history = conversationHistory.slice(-10).join('\n'); // Last 10 messages
      
      // Build prompt
      const style = config.style as any || {};
      const brandName = style.brand || 'Support';
      
      const prompt = `
Context from knowledge base:
${context}

Recent conversation:
${history}

User question: ${query}

Please respond as ${brandName} support assistant. If you're not confident in your answer or if this requires human intervention, include <ESCALATE reason="..." summary="..." /> in your response.
      `.trim();

      // Generate response
      const result = await this.llmProvider.generate(prompt, config);
      
      // Check for escalation
      const shouldEscalate = result.content.includes('<ESCALATE');
      const confidence = shouldEscalate ? 0.3 : 0.8; // Simple confidence scoring

      return {
        response: result.content.replace(/<ESCALATE[^>]*>/g, '').trim(),
        shouldEscalate,
        confidence,
      };
    } catch (error) {
      console.error('RAG generation error:', error);
      return {
        response: 'I apologize, but I\'m experiencing technical difficulties. Let me connect you with a human agent.',
        shouldEscalate: true,
        confidence: 0.0,
      };
    }
  }
}
