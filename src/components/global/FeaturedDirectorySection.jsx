import React from 'react';

export default function FeaturedDirectorySection({
  isLoggedIn = false,
  onLaunchPortal,
  onNavigateHost,
  onNavigateSection,
  onOpenInfoPage,
}) {
  return (
    <section
      id="directory-section"
      className="py-10 sm:py-16 bg-gradient-to-b from-white via-[#FFF8F0] to-[#FFF3E6] border-t border-orange-200/50 w-full max-w-[100vw] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-12 gap-6 sm:gap-8">
          <div className="col-span-2 lg:col-span-5 space-y-3 sm:space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/eventhub-logo.png"
                alt="EventHub"
                className="w-11 h-11 object-contain flex-shrink-0"
              />
              <div className="flex flex-col">
                <span className="font-extrabold text-xl tracking-tight text-[#111827]">
                  Event<span className="text-[#FF6B00]">Hub</span>
                </span>
                <span className="text-xs text-[#6B7280] font-medium leading-none">
                  Event Operating System
                </span>
              </div>
            </div>
          </div>

          <div className="col-span-1 lg:col-span-4 space-y-2.5 sm:space-y-3">
            <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#111827]">
              Explore
            </h4>
            <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-[#6B7280]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage?.('about')}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage?.('contact')}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateSection?.('events-section')}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  Upcoming Events
                </button>
              </li>
              {onNavigateHost && (
                <li>
                  <button
                    type="button"
                    onClick={onNavigateHost}
                    className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                  >
                    Host an Event
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  onClick={onLaunchPortal}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  {isLoggedIn ? 'Open Dashboard' : 'Sign In / Portal'}
                </button>
              </li>
            </ul>
          </div>

          <div className="col-span-1 lg:col-span-3 space-y-2.5 sm:space-y-3">
            <h4 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#111827]">
              Legal &amp; Policies
            </h4>
            <ul className="space-y-2 sm:space-y-2.5 text-[13px] sm:text-sm text-[#6B7280]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage?.('terms')}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  Terms &amp; Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage?.('privacy')}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenInfoPage?.('refund')}
                  className="text-left hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  Payment &amp; Refund Policy
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
