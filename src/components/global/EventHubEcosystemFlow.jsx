import React from 'react';
import {
  Users,
  ShieldCheck,
  Bot,
  QrCode,
  Pin,
  ArrowUp,
} from 'lucide-react';

const LEFT_NODES = [
  {
    id: 'student',
    title: 'Student Portal',
    subtitle: 'Team & OTP Sync',
    icon: Users,
    badgeBg: 'bg-[#FF6B00]',
    stroke: '#FF6B00',
    path: 'M 0 26 C 125 26, 155 100, 280 100',
    mobilePath: 'M 0 24 C 18 24, 22 104, 40 104',
  },
  {
    id: 'faculty',
    title: 'Organiser Command',
    subtitle: 'Rulebook & Budget',
    icon: ShieldCheck,
    badgeBg: 'bg-[#F97316]',
    stroke: '#F97316',
    path: 'M 0 88 C 125 88, 155 113, 280 113',
    mobilePath: 'M 0 96 C 18 96, 22 122, 40 122',
  },
  {
    id: 'chatbot',
    title: 'AI Chatbot',
    subtitle: '24/7 Rulebook AI',
    icon: Bot,
    badgeBg: 'bg-[#111827]',
    stroke: '#64748B',
    path: 'M 0 150 C 125 150, 155 126, 280 126',
    mobilePath: 'M 0 168 C 18 168, 22 142, 40 142',
  },
  {
    id: 'agent',
    title: 'Gate & Meal QR',
    subtitle: 'Instant Pass Scan',
    icon: QrCode,
    badgeBg: 'bg-[#EA580C]',
    stroke: '#EA580C',
    path: 'M 0 212 C 125 212, 155 139, 280 139',
    mobilePath: 'M 0 240 C 18 240, 22 160, 40 160',
  },
];

const INITIAL_MESSAGES = [
  {
    id: 1,
    initials: 'AK',
    avatarBg: 'bg-orange-100 text-[#FF6B00]',
    user: 'arjun.aiml',
    tag: 'STUDENT',
    tagStyle: 'bg-orange-50 text-[#FF6B00]',
    text: 'Registered Team CyberKnights for CampusHack 2026!',
  },
  {
    id: 2,
    initials: 'DR',
    avatarBg: 'bg-amber-100 text-amber-700',
    user: 'dr.sharma',
    tag: 'ORGANISER',
    tagStyle: 'bg-amber-50 text-amber-700',
    text: 'Uploaded official rulebook PDF to EventHub AI',
  },
  {
    id: 3,
    initials: 'EH',
    avatarBg: 'bg-[#FF6B00] text-white',
    user: 'EventHub AI',
    tag: 'AI BOT',
    tagStyle: 'bg-[#111827] text-white',
    text: 'Team size is 2–4 members. Entry fee ₹350.',
    highlight: true,
  },
  {
    id: 4,
    initials: 'PS',
    avatarBg: 'bg-emerald-100 text-emerald-700',
    user: 'pooja.coord',
    tag: 'GATE DESK',
    tagStyle: 'bg-emerald-50 text-emerald-700',
    text: 'Gate #1 Check-In & Lunch Pass verified cleanly',
  },
];

