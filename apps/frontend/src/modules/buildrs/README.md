# Buildrs Module

Exclusive Buildrs.ai administration module met eigen admin panel en beheer functionaliteiten.

## Overzicht

Deze module biedt administratieve functies die alleen toegankelijk zijn voor Buildrs.ai medewerkers. Het is volledig geïntegreerd in de bestaande applicatie architectuur met conditionale zichtbaarheid.

## Structuur

```
src/modules/buildrs/
├── components/          # UI componenten (leeg voor nu)
├── hooks/              # React hooks
│   └── useAdminPanel.ts
├── pages/              # Route componenten
│   └── admin-panel.tsx
├── services/           # API services
│   └── adminService.ts
├── types/              # TypeScript types
│   └── index.ts
├── index.ts            # Module exports
├── module.config.ts    # Module configuratie
└── README.md           # Deze documentatie
```

## Toegangsbeheer

- **Client ID Check**: Alleen zichtbaar voor `buildrs-admin-client-id`
- **Navigatie**: Admin knop verschijnt alleen in sidebar voor geautoriseerde gebruikers
- **Route Protection**: Admin panel controleert toegang en toont "Access Denied" voor niet-geautoriseerde gebruikers
- **Speciale Styling**: Admin navigatie knop heeft gouden kleuring om het te onderscheiden

## Functionaliteiten

### Admin Panel (`/admin`)
- **System Overview**: Totaal aantal clients, actieve gebruikers, campaigns
- **System Health**: Real-time systeem status monitoring
- **Performance Metrics**: CPU, memory, disk usage, API response times
- **Client Management**: Overzicht van alle workspaces met statistieken

### Services
- `adminService`: API calls voor admin functionaliteiten
- `useAdminPanel`: React hook voor state management

## Configuratie

Update de client ID in `module.config.ts`:

```typescript
export const BUILDRS_MODULE_CONFIG = {
  // TODO: Replace with actual buildrs.ai client ID
  requiredClientId: 'actual-buildrs-client-id-here',
}
```

## Gebruik

De module wordt automatisch geladen in de applicatie. Voor geautoriseerde gebruikers:

1. Admin knop verschijnt in de sidebar (met gouden styling)
2. Klik op de admin knop om naar `/admin` te navigeren
3. Admin panel toont system overview en management tools

## Security

- **Multi-layer Protection**: Controles in navigatie, routing én component niveau
- **Client Isolation**: Alleen toegang tot admin functies met juiste client ID
- **Error Handling**: Graceful fallback bij toegang zonder permissies

## Development

Voor lokale development kun je de client ID tijdelijk aanpassen in de config om toegang te testen.