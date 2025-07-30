import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export type Language = 'en' | 'ru';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const translations: Record<Language, Record<string, string>> = {
  en: {
    // Navigation
    'nav.dashboard': 'Dashboard',
    'nav.bots': 'Bots',
    'nav.knowledge': 'Knowledge Base',
    'nav.conversations': 'Conversations',
    'nav.escalations': 'Escalations',
    'nav.prompts': 'Prompts',
    'nav.settings': 'Settings',
    'nav.logout': 'Logout',
    
    // Auth
    'auth.login': 'Login',
    'auth.register': 'Register',
    'auth.email': 'Email',
    'auth.password': 'Password',
    'auth.company_name': 'Company Name',
    'auth.signin': 'Sign In',
    'auth.create_account': 'Create Account',
    'auth.signing_in': 'Signing in...',
    'auth.creating_account': 'Creating account...',
    'auth.login_failed': 'Login failed',
    'auth.invalid_credentials': 'Invalid email or password',
    'auth.registration_failed': 'Registration failed',
    'auth.unable_to_create_account': 'Unable to create account',
    
    // Dashboard
    'dashboard.title': 'Dashboard',
    'dashboard.overview': 'Platform Overview',
    'dashboard.active_bots': 'Active Bots',
    'dashboard.total_conversations': 'Total Conversations',
    'dashboard.pending_escalations': 'Pending Escalations',
    'dashboard.knowledge_sources': 'Knowledge Sources',
    
    // Bots
    'bots.title': 'Telegram Bots',
    'bots.add_bot': 'Add New Bot',
    'bots.bot_token': 'Bot Token',
    'bots.bot_name': 'Bot Name',
    'bots.mode': 'Mode',
    'bots.mode_showcase': 'Showcase',
    'bots.mode_dedicated': 'Dedicated',
    'bots.status': 'Status',
    'bots.active': 'Active',
    'bots.inactive': 'Inactive',
    'bots.last_seen': 'Last Seen',
    'bots.set_webhook': 'Set Webhook',
    'bots.webhook_url': 'Webhook URL',
    
    // Bot responses
    'bot.greeting': 'Hello! I am your AI support assistant. How can I help you today?',
    'bot.sorry': 'I apologize, but I am not sure about that. Let me connect you with a human agent.',
    'bot.escalating': 'I am transferring your conversation to a human agent who will assist you shortly.',
    'bot.error': 'Sorry, there was a technical issue. Please try again.',
    
    // Common
    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.loading': 'Loading...',
    'common.search': 'Search',
    'common.filter': 'Filter',
    'common.actions': 'Actions',
    'common.success': 'Success',
    'common.error': 'Error',
    'common.language': 'Language',
  },
  ru: {
    // Navigation
    'nav.dashboard': 'Панель управления',
    'nav.bots': 'Боты',
    'nav.knowledge': 'База знаний',
    'nav.conversations': 'Разговоры',
    'nav.escalations': 'Эскалации',
    'nav.prompts': 'Промпты',
    'nav.settings': 'Настройки',
    'nav.logout': 'Выход',
    
    // Auth
    'auth.login': 'Вход',
    'auth.register': 'Регистрация',
    'auth.email': 'Email',
    'auth.password': 'Пароль',
    'auth.company_name': 'Название компании',
    'auth.signin': 'Войти',
    'auth.create_account': 'Создать аккаунт',
    'auth.signing_in': 'Вход...',
    'auth.creating_account': 'Создание аккаунта...',
    'auth.login_failed': 'Ошибка входа',
    'auth.invalid_credentials': 'Неверный email или пароль',
    'auth.registration_failed': 'Ошибка регистрации',
    'auth.unable_to_create_account': 'Не удалось создать аккаунт',
    
    // Dashboard
    'dashboard.title': 'Панель управления',
    'dashboard.overview': 'Обзор платформы',
    'dashboard.active_bots': 'Активные боты',
    'dashboard.total_conversations': 'Всего разговоров',
    'dashboard.pending_escalations': 'Ожидающие эскалации',
    'dashboard.knowledge_sources': 'Источники знаний',
    
    // Bots
    'bots.title': 'Telegram боты',
    'bots.add_bot': 'Добавить нового бота',
    'bots.bot_token': 'Токен бота',
    'bots.bot_name': 'Имя бота',
    'bots.mode': 'Режим',
    'bots.mode_showcase': 'Демонстрация',
    'bots.mode_dedicated': 'Выделенный',
    'bots.status': 'Статус',
    'bots.active': 'Активен',
    'bots.inactive': 'Неактивен',
    'bots.last_seen': 'Последняя активность',
    'bots.set_webhook': 'Установить вебхук',
    'bots.webhook_url': 'URL вебхука',
    
    // Bot responses
    'bot.greeting': 'Привет! Я ваш ИИ-помощник службы поддержки. Как я могу вам помочь?',
    'bot.sorry': 'Извините, я не уверен в этом. Позвольте мне связать вас с оператором.',
    'bot.escalating': 'Я передаю ваш разговор оператору, который поможет вам в ближайшее время.',
    'bot.error': 'Извините, произошла техническая ошибка. Пожалуйста, попробуйте еще раз.',
    
    // Common
    'common.save': 'Сохранить',
    'common.cancel': 'Отмена',
    'common.delete': 'Удалить',
    'common.edit': 'Редактировать',
    'common.loading': 'Загрузка...',
    'common.search': 'Поиск',
    'common.filter': 'Фильтр',
    'common.actions': 'Действия',
    'common.success': 'Успешно',
    'common.error': 'Ошибка',
    'common.language': 'Язык',
  },
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>('en');

  useEffect(() => {
    const saved = localStorage.getItem('language') as Language;
    if (saved && (saved === 'en' || saved === 'ru')) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    localStorage.setItem('language', lang);
  };

  const t = (key: string): string => {
    return translations[language][key] || key;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}