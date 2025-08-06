import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq, and, desc, asc, sql, count } from "drizzle-orm";
import * as schema from "@shared/schema";
import type {
  Tenant, InsertTenant,
  User, InsertUser,
  Bot, InsertBot,
  Conversation, InsertConversation,
  Message, InsertMessage,
  KnowledgeSource, InsertKnowledgeSource,
  Document, InsertDocument,
  Chunk, InsertChunk,
  PromptConfig, InsertPromptConfig,
  EscalationRule, InsertEscalationRule,
  ApiKey, InsertApiKey,
  AuditLog, InsertAuditLog
} from "@shared/schema";

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString);
const db = drizzle(client, { schema });

export interface IStorage {
  // Tenant operations
  getTenant(id: string): Promise<Tenant | undefined>;
  getTenantBySlug(slug: string): Promise<Tenant | undefined>;
  createTenant(tenant: InsertTenant): Promise<Tenant>;
  getAllTenants(): Promise<Tenant[]>;

  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserLastLogin(userId: string): Promise<void>;
  getUsersByTenant(tenantId: string): Promise<User[]>;
  getAllUsers(): Promise<User[]>;
  createSuperAdmin(email: string, passwordHash: string): Promise<User>;

  // Bot operations
  getBot(id: string): Promise<Bot | undefined>;
  getBotsByTenant(tenantId: string): Promise<Bot[]>;
  getBotByToken(token: string): Promise<Bot | undefined>;
  createBot(bot: InsertBot): Promise<Bot>;
  updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined>;
  updateBotLastSeen(id: string): Promise<void>;

  // Conversation operations
  getConversation(id: string): Promise<Conversation | undefined>;
  getConversationsByChatId(tenantId: string, chatId: string): Promise<Conversation[]>;
  getConversationByChatId(chatId: string): Promise<Conversation | undefined>;
  getConversationsByTenant(tenantId: string, limit?: number): Promise<Conversation[]>;
  createConversation(conversation: InsertConversation): Promise<Conversation>;
  updateConversationStatus(id: string, status: string): Promise<void>;

  // Message operations
  getMessage(id: string): Promise<Message | undefined>;
  getMessagesByConversation(conversationId: string, limit?: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;

  // Knowledge operations
  getKnowledgeSource(id: string): Promise<KnowledgeSource | undefined>;
  getKnowledgeSourcesByTenant(tenantId: string): Promise<KnowledgeSource[]>;
  createKnowledgeSource(source: InsertKnowledgeSource): Promise<KnowledgeSource>;
  updateKnowledgeSourceStatus(id: string, status: string): Promise<void>;
  deleteKnowledgeSource(id: string): Promise<void>;

  getDocument(id: string): Promise<Document | undefined>;
  getDocumentsBySource(sourceId: string): Promise<Document[]>;
  createDocument(document: InsertDocument): Promise<Document>;

  getChunksByDocument(documentId: string): Promise<Chunk[]>;
  createChunk(chunk: InsertChunk): Promise<Chunk>;
  searchChunks(tenantId: string, query: string, limit?: number): Promise<Chunk[]>;

  // Prompt configuration
  getPromptConfig(id: string): Promise<PromptConfig | undefined>;
  getPromptConfigsByTenant(tenantId: string): Promise<PromptConfig[]>;
  getDefaultPromptConfig(tenantId: string): Promise<PromptConfig | undefined>;
  createPromptConfig(config: InsertPromptConfig): Promise<PromptConfig>;
  updatePromptConfig(id: string, updates: Partial<PromptConfig>): Promise<PromptConfig | undefined>;

  // Escalation rules
  getEscalationRulesByTenant(tenantId: string): Promise<EscalationRule[]>;
  createEscalationRule(rule: InsertEscalationRule): Promise<EscalationRule>;

  // API keys
  getApiKeysByTenant(tenantId: string): Promise<ApiKey[]>;
  createApiKey(apiKey: InsertApiKey): Promise<ApiKey>;

  // Audit logs
  createAuditLog(log: InsertAuditLog): Promise<AuditLog>;

  // Statistics
  getTenantStats(tenantId: string): Promise<{
    activeBots: number;
    todayMessages: number;
    openConversations: number;
    escalations: number;
  }>;
}

export class DbStorage implements IStorage {
  async getTenant(id: string): Promise<Tenant | undefined> {
    const result = await db.select().from(schema.tenants).where(eq(schema.tenants.id, id)).limit(1);
    return result[0];
  }

