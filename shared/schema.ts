import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, jsonb, real, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Core tables for multi-tenant support
export const tenants = pgTable("tenants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  plan: text("plan").notNull().default("basic"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("admin"), // 'admin', 'agent', 'super_admin'
  isActive: boolean("is_active").default(true),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bots = pgTable("bots", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  telegramBotToken: text("telegram_bot_token").notNull(),
  publicUsername: text("public_username"),
  mode: text("mode").notNull().default("showcase"), // 'showcase' or 'dedicated'
  isActive: boolean("is_active").default(true),
  lastSeen: timestamp("last_seen"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("bots_tenant_id_idx").on(table.tenantId),
}));

export const conversations = pgTable("conversations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  botId: varchar("bot_id").references(() => bots.id).notNull(),
  chatId: text("chat_id").notNull(),
  userHandle: text("user_handle"),
  status: text("status").notNull().default("open"), // 'open', 'handoff', 'closed'
  createdAt: timestamp("created_at").defaultNow().notNull(),
  lastActivityAt: timestamp("last_activity_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("conversations_tenant_id_idx").on(table.tenantId),
  chatIdx: index("conversations_chat_id_idx").on(table.chatId),
}));

export const messages = pgTable("messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  conversationId: varchar("conversation_id").references(() => conversations.id).notNull(),
  role: text("role").notNull(), // 'user', 'assistant', 'system', 'agent'
  text: text("text"),
  rawPayload: jsonb("raw_payload"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("messages_tenant_id_idx").on(table.tenantId),
  conversationIdx: index("messages_conversation_id_idx").on(table.conversationId),
}));

export const knowledgeSources = pgTable("knowledge_sources", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  type: text("type").notNull(), // 'telegram_export', 'website', 'file'
  name: text("name").notNull(),
  url: text("url"),
  status: text("status").notNull().default("processing"), // 'processing', 'active', 'error'
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("knowledge_sources_tenant_id_idx").on(table.tenantId),
}));

export const documents = pgTable("documents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  sourceId: varchar("source_id").references(() => knowledgeSources.id).notNull(),
  title: text("title").notNull(),
  url: text("url"),
  metadata: jsonb("metadata"),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("documents_tenant_id_idx").on(table.tenantId),
  sourceIdx: index("documents_source_id_idx").on(table.sourceId),
}));

export const chunks = pgTable("chunks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  documentId: varchar("document_id").references(() => documents.id).notNull(),
  idx: integer("idx").notNull(),
  text: text("text").notNull(),
  embedding: text("embedding"), // JSON array for embeddings (for systems without pgvector)
}, (table) => ({
  tenantIdx: index("chunks_tenant_id_idx").on(table.tenantId),
  documentIdx: index("chunks_document_id_idx").on(table.documentId),
}));

export const promptConfigs = pgTable("prompt_configs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  name: text("name").notNull(),
  systemPrompt: text("system_prompt").notNull(),
  style: jsonb("style"), // YAML configuration as JSON
  tools: jsonb("tools"),
  escalation: jsonb("escalation"),
  temperature: real("temperature").default(0.7),
  topP: real("top_p").default(1.0),
  maxTokens: integer("max_tokens").default(1000),
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("prompt_configs_tenant_id_idx").on(table.tenantId),
}));

export const escalationRules = pgTable("escalation_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  rule: jsonb("rule").notNull(),
  target: text("target").notNull(), // 'telegram_group', 'email', 'webhook'
  targetAddress: text("target_address").notNull(),
  active: boolean("active").default(true),
}, (table) => ({
  tenantIdx: index("escalation_rules_tenant_id_idx").on(table.tenantId),
}));

export const apiKeys = pgTable("api_keys", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  name: text("name").notNull(),
  provider: text("provider").notNull(), // 'openai', 'azure', 'anthropic', 'other'
  keyEncrypted: text("key_encrypted").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("api_keys_tenant_id_idx").on(table.tenantId),
}));

export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").references(() => tenants.id).notNull(),
  userId: varchar("user_id").references(() => users.id),
  action: text("action").notNull(),
  details: jsonb("details"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => ({
  tenantIdx: index("audit_logs_tenant_id_idx").on(table.tenantId),
}));

// Insert schemas
export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertBotSchema = createInsertSchema(bots).omit({ id: true, createdAt: true, lastSeen: true });
export const insertConversationSchema = createInsertSchema(conversations).omit({ id: true, createdAt: true, lastActivityAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });
export const insertKnowledgeSourceSchema = createInsertSchema(knowledgeSources).omit({ id: true, createdAt: true });
export const insertDocumentSchema = createInsertSchema(documents).omit({ id: true, createdAt: true });
export const insertChunkSchema = createInsertSchema(chunks).omit({ id: true });
export const insertPromptConfigSchema = createInsertSchema(promptConfigs).omit({ id: true, createdAt: true });
export const insertEscalationRuleSchema = createInsertSchema(escalationRules).omit({ id: true });
export const insertApiKeySchema = createInsertSchema(apiKeys).omit({ id: true, createdAt: true });
export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({ id: true, createdAt: true });

// Types
export type Tenant = typeof tenants.$inferSelect;
export type InsertTenant = z.infer<typeof insertTenantSchema>;

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Bot = typeof bots.$inferSelect;
export type InsertBot = z.infer<typeof insertBotSchema>;

export type Conversation = typeof conversations.$inferSelect;
export type InsertConversation = z.infer<typeof insertConversationSchema>;

export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;

export type KnowledgeSource = typeof knowledgeSources.$inferSelect;
export type InsertKnowledgeSource = z.infer<typeof insertKnowledgeSourceSchema>;

export type Document = typeof documents.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

export type Chunk = typeof chunks.$inferSelect;
export type InsertChunk = z.infer<typeof insertChunkSchema>;

export type PromptConfig = typeof promptConfigs.$inferSelect;
export type InsertPromptConfig = z.infer<typeof insertPromptConfigSchema>;

export type EscalationRule = typeof escalationRules.$inferSelect;
export type InsertEscalationRule = z.infer<typeof insertEscalationRuleSchema>;

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;

// Auth schemas
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  tenantName: z.string().min(1),
});

export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;
