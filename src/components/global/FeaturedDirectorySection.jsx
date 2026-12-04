import React from 'react';

export default function FeaturedDirectorySection({
  onLaunchPortal,
  onNavigateSection
}) {
  return (
    <section
      id="directory-section"
      className="py-12 sm:py-16 bg-gradient-to-b from-white via-[#FFF8F0] to-[#FFF3E6] border-t border-orange-200/50 w-full max-w-[100vw] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-4">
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
                  Fest Operating System
                </span>
              </div>
            </div>

            <p className="text-sm text-[#6B7280] leading-relaxed max-w-sm">
              100% stress-free college event discovery, registration, and AI-powered operations.
            </p>
          </div>

          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#111827]">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-[#6B7280]">
              <li>
                <button type="button" onClick={() => onNavigateSection('events-section')} className="hover:text-[#FF6B00] transition-colors cursor-pointer">
                  Upcoming Events
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigateSection('workflow-section')} className="hover:text-[#FF6B00] transition-colors cursor-pointer">
                  AI RAG Chatbot
                </button>
              </li>
              <li>
                <button type="button" onClick={onLaunchPortal} className="hover:text-[#FF6B00] transition-colors cursor-pointer">
                  Gate QR Scanner
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-sm font-extrabold uppercase tracking-wider text-[#111827]">
              Portals
            </h4>
            <ul className="space-y-2.5 text-sm text-[#6B7280]">
              <li>
                <button type="button" onClick={onLaunchPortal} className="hover:text-[#FF6B00] transition-colors cursor-pointer">
                  Student Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={onLaunchPortal} className="hover:text-[#FF6B00] transition-colors cursor-pointer">
                  Faculty Portal
                </button>
              </li>
              <li>
                <button type="button" onClick={onLaunchPortal} className="hover:text-[#FF6B00] transition-colors cursor-pointer">
                  Coordinator Desk
                </button>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