  async getTenantBySlug(slug: string): Promise<Tenant | undefined> {
    const result = await db.select().from(schema.tenants).where(eq(schema.tenants.slug, slug)).limit(1);
    return result[0];
  }

  async createTenant(tenant: InsertTenant): Promise<Tenant> {
    const result = await db.insert(schema.tenants).values(tenant).returning();
    return result[0];
  }

  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    return result[0];
  }

  async createUser(user: InsertUser): Promise<User> {
    const result = await db.insert(schema.users).values(user).returning();
    return result[0];
  }

  async updateUserLastLogin(userId: string): Promise<void> {
    await db.update(schema.users)
      .set({ lastLogin: new Date() })
      .where(eq(schema.users.id, userId));
  }

  async getAllTenants(): Promise<Tenant[]> {
    return await db.select().from(schema.tenants).orderBy(asc(schema.tenants.createdAt));
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(schema.users).orderBy(asc(schema.users.createdAt));
  }

  async createSuperAdmin(email: string, passwordHash: string): Promise<User> {
    const result = await db.insert(schema.users).values({
      email,
      passwordHash,
      role: 'super_admin',
      isActive: true,
      tenantId: null, // Super admin doesn't belong to any tenant
    }).returning();
    return result[0];
  }

  async getUsersByTenant(tenantId: string): Promise<User[]> {
    return await db.select().from(schema.users).where(eq(schema.users.tenantId, tenantId));
  }

  async getBot(id: string): Promise<Bot | undefined> {
    const result = await db.select().from(schema.bots).where(eq(schema.bots.id, id)).limit(1);
    return result[0];
  }

  async getBotsByTenant(tenantId: string): Promise<Bot[]> {
    return await db.select().from(schema.bots).where(eq(schema.bots.tenantId, tenantId));
  }

  async getBotByToken(token: string): Promise<Bot | undefined> {
    const result = await db.select().from(schema.bots).where(eq(schema.bots.telegramBotToken, token)).limit(1);
    return result[0];
  }

  async createBot(bot: InsertBot): Promise<Bot> {
    const result = await db.insert(schema.bots).values(bot).returning();
    return result[0];
  }

  async updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined> {
    const result = await db.update(schema.bots).set(updates).where(eq(schema.bots.id, id)).returning();
    return result[0];
  }

  async updateBotLastSeen(id: string): Promise<void> {
    await db.update(schema.bots).set({ lastSeen: new Date() }).where(eq(schema.bots.id, id));
  }

  async getConversation(id: string): Promise<Conversation | undefined> {
    const result = await db.select().from(schema.conversations).where(eq(schema.conversations.id, id)).limit(1);
    return result[0];
  }

  async getConversationsByChatId(tenantId: string, chatId: string): Promise<Conversation[]> {
    return await db.select().from(schema.conversations).where(
      and(eq(schema.conversations.tenantId, tenantId), eq(schema.conversations.chatId, chatId))
    );
  }

  async getConversationByChatId(chatId: string): Promise<Conversation | undefined> {
    const result = await db.select().from(schema.conversations)
      .where(eq(schema.conversations.chatId, chatId))
      .orderBy(desc(schema.conversations.lastActivityAt))
      .limit(1);
    return result[0];
  }

  async getConversationsByTenant(tenantId: string, limit = 50): Promise<Conversation[]> {
    return await db.select().from(schema.conversations)
      .where(eq(schema.conversations.tenantId, tenantId))
      .orderBy(desc(schema.conversations.lastActivityAt))
      .limit(limit);
  }

