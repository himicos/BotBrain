import { Link, useLocation } from 'wouter';
import { 
  BarChart3, 
  Bot, 
  Brain, 
  MessageSquare, 
  AlertTriangle, 
  Edit, 
  Settings, 
  LogOut,
  User
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/use-auth';
import { useLanguage } from '@/contexts/language';
import { LanguageSelector } from '@/components/language-selector';

function getNavigation(t: (key: string) => string) {
  return [
    { name: t('nav.dashboard'), href: '/', icon: BarChart3 },
    { name: t('nav.bots'), href: '/bots', icon: Bot },
    { name: t('nav.knowledge'), href: '/knowledge', icon: Brain },
    { name: t('nav.conversations'), href: '/conversations', icon: MessageSquare },
    { name: t('nav.escalations'), href: '/escalations', icon: AlertTriangle },
    { name: t('nav.prompts'), href: '/prompts', icon: Edit },
    { name: t('nav.settings'), href: '/settings', icon: Settings },
  ];
}

export function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const navigation = getNavigation(t);

  return (
    <div className="w-64 bg-white border-r border-slate-200 flex flex-col">
      {/* Logo and Brand */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-200">
        <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
          <Bot className="w-4 h-4 text-white" />
        </div>
        <div>
          <h1 className="font-semibold text-slate-900">TelegramAI</h1>
          <p className="text-xs text-slate-500">Support Platform</p>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navigation.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.name} href={item.href}>
              <a className={`flex items-center gap-3 px-3 py-2 rounded-lg font-medium transition-colors ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}>
                <item.icon className="w-4 h-4" />
                <span>{item.name}</span>
              </a>
            </Link>
          );
        })}
      </nav>

      {/* Language Selector */}
      <div className="px-4 py-2 border-t border-slate-200">
        <LanguageSelector />
      </div>

      {/* User Profile */}
      <div className="px-4 py-4 border-t border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center">
            <User className="w-4 h-4 text-slate-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-900">{user?.email}</p>
            <p className="text-xs text-slate-500">Admin</p>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={logout}
            className="text-slate-400 hover:text-slate-600"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
        <Button 
          variant="outline" 
          size="sm" 
          onClick={logout}
          className="w-full mt-2"
        >
          <LogOut className="w-4 h-4 mr-2" />
          {t('nav.logout')}
        </Button>
      </div>
    </div>
  );
}
