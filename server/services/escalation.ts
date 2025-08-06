import { storage } from '../storage';
import { telegramService } from './telegram';
import type { Conversation, EscalationRule } from '@shared/schema';

export interface EscalationService {
  escalateConversation(conversationId: string, reason: string, summary: string): Promise<void>;
  handleAgentReply(conversationId: string, agentMessage: string): Promise<void>;
}

export class TelegramEscalationService implements EscalationService {
  async escalateConversation(conversationId: string, reason: string, summary: string): Promise<void> {
    try {
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        throw new Error('Conversation not found');
      }

      // Get escalation rules for tenant
      const rules = await storage.getEscalationRulesByTenant(conversation.tenantId);
      const telegramRule = rules.find(rule => rule.target === 'telegram_group' && rule.active);

      if (telegramRule) {
        // Get recent messages
        const messages = await storage.getMessagesByConversation(conversationId, 10);
        const messageHistory = messages.map(msg => `${msg.role}: ${msg.text}`).join('\n');

        // Format escalation message
        const escalationText = `
🚨 ESCALATION REQUIRED

**Reason:** ${reason}
**Summary:** ${summary}
**Chat ID:** ${conversation.chatId}
**User:** ${conversation.userHandle || 'Unknown'}

**Recent Messages:**
${messageHistory}

Reply with: #reply ${conversation.chatId} [your message]
        `;

        // Send to support group
        await this.sendToTelegramGroup(telegramRule.targetAddress, escalationText);

        // Update conversation status
        await storage.updateConversationStatus(conversationId, 'handoff');

        // Log the escalation
        await storage.createAuditLog({
          tenantId: conversation.tenantId,
          action: 'conversation_escalated',
          details: { conversationId, reason, summary },
        });
      }
    } catch (error) {
      console.error('Escalation error:', error);
      throw new Error('Failed to escalate conversation');
    }
  }

  async handleAgentReply(conversationId: string, agentMessage: string): Promise<void> {
    try {
      const conversation = await storage.getConversation(conversationId);
      if (!conversation) {
        throw new Error('Conversation not found');
      }

      // Save agent message
      await storage.createMessage({
        tenantId: conversation.tenantId,
        conversationId,
        role: 'agent',
        text: agentMessage,
        rawPayload: { source: 'escalation_reply' },
      });

      // Get bot info to send reply
      const bot = await storage.getBot(conversation.botId);
      if (bot) {
        const userMessage = `Agent: ${agentMessage}`;
        await telegramService.sendMessage(bot.telegramBotToken, parseInt(conversation.chatId), userMessage);
      }

      // Update conversation status back to open
      await storage.updateConversationStatus(conversationId, 'open');
    } catch (error) {
      console.error('Agent reply error:', error);
      throw new Error('Failed to handle agent reply');
    }
  }

  private async sendToTelegramGroup(targetAddress: string, message: string): Promise<void> {
    try {
      // targetAddress should be in format: "botToken:chatId" or "botToken:@groupusername"
      const [botToken, chatId] = targetAddress.split(':');
      
      if (!botToken || !chatId) {
        throw new Error('Invalid target address format. Expected: botToken:chatId');
      }

      // Parse chat ID (could be numeric or @username)
      const parsedChatId = chatId.startsWith('@') ? chatId : parseInt(chatId);
      
      await telegramService.sendMessage(botToken, parsedChatId as number, message);
      
      console.log('✅ Escalation sent to Telegram group:', chatId);
    } catch (error) {
      console.error('❌ Failed to send escalation to Telegram group:', error);
      
      // Fallback: log the escalation for manual handling
      console.log('📝 Escalation (failed to send):', {
        target: targetAddress,
        message,
        timestamp: new Date().toISOString(),
      });
      
      throw error;
    }
  }
}

export const escalationService = new TelegramEscalationService();
