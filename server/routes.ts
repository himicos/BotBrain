import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import bcrypt from "bcrypt";
import session from "express-session";
import { storage } from "./storage";
import { telegramService } from "./services/telegram";
import { knowledgeService } from "./services/knowledge";
import { escalationService } from "./services/escalation";
import { encryptText, decryptText } from "./services/encryption";
import * as schema from "@shared/schema";
import "./types"; // Import session declarations

export async function registerRoutes(app: Express): Promise<Server> {
  // Session configuration
  app.use(session({
    secret: process.env.SESSION_SECRET || 'development-secret-change-in-production',
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }));

  // Auth middleware
  const requireAuth = async (req: any, res: any, next: any) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    // Get user and attach to request
    const user = await storage.getUser(req.session.userId);
    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }
    
    req.user = user;
    req.tenantId = user.tenantId;
    next();
  };

  const requireSuperAdmin = async (req: any, res: any, next: any) => {
    if (!req.session?.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const user = await storage.getUser(req.session.userId);
    if (!user || user.role !== 'super_admin') {
      return res.status(403).json({ error: 'Super admin access required' });
    }
    next();
  };

  // Auth routes
  app.post('/api/auth/register', async (req, res) => {
    try {
      const { email, password, tenantName } = schema.registerSchema.parse(req.body);
      
      // Check if user exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      // Create tenant
      const tenant = await storage.createTenant({
        name: tenantName,
        slug: tenantName.toLowerCase().replace(/[^a-z0-9]/g, '-'),
        plan: 'basic',
      });

      // Create user
      const passwordHash = await bcrypt.hash(password, 12);
      const user = await storage.createUser({
        tenantId: tenant.id,
        email,
        passwordHash,
        role: 'admin',
        isActive: true,
      });

      // Create default prompt config
      await storage.createPromptConfig({
        tenantId: tenant.id,
        name: 'Default Configuration',
        systemPrompt: `You are ${tenantName} Support Assistant. Be helpful, professional, and concise. If you're not confident in your answer, recommend escalating to a human agent.`,
        style: {
          brand: tenantName,
          confidenceThreshold: 0.6,
          maxContextSnippets: 6,
          escalationKeywords: ['refund', 'payment failed', 'cannot login'],
        },
        isDefault: true,
      });

      req.session.userId = user.id;
      req.session.tenantId = tenant.id;

      res.json({ user: { id: user.id, email: user.email, tenantId: tenant.id } });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const { email, password } = schema.loginSchema.parse(req.body);
      
      const user = await storage.getUserByEmail(email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const validPassword = await bcrypt.compare(password, user.passwordHash);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Update last login
      await storage.updateUserLastLogin(user.id);

      req.session.userId = user.id;
      req.session.tenantId = user.tenantId || undefined;

      res.json({ user: { id: user.id, email: user.email, tenantId: user.tenantId } });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ error: 'Login failed' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ success: true });
    });
  });

  app.get('/api/me', requireAuth, async (req, res) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user: { id: user.id, email: user.email, tenantId: user.tenantId } });
    } catch (error) {
      res.status(500).json({ error: 'Failed to get user info' });
    }
  });

  // Telegram webhook
  app.post('/api/telegram/webhook/:botId', async (req, res) => {
    try {
      const { botId } = req.params;
      const update = req.body;

      // Verify webhook secret if provided
      const secretToken = req.headers['x-telegram-bot-api-secret-token'];
      if (process.env.WEBHOOK_SECRET && secretToken !== process.env.WEBHOOK_SECRET) {
        return res.status(401).json({ error: 'Invalid secret token' });
      }

      await telegramService.handleUpdate(botId, update);
      res.json({ ok: true });
    } catch (error) {
      console.error('Webhook error:', error);
      res.status(500).json({ error: 'Webhook processing failed' });
    }
  });

  // Support group webhook for escalation replies
  app.post('/api/telegram/support-webhook', async (req, res) => {
    try {
      const update = req.body;

      // Verify webhook secret if provided
      const secretToken = req.headers['x-telegram-bot-api-secret-token'];
      if (process.env.WEBHOOK_SECRET && secretToken !== process.env.WEBHOOK_SECRET) {
        return res.status(401).json({ error: 'Invalid secret token' });
      }

      // Handle support group messages
      if (update.message?.text) {
        const text = update.message.text.trim();
        
        // Check if this is an escalation reply
        const replyMatch = text.match(/^#reply\s+(\w+)\s+(.+)$/i);
        if (replyMatch) {
          const [, chatId, agentMessage] = replyMatch;
          
          // Find conversation by chat ID
          const conversation = await storage.getConversationByChatId(chatId);
          if (conversation) {
            await escalationService.handleAgentReply(conversation.id, agentMessage);
          }
        }
      }

      res.json({ ok: true });
    } catch (error) {
      console.error('Support webhook error:', error);
      res.status(500).json({ error: 'Support webhook processing failed' });
    }
  });

  // Bot management
  app.get('/api/bots', requireAuth, async (req, res) => {
    try {
      const bots = await storage.getBotsByTenant(req.session.tenantId!);
      res.json(bots);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get bots' });
    }
  });

  app.post('/api/bots', requireAuth, async (req: any, res) => {
    try {
      // For super admin without tenantId, they need to specify one
      const tenantId = req.user.tenantId || req.body.tenantId;
      
      if (!tenantId) {
        return res.status(400).json({ error: 'Tenant ID required' });
      }

      const botData = schema.insertBotSchema.parse({
        ...req.body,
        tenantId,
      });

      // Validate bot token
      const botInfo = await telegramService.getBotInfo(botData.telegramBotToken);
      
      const bot = await storage.createBot({
        ...botData,
        publicUsername: botInfo.username,
      });

      res.json(bot);
    } catch (error) {
      console.error('Bot creation error:', error);
      res.status(500).json({ error: 'Failed to create bot' });
    }
  });

  app.put('/api/bots/:id/webhook', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const { url } = req.body;

      const bot = await storage.getBot(id);
      if (!bot || bot.tenantId !== req.session.tenantId!) {
        return res.status(404).json({ error: 'Bot not found' });
      }

      const success = await telegramService.setWebhook(bot.telegramBotToken, url);
      res.json({ success });
    } catch (error) {
      res.status(500).json({ error: 'Failed to set webhook' });
    }
  });

  // Knowledge management
  app.get('/api/knowledge', requireAuth, async (req, res) => {
    try {
      const sources = await storage.getKnowledgeSourcesByTenant(req.session.tenantId!);
      res.json(sources);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get knowledge sources' });
    }
  });

  app.post('/api/knowledge/telegram-export', requireAuth, async (req, res) => {
    try {
      const { fileName, data } = req.body;
      await knowledgeService.ingestTelegramExport(req.session.tenantId!, fileName, data);
      res.json({ success: true });
    } catch (error) {
      console.error('Telegram export error:', error);
      res.status(500).json({ error: 'Failed to ingest Telegram export' });
    }
  });

  app.post('/api/knowledge/website', requireAuth, async (req, res) => {
    try {
      const { url } = req.body;
      await knowledgeService.ingestWebsite(req.session.tenantId!, url);
      res.json({ success: true });
    } catch (error) {
      console.error('Website ingestion error:', error);
      res.status(500).json({ error: 'Failed to ingest website' });
    }
  });

  app.post('/api/knowledge/document', requireAuth, async (req, res) => {
    try {
      const { fileName, content } = req.body;
      await knowledgeService.ingestDocument(req.session.tenantId!, fileName, content);
      res.json({ success: true });
    } catch (error) {
      console.error('Document ingestion error:', error);
      res.status(500).json({ error: 'Failed to ingest document' });
    }
  });

  app.delete('/api/knowledge/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      
      // Check if knowledge source exists and belongs to tenant
      const source = await storage.getKnowledgeSource(id);
      if (!source || source.tenantId !== req.session.tenantId!) {
        return res.status(404).json({ error: 'Knowledge source not found' });
      }
      
      await storage.deleteKnowledgeSource(id);
      res.json({ success: true });
    } catch (error) {
      console.error('Knowledge source deletion error:', error);
      res.status(500).json({ error: 'Failed to delete knowledge source' });
    }
  });

  // Conversations
  app.get('/api/conversations', requireAuth, async (req, res) => {
    try {
      const conversations = await storage.getConversationsByTenant(req.session.tenantId!);
      res.json(conversations);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get conversations' });
    }
  });

  app.get('/api/conversations/:id/messages', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const conversation = await storage.getConversation(id);
      
      if (!conversation || conversation.tenantId !== req.session.tenantId!) {
        return res.status(404).json({ error: 'Conversation not found' });
      }

      const messages = await storage.getMessagesByConversation(id);
      res.json(messages);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get messages' });
    }
  });

  // Prompt configuration
  app.get('/api/prompts', requireAuth, async (req, res) => {
    try {
      const configs = await storage.getPromptConfigsByTenant(req.session.tenantId!);
      res.json(configs);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get prompt configs' });
    }
  });

  app.post('/api/prompts', requireAuth, async (req, res) => {
    try {
      const configData = schema.insertPromptConfigSchema.parse({
        ...req.body,
        tenantId: req.session.tenantId!,
      });

      const config = await storage.createPromptConfig(configData);
      res.json(config);
    } catch (error) {
      console.error('Prompt config creation error:', error);
      res.status(500).json({ error: 'Failed to create prompt config' });
    }
  });

  app.put('/api/prompts/:id', requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      const existing = await storage.getPromptConfig(id);
      if (!existing || existing.tenantId !== req.session.tenantId!) {
        return res.status(404).json({ error: 'Prompt config not found' });
      }

      const updated = await storage.updatePromptConfig(id, updates);
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: 'Failed to update prompt config' });
    }
  });

  // API keys
  app.get('/api/api-keys', requireAuth, async (req, res) => {
    try {
      const keys = await storage.getApiKeysByTenant(req.session.tenantId!);
      // Don't return the actual keys
      const safeKeys = keys.map(key => ({
        ...key,
        keyEncrypted: '***masked***',
      }));
      res.json(safeKeys);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get API keys' });
    }
  });

  app.post('/api/api-keys', requireAuth, async (req, res) => {
    try {
      const { name, provider, key } = req.body;
      
      const apiKey = await storage.createApiKey({
        tenantId: req.session.tenantId!,
        name,
        provider,
        keyEncrypted: await encryptText(key),
      });

      res.json({ ...apiKey, keyEncrypted: '***masked***' });
    } catch (error) {
      console.error('API key creation error:', error);
      res.status(500).json({ error: 'Failed to create API key' });
    }
  });

  // Statistics
  app.get('/api/stats', requireAuth, async (req, res) => {
    try {
      const stats = await storage.getTenantStats(req.session.tenantId!);
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get statistics' });
    }
  });

  // Escalations
  app.post('/api/escalations/:conversationId', requireAuth, async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { reason, summary } = req.body;

      await escalationService.escalateConversation(conversationId, reason, summary);
      res.json({ success: true });
    } catch (error) {
      console.error('Escalation error:', error);
      res.status(500).json({ error: 'Failed to escalate conversation' });
    }
  });

  app.post('/api/escalations/:conversationId/reply', requireAuth, async (req, res) => {
    try {
      const { conversationId } = req.params;
      const { message } = req.body;

      await escalationService.handleAgentReply(conversationId, message);
      res.json({ success: true });
    } catch (error) {
      console.error('Agent reply error:', error);
      res.status(500).json({ error: 'Failed to send agent reply' });
    }
  });

  // Super admin routes
  app.post('/api/admin/setup', async (req, res) => {
    try {
      const { email, password } = req.body;
      
      // Check if super admin already exists
      const existingSuperAdmin = await storage.getUserByEmail(email);
      if (existingSuperAdmin) {
        return res.status(400).json({ error: 'Super admin already exists' });
      }

      const passwordHash = await bcrypt.hash(password, 12);
      const superAdmin = await storage.createSuperAdmin(email, passwordHash);
      
      res.json({ message: 'Super admin created successfully', adminId: superAdmin.id });
    } catch (error) {
      console.error('Super admin setup error:', error);
      res.status(500).json({ error: 'Failed to create super admin' });
    }
  });

  app.get('/api/admin/tenants', requireSuperAdmin, async (req, res) => {
    try {
      const tenants = await storage.getAllTenants();
      res.json(tenants);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get tenants' });
    }
  });

  app.get('/api/admin/users', requireSuperAdmin, async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: 'Failed to get users' });
    }
  });

  // Initialize default super admin if none exists (development only)
  setTimeout(async () => {
    try {
      const existingSuperAdmin = await storage.getUserByEmail('admin@telegram-ai-support.com');
      if (!existingSuperAdmin && process.env.NODE_ENV !== 'production') {
        const passwordHash = await bcrypt.hash('admin123456', 12);
        await storage.createSuperAdmin('admin@telegram-ai-support.com', passwordHash);
        console.log('🔐 Development super admin created: admin@telegram-ai-support.com / admin123456');
        console.log('⚠️  This is only for development! Create admin manually in production.');
      } else if (!existingSuperAdmin && process.env.NODE_ENV === 'production') {
        console.log('ℹ️  No super admin found. Create one using POST /api/admin/setup');
      }
    } catch (error) {
      console.error('Failed to create default super admin:', error);
    }
  }, 1000);

  const httpServer = createServer(app);
  return httpServer;
}
