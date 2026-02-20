import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

const ThemeSwitcher = () => {
    const { theme, toggleTheme } = useTheme();

    return (
        <button
            onClick={toggleTheme}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
            aria-label="Toggle theme"
        >
            {theme === 'light' ? (
                <span className="material-symbols-outlined">dark_mode</span>
            ) : (
                <span className="material-symbols-outlined">light_mode</span>
            )}
        </button>
    );
};

export default ThemeSwitcher;
