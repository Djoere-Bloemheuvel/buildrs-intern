import { Mail, Reply, TrendingUp, Users } from 'lucide-react';
import { KpiCardsProps } from '../types';

export function KpiCards({ metrics, isLoading = false }: KpiCardsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="relative overflow-hidden bg-gradient-to-br from-card/50 to-card border border-border/50 rounded-xl p-6 backdrop-blur-sm">
            <div className="animate-pulse">
              <div className="h-4 bg-muted/50 rounded w-24 mb-3"></div>
              <div className="h-8 bg-muted/50 rounded w-16 mb-2"></div>
              <div className="h-3 bg-muted/50 rounded w-20"></div>
            </div>
            {/* Shimmer effect */}
            <div className="absolute inset-0 -translate-x-full animate-[shimmer_2s_infinite] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
          </div>
        ))}
      </div>
    );
  }

  const cards = [
    {
      title: 'Berichten Verzonden',
      value: metrics.totalEmailsSent.toLocaleString(),
      subtitle: 'alle campagnes samen',
      icon: Mail,
      accent: 'border-l-blue-500',
      iconBg: 'bg-blue-500'
    },
    {
      title: 'Reactiepercentage',
      value: `${metrics.averageReplyRate.toFixed(1)}%`,
      subtitle: 'gemiddeld reactiepercentage',
      icon: TrendingUp,
      accent: 'border-l-green-500',
      iconBg: 'bg-green-500'
    },
    {
      title: 'Reacties Ontvangen',
      value: metrics.totalReplies.toLocaleString(),
      subtitle: 'totale replies',
      icon: Reply,
      accent: 'border-l-orange-500',
      iconBg: 'bg-orange-500'
    },
    {
      title: 'Conversies',
      value: metrics.totalConversions.toLocaleString(),
      subtitle: 'succesvolle leads',
      icon: Users,
      accent: 'border-l-purple-500',
      iconBg: 'bg-purple-500'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 p-6">
      {cards.map((card, index) => {
        const Icon = card.icon;
        return (
          <div 
            key={card.title} 
            className={`relative overflow-hidden bg-gradient-to-br from-white to-black/5 dark:from-black dark:to-white/5 border border-black/10 dark:border-white/10 rounded-2xl p-6 shadow-xl border-l-4 ${card.accent} hover:shadow-2xl transition-all duration-300`}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-white/60 to-transparent dark:from-white/5 dark:to-transparent"></div>
            <div className="relative">
              <div className="flex items-center gap-3 mb-4">
                <div className={`w-10 h-10 ${card.iconBg} rounded-xl flex items-center justify-center shadow-md`}>
                  <Icon className="w-5 h-5 text-white" />
                </div>
                <span className="text-sm font-semibold text-black/70 dark:text-white/70 uppercase tracking-wide">{card.title}</span>
              </div>
              <div className="text-3xl font-bold text-black dark:text-white mb-1">
                {card.value}
              </div>
              <div className="text-sm text-black/60 dark:text-white/60">{card.subtitle}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}