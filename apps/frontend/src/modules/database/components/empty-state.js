import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Database, Filter } from 'lucide-react';
import { Button } from '@newbuildrs/ui';
export function EmptyState({ onResetFilters, hasFilters, totalContacts }) {
    return (_jsx("div", { className: "bg-card rounded-lg border border-border", children: _jsxs("div", { className: "p-12 text-center", children: [_jsx("div", { className: "flex justify-center mb-4", children: hasFilters ? (_jsx(Filter, { className: "h-12 w-12 text-muted-foreground/50" })) : (_jsx(Database, { className: "h-12 w-12 text-muted-foreground/50" })) }), _jsx("h3", { className: "text-lg font-medium text-foreground mb-2", children: hasFilters ? 'Geen resultaten gevonden' : 'Lead Database is leeg' }), _jsx("p", { className: "text-muted-foreground mb-6 max-w-sm mx-auto", children: hasFilters
                        ? totalContacts && totalContacts > 0
                            ? `0 van ${totalContacts.toLocaleString()} contacten voldoen aan de huidige filters. Probeer de filters aan te passen om meer resultaten te vinden.`
                            : 'Probeer de filters aan te passen om meer resultaten te vinden.'
                        : 'Er zijn nog geen contacten in de database. Begin met het importeren van leads of het toevoegen van contacten.' }), hasFilters && (_jsxs(Button, { onClick: onResetFilters, variant: "outline", children: [_jsx(Filter, { className: "h-4 w-4 mr-2" }), "Filters resetten"] }))] }) }));
}
