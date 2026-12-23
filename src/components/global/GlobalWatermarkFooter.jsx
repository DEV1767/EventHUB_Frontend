import React, { useState, useRef, useEffect } from 'react';
import { Heart, ExternalLink, Users } from 'lucide-react';

const TEAM_MEMBERS = [
  {
    name: 'Shivam',
    role: 'LinkedIn Profile',
    url: 'https://www.linkedin.com/in/shivam076/',
  },
  {
    name: 'Vikram Singh',
    role: 'LinkedIn Profile',
    url: 'https://www.linkedin.com/in/vikram-singh-02b336399',
  },
  {
    name: 'Mahesh Yadav',
    role: 'LinkedIn Profile',
    url: 'https://www.linkedin.com/in/mahesh-yadav-25b5443a3?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  },
  {
    name: 'Saurav Anand',
    role: 'LinkedIn Profile',
    url: 'https://www.linkedin.com/in/saurav-anand-7a3339333?utm_source=share_via&utm_content=profile&utm_medium=member_android',
  },
];

export function MadeWithTeamAttribution({ compact = false }) {
  const [teamOpen, setTeamOpen] = useState(false);
  const teamRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (teamRef.current && !teamRef.current.contains(e.target)) {
        setTeamOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <div
      ref={teamRef}
      className={`relative inline-flex flex-wrap items-center justify-center ${
        compact ? 'gap-1 text-[11px] text-gray-500' : 'gap-1.5 text-xs text-gray-600'
      } font-semibold`}
    >
      <span>Made with</span>
      <Heart size={compact ? 11 : 13} className="text-[#FF6B00] fill-[#FF6B00]" />
      <span>by</span>

      <a
        href="https://my-portfoliyo-nine.vercel.app/"
        target="_blank"
        rel="noopener noreferrer"
        className="font-extrabold text-[#FF6B00] hover:text-[#E65100] hover:underline underline-offset-4 transition-colors"
        title="Visit Shivam's Portfolio"
      >
        Shivam
      </a>

      <span>and</span>

      <button
        type="button"
        onClick={() => setTeamOpen((prev) => !prev)}
        className="font-extrabold text-[#FF6B00] hover:text-[#E65100] hover:underline underline-offset-4 transition-colors cursor-pointer"
        title="View team profiles"
      >
        Team
      </button>

      {teamOpen && (
        <div
          className={`absolute bottom-full mb-3 left-1/2 -translate-x-1/2 ${
            compact ? '' : 'sm:left-auto sm:right-0 sm:translate-x-0'
          } w-64 rounded-2xl bg-white border border-[#E5E7EB] shadow-snow-xl p-3 space-y-2 z-50 text-left`}
        >
          <div className="flex items-center gap-1.5 px-2 pt-0.5 pb-1 border-b border-[#F3F4F6] text-[11px] font-extrabold uppercase tracking-wider text-[#6B7280]">
            <Users size={13} className="text-[#FF6B00]" />
            <span>EventHub Team</span>
          </div>

          {TEAM_MEMBERS.map((member) => (
            <a
              key={member.name}
              href={member.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setTeamOpen(false)}
              className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl hover:bg-[#FFF7ED] transition-colors group"
            >
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#111827] group-hover:text-[#FF6B00] truncate">
                  {member.name}
                </p>
                <p className="text-[11px] text-[#6B7280]">{member.role}</p>
              </div>
              <ExternalLink size={14} className="text-[#9CA3AF] group-hover:text-[#FF6B00] flex-shrink-0" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

const FOOTER_INFO_LINKS = [
  { key: 'about', label: 'About Us' },
  { key: 'contact', label: 'Contact Us' },
  { key: 'terms', label: 'Terms & Conditions' },
  { key: 'privacy', label: 'Privacy Policy' },
  { key: 'refund', label: 'Payment & Refund Policy' },
];

export default function GlobalWatermarkFooter({
  onOpenInfoPage = null,
  showQuickLinks = true,
}) {
  return (
    <footer className="w-full pt-8 sm:pt-10 pb-24 sm:pb-20 overflow-x-clip border-t border-orange-200/50 bg-gradient-to-b from-[#FFF6EC] to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
        {showQuickLinks && onOpenInfoPage && (
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-x-5 gap-y-2 pb-4 border-b border-orange-200/50 text-xs sm:text-sm font-semibold text-gray-600">
            <span className="text-xs font-extrabold uppercase tracking-wider text-gray-900 hidden sm:inline">
              EventHub
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-6 gap-y-2">
              {FOOTER_INFO_LINKS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onOpenInfoPage(item.key)}
                  className="hover:text-[#FF6B00] transition-colors cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4">
          <div className="text-sm text-gray-500 font-medium tracking-wide">
            © {new Date().getFullYear()} EventHub. All rights reserved.
          </div>

          <MadeWithTeamAttribution />
        </div>

        <div className="relative w-full pt-4 pb-2 select-none pointer-events-none overflow-hidden">
          <div
            className="text-[clamp(3.2rem,15vw,12rem)] font-black tracking-tight text-slate-300/85 select-none text-center leading-none watermark-mask"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              letterSpacing: '-0.04em'
            }}
          >
            EventHub
          </div>
        </div>
      </div>
    </footer>
  );
}