  async createConversation(conversation: InsertConversation): Promise<Conversation> {
    const result = await db.insert(schema.conversations).values(conversation).returning();
    return result[0];
  }

  async updateConversationStatus(id: string, status: string): Promise<void> {
    await db.update(schema.conversations).set({ status }).where(eq(schema.conversations.id, id));
  }

  async getMessage(id: string): Promise<Message | undefined> {
    const result = await db.select().from(schema.messages).where(eq(schema.messages.id, id)).limit(1);
    return result[0];
  }

  async getMessagesByConversation(conversationId: string, limit = 100): Promise<Message[]> {
    return await db.select().from(schema.messages)
      .where(eq(schema.messages.conversationId, conversationId))
      .orderBy(asc(schema.messages.createdAt))
      .limit(limit);
  }

  async createMessage(message: InsertMessage): Promise<Message> {
    const result = await db.insert(schema.messages).values(message).returning();
    return result[0];
  }

  async getKnowledgeSource(id: string): Promise<KnowledgeSource | undefined> {
    const result = await db.select().from(schema.knowledgeSources).where(eq(schema.knowledgeSources.id, id)).limit(1);
    return result[0];
  }

  async getKnowledgeSourcesByTenant(tenantId: string): Promise<KnowledgeSource[]> {
    return await db.select().from(schema.knowledgeSources).where(eq(schema.knowledgeSources.tenantId, tenantId));
  }

  async createKnowledgeSource(source: InsertKnowledgeSource): Promise<KnowledgeSource> {
    const result = await db.insert(schema.knowledgeSources).values(source).returning();
    return result[0];
  }

  async updateKnowledgeSourceStatus(id: string, status: string): Promise<void> {
    await db.update(schema.knowledgeSources).set({ status }).where(eq(schema.knowledgeSources.id, id));
  }

  async deleteKnowledgeSource(id: string): Promise<void> {
    // Delete associated chunks first
    const documents = await this.getDocumentsBySource(id);
    for (const doc of documents) {
      await db.delete(schema.chunks).where(eq(schema.chunks.documentId, doc.id));
    }
    
    // Delete associated documents
    await db.delete(schema.documents).where(eq(schema.documents.sourceId, id));
    
    // Delete the knowledge source
    await db.delete(schema.knowledgeSources).where(eq(schema.knowledgeSources.id, id));
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const result = await db.select().from(schema.documents).where(eq(schema.documents.id, id)).limit(1);
    return result[0];
  }

  async getDocumentsBySource(sourceId: string): Promise<Document[]> {
    return await db.select().from(schema.documents).where(eq(schema.documents.sourceId, sourceId));
  }

  async createDocument(document: InsertDocument): Promise<Document> {
    const result = await db.insert(schema.documents).values(document).returning();
    return result[0];
  }

  async getChunksByDocument(documentId: string): Promise<Chunk[]> {
    return await db.select().from(schema.chunks).where(eq(schema.chunks.documentId, documentId));
  }

  async createChunk(chunk: InsertChunk): Promise<Chunk> {
    const result = await db.insert(schema.chunks).values(chunk).returning();
    return result[0];
  }

