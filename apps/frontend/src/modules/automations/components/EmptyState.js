import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Button, Card } from '@newbuildrs/ui';
import { Plus, Zap, Target, Users, TrendingUp, Mail, Database, ArrowRight, Sparkles } from 'lucide-react';
// Automation templates for quick start
const AUTOMATION_TEMPLATES = [
    {
        id: 'smart_conversion',
        name: 'Smart Conversion',
        description: 'Automatisch leads converteren naar contacten op basis van jouw criteria',
        icon: Target,
        color: 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-300',
        iconColor: 'text-blue-600 dark:text-blue-400',
        popularity: 'Meest populair',
        estimatedTime: '2 min setup',
        benefits: ['Bespaart 2+ uur per dag', 'Automatische kwalificatie', 'Directe conversie']
    },
    {
        id: 'linkedin_drip',
        name: 'LinkedIn Drip Campaign',
        description: 'Geautomatiseerde LinkedIn outreach met persoonlijke follow-ups',
        icon: Users,
        color: 'bg-purple-50 border-purple-200 text-purple-700 dark:bg-purple-950/30 dark:border-purple-800 dark:text-purple-300',
        iconColor: 'text-purple-600 dark:text-purple-400',
        popularity: 'Nieuw',
        estimatedTime: '5 min setup',
        benefits: ['Hogere response rates', 'Gepersonaliseerde berichten', 'Slimme timing']
    },
    {
        id: 'lead_cleanup',
        name: 'Lead Cleanup',
        description: 'Automatisch duplicaten verwijderen en data verrijken',
        icon: Database,
        color: 'bg-green-50 border-green-200 text-green-700 dark:bg-green-950/30 dark:border-green-800 dark:text-green-300',
        iconColor: 'text-green-600 dark:text-green-400',
        popularity: 'Aanbevolen',
        estimatedTime: '1 min setup',
        benefits: ['Schone database', 'Betere data kwaliteit', 'Automatische verrijking']
    },
    {
        id: 'follow_up_sequence',
        name: 'Follow-up Sequence',
        description: 'Slimme email sequences op basis van lead gedrag',
        icon: Mail,
        color: 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-950/30 dark:border-orange-800 dark:text-orange-300',
        iconColor: 'text-orange-600 dark:text-orange-400',
        popularity: 'Veelgebruikt',
        estimatedTime: '3 min setup',
        benefits: ['Verhoogde conversie', 'Automatische nurturing', 'Gedrag-gebaseerd']
    },
    {
        id: 'lead_scoring',
        name: 'Lead Scoring',
        description: 'Automatisch leads scoren en prioriteren voor je team',
        icon: TrendingUp,
        color: 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-indigo-300',
        iconColor: 'text-indigo-600 dark:text-indigo-400',
        popularity: 'Enterprise',
        estimatedTime: '4 min setup',
        benefits: ['Betere lead kwaliteit', 'Focus op hot leads', 'Team efficiency']
    },
    {
        id: 'deal_alerts',
        name: 'Deal Alerts',
        description: 'Realtime notificaties voor belangrijke deal updates',
        icon: Sparkles,
        color: 'bg-pink-50 border-pink-200 text-pink-700 dark:bg-pink-950/30 dark:border-pink-800 dark:text-pink-300',
        iconColor: 'text-pink-600 dark:text-pink-400',
        popularity: 'Sales team',
        estimatedTime: '2 min setup',
        benefits: ['Nooit meer gemiste kansen', 'Realtime updates', 'Team alignment']
    }
];
export function EmptyState({ onCreateAutomation, hasFilters, onResetFilters }) {
    // If filters are active but no results
    if (hasFilters) {
        return (_jsxs("div", { className: "text-center py-16 bg-muted/20 rounded-lg", children: [_jsx(Zap, { className: "w-16 h-16 text-muted-foreground mx-auto mb-4" }), _jsx("h3", { className: "text-lg font-medium text-foreground mb-2", children: "Geen automatiseringen gevonden" }), _jsx("p", { className: "text-sm text-muted-foreground mb-6 max-w-md mx-auto", children: "Probeer je zoekterm of filters aan te passen om meer resultaten te vinden." }), _jsxs("div", { className: "flex items-center justify-center gap-3", children: [onResetFilters && (_jsx(Button, { variant: "outline", onClick: onResetFilters, children: "Wis filters" })), _jsxs(Button, { onClick: onCreateAutomation, children: [_jsx(Plus, { className: "mr-2 h-4 w-4" }), "Nieuwe Automatisering"] })] })] }));
    }
    // Main empty state with templates
    return (_jsxs("div", { className: "space-y-8", children: [_jsxs("div", { className: "text-center py-8", children: [_jsx("div", { className: "w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6", children: _jsx(Zap, { className: "w-10 h-10 text-primary" }) }), _jsx("h2", { className: "text-2xl font-bold text-foreground mb-3", children: "Welkom bij Automatiseringen" }), _jsx("p", { className: "text-muted-foreground max-w-2xl mx-auto leading-relaxed", children: "Automatiseer je sales en marketing processen om tijd te besparen en meer leads te converteren. Kies een template hieronder om binnen enkele minuten je eerste automatisering op te zetten." })] }), _jsx("div", { className: "bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 rounded-xl p-6 border border-blue-200 dark:border-blue-800", children: _jsxs("div", { className: "grid grid-cols-3 gap-6 text-center", children: [_jsxs("div", { children: [_jsx("div", { className: "text-2xl font-bold text-blue-600 dark:text-blue-400", children: "2+" }), _jsx("div", { className: "text-sm text-muted-foreground", children: "Uren per dag bespaard" })] }), _jsxs("div", { children: [_jsx("div", { className: "text-2xl font-bold text-purple-600 dark:text-purple-400", children: "85%" }), _jsx("div", { className: "text-sm text-muted-foreground", children: "Meer conversies" })] }), _jsxs("div", { children: [_jsx("div", { className: "text-2xl font-bold text-green-600 dark:text-green-400", children: "5min" }), _jsx("div", { className: "text-sm text-muted-foreground", children: "Gemiddelde setup tijd" })] })] }) }), _jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-6", children: [_jsx("h3", { className: "text-lg font-semibold", children: "Kies een template om te starten" }), _jsxs(Button, { variant: "outline", onClick: onCreateAutomation, children: [_jsx(Plus, { className: "mr-2 h-4 w-4" }), "Custom Automatisering"] })] }), _jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4", children: AUTOMATION_TEMPLATES.map((template) => {
                            const Icon = template.icon;
                            return (_jsx(Card, { className: `p-6 cursor-pointer transition-all hover:shadow-md hover:scale-[1.02] border-2 ${template.color}`, onClick: onCreateAutomation, children: _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { className: "flex items-start justify-between", children: [_jsx("div", { className: `p-3 rounded-lg bg-white/50 dark:bg-black/20`, children: _jsx(Icon, { className: `h-6 w-6 ${template.iconColor}` }) }), _jsx("div", { className: "flex items-center gap-2", children: _jsx("span", { className: "text-xs px-2 py-1 bg-white/60 dark:bg-black/20 rounded-full font-medium", children: template.popularity }) })] }), _jsxs("div", { children: [_jsx("h4", { className: "font-semibold mb-2", children: template.name }), _jsx("p", { className: "text-sm opacity-80 mb-3 line-clamp-2", children: template.description }), _jsx("div", { className: "space-y-1 mb-4", children: template.benefits.slice(0, 2).map((benefit, index) => (_jsxs("div", { className: "flex items-center text-xs opacity-80", children: [_jsx("div", { className: "w-1 h-1 bg-current rounded-full mr-2" }), benefit] }, index))) })] }), _jsxs("div", { className: "flex items-center justify-between pt-2 border-t border-white/20 dark:border-black/20", children: [_jsx("span", { className: "text-xs opacity-80 font-medium", children: template.estimatedTime }), _jsx(ArrowRight, { className: "h-4 w-4 opacity-60" })] })] }) }, template.id));
                        }) })] }), _jsxs("div", { className: "bg-muted/20 rounded-lg p-6 text-center", children: [_jsx("h4", { className: "font-medium mb-2", children: "Hulp nodig bij het opstarten?" }), _jsx("p", { className: "text-sm text-muted-foreground mb-4", children: "Onze automatiseringen zijn ontworpen om eenvoudig op te zetten. Elke template heeft een stap-voor-stap wizard." }), _jsxs("div", { className: "flex items-center justify-center gap-4 text-sm", children: [_jsxs("div", { className: "flex items-center gap-2 text-muted-foreground", children: [_jsx("div", { className: "w-6 h-6 bg-muted rounded-full flex items-center justify-center text-xs font-mono", children: "N" }), _jsx("span", { children: "Druk N voor nieuwe automatisering" })] }), _jsxs("div", { className: "flex items-center gap-2 text-muted-foreground", children: [_jsx("div", { className: "w-6 h-6 bg-muted rounded-full flex items-center justify-center text-xs font-mono", children: "/" }), _jsx("span", { children: "Druk / om te zoeken" })] })] })] })] }));
}
