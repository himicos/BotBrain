# BotBrain VPN Support Platform - Deployment Guide

## Overview
BotBrain is a multi-tenant Telegram support bot platform specifically designed for VPN support operations with automatic language switching, vector-based knowledge search, and seamless escalation workflows.

## Features
- ✅ **VPN Welcome Messages**: Russian/English language selection with inline buttons
- ✅ **Vector Search**: AI-powered knowledge base with semantic search
- ✅ **Multi-tenant Architecture**: Secure tenant isolation  
- ✅ **Escalation System**: Telegram group integration for human handoffs
- ✅ **Knowledge Management**: Upload documents, Telegram exports, crawl websites

## Quick Start (Development)

### Prerequisites
- Node.js 18+
- PostgreSQL database
- (Optional) OpenAI API key for enhanced embeddings

### Setup Steps

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd BotBrain
   npm install
   ```

2. **Environment Configuration**
   ```bash
   cp .env.example .env
   # Edit .env with your database URL and other settings
   ```

3. **Database Setup**
   ```bash
   # Create database
   createdb botbrain
   
   # Run migrations
   npm run db:push
   ```

4. **Start Development Server**
   ```bash
   npm run dev
   ```

5. **Create Super Admin** (Development)
   - Default admin is auto-created: `admin@telegram-ai-support.com` / `admin123456`
   - Access at `http://localhost:5000`

## Production Deployment

### Environment Variables

**Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `ENCRYPTION_KEY` - 32-character encryption key (generate: `openssl rand -hex 32`)  
- `SESSION_SECRET` - 64-character session secret (generate: `openssl rand -hex 64`)
- `NODE_ENV=production`

**Optional:**
- `OPENAI_API_KEY` - For enhanced embeddings (fallback available)
- `WEBHOOK_SECRET` - For webhook security
- `PORT` - Server port (default: 5000)

### Security Setup

```bash
# Generate secure keys
export ENCRYPTION_KEY=$(openssl rand -hex 32)
export SESSION_SECRET=$(openssl rand -hex 64)
export WEBHOOK_SECRET=$(openssl rand -hex 32)
```

### Database Setup

```bash
# Production database migration
npm run db:push

# Create super admin manually (production)
curl -X POST http://your-domain.com/api/admin/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@yourcompany.com","password":"your-secure-password"}'
```

### Build and Deploy

```bash
# Build for production
npm run build

# Start production server
npm start
```

## VPN Bot Configuration

### 1. Create Telegram Bot
1. Message @BotFather on Telegram
2. Use `/newbot` command
3. Save the bot token

### 2. Add Bot to Platform
1. Login to admin panel
2. Go to "Bot Management" 
3. Click "Add Bot"
4. Enter bot token and select mode
5. Set webhook URL

### 3. Configure Knowledge Base
1. Go to "Knowledge Base"
2. Upload VPN documentation, FAQs, troubleshooting guides
3. System will automatically process and index content

### 4. Setup Escalation Group
1. Create Telegram group for support agents
2. Add your bot to the group
3. Get group chat ID (use bot like @userinfobot)
4. Configure escalation rule:
   - Target: `telegram_group`
   - Address: `bot_token:chat_id`

### 5. Test Welcome Flow
1. Start conversation with your bot
2. Verify language selection appears
3. Test Russian/English welcome messages
4. Verify knowledge search works
5. Test escalation with `#reply chatId message`

## API Endpoints

### Bot Management
- `POST /api/bots` - Create new bot
- `GET /api/bots` - List tenant bots
- `PUT /api/bots/:id/webhook` - Set webhook URL

### Knowledge Base
- `POST /api/knowledge/document` - Upload document
- `POST /api/knowledge/website` - Crawl website
- `POST /api/knowledge/telegram-export` - Import chat export
- `DELETE /api/knowledge/:id` - Delete knowledge source

### Webhooks
- `POST /api/telegram/webhook/:botId` - Bot webhook endpoint
- `POST /api/telegram/support-webhook` - Support group webhook

## Troubleshooting

### Common Issues

**Bot not responding:**
- Verify webhook URL is accessible
- Check bot token is correct
- Ensure webhook is set: `https://api.telegram.org/bot<TOKEN>/setWebhook?url=<YOUR_URL>/api/telegram/webhook/<BOT_ID>`

**Language buttons not showing:**
- Check if conversation is new or `/start` was used
- Verify callback query handling in logs

**Knowledge search not working:**
- Ensure documents are uploaded and processed
- Check embedding generation (OpenAI API or fallback)
- Verify chunks have embeddings in database

**Escalations not sending:**
- Verify escalation group configuration
- Check bot is added to support group
- Ensure group chat ID format: `bot_token:chat_id`

### Logs and Monitoring

```bash
# Check application logs
npm start 2>&1 | tee app.log

# Monitor database
psql $DATABASE_URL -c "SELECT COUNT(*) FROM conversations WHERE status = 'open';"

# Check webhook delivery
curl -X POST $WEBHOOK_URL -H "Content-Type: application/json" -d '{"test": true}'
```

### Health Checks

- `GET /api/stats` - Tenant statistics
- Database connectivity test
- Webhook endpoint test

## Architecture

```
[Telegram User] 
    ↓ (webhook)
[Bot Gateway] → [Conversation Manager] → [RAG Service] → [Knowledge Base]
    ↓                                         ↓
[Language Handler]                    [Vector Search]
    ↓                                         ↓
[Welcome Messages]                    [OpenAI/Fallback Embeddings]
    ↓
[Escalation Service] → [Support Group]
```

## Support

For deployment assistance or issues:
1. Check logs for specific error messages
2. Verify all environment variables are set
3. Test database connectivity
4. Confirm Telegram webhook delivery

## License

MIT License - See LICENSE file for details