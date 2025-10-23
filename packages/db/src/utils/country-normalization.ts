/**
 * Country Normalization Utilities
 * 
 * Normalizes location strings to consistent Dutch country names.
 * Used to ensure location field consistently represents countries only.
 */

// Mapping of common variations to standardized Dutch country names
export const COUNTRY_NORMALIZATION_MAP: Record<string, string> = {
  // United States variations
  'USA': 'Verenigde Staten',
  'US': 'Verenigde Staten', 
  'United States': 'Verenigde Staten',
  'United States of America': 'Verenigde Staten',
  'America': 'Verenigde Staten',
  'U.S.A.': 'Verenigde Staten',
  'U.S.': 'Verenigde Staten',

  // United Kingdom variations
  'UK': 'Verenigd Koninkrijk',
  'United Kingdom': 'Verenigd Koninkrijk',
  'Great Britain': 'Verenigd Koninkrijk',
  'Britain': 'Verenigd Koninkrijk',
  'England': 'Verenigd Koninkrijk',
  'Scotland': 'Verenigd Koninkrijk',
  'Wales': 'Verenigd Koninkrijk',

  // Netherlands variations  
  'Netherlands': 'Nederland',
  'Holland': 'Nederland',
  'The Netherlands': 'Nederland',
  'NL': 'Nederland',

  // Germany variations
  'Germany': 'Duitsland',
  'Deutschland': 'Duitsland',
  'DE': 'Duitsland',

  // France variations
  'France': 'Frankrijk',
  'FR': 'Frankrijk',

  // Common European countries
  'Belgium': 'België',
  'BE': 'België',
  'Spain': 'Spanje',
  'ES': 'Spanje',
  'Italy': 'Italië',
  'IT': 'Italië',
  'Switzerland': 'Zwitserland',
  'CH': 'Zwitserland',
  'Austria': 'Oostenrijk',
  'AT': 'Oostenrijk',
  'Sweden': 'Zweden',
  'SE': 'Zweden',
  'Norway': 'Noorwegen',
  'NO': 'Noorwegen',
  'Denmark': 'Denemarken', 
  'DK': 'Denemarken',
  'Finland': 'Finland',
  'FI': 'Finland',
  'Portugal': 'Portugal',
  'PT': 'Portugal',
  'Poland': 'Polen',
  'PL': 'Polen',

  // Other major countries
  'Canada': 'Canada',
  'CA': 'Canada',
  'Australia': 'Australië',
  'AU': 'Australië',
  'Japan': 'Japan',
  'JP': 'Japan',
  'China': 'China',
  'CN': 'China',
  'India': 'India',
  'IN': 'India',
  'Brazil': 'Brazilië',
  'BR': 'Brazilië',
  'Russia': 'Rusland',
  'RU': 'Rusland',
  'South Korea': 'Zuid-Korea',
  'Korea': 'Zuid-Korea',
  'KR': 'Zuid-Korea',
  'Singapore': 'Singapore',
  'SG': 'Singapore',
  'Mexico': 'Mexico',
  'MX': 'Mexico',
  'Argentina': 'Argentinië',
  'AR': 'Argentinië',
  'South Africa': 'Zuid-Afrika',
  'ZA': 'Zuid-Afrika',
  'Israel': 'Israël',
  'IL': 'Israël',
  'Turkey': 'Turkije',
  'TR': 'Turkije',
  'UAE': 'Verenigde Arabische Emiraten',
  'United Arab Emirates': 'Verenigde Arabische Emiraten',
  'AE': 'Verenigde Arabische Emiraten',
  'Saudi Arabia': 'Saoedi-Arabië',
  'SA': 'Saoedi-Arabië',

  // Common city → country mappings (for data cleanup)
  'Amsterdam': 'Nederland',
  'Rotterdam': 'Nederland',
  'The Hague': 'Nederland',
  'Den Haag': 'Nederland',
  'Utrecht': 'Nederland',
  'Eindhoven': 'Nederland',
  'Tilburg': 'Nederland',
  'Groningen': 'Nederland',
  'Almere': 'Nederland',
  'Breda': 'Nederland',
  
  'London': 'Verenigd Koninkrijk',
  'Manchester': 'Verenigd Koninkrijk',
  'Birmingham': 'Verenigd Koninkrijk',
  'Liverpool': 'Verenigd Koninkrijk',
  'Edinburgh': 'Verenigd Koninkrijk',
  'Glasgow': 'Verenigd Koninkrijk',
  
  'Berlin': 'Duitsland',
  'Hamburg': 'Duitsland',
  'Munich': 'Duitsland',
  'München': 'Duitsland',
  'Frankfurt': 'Duitsland',
  'Cologne': 'Duitsland',
  'Köln': 'Duitsland',
  'Stuttgart': 'Duitsland',
  'Düsseldorf': 'Duitsland',
  
  'Paris': 'Frankrijk',
  'Lyon': 'Frankrijk',
  'Marseille': 'Frankrijk',
  'Toulouse': 'Frankrijk',
  'Nice': 'Frankrijk',
  
  'Brussels': 'België',
  'Brussel': 'België',
  'Antwerp': 'België',
  'Antwerpen': 'België',
  'Ghent': 'België',
  'Gent': 'België',
  
  'New York': 'Verenigde Staten',
  'Los Angeles': 'Verenigde Staten',
  'Chicago': 'Verenigde Staten',
  'Houston': 'Verenigde Staten',
  'Phoenix': 'Verenigde Staten',
  'Philadelphia': 'Verenigde Staten',
  'San Antonio': 'Verenigde Staten',
  'San Diego': 'Verenigde Staten',
  'Dallas': 'Verenigde Staten',
  'San Jose': 'Verenigde Staten',
  'Austin': 'Verenigde Staten',
  'Jacksonville': 'Verenigde Staten',
  'San Francisco': 'Verenigde Staten',
  'Columbus': 'Verenigde Staten',
  'Fort Worth': 'Verenigde Staten',
  'Indianapolis': 'Verenigde Staten',
  'Charlotte': 'Verenigde Staten',
  'Seattle': 'Verenigde Staten',
  'Denver': 'Verenigde Staten',
  'Boston': 'Verenigde Staten',
  'Washington': 'Verenigde Staten',
  'Nashville': 'Verenigde Staten',
  'Baltimore': 'Verenigde Staten',
  'Oklahoma City': 'Verenigde Staten',
  'Louisville': 'Verenigde Staten',
  'Portland': 'Verenigde Staten',
  'Las Vegas': 'Verenigde Staten',
  'Milwaukee': 'Verenigde Staten',
  'Albuquerque': 'Verenigde Staten',
  'Tucson': 'Verenigde Staten',
  'Fresno': 'Verenigde Staten',
  'Sacramento': 'Verenigde Staten',
  'Kansas City': 'Verenigde Staten',
  'Long Beach': 'Verenigde Staten',
  'Mesa': 'Verenigde Staten',
  'Atlanta': 'Verenigde Staten',
  'Colorado Springs': 'Verenigde Staten',
  'Virginia Beach': 'Verenigde Staten',
  'Raleigh': 'Verenigde Staten',
  'Omaha': 'Verenigde Staten',
  'Miami': 'Verenigde Staten',
  'Oakland': 'Verenigde Staten',
  'Minneapolis': 'Verenigde Staten',
  'Tulsa': 'Verenigde Staten',
  'Wichita': 'Verenigde Staten',
  'New Orleans': 'Verenigde Staten',
  
  'Toronto': 'Canada',
  'Vancouver': 'Canada',
  'Montreal': 'Canada',
  'Calgary': 'Canada',
  'Ottawa': 'Canada',
  'Edmonton': 'Canada',
  'Quebec City': 'Canada',
  'Winnipeg': 'Canada',
  'Hamilton': 'Canada',
  'Kitchener': 'Canada',
};

