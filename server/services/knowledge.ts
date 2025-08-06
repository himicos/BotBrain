import { storage } from '../storage';
import { embeddingService } from './embeddings';
import type { KnowledgeSource, Document, Chunk } from '@shared/schema';

export interface KnowledgeIngestionService {
  ingestTelegramExport(tenantId: string, fileName: string, data: any): Promise<void>;
  ingestWebsite(tenantId: string, url: string): Promise<void>;
  ingestDocument(tenantId: string, fileName: string, content: string): Promise<void>;
}

export class KnowledgeService implements KnowledgeIngestionService {
  async ingestTelegramExport(tenantId: string, fileName: string, data: any): Promise<void> {
    try {
      // Create knowledge source
      const source = await storage.createKnowledgeSource({
        tenantId,
        type: 'telegram_export',
        name: fileName,
        status: 'processing',
        metadata: { originalName: fileName, messageCount: data.messages?.length || 0 },
      });

      // Process messages and create documents
      if (data.messages && Array.isArray(data.messages)) {
        for (const message of data.messages) {
          if (message.text && typeof message.text === 'string') {
            const document = await storage.createDocument({
              tenantId,
              sourceId: source.id,
              title: `Message from ${message.from || 'Unknown'}`,
              content: message.text,
              metadata: {
                date: message.date,
                from: message.from,
                messageId: message.id,
              },
            });

            // Chunk the content
            await this.chunkAndStore(tenantId, document.id, message.text);
          }
        }
      }

      // Update source status
      await storage.updateKnowledgeSourceStatus(source.id, 'active');
    } catch (error) {
      console.error('Telegram export ingestion error:', error);
      throw new Error('Failed to ingest Telegram export');
    }
  }

  async ingestWebsite(tenantId: string, url: string): Promise<void> {
    try {
      // Create knowledge source
      const source = await storage.createKnowledgeSource({
        tenantId,
        type: 'website',
        name: url,
        url,
        status: 'processing',
      });

      // For MVP, simple fetch - would use proper crawling library in production
      const response = await fetch(url);
      const html = await response.text();
      
      // Simple text extraction (would use proper HTML parser in production)
      const content = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

      if (content) {
        const document = await storage.createDocument({
          tenantId,
          sourceId: source.id,
          title: `Content from ${url}`,
          url,
          content,
          metadata: { extractedAt: new Date().toISOString() },
        });

        // Chunk the content
        await this.chunkAndStore(tenantId, document.id, content);
      }

      // Update source status
      await storage.updateKnowledgeSourceStatus(source.id, 'active');
    } catch (error) {
      console.error('Website ingestion error:', error);
      throw new Error('Failed to ingest website');
    }
  }

  async ingestDocument(tenantId: string, fileName: string, content: string): Promise<void> {
    try {
      // Create knowledge source
      const source = await storage.createKnowledgeSource({
        tenantId,
        type: 'file',
        name: fileName,
        status: 'processing',
        metadata: { originalName: fileName },
      });

      // Create document
      const document = await storage.createDocument({
        tenantId,
        sourceId: source.id,
        title: fileName,
        content,
        metadata: { uploadedAt: new Date().toISOString() },
      });

      // Chunk the content
      await this.chunkAndStore(tenantId, document.id, content);

      // Update source status
      await storage.updateKnowledgeSourceStatus(source.id, 'active');
    } catch (error) {
      console.error('Document ingestion error:', error);
      throw new Error('Failed to ingest document');
    }
  }

  private async chunkAndStore(tenantId: string, documentId: string, content: string): Promise<void> {
    // Simple chunking strategy - split by sentences/paragraphs
    const chunks = this.chunkText(content, 500); // ~500 characters per chunk

    for (let i = 0; i < chunks.length; i++) {
      const text = chunks[i];
      
      // Generate embedding for the chunk
      const embedding = await embeddingService.generateEmbedding(text);
      
      await storage.createChunk({
        tenantId,
        documentId,
        idx: i,
        text,
        embedding: JSON.stringify(embedding),
      });
    }
  }

  private chunkText(text: string, maxLength: number): string[] {
    const chunks: string[] = [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    
    let currentChunk = '';
    
    for (const sentence of sentences) {
      const trimmedSentence = sentence.trim();
      if (currentChunk.length + trimmedSentence.length <= maxLength) {
        currentChunk += (currentChunk ? '. ' : '') + trimmedSentence;
      } else {
        if (currentChunk) {
          chunks.push(currentChunk + '.');
        }
        currentChunk = trimmedSentence;
      }
    }
    
    if (currentChunk) {
      chunks.push(currentChunk + '.');
    }
    
    return chunks;
  }
}

export const knowledgeService = new KnowledgeService();
