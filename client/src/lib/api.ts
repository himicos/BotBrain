import { apiRequest } from './queryClient';

export interface AuthUser {
  id: string;
  email: string;
  tenantId: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  tenantName: string;
}

export const api = {
  // Auth
  async login(data: LoginData) {
    const response = await apiRequest('POST', '/api/auth/login', data);
    return response.json();
  },

  async register(data: RegisterData) {
    const response = await apiRequest('POST', '/api/auth/register', data);
    return response.json();
  },

  async logout() {
    const response = await apiRequest('POST', '/api/auth/logout');
    return response.json();
  },

  async getMe() {
    const response = await apiRequest('GET', '/api/me');
    return response.json();
  },

  // Bots
  async getBots() {
    const response = await apiRequest('GET', '/api/bots');
    return response.json();
  },

  async createBot(data: any) {
    const response = await apiRequest('POST', '/api/bots', data);
    return response.json();
  },

  async setWebhook(botId: string, url: string) {
    const response = await apiRequest('PUT', `/api/bots/${botId}/webhook`, { url });
    return response.json();
  },

  // Knowledge
  async getKnowledgeSources() {
    const response = await apiRequest('GET', '/api/knowledge');
    return response.json();
  },

  async uploadTelegramExport(fileName: string, data: any) {
    const response = await apiRequest('POST', '/api/knowledge/telegram-export', { fileName, data });
    return response.json();
  },

  async crawlWebsite(url: string) {
    const response = await apiRequest('POST', '/api/knowledge/website', { url });
    return response.json();
  },

  async uploadDocument(fileName: string, content: string) {
    const response = await apiRequest('POST', '/api/knowledge/document', { fileName, content });
    return response.json();
  },

  async deleteKnowledgeSource(sourceId: string) {
    const response = await apiRequest('DELETE', `/api/knowledge/${sourceId}`);
    return response.json();
  },

  // Conversations
  async getConversations() {
    const response = await apiRequest('GET', '/api/conversations');
    return response.json();
  },

  async getMessages(conversationId: string) {
    const response = await apiRequest('GET', `/api/conversations/${conversationId}/messages`);
    return response.json();
  },

  // Prompts
  async getPromptConfigs() {
    const response = await apiRequest('GET', '/api/prompts');
    return response.json();
  },

  async createPromptConfig(data: any) {
    const response = await apiRequest('POST', '/api/prompts', data);
    return response.json();
  },

  async updatePromptConfig(id: string, data: any) {
    const response = await apiRequest('PUT', `/api/prompts/${id}`, data);
    return response.json();
  },

  // API Keys
  async getApiKeys() {
    const response = await apiRequest('GET', '/api/api-keys');
    return response.json();
  },

  async createApiKey(data: any) {
    const response = await apiRequest('POST', '/api/api-keys', data);
    return response.json();
  },

  // Statistics
  async getStats() {
    const response = await apiRequest('GET', '/api/stats');
    return response.json();
  },

  // Escalations
  async escalateConversation(conversationId: string, reason: string, summary: string) {
    const response = await apiRequest('POST', `/api/escalations/${conversationId}`, { reason, summary });
    return response.json();
  },

  async sendAgentReply(conversationId: string, message: string) {
    const response = await apiRequest('POST', `/api/escalations/${conversationId}/reply`, { message });
    return response.json();
  },
};
