import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

export default function ThemeToggleButton({
  variant = 'icon',
  className = '',
}) {
  const { isDark, toggleTheme } = useTheme();

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to OLED dark mode'}
        title={isDark ? 'Switch to Light Mode' : 'Switch to OLED Dark Mode'}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border border-[#E5E7EB] bg-[#F8F9FA] text-[#111827] hover:border-orange-300 hover:text-[#FF6B00] transition-all cursor-pointer whitespace-nowrap ${className}`}
      >
        {isDark ? (
          <>
            <Sun size={14} className="text-[#FF8A33]" />
            <span>Light</span>
          </>
        ) : (
          <>
            <Moon size={14} className="text-[#4B5563]" />
            <span>Dark</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to OLED dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to OLED Dark Mode'}
      className={`eh-theme-toggle inline-flex items-center justify-center rounded-full border border-[#E5E7EB] bg-[#F8F9FA] text-[#374151] hover:text-[#FF6B00] hover:border-orange-300 transition-all cursor-pointer flex-shrink-0 ${
        className || 'w-9 h-9'
      }`}
    >
      {isDark ? <Sun size={16} className="text-[#FF8A33]" /> : <Moon size={16} />}
    </button>
  );
}

export function ThemeMenuItem({ className = '' }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        toggleTheme();
      }}
      className={`w-full text-left px-2.5 py-1.5 rounded text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center justify-between cursor-pointer transition-colors ${className}`}
    >
      <span className="flex items-center gap-2">
        {isDark ? (
          <Sun className="w-3.5 h-3.5 text-[#FF8A33]" />
        ) : (
          <Moon className="w-3.5 h-3.5 text-slate-500" />
        )}
        <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
      </span>
      <span
        className={`w-7 h-4 rounded-full p-0.5 flex items-center transition-colors ${
          isDark ? 'bg-[#FF6B00] justify-end' : 'bg-slate-300 justify-start'
        }`}
      >
        <span className="w-3 h-3 rounded-full bg-white shadow-xs" />
      </span>
    </button>
  );
}

export function ThemeModeCard() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="p-5 sm:p-6 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-sm font-bold text-slate-900 tracking-tight">Appearance</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Choose between bright daylight mode and pure OLED dark mode
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-orange-50 text-[#FF6B00] border border-orange-200">
          {theme === 'dark' ? 'OLED Dark Active' : 'Light Mode Active'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => setTheme('light')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
            theme === 'light'
              ? 'border-[#FF6B00] bg-orange-50 ring-2 ring-orange-500/20'
              : 'border-slate-200 bg-slate-50 hover:border-orange-200'
          }`}
        >
          <div className="preserve-light-surface w-10 h-10 rounded-xl bg-white border border-orange-200 flex items-center justify-center flex-shrink-0 shadow-xs">
            <Sun size={18} className="text-[#FF6B00]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">Light Mode</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Soft warm cream &amp; crisp white</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setTheme('dark')}
          className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
            theme === 'dark'
              ? 'border-[#FF6B00] bg-orange-50 ring-2 ring-orange-500/20'
              : 'border-slate-200 bg-slate-50 hover:border-orange-200'
          }`}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 shadow-xs border"
            style={{ backgroundColor: '#000000', borderColor: '#26262B' }}
          >
            <Moon size={18} className="text-[#FF8A33]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900">OLED Dark Mode</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Pure black &amp; crisp orange contrast</p>
          </div>
        </button>
      </div>
    </div>
  );
}
