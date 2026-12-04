import React, { useState } from 'react';
import {
  ArrowRight,
  Menu,
  X,
  LayoutDashboard,
  LogOut,
  User
} from 'lucide-react';

export default function GlobalNavBar({
  user,
  onOpenAuth,
  onNavigateSection,
  onOpenDashboard,
  onLogout
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isStudentLoggedIn = Boolean(user && !['faculty', 'admin', 'principal'].includes(user.role));

  const navLinks = [
    { id: 'events-section', label: 'Events' },
    { id: 'workflow-section', label: 'Workflow' },
    ...(!isStudentLoggedIn ? [{ id: 'host', label: 'Host' }] : []),
    { id: 'directory-section', label: 'Resources' },
  ];

  const handleLinkClick = (id) => {
    setMobileMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <header className="relative z-40 w-full pt-3 sm:pt-5 pb-2 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto rounded-full bg-white/95 backdrop-blur-xl border border-[#E5E7EB] shadow-snow-xl ring-1 ring-orange-500/10 px-3 sm:px-7 h-[54px] sm:h-20 flex items-center justify-between gap-3 sm:gap-4 transition-all">
        {/* Left: EventHub Logo Badge + Navigation Links */}
        <div className="flex items-center gap-5 lg:gap-8">
          <div
            onClick={() => onNavigateSection('top')}
            className="flex items-center gap-2.5 sm:gap-3 cursor-pointer group select-none"
          >
            <img
              src="/eventhub-logo.png"
              alt="EventHub"
              className="w-9 h-9 sm:w-12 sm:h-12 object-contain flex-shrink-0 transition-transform group-hover:scale-105"
            />
            <span className="font-black text-lg sm:text-2xl tracking-tight text-[#111827]">
              Event<span className="text-[#FF6B00]">Hub</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-1.5 bg-[#F8F9FA] p-1.5 rounded-full border border-[#E5E7EB]/80">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className="px-4 py-1.5 rounded-full text-sm sm:text-[15px] font-bold text-[#4B5563] hover:text-[#FF6B00] hover:bg-white hover:shadow-2xs transition-all cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Right: Auth / Dashboard Controls */}
        <div className="flex items-center gap-2 sm:gap-3">
          {user ? (
            <>
              <div className="hidden lg:flex items-center gap-2 pl-2 pr-4 py-1.5 rounded-full bg-[#F8F9FA] border border-[#E5E7EB] text-sm font-bold text-[#111827]">
                <img
                  src={
                    user.profilePicture?.url ||
                    (typeof user.profilePicture === 'string' ? user.profilePicture : '') ||
                    user.avatar ||
                    user.avatarUrl ||
                    '/default-avatar.png'
                  }
                  alt={user.name || 'User'}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = '/default-avatar.png';
                  }}
                  className="w-6 h-6 rounded-full object-cover flex-shrink-0 bg-black"
                />
                <span className="max-w-[160px] truncate">{user.name || user.email}</span>
              </div>

              <button
                type="button"
                onClick={onOpenDashboard}
                className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[15px] font-bold transition-all bg-[#111827] hover:bg-black text-white shadow-snow-md cursor-pointer"
              >
                <LayoutDashboard size={16} className="text-[#FF6B00]" />
                <span>Dashboard</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-bold text-[#6B7280] hover:text-red-600 hover:bg-red-50 border border-[#E5E7EB] transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut size={15} />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="hidden sm:inline-flex px-5 py-2.5 rounded-full text-sm sm:text-[15px] font-bold text-[#111827] bg-[#F8F9FA] hover:bg-[#FFF7ED] hover:text-[#FF6B00] border border-[#E5E7EB] hover:border-[#FFEDD5] transition-all cursor-pointer"
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="hidden sm:flex px-6 py-2.5 sm:py-3 text-sm sm:text-[15px] font-extrabold rounded-full bg-gradient-to-r from-[#FF6B00] to-[#F97316] hover:from-[#E65100] hover:to-[#FF6B00] text-white shadow-orange-glow hover:-translate-y-0.5 transition-all items-center gap-2 cursor-pointer"
              >
                <span>Get started</span>
                <ArrowRight size={16} />
              </button>
            </>
          )}

          {/* Mobile Menu Hamburger Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-[#4B5563] hover:text-[#FF6B00] rounded-full bg-[#F8F9FA] border border-[#E5E7EB] hover:bg-[#FFF7ED] transition-colors cursor-pointer"
            title="Toggle Menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute left-4 right-4 top-full mt-2 z-50 max-w-7xl mx-auto rounded-3xl bg-white/95 backdrop-blur-xl border border-[#E5E7EB] px-4 py-4 space-y-3 shadow-snow-xl">
          <div className="flex flex-col space-y-1">
            {navLinks.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleLinkClick(link.id)}
                className="text-left py-2.5 px-4 text-sm font-bold text-[#111827] hover:text-[#FF6B00] hover:bg-[#FFF7ED] rounded-2xl transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
          </div>

          <div className="pt-3 border-t border-[#F3F4F6] space-y-2.5">
            {user ? (
              <>
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-[#F8F9FA] border border-[#E5E7EB] text-xs font-bold text-[#111827]">
                  <img
                    src={
                      user.profilePicture?.url ||
                      (typeof user.profilePicture === 'string' ? user.profilePicture : '') ||
                      user.avatar ||
                      user.avatarUrl ||
                      '/default-avatar.png'
                    }
                    alt={user.name || 'User'}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/default-avatar.png';
                    }}
                    className="w-6 h-6 rounded-full object-cover flex-shrink-0 bg-black"
                  />
                  <span className="truncate">{user.name || user.email}</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenDashboard();
                  }}
                  className="py-2.5 px-3 rounded-full bg-[#111827] text-white text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LayoutDashboard size={15} className="text-[#FF6B00]" />
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onLogout();
                  }}
                  className="py-2.5 px-3 rounded-full bg-red-50 text-red-600 border border-red-200 text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut size={15} />
                  <span>Sign out</span>
                </button>
              </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('signin');
                  }}
                  className="py-2.5 text-center text-sm font-bold text-[#111827] bg-[#F8F9FA] border border-[#E5E7EB] rounded-full cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="py-2.5 text-center text-sm font-bold text-white bg-gradient-to-r from-[#FF6B00] to-[#F97316] rounded-full shadow-orange-glow cursor-pointer"
                >
                  Get started
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
