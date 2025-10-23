import { jsx as _jsx } from "react/jsx-runtime";
import * as React from 'react';
const initialState = {
    theme: 'system',
    setTheme: () => null,
};
const ThemeProviderContext = React.createContext(initialState);
export function ThemeProvider({ children, defaultTheme = 'system', storageKey = 'ui-theme', ...props }) {
    const [theme, setTheme] = React.useState(() => {
        if (typeof window !== 'undefined') {
            return localStorage.getItem(storageKey) || defaultTheme;
        }
        return defaultTheme;
    });
    React.useEffect(() => {
        const root = window.document.documentElement;
        root.classList.remove('light', 'dark');
        if (theme === 'system') {
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches
                ? 'dark'
                : 'light';
            root.classList.add(systemTheme);
            return;
        }
        root.classList.add(theme);
    }, [theme]);
    const value = {
        theme,
        setTheme: (theme) => {
            localStorage.setItem(storageKey, theme);
            setTheme(theme);
        },
    };
    return (_jsx(ThemeProviderContext.Provider, { ...props, value: value, children: children }));
}
export const useTheme = () => {
    const context = React.useContext(ThemeProviderContext);
    if (context === undefined) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
};
