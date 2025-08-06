import { Bot as TelegramBot } from 'grammy';
import { storage } from '../storage';
import type { Bot, Conversation, Message } from '@shared/schema';

export interface TelegramUpdate {
  message?: {
    message_id: number;
    chat: {
      id: number;
      type: string;
    };
    from?: {
      id: number;
      username?: string;
      first_name?: string;
    };
    text?: string;
    date: number;
  };
  callback_query?: {
    id: string;
    from: {
      id: number;
      username?: string;
      first_name?: string;
    };
    message?: {
      message_id: number;
      chat: {
        id: number;
        type: string;
      };
    };
    data?: string;
  };
}

export interface TelegramWebhookHandler {
  handleUpdate(botId: string, update: TelegramUpdate): Promise<void>;
}

export class TelegramService implements TelegramWebhookHandler {
  private bots: Map<string, TelegramBot> = new Map();

  async getBotInfo(token: string): Promise<any> {
    try {
      const bot = new TelegramBot(token);
      const me = await bot.api.getMe();
      return me;
    } catch (error) {
      console.error('Failed to get bot info:', error);
      throw new Error('Invalid bot token or API error');
    }
  }

  async setWebhook(token: string, url: string): Promise<boolean> {
    try {
      const bot = new TelegramBot(token);
      const result = process.env.WEBHOOK_SECRET 
        ? await bot.api.setWebhook(url, { secret_token: process.env.WEBHOOK_SECRET })
        : await bot.api.setWebhook(url);
      return result;
    } catch (error) {
      console.error('Failed to set webhook:', error);
      return false;
    }
  }

  async sendMessage(token: string, chatId: number, text: string, replyToMessageId?: number, replyMarkup?: any): Promise<void> {
    try {
      const bot = this.getOrCreateBot(token);
      await bot.api.sendMessage(chatId, text, {
        reply_to_message_id: replyToMessageId,
        reply_markup: replyMarkup,
        parse_mode: 'HTML',
      });
    } catch (error) {
      console.error('Failed to send message:', error);
      throw new Error('Failed to send message');
    }
  }

  private getOrCreateBot(token: string): TelegramBot {
    if (!this.bots.has(token)) {
      this.bots.set(token, new TelegramBot(token));
    }
    return this.bots.get(token)!;
  }

  async handleUpdate(botId: string, update: TelegramUpdate): Promise<void> {
    // Handle callback queries (inline button presses)
    if (update.callback_query) {
      await this.handleCallbackQuery(botId, update.callback_query);
      return;
    }

    if (!update.message?.text) {
      return; // Skip non-text messages for now
    }

    const { message } = update;
    const chatId = message.chat.id.toString();
    const username = message.from?.username;
    const text = message.text;

    try {
      // Get bot info
      const bot = await storage.getBot(botId);
      if (!bot) {
        console.error('Bot not found:', botId);
        return;
      }

      // Update bot last seen
      await storage.updateBotLastSeen(botId);

      // Find or create conversation
      const existingConversations = await storage.getConversationsByChatId(bot.tenantId, chatId);
      let conversation: Conversation;
      let isNewConversation = false;

      if (existingConversations.length > 0) {
        conversation = existingConversations[0];
      } else {
        conversation = await storage.createConversation({
          tenantId: bot.tenantId,
          botId: bot.id,
          chatId,
          userHandle: username,
          status: 'open',
        });
        isNewConversation = true;
      }

      // For new conversations or /start command, show language selection
      if (isNewConversation || text?.toLowerCase() === '/start') {
        await this.sendLanguageSelectionMessage(bot, parseInt(chatId));
        return;
      }

      // Save user message
      await storage.createMessage({
        tenantId: bot.tenantId,
        conversationId: conversation.id,
        role: 'user',
        text,
        rawPayload: update,
      });

      // Process with dialog orchestrator
      await this.processMessage(bot, conversation, text!, message.message_id);

    } catch (error) {
      console.error('Error handling update:', error);
    }
  }

  async handleCallbackQuery(botId: string, callbackQuery: any): Promise<void> {
    try {
      const bot = await storage.getBot(botId);
      if (!bot) {
        console.error('Bot not found:', botId);
        return;
      }

      const chatId = callbackQuery.message.chat.id;
      const data = callbackQuery.data;
      const username = callbackQuery.from?.username;

      // Answer the callback query to remove loading state
      const telegramBot = this.getOrCreateBot(bot.telegramBotToken);
      await telegramBot.api.answerCallbackQuery(callbackQuery.id);

      // Handle language selection
      if (data === 'lang_ru' || data === 'lang_en') {
        const lang = data === 'lang_ru' ? 'ru' : 'en';
        
        // Update conversation language preference
        const existingConversations = await storage.getConversationsByChatId(bot.tenantId, chatId.toString());
        if (existingConversations.length > 0) {
          const conversation = existingConversations[0];
          // Store language preference in metadata
          await storage.updateConversationStatus(conversation.id, conversation.status);
        }

        // Send language-specific welcome message
        await this.sendVPNWelcomeMessage(bot, chatId, lang, username);
      }

    } catch (error) {
      console.error('Error handling callback query:', error);
    }
  }