export default function EventHubEcosystemFlow() {
  const liveAiCard = (
    <div className="rounded-2xl bg-white border border-gray-200/90 shadow-snow-lg p-3 sm:p-4">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-2 sm:pb-2.5 border-b border-gray-100">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <img
            src="/eventhub-logo.png"
            alt="EventHub AI"
            className="w-5 h-5 sm:w-6 sm:h-6 object-contain flex-shrink-0"
          />
          <span className="text-xs sm:text-sm font-bold text-[#111827] truncate">
            Live EventHub AI
          </span>
          <span className="text-[11px] text-[#6B7280] hidden sm:inline">All portals</span>
        </div>
        <div className="flex items-center gap-1 text-[10px] font-bold text-[#FF6B00] flex-shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-ping" />
          <span>LIVE</span>
        </div>
      </div>

      {/* Pinned Notice */}
      <div className="flex items-center gap-1.5 py-1.5 sm:py-2 px-2 sm:px-2.5 my-2 rounded-xl bg-[#FFF7ED] border border-orange-100 text-[10.5px] sm:text-[11px] text-gray-700">
        <Pin className="w-3 h-3 text-[#FF6B00] shrink-0" />
        <span className="truncate">
          <strong className="font-semibold text-[#111827]">Pinned</strong> · CampusHack 2026 rulebook &amp; gate passes synced
        </span>
      </div>

      {/* Live Stream Rows */}
      <div className="space-y-1.5">
        {INITIAL_MESSAGES.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2 p-1.5 sm:p-2 rounded-xl transition-colors ${
              msg.highlight
                ? 'bg-gray-50 border border-gray-200/70'
                : 'hover:bg-gray-50/60'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full ${msg.avatarBg} text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5`}
            >
              {msg.initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[11px] font-bold text-[#111827]">
                  {msg.user}
                </span>
                <span
                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wide ${msg.tagStyle}`}
                >
                  {msg.tag}
                </span>
              </div>
              <p className="text-[10.5px] sm:text-[11px] text-gray-600 mt-0.5 leading-snug">
                {msg.text}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Static Demo Input Bar */}
      <div
        aria-hidden="true"
        className="mt-2.5 pt-2 border-t border-gray-100 select-none pointer-events-none space-y-1.5"
      >
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0 bg-[#F8F9FA] text-[11px] sm:text-xs text-[#9CA3AF] px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl border border-dashed border-gray-200 truncate">
            Ask EventHub AI anything...
          </div>
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-gray-100 border border-gray-200 text-gray-400 flex items-center justify-center shrink-0">
            <ArrowUp className="w-3.5 h-3.5" />
          </div>
        </div>
        <div className="flex items-center justify-between text-[9.5px] font-semibold text-[#9CA3AF] px-0.5">
          <span>Interactive Preview · Demo</span>
          <span className="uppercase tracking-wider">Static sample</span>
        </div>
      </div>
    </div>
  );

  return (
    <div className="w-full max-w-5xl mx-auto">
      <div className="text-center mb-4 sm:mb-5">
        <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[#111827]">
          Your campus events are{' '}
          <span className="text-[#FF6B00]">connected.</span>
        </h2>
      </div>

      <div className="rounded-3xl bg-white/75 backdrop-blur-md border border-orange-200/70 shadow-snow p-3 sm:p-5 lg:p-6">
        {/* PHONE VIEW (< lg): 2x2 Portal Chips Stacked Above Full-Width Live AI Card */}
        <div className="flex flex-col gap-3 lg:hidden">
          <div className="grid grid-cols-2 gap-2">
            {LEFT_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.id}
                  className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-white border border-gray-200/80 shadow-2xs min-w-0"
                >
                  <div
                    className={`w-7 h-7 rounded-lg ${node.badgeBg} flex items-center justify-center text-white shrink-0`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-[#111827] truncate leading-tight">
                      {node.title}
                    </p>
                    <p className="text-[9.5px] text-[#6B7280] truncate leading-tight mt-0.5">
                      {node.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-2 -my-1" aria-hidden="true">
            <span className="h-px flex-1 border-t border-dashed border-orange-300/70" />
            <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#FF6B00] bg-orange-50 border border-orange-200/70 px-2 py-0.5 rounded-full">
              Synced Live
            </span>
            <span className="h-px flex-1 border-t border-dashed border-orange-300/70" />
          </div>

          <div className="w-full min-w-0">{liveAiCard}</div>
        </div>

        {/* DESKTOP VIEW (>= lg): Full Labels + S-Curves + Live AI Card */}
        <div className="hidden lg:grid lg:grid-cols-12 items-center">
          {/* Left Column: 4 Compact Boxes */}
          <div className="lg:col-span-4 flex flex-col gap-2.5 z-10">
            {LEFT_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <div
                  key={node.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white border border-gray-200/80 shadow-2xs hover:border-[#FF6B00]/50 hover:shadow-sm transition-all"
                >
                  <div
                    className={`w-8 h-8 rounded-lg ${node.badgeBg} flex items-center justify-center text-white shrink-0`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#111827] truncate leading-tight">
                      {node.title}
                    </p>
                    <p className="text-[11px] text-[#6B7280] truncate">
                      {node.subtitle}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Center: Smooth S-Curved Dotted Lines */}
          <div className="lg:col-span-3 h-[238px] relative">
            <svg
              viewBox="0 0 280 238"
              fill="none"
              className="w-full h-full overflow-visible"
            >
              {LEFT_NODES.map((node, idx) => (
                <g key={node.id}>
                  <path
                    id={`flow-path-${node.id}`}
                    d={node.path}
                    stroke={node.stroke}
                    strokeWidth="1.75"
                    strokeDasharray="4 4"
                    strokeOpacity="0.55"
                  />
                  <circle r="3.5" fill={node.stroke}>
                    <animateMotion
                      dur={`${2.4 + idx * 0.35}s`}
                      repeatCount="indefinite"
                      path={node.path}
                    />
                  </circle>
                </g>
              ))}
            </svg>
          </div>

          {/* Right Column: Compact Unified Live EventHub AI Card */}
          <div className="lg:col-span-5 z-10">{liveAiCard}</div>
        </div>
      </div>
    </div>
  );
}
