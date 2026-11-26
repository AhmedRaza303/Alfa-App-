import React from 'react';
import { useApp } from '../../context/AppContext';
import { ShieldCheck, BarChart3, CalendarDays } from 'lucide-react';
import { L } from '../../utils/ui';

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export const Header: React.FC<HeaderProps> = ({ title, subtitle }) => {
  const { currentUser, activeTab, setActiveTab, t, language } = useApp();
  const isAdmin = currentUser?.role === 'Admin';

  const getDefaultTitle = () => {
    switch (activeTab) {
      case 'conversations':
        return isAdmin ? t.allMarketersTitle : t.conversations;
      case 'marketer_requests':
        return t.requestsTitle;
      case 'bulk_sender':
        return t.bulkSender;
      case 'content_calendar':
        return t.contentCalendar;
      case 'analytics':
        return t.analytics;
      case 'performance':
        return t.performance;
      case 'referrals':
        return t.referrals;
      case 'leads':
        return t.leads;
      case 'help':
        return t.helpFaq;
      case 'notifications':
        return t.notifications;
      case 'profile':
        return isAdmin ? t.adminProfile : t.marketerProfile;
      default:
        return 'MarketPulse';
    }
  };

  const getDefaultSubtitle = () => {
    switch (activeTab) {
      case 'conversations':
        return isAdmin ? t.headerConversationsAdmin : t.headerConversationsMarketer;
      case 'marketer_requests':
        return t.headerRequests;
      case 'bulk_sender':
        return t.headerBulk;
      case 'content_calendar':
        return t.headerCalendar;
      case 'analytics':
        return t.headerAnalytics;
      case 'performance':
        return t.headerPerformance;
      case 'referrals':
        return t.headerReferrals;
      case 'leads':
        return isAdmin ? t.headerLeadsAdmin : t.headerLeadsMarketer;
      case 'help':
        return t.headerHelp;
      case 'notifications':
        return t.headerNotifications;
      case 'profile':
        return isAdmin ? t.headerProfileAdmin : t.headerProfileMarketer;
      default:
        return '';
    }
  };

  const displayTitle = title || getDefaultTitle();
  const displaySubtitle = subtitle || getDefaultSubtitle();

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-3">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-bold text-slate-900 truncate tracking-tight">
              {displayTitle}
            </h1>
            <span className="hidden xs:inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
              <ShieldCheck className="w-3 h-3 text-blue-600" />
              {t.verified}
            </span>
          </div>
          {displaySubtitle && (
            <p className="text-xs text-slate-500 truncate mt-0.5">
              {displaySubtitle}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && activeTab !== 'content_calendar' && (
            <button
              type="button"
              onClick={() => setActiveTab('content_calendar')}
              className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-500 hover:text-blue-600 border border-slate-200 hover:border-blue-200 flex items-center justify-center transition-colors cursor-pointer"
              title={t.contentCalendar}
            >
              <CalendarDays className="w-4 h-4" />
            </button>
          )}
          {isAdmin && activeTab !== 'analytics' && (
            <button
              type="button"
              onClick={() => setActiveTab('analytics')}
              className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-blue-50 text-slate-500 hover:text-blue-600 border border-slate-200 hover:border-blue-200 flex items-center justify-center transition-colors cursor-pointer"
              title={t.analytics}
            >
              <BarChart3 className="w-4 h-4" />
            </button>
          )}
          {currentUser && (
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="flex items-center gap-2 rounded-xl pl-1 pr-0.5 py-0.5 hover:bg-slate-50 transition-colors cursor-pointer"
              title={t.profile}
            >
              <div className="text-right hidden sm:block">
                <span className="text-xs font-bold text-slate-900 block leading-tight">
                  {currentUser.name}
                </span>
                <span className="text-[10px] text-slate-500 block">
                  {currentUser.role === 'Admin' ? 'Admin' : L(language).marketer}
                </span>
              </div>
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover border border-slate-300 shadow-2xs"
                referrerPolicy="no-referrer"
              />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
