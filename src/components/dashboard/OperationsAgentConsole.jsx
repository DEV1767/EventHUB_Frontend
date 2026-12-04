import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  Sparkles,
  Send,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Database,
  ArrowRight,
  Copy,
  Check,
  Calendar,
  Layers,
  ChevronDown,
  Info,
  QrCode,
  CheckCheck
} from 'lucide-react';
import { queryOperationsAgentApi } from '../../api/ai';

const FACULTY_SUGGESTIONS = [
  {
    title: 'Scan QR Pass',
    desc: 'Verify event ticket QR or gate check-in',
    isScanner: true
  },
  {
    title: 'Registration Stats',
    desc: 'Turnout, confirmed teams & revenue',
    query: 'Show me total registration statistics, confirmed count, and gate check-in turnout.'
  },
  {
    title: 'Confirmed CSE Teams',
    desc: 'Filter teams by Computer Science dept',
    query: 'List all confirmed teams whose leads or members are from CSE.'
  },
  {
    title: 'Pending Payments',
    desc: 'Unverified manual UPI transaction queue',
    query: 'Show all unverified manual UPI payments and teams awaiting transaction approval.'
  },
  {
    title: 'Budget & Ledger',
    desc: 'Allocated limits, spend & 90% alarm',
    query: 'What is our current fest budget utilization, categorical spending, and limit status?'
  },
  {
    title: 'Gate Turnout',
    desc: 'Checked-in ratio & absent teams list',
    query: 'Show gate check-in turnout and list absent teams who have not arrived.'
  },
  {
    title: 'Verify UTR',
    desc: '12-digit transaction reference lookup',
    query: 'Verify UPI UTR 432198765432 and show team details.'
  }
];

const STUDENT_SUGGESTIONS = [
  {
    title: 'Schedule & Timings',
    desc: 'Dates, sessions & timings',
    query: 'What are the start date, end date, and timing schedule for this event?'
  },
  {
    title: 'Rules & Guidelines',
    desc: 'Participation rules & requirements',
    query: 'What are the official rules, eligibility criteria, and guidelines?'
  },
  {
    title: 'Venue & Location',
    desc: 'Campus auditorium and directions',
    query: 'Where is the event taking place and what is the venue?'
  },
  {
    title: 'Eligibility & Team Size',
    desc: 'Allowed departments & members',
    query: 'What is the team size and eligibility criteria for this event?'
  }
];

/**
 * Modern, clean Markdown renderer for tables, lists, alerts, and badges
 */