  async sendVPNWelcomeMessage(bot: Bot, chatId: number, language: 'ru' | 'en', username?: string): Promise<void> {
    const botMention = `@${bot.publicUsername}`;
    
    const messages = {
      ru: `Привет! Я бот технической поддержки🤖 ${botMention}

Готов помочь тебе с любой возникшей проблемой. Отвечу моментально. 
Для лучшей обратной связи сформулируй свой вопрос точнее ℹ️:

• Укажите уникальный идентификатор  
• На каком устройстве столкнулся с проблемой (iOS,Android,MacOS,Windows)
• Используемое VPN-приложение
• Подробное описание проблемы`,

      en: `Hello! I'm your technical support bot🤖 ${botMention}

Ready to help you with any issue you encounter. I'll respond instantly. 
For better support, please formulate your question more precisely ℹ️:

• Provide your unique identifier  
• Which device are you having issues with (iOS,Android,MacOS,Windows)
• VPN application you're using
• Detailed description of the problem`
    };

    await this.sendMessage(bot.telegramBotToken, chatId, messages[language]);
  }

  async sendLanguageSelectionMessage(bot: Bot, chatId: number): Promise<void> {
    const keyboard = {
      inline_keyboard: [
        [
          { text: '🇷🇺 Русский', callback_data: 'lang_ru' },
          { text: '🇺🇸 English', callback_data: 'lang_en' }
        ]
      ]
    };

    const message = `Добро пожаловать! Выберите язык / Welcome! Choose your language:`;
    
    await this.sendMessage(bot.telegramBotToken, chatId, message, undefined, keyboard);
  }

  private async processMessage(bot: Bot, conversation: Conversation, text: string, messageId: number): Promise<void> {
    try {
      // Get prompt configuration
      const promptConfig = await storage.getDefaultPromptConfig(bot.tenantId);
      if (!promptConfig) {
        console.error('No prompt configuration found for tenant:', bot.tenantId);
        return;
      }

      // Detect language (simple heuristic)
      const isRussian = this.detectRussianText(text);
      
      // Generate intelligent response based on language and content
      const response = await this.generateResponse(text, isRussian, promptConfig);

      // Save assistant message
      await storage.createMessage({
        tenantId: bot.tenantId,
        conversationId: conversation.id,
        role: 'assistant',
        text: response,
        rawPayload: { generated: true, language: isRussian ? 'ru' : 'en' },
      });

      // Send response
      await this.sendMessage(bot.telegramBotToken, parseInt(conversation.chatId), response, messageId);

    } catch (error) {
      console.error('Error processing message:', error);
      
      // Send error message in appropriate language
      const isRussian = this.detectRussianText(text);
      const errorMsg = isRussian 
        ? 'Извините, произошла техническая ошибка. Пожалуйста, попробуйте еще раз.'
        : 'Sorry, there was a technical issue. Please try again.';
      
      await this.sendMessage(bot.telegramBotToken, parseInt(conversation.chatId), errorMsg);
    }
  }

  private detectRussianText(text: string): boolean {
    // Check for Cyrillic characters
    const cyrillicPattern = /[\u0400-\u04FF]/;
    return cyrillicPattern.test(text);
  }

  private async generateResponse(userMessage: string, isRussian: boolean, promptConfig: any): Promise<string> {
    const lowerMessage = userMessage.toLowerCase();
    
    // Common greeting patterns
    const greetings = isRussian 
      ? ['привет', 'здравствуйте', 'добрый', 'начать', '/start']
      : ['hello', 'hi', 'hey', 'start', '/start', 'good morning', 'good afternoon'];
    
    // Help/support keywords
    const helpKeywords = isRussian
      ? ['помощь', 'поддержка', 'проблема', 'ошибка', 'не работает', 'вопрос']
      : ['help', 'support', 'problem', 'issue', 'error', 'not working', 'question'];
    
    // Payment/billing keywords that should escalate
    const escalationKeywords = isRussian
      ? ['оплата', 'деньги', 'возврат', 'счет', 'платеж', 'billing', 'payment']
      : ['payment', 'billing', 'refund', 'money', 'charge', 'invoice'];

    // Check for escalation triggers
    const shouldEscalate = escalationKeywords.some(keyword => lowerMessage.includes(keyword));
    
    if (shouldEscalate) {
      return isRussian 
        ? 'Я передаю ваш вопрос специалисту по платежам, который свяжется с вами в ближайшее время. Пожалуйста, опишите вашу проблему подробнее.'
        : 'I\'m connecting you with a billing specialist who will assist you shortly. Please describe your issue in more detail.';
    }

    // Handle greetings
    if (greetings.some(greeting => lowerMessage.includes(greeting))) {
      const brandName = promptConfig.style?.brand || 'Support';
      return isRussian 
        ? `Привет! Я ИИ-помощник службы поддержки ${brandName}. Как я могу вам помочь сегодня?`
        : `Hello! I'm the ${brandName} AI support assistant. How can I help you today?`;
    }

    // Handle help requests
    if (helpKeywords.some(keyword => lowerMessage.includes(keyword))) {
      return isRussian 
        ? 'Я здесь, чтобы помочь! Пожалуйста, опишите вашу проблему подробнее, и я постараюсь найти решение.'
        : 'I\'m here to help! Please describe your issue in more detail, and I\'ll try to find a solution.';
    }

    // Default intelligent response
    return isRussian 
      ? `Спасибо за ваше сообщение! Я понял, что вы спрашиваете о: "${userMessage}". Это тестовый ответ от ИИ-бота поддержки. Если вам нужна дополнительная помощь, пожалуйста, опишите вашу проблему подробнее.`
      : `Thank you for your message! I understand you're asking about: "${userMessage}". This is a test response from the AI support bot. If you need additional help, please describe your issue in more detail.`;
  }
}

export const telegramService = new TelegramService();