  async searchChunks(tenantId: string, query: string, limit = 10): Promise<Chunk[]> {
    try {
      // For systems without pgvector, we'll do basic similarity search in application
      const { embeddingService } = await import('./services/embeddings');
      
      // Generate embedding for the query
      const queryEmbedding = await embeddingService.generateEmbedding(query);
      
      // Get all chunks for the tenant (for MVP, we'll load them all)
      // In production, this would use pgvector for efficient similarity search
      const allChunks = await db.select().from(schema.chunks)
        .where(eq(schema.chunks.tenantId, tenantId))
        .limit(1000); // Reasonable limit for in-memory search
      
      // Compute similarities and sort
      const chunksWithSimilarity = allChunks
        .filter(chunk => chunk.embedding) // Only chunks with embeddings
        .map(chunk => {
          const chunkEmbedding = JSON.parse(chunk.embedding!);
          const similarity = embeddingService.computeSimilarity(queryEmbedding, chunkEmbedding);
          return { chunk, similarity };
        })
        .filter(item => item.similarity > 0.1) // Minimum similarity threshold
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit)
        .map(item => item.chunk);
      
      return chunksWithSimilarity;
    } catch (error) {
      console.error('Vector search error:', error);
      return [];
    }
  }

  async getPromptConfig(id: string): Promise<PromptConfig | undefined> {
    const result = await db.select().from(schema.promptConfigs).where(eq(schema.promptConfigs.id, id)).limit(1);
    return result[0];
  }

  async getPromptConfigsByTenant(tenantId: string): Promise<PromptConfig[]> {
    return await db.select().from(schema.promptConfigs).where(eq(schema.promptConfigs.tenantId, tenantId));
  }

  async getDefaultPromptConfig(tenantId: string): Promise<PromptConfig | undefined> {
    const result = await db.select().from(schema.promptConfigs).where(
      and(eq(schema.promptConfigs.tenantId, tenantId), eq(schema.promptConfigs.isDefault, true))
    ).limit(1);
    return result[0];
  }

  async createPromptConfig(config: InsertPromptConfig): Promise<PromptConfig> {
    const result = await db.insert(schema.promptConfigs).values(config).returning();
    return result[0];
  }

  async updatePromptConfig(id: string, updates: Partial<PromptConfig>): Promise<PromptConfig | undefined> {
    const result = await db.update(schema.promptConfigs).set(updates).where(eq(schema.promptConfigs.id, id)).returning();
    return result[0];
  }

  async getEscalationRulesByTenant(tenantId: string): Promise<EscalationRule[]> {
    return await db.select().from(schema.escalationRules).where(eq(schema.escalationRules.tenantId, tenantId));
  }

  async createEscalationRule(rule: InsertEscalationRule): Promise<EscalationRule> {
    const result = await db.insert(schema.escalationRules).values(rule).returning();
    return result[0];
  }

  async getApiKeysByTenant(tenantId: string): Promise<ApiKey[]> {
    return await db.select().from(schema.apiKeys).where(eq(schema.apiKeys.tenantId, tenantId));
  }

  async createApiKey(apiKey: InsertApiKey): Promise<ApiKey> {
    const result = await db.insert(schema.apiKeys).values(apiKey).returning();
    return result[0];
  }

  async createAuditLog(log: InsertAuditLog): Promise<AuditLog> {
    const result = await db.insert(schema.auditLogs).values(log).returning();
    return result[0];
  }

  async getTenantStats(tenantId: string): Promise<{
    activeBots: number;
    todayMessages: number;
    openConversations: number;
    escalations: number;
  }> {
    const [botsCount] = await db.select({ count: count() })
      .from(schema.bots)
      .where(and(eq(schema.bots.tenantId, tenantId), eq(schema.bots.isActive, true)));

    const [messagesCount] = await db.select({ count: count() })
      .from(schema.messages)
      .where(and(
        eq(schema.messages.tenantId, tenantId),
        sql`DATE(${schema.messages.createdAt}) = CURRENT_DATE`
      ));

    const [conversationsCount] = await db.select({ count: count() })
      .from(schema.conversations)
      .where(and(eq(schema.conversations.tenantId, tenantId), eq(schema.conversations.status, 'open')));

    const [escalationsCount] = await db.select({ count: count() })
      .from(schema.conversations)
      .where(and(eq(schema.conversations.tenantId, tenantId), eq(schema.conversations.status, 'handoff')));

    return {
      activeBots: botsCount.count,
      todayMessages: messagesCount.count,
      openConversations: conversationsCount.count,
      escalations: escalationsCount.count,
    };
  }
}

export const storage = new DbStorage();