/**
 * Normalizes a location string to a standardized Dutch country name
 */
export function normalizeLocationToCountry(location: string | null | undefined): string | null {
  if (!location || typeof location !== 'string') {
    return null;
  }

  // Clean the input: trim whitespace and remove common prefixes/suffixes
  const cleaned = location
    .trim()
    .replace(/^(in\s+|from\s+|at\s+)/i, '') // Remove prefixes like "in ", "from ", "at "
    .replace(/(\s+area|\s+region|\s+province|\s+state)$/i, '') // Remove suffixes
    .split(',')[0] // Take only the first part if comma-separated
    .trim();

  if (!cleaned) {
    return null;
  }

  // Direct mapping lookup (case-insensitive)
  const directMatch = COUNTRY_NORMALIZATION_MAP[cleaned];
  if (directMatch) {
    return directMatch;
  }

  // Case-insensitive lookup
  const lowerCleaned = cleaned.toLowerCase();
  for (const [key, value] of Object.entries(COUNTRY_NORMALIZATION_MAP)) {
    if (key.toLowerCase() === lowerCleaned) {
      return value;
    }
  }

  // If no mapping found, return the cleaned input as-is
  // This handles already-normalized country names and edge cases
  return cleaned;
}

/**
 * Validates if a location appears to be a country (not a city/region)
 */
export function isValidCountryLocation(location: string | null | undefined): boolean {
  if (!location) return false;
  
  const normalized = normalizeLocationToCountry(location);
  if (!normalized) return false;

  // Check if it's one of our known countries or a reasonable country-like string
  const knownCountries = new Set(Object.values(COUNTRY_NORMALIZATION_MAP));
  
  return knownCountries.has(normalized) || (
    // Allow reasonable country-like strings that aren't in our mapping
    normalized.length > 2 && 
    !normalized.includes(' ') && // Simple heuristic: countries usually don't have spaces
    normalized[0] === normalized[0].toUpperCase() // Should start with capital
  );
}

/**
 * Gets all standardized country names for UI dropdowns
 */
export function getAllStandardizedCountries(): string[] {
  const countries = new Set(Object.values(COUNTRY_NORMALIZATION_MAP));
  return Array.from(countries).sort();
}