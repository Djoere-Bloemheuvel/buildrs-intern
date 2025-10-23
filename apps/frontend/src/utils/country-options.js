/**
 * Country Options Utility
 *
 * Provides standardized Dutch country names for UI dropdowns.
 * Matches the backend normalization in packages/db/src/utils/country-normalization.ts
 */
// Standardized Dutch country names (matches backend normalization)
export const STANDARD_COUNTRIES = [
    'Nederland',
    'Verenigde Staten',
    'Verenigd Koninkrijk',
    'Duitsland',
    'Frankrijk',
    'België',
    'Spanje',
    'Italië',
    'Zwitserland',
    'Oostenrijk',
    'Zweden',
    'Noorwegen',
    'Denemarken',
    'Finland',
    'Portugal',
    'Polen',
    'Canada',
    'Australië',
    'Japan',
    'China',
    'India',
    'Brazilië',
    'Rusland',
    'Zuid-Korea',
    'Singapore',
    'Mexico',
    'Argentinië',
    'Zuid-Afrika',
    'Israël',
    'Turkije',
    'Verenigde Arabische Emiraten',
    'Saoedi-Arabië',
].sort();
/**
 * Gets standardized country options for dropdown menus
 */
export function getCountryOptions() {
    return STANDARD_COUNTRIES.map(country => ({
        value: country,
        label: country
    }));
}
/**
 * Checks if a location string is a known standardized country
 */
export function isStandardizedCountry(location) {
    if (!location)
        return false;
    return STANDARD_COUNTRIES.includes(location);
}
/**
 * Maps old location values to new standardized country names
 * This can be used for client-side data transformation if needed
 */
export function mapToStandardizedCountry(location) {
    if (!location)
        return null;
    // If already standardized, return as-is
    if (isStandardizedCountry(location)) {
        return location;
    }
    // Client-side mapping for common variations
    const upperLocation = location.toUpperCase();
    switch (upperLocation) {
        case 'USA':
        case 'US':
        case 'UNITED STATES':
        case 'UNITED STATES OF AMERICA':
        case 'AMERICA':
            return 'Verenigde Staten';
        case 'UK':
        case 'UNITED KINGDOM':
        case 'GREAT BRITAIN':
        case 'BRITAIN':
        case 'ENGLAND':
            return 'Verenigd Koninkrijk';
        case 'NETHERLANDS':
        case 'HOLLAND':
        case 'THE NETHERLANDS':
        case 'NL':
            return 'Nederland';
        case 'GERMANY':
        case 'DEUTSCHLAND':
        case 'DE':
            return 'Duitsland';
        case 'FRANCE':
        case 'FR':
            return 'Frankrijk';
        default:
            // Return the original value if no mapping found
            return location;
    }
}