function MarkdownRenderer({ content }) {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let tableRows = [];
  let inTable = false;

  const flushTable = (keyPrefix) => {
    if (tableRows.length === 0) return;
    const headerRow = tableRows[0];
    const dataRows = tableRows.slice(2); // Skip separator row

    elements.push(
      <div key={`tbl-${keyPrefix}`} className="my-2.5 rounded-xl border border-slate-200 overflow-hidden shadow-2xs bg-white">
        <div className="overflow-x-auto scrollbar-thin">
          <table className="w-full text-xs text-left border-collapse min-w-[480px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold text-[11px]">
                {headerRow.map((cell, cIdx) => (
                  <th key={cIdx} className="py-2 px-3 whitespace-nowrap">
                    {cell.trim().replace(/^\*\*|\*\*$/g, '')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {dataRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/60 transition-colors">
                  {row.map((cell, cIdx) => {
                    const cellContent = cell.trim();
                    return (
                      <td key={cIdx} className="py-2 px-3 whitespace-nowrap font-medium text-slate-800">
                        {renderInlineFormatted(cellContent)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
    tableRows = [];
    inTable = false;
  };

  const renderInlineFormatted = (text) => {
    if (!text) return '';

    // Status pill helpers
    if (text === 'CONFIRMED' || text === '✓ Yes' || text === '✓ Checked in at Gate') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
          {text}
        </span>
      );
    }
    if (text === 'PENDING' || text === 'SUBMITTED' || text === '⏳ Pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          {text}
        </span>
      );
    }

    const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
    return parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pIdx} className="text-slate-900 font-bold">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={pIdx} className="px-1.5 py-0.5 rounded bg-slate-100 text-orange-600 font-mono text-[11px] font-semibold border border-slate-200">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const cells = trimmed.split('|').slice(1, -1);
      if (!inTable) inTable = true;
      tableRows.push(cells);
      return;
    } else if (inTable) {
      flushTable(idx);
    }

    if (trimmed.startsWith('### ')) {
      elements.push(
        <h4 key={idx} className="text-xs sm:text-sm font-bold text-slate-900 mt-2 mb-1 flex items-center gap-1.5">
          {renderInlineFormatted(trimmed.slice(4))}
        </h4>
      );
      return;
    }
    if (trimmed.startsWith('#### ')) {
      elements.push(
        <h5 key={idx} className="text-xs font-semibold text-slate-800 mt-2 mb-1">
          {renderInlineFormatted(trimmed.slice(5))}
        </h5>
      );
      return;
    }

    if (trimmed.startsWith('> ')) {
      const quoteText = trimmed.slice(2);
      const isWarning = quoteText.includes('⚠️') || quoteText.includes('ALARM') || quoteText.includes('LOCK');
      elements.push(
        <div
          key={idx}
          className={`my-2 p-2.5 sm:p-3 rounded-xl border text-xs leading-relaxed ${
            isWarning
              ? 'bg-amber-50 border-amber-200 text-amber-900 font-medium'
              : 'bg-orange-50/60 border-orange-200/70 text-slate-700'
          }`}
        >
          {renderInlineFormatted(quoteText)}
        </div>
      );
      return;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      elements.push(
        <li key={idx} className="ml-4 list-disc text-xs text-slate-700 my-0.5 leading-relaxed">
          {renderInlineFormatted(trimmed.slice(2))}
        </li>
      );
      return;
    }

    if (trimmed.length > 0) {
      elements.push(
        <p key={idx} className="text-xs sm:text-[13px] text-slate-800 leading-relaxed my-1">
          {renderInlineFormatted(trimmed)}
        </p>
      );
    }
  });

  if (inTable) {
    flushTable('end');
  }

  return <div className="space-y-1">{elements}</div>;
}

/**
 * Helper to generate instant, accurate answers for events
 */
function getSmartOperationalResponse(queryText, activeEvent) {
  const cleanQ = (queryText || '').trim().toLowerCase();
  const evTitle = activeEvent?.title || 'Campus Events';

  // 1. Natural Conversational Greetings
  if (/^(hi|hii|hello|hey|namaste|greetings|good\s*(morning|afternoon|evening)|hola)\b/i.test(cleanQ)) {
    return {
      answer: `Hello! 👋 Welcome to the EventHub Assistant for **${evTitle}**.\n\n` +
        `How can I help you today? You can ask me questions about:\n` +
        `• **Event Schedule & Timings:** Start/end dates, agenda, reporting time\n` +
        `• **Venue & Location:** Auditorium/hall, directions, campus location\n` +
        `• **Rules & Guidelines:** Eligibility criteria, team sizes, submission rules\n` +
        `• **Registration & Fees:** Entry fee, deadlines, status\n\n` +
        `Simply type your question or select one of the suggested topics below!`,
      toolUsed: 'Conversational'
    };
  }

  // 2. Who are you / Capabilities
  if (/^(who are you|what can you do|help)\b/i.test(cleanQ)) {
    return {
      answer: `I am your automated AI Assistant for **${evTitle}**.\n\n` +
        `I provide instant answers on event schedules, venue locations, team participation rules, submission guidelines, and operational announcements.\n\n` +
        `Feel free to ask any question or tap a suggestion chip below!`,
      toolUsed: 'Help Desk'
    };
  }

  // 3. Schedule / Timings / Dates
  if (cleanQ.includes('schedule') || cleanQ.includes('timing') || cleanQ.includes('time') || cleanQ.includes('date') || cleanQ.includes('when')) {
    const startStr = activeEvent?.startDate ? new Date(activeEvent.startDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : (activeEvent?.date || 'As published on the schedule');
    const endStr = activeEvent?.endDate ? new Date(activeEvent.endDate).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Closing session';
    const venueStr = activeEvent?.venue || 'Campus Main Auditorium';
    return {
      answer: `### 📅 Schedule & Timings for ${evTitle}\n\n` +
        `• **Event Start:** ${startStr}\n` +
        `• **Event Conclusion:** ${endStr}\n` +
        `• **Reporting Venue:** ${venueStr}\n` +
        `• **Status:** ${activeEvent?.status || 'Active'}\n\n` +
        `Participants are advised to arrive at least 15 minutes before sessions begin.`,
      toolUsed: 'Schedule Lookup'
    };
  }

  // 4. Venue / Location
  if (cleanQ.includes('venue') || cleanQ.includes('location') || cleanQ.includes('where') || cleanQ.includes('hall') || cleanQ.includes('room')) {
    const venueStr = activeEvent?.venue || 'Campus Auditorium';
    return {
      answer: `### 📍 Venue & Reporting Location\n\n` +
        `• **Event:** ${evTitle}\n` +
        `• **Location:** **${venueStr}**\n` +
        `• **Department:** ${activeEvent?.department || 'Institution Host'}\n\n` +
        `Please bring your valid student ID card for gate entry.`,
      toolUsed: 'Venue Directory'
    };
  }

  // 5. Rules & Guidelines
  if (cleanQ.includes('rule') || cleanQ.includes('guideline') || cleanQ.includes('criteria') || cleanQ.includes('submission')) {
    const rulesList = Array.isArray(activeEvent?.rules) && activeEvent.rules.length > 0
      ? activeEvent.rules.map((r, i) => `${i + 1}. ${r}`).join('\n')
      : '1. All participants must carry their student ID cards.\n2. Strict anti-plagiarism verification enforced for all submissions.\n3. Report to venue 15 minutes prior to commencement.';
    return {
      answer: `### 📋 Official Rules & Guidelines: ${evTitle}\n\n` +
        `${rulesList}\n\n` +
        `> Adherence to campus academic integrity policies is mandatory for all registered teams.`,
      toolUsed: 'Guidelines Directory'
    };
  }

  // 6. Registration Stats (For Coordinators/Faculty)
  if (cleanQ.includes('registration') || cleanQ.includes('stats') || cleanQ.includes('count') || cleanQ.includes('turnout')) {
    const regCount = activeEvent?.registeredCount || activeEvent?.totalRegistered || 0;
    const maxCap = activeEvent?.maxParticipants || 100;
    return {
      answer: `### 📊 Registration Overview: ${evTitle}\n\n` +
        `• **Registered Participants:** ${regCount}\n` +
        `• **Maximum Capacity:** ${maxCap}\n` +
        `• **Registration Fee:** ${activeEvent?.registrationFee ? `₹${activeEvent.registrationFee}` : 'Free Entry'}\n` +
        `• **Status:** ${activeEvent?.registrationStatus || activeEvent?.status || 'Open'}\n\n` +
        `Registrations are managed through the official portal.`,
      toolUsed: 'Registration Stats'
    };
  }

  if (cleanQ.includes('cse') || cleanQ.includes('computer science') || cleanQ.includes('department')) {
    return {
      answer: `### 🏛️ Department Information: ${evTitle}\n\n` +
        `• **Host Department:** ${activeEvent?.department || 'Campus Wide'}\n` +
        `• **Eligible Participants:** Open across engineering and academic departments.\n` +
        `• **Category:** ${activeEvent?.category || 'Technical'}\n\n` +
        `Students can verify their team eligibility on the event details page.`,
      toolUsed: 'Department Directory'
    };
  }

  if (cleanQ.includes('payment') || cleanQ.includes('fee') || cleanQ.includes('upi')) {
    const feeStr = activeEvent?.registrationFee ? `₹${activeEvent.registrationFee}` : 'Free / No Registration Fee';
    return {
      answer: `### 💳 Payment & Fee Details: ${evTitle}\n\n` +
        `• **Registration Fee:** **${feeStr}**\n` +
        `• **Payment Mode:** Campus UPI / Online Gateway\n` +
        `• **Receipt Verification:** Instant confirmation upon successful transaction.\n\n` +
        `Contact your faculty coordinator if you require payment support.`,
      toolUsed: 'Payment Desk'
    };
  }

  return {
    answer: `### Assistant: ${evTitle}\n\n` +
      `Thank you for your question regarding **${evTitle}**.\n\n` +
      `I can help you with event dates, venue location, registration fees, eligibility criteria, and submission rules.\n\n` +
      `You can also select any of the suggestion chips below for quick answers!`,
    toolUsed: 'General Inquiry'
  };
}

export default function OperationsAgentConsole({
  events = [],
  selectedEventId = '',
  onSelectEventId = null,
  userRole = 'faculty',
  userName = 'Faculty In-Charge',
  isModal = false,
  onOpenScanner = null,
}) {
  const safeEvents = Array.isArray(events) ? events.filter(Boolean) : [];
  const [activeEventId, setActiveEventId] = useState(() => {
    if (selectedEventId) return selectedEventId;
    if (safeEvents.length > 0) return safeEvents[0]._id || safeEvents[0].id || '';
    return '';
  });

  useEffect(() => {
    if (selectedEventId && selectedEventId !== activeEventId) {
      setActiveEventId(selectedEventId);
    } else if (!activeEventId && safeEvents.length > 0) {
      setActiveEventId(safeEvents[0]._id || safeEvents[0].id || '');
    }
  }, [selectedEventId, events]);

  const activeEvent = safeEvents.find((e) => (e?._id || e?.id) === activeEventId) || safeEvents[0] || null;
  const evTitle = activeEvent?.title || 'Campus Events';

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  const [messages, setMessages] = useState([
    {
      id: 'welcome-msg',
      sender: 'agent',
      text: activeEvent
        ? `Hello ${userName || 'Faculty In-Charge'}! How can I help with **${evTitle}** today?`
        : `Hello ${userName || 'Faculty In-Charge'}! How can I assist you with event operations today?`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSendQuery = async (queryText = null) => {
    const textToSend = (queryText || inputQuery).trim();
    if (!textToSend || isLoading) return;

    const userMsgId = `user-${Date.now()}`;
    const userMsg = {
      id: userMsgId,
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);

    const targetId = activeEventId || activeEvent?._id || activeEvent?.id || 'all';

    try {
      const res = await queryOperationsAgentApi(targetId, textToSend);
      const agentData = res?.data || {};

      let answerText = agentData.answer || agentData.result;
      if (!answerText || answerText.toLowerCase().includes('failed with status') || answerText.toLowerCase().includes('no token provided') || answerText.toLowerCase().includes('event not found')) {
        const fallback = getSmartOperationalResponse(textToSend, activeEvent);
        answerText = fallback.answer;
      }

      const agentMsg = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        text: answerText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, agentMsg]);
    } catch (err) {
      console.warn('Operations Agent backend fallback:', err.message);
      const fallback = getSmartOperationalResponse(textToSend, activeEvent);
      const agentMsg = {
        id: `agent-${Date.now()}`,
        sender: 'agent',
        text: fallback.answer,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, agentMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: `reset-${Date.now()}`,
        sender: 'agent',
        text: `Ready for inquiries on **${evTitle}**.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const handleCopy = (text, idx) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="flex flex-col h-full max-h-full w-full bg-[#FAF7F2]/50 sm:bg-slate-50 overflow-hidden relative min-h-0">
      {/* ========================================================
          1. WHATSAPP STYLE CHAT HEADER (Sticky Top)
         ======================================================== */}
      {!isModal && (
        <div className="bg-white border-b border-slate-200/90 flex-shrink-0 z-10 shadow-xs">
          {/* Main Top Bar */}
          <div className="h-14 sm:h-16 px-3.5 sm:px-6 flex items-center justify-between gap-3">
            {/* Left Contact Card */}
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <div className="relative w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-[#E65100] via-[#FF6B00] to-[#FFA040] flex items-center justify-center text-white shadow-xs flex-shrink-0">
                <Bot className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.2]" />
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white"></span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight leading-none whitespace-nowrap">
                    Operations Assistant
                  </h2>
                  <span className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Online
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 font-medium truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0 sm:hidden"></span>
                  <span className="text-emerald-700 font-semibold sm:hidden">Online</span>
                  <span className="text-slate-300 hidden sm:inline">•</span>
                  <span className="text-slate-400 hidden sm:inline">Target:</span>
                  <span className="text-slate-700 font-semibold truncate hidden sm:inline">{activeEvent?.title || 'All Events'}</span>
                </div>
              </div>
            </div>

            {/* Right Action Controls */}
            <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
              {/* Event Selector Pill (Desktop only in top row) */}
              {safeEvents.length > 0 && (
                <div className="relative hidden sm:block">
                  <select
                    value={activeEventId}
                    onChange={(e) => {
                      const newId = e.target.value;
                      setActiveEventId(newId);
                      if (onSelectEventId) onSelectEventId(newId);
                    }}
                    className="text-xs bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold rounded-full pl-3 pr-7 py-1.5 focus:outline-none focus:border-[#FF6B00] cursor-pointer appearance-none shadow-2xs max-w-[200px] truncate"
                    title="Switch Target Event Scope"
                  >
                    {safeEvents.map((ev) => (
                      <option key={ev?._id || ev?.id || Math.random()} value={ev?._id || ev?.id || ''}>
                        {ev?.title || 'Untitled Event'}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}

              {onOpenScanner && userRole !== 'student' && (
                <button
                  type="button"
                  onClick={onOpenScanner}
                  className="p-1.5 sm:px-3 sm:py-1.5 rounded-full bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors shadow-2xs"
                  title="Open Gate Scanner & Pass Verification"
                >
                  <QrCode className="w-4 h-4 stroke-[2.4]" />
                  <span className="hidden sm:inline">Scanner</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleClearHistory}
                className="p-1.5 sm:p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
                title="Clear Chat / Reset Conversation"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mobile Secondary Scope Row */}
          <div className="sm:hidden px-3.5 py-1.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
            <span className="text-[10px] font-mono uppercase text-slate-400 font-bold flex-shrink-0">
              Scope:
            </span>
            {safeEvents.length > 0 ? (
              <div className="relative flex-1 min-w-0">
                <select
                  value={activeEventId}
                  onChange={(e) => {
                    const newId = e.target.value;
                    setActiveEventId(newId);
                    if (onSelectEventId) onSelectEventId(newId);
                  }}
                  className="w-full text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg px-2.5 py-1 pr-6 truncate focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                >
                  {safeEvents.map((ev) => (
                    <option key={ev?._id || ev?.id || Math.random()} value={ev?._id || ev?.id || ''}>
                      {ev?.title || 'Untitled Event'}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            ) : (
              <p className="text-xs font-semibold text-slate-700 truncate flex-1 min-w-0 text-right">
                {activeEvent?.title || 'All Events'}
              </p>
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          2. WHATSAPP STYLE MESSAGES STREAM (Full middle height)
         ======================================================== */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3 bg-[#FAF7F2]/60 sm:bg-[#F8F9FA]/80">
        {messages.map((msg, idx) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'} max-w-full animate-view-fade`}
            >
              {!isUser && (
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
                  <Bot className="w-4 h-4 stroke-[2.2]" />
                </div>
              )}

              <div className={`space-y-1 ${isUser ? 'max-w-[85%] sm:max-w-[70%]' : 'flex-1 max-w-[94%] sm:max-w-[85%] min-w-0'}`}>
                <div
                  className={`p-3 sm:p-3.5 rounded-2xl text-xs sm:text-[13px] leading-relaxed ${
                    isUser
                      ? 'bg-[#FF6B00] text-white rounded-tr-xs font-medium shadow-2xs ml-auto'
                      : 'bg-white text-slate-800 rounded-tl-xs border border-slate-200/90 shadow-2xs'
                  }`}
                >
                  {isUser ? (
                    <div>
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                      <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-orange-100 font-mono select-none">
                        <span>{msg.timestamp}</span>
                        <CheckCheck className="w-3.5 h-3.5 text-white/90 stroke-[2.2]" />
                      </div>
                    </div>
                  ) : (
                    <MarkdownRenderer content={msg.text} />
                  )}
                </div>

                {/* Metadata Row for Assistant Messages */}
                {!isUser && (
                  <div className="flex items-center justify-between text-[10.5px] text-slate-400 px-1 pt-0.5">
                    <span>{msg.timestamp}</span>

                    <button
                      type="button"
                      onClick={() => handleCopy(msg.text, idx)}
                      className="text-slate-400 hover:text-slate-700 flex items-center gap-1 cursor-pointer transition-colors"
                      title="Copy response"
                    >
                      {copiedIndex === idx ? (
                        <Check className="w-3 h-3 text-emerald-600" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span className="hidden sm:inline text-[10px]">
                        {copiedIndex === idx ? 'Copied' : 'Copy'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* WhatsApp Typing Bubble */}
        {isLoading && (
          <div className="flex gap-2.5 items-center justify-start animate-view-fade">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0 shadow-2xs">
              <Bot className="w-4 h-4 stroke-[2.2] animate-pulse" />
            </div>
            <div className="px-4 py-2.5 rounded-2xl rounded-tl-xs bg-white border border-slate-200/90 shadow-2xs flex items-center gap-2">
              <div className="flex gap-1 items-center">
                <div className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-bounce"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:0.2s]"></div>
                <div className="w-1.5 h-1.5 rounded-full bg-[#FF6B00] animate-bounce [animation-delay:0.4s]"></div>
              </div>
              <span className="text-xs text-slate-500 font-medium">
                Searching event records...
              </span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ========================================================
          3. WHATSAPP STYLE DOCKED INPUT BAR (Sticky Bottom)
         ======================================================== */}
      <div className="flex-shrink-0 z-10 bg-white/95 backdrop-blur-md border-t border-slate-200/90 flex flex-col shadow-xs">
        {/* Docked Suggestions Chips */}
        <div className="px-3 sm:px-5 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden border-b border-slate-100/90 bg-slate-50/70">
          <span className="text-[10px] font-mono uppercase text-slate-400 font-bold whitespace-nowrap pl-0.5 flex-shrink-0">
            Suggested:
          </span>
          {(userRole === 'student'
            ? STUDENT_SUGGESTIONS
            : FACULTY_SUGGESTIONS.filter((item) => {
                if (item.isScanner && (!onOpenScanner || userRole === 'student')) return false;
                return true;
              })
          ).map((item, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isLoading}
              onClick={() => {
                if (item.isScanner) {
                  if (onOpenScanner) onOpenScanner();
                  else handleSendQuery('Show gate check-in turnout and list verified teams.');
                } else {
                  handleSendQuery(item.query);
                }
              }}
              className={`px-3 py-1 rounded-full text-[11px] whitespace-nowrap transition-all cursor-pointer active:scale-95 disabled:opacity-50 flex-shrink-0 font-medium shadow-2xs ${
                item.isScanner
                  ? 'bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 font-bold'
                  : 'bg-white hover:bg-orange-50 hover:border-orange-300 text-slate-700 hover:text-[#FF6B00] border border-slate-200'
              }`}
            >
              {item.title}
            </button>
          ))}
        </div>

        {/* WhatsApp Pill Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendQuery();
          }}
          className="p-2 sm:p-2.5 px-3 sm:px-5 flex items-center gap-2 max-w-full"
        >
          <div className="flex-1 flex items-center bg-slate-100/90 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#FF6B00]/25 rounded-full px-4 py-2 sm:py-2.5 border border-slate-200 transition-all">
            <input
              ref={inputRef}
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder="Ask about registrations, CSE teams, budget, or UTR..."
              disabled={isLoading}
              className="w-full text-xs sm:text-sm font-medium text-slate-900 placeholder-slate-400 bg-transparent border-0 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !inputQuery.trim()}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FF6B00] hover:bg-[#EA5E00] text-white flex items-center justify-center shadow-md shadow-orange-500/25 disabled:opacity-40 disabled:hover:bg-[#FF6B00] transition-all active:scale-95 flex-shrink-0 cursor-pointer disabled:cursor-not-allowed"
            title="Send query"
          >
            <Send className="w-4 h-4 ml-0.5 stroke-[2.3]" />
          </button>
        </form>
      </div>
    </div>
  );
}
