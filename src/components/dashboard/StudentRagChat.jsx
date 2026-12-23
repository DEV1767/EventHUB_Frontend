import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Send,
  X,
  Bot,
  User,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  RefreshCw,
  MapPin,
  Clock,
  ShieldCheck,
  Calendar,
  AlertCircle,
  QrCode,
  FileText,
  HelpCircle,
  ChevronDown,
  Radio
} from 'lucide-react';
import { queryStudentRagApi, queryStudentRagStreamApi } from '../../api/ai';
import {
  AiThinkingBubble,
  AI_STATUS_MESSAGES,
  classifyAiFailureMessage,
} from '../global/EventHubLoader';

const RAG_THREAD_STORAGE_KEY = 'eh_rag_thread_id';
const RAG_MESSAGES_STORAGE_KEY = 'eh_rag_messages_v1';

const createRagThreadId = () =>
  `rag_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

const getOrCreateSessionThreadId = () => {
  try {
    const existing = window.sessionStorage.getItem(RAG_THREAD_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{6,64}$/.test(existing)) return existing;
    const next = createRagThreadId();
    window.sessionStorage.setItem(RAG_THREAD_STORAGE_KEY, next);
    return next;
  } catch {
    return createRagThreadId();
  }
};

const buildLocalFollowUpSuggestions = (queryText = '', targetEvent = null) => {
  const q = String(queryText || '').toLowerCase();
  if (!targetEvent) {
    return [
      'Which events are upcoming or ongoing?',
      'How do I register for an event?',
      'How do gate passes work?',
    ].filter((s) => !q.includes(s.slice(0, 12).toLowerCase())).slice(0, 3);
  }
  const pool = [
    { match: /schedule|timing|date|time/, text: 'What is the schedule and timing?' },
    { match: /venue|location|gate|hall/, text: 'Where is the venue and entry gate?' },
    { match: /rule|eligib|team/, text: 'What are the rules and eligibility?' },
    { match: /fee|prize|free/, text: 'What is the registration fee and prize pool?' },
  ];
  return pool.filter((item) => !item.match.test(q)).slice(0, 3).map((item) => item.text);
};

const CAMPUS_KNOWLEDGE_BASE = {};

const renderInlineSegments = (text, isUser) =>
  String(text || '')
    .split(/(\*\*.*?\*\*|\`.*?\`)/)
    .map((segment, sIdx) => {
      if (segment.startsWith('**') && segment.endsWith('**')) {
        return (
          <strong key={sIdx} className={`font-semibold ${isUser ? 'text-white' : 'text-slate-900'}`}>
            {segment.slice(2, -2)}
          </strong>
        );
      }
      if (segment.startsWith('`') && segment.endsWith('`')) {
        return (
          <code
            key={sIdx}
            className={`px-1 py-0.5 rounded font-mono text-[11px] ${
              isUser ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-900'
            }`}
          >
            {segment.slice(1, -1)}
          </code>
        );
      }
      return segment;
    });

export const renderStructuredMessage = (text, isUser = false) => {
  const lines = String(text || '').split('\n');
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (trimmed === '---' || trimmed === '***') {
      blocks.push(<hr key={`hr-${i}`} className="border-slate-200 my-1.5" />);
      i += 1;
      continue;
    }

    if (/^#{1,6}\s+/.test(trimmed)) {
      const heading = trimmed.replace(/^#{1,6}\s+/, '').replace(/\*\*/g, '');
      blocks.push(
        <div key={`h-${i}`} className="pt-0.5 pb-1 border-b border-orange-200/70">
          <h4 className={`text-[12.5px] font-bold tracking-tight ${isUser ? 'text-white' : 'text-slate-900'}`}>
            {heading}
          </h4>
        </div>
      );
      i += 1;
      continue;
    }

    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        tableLines.push(lines[i].trim());
        i += 1;
      }
      const rows = tableLines
        .filter((row) => !/^\|[\s:-]+\|$/.test(row.replace(/\|[\s:-]+/g, '|---')))
        .map((row) =>
          row
            .slice(1, -1)
            .split('|')
            .map((c) => c.trim().replace(/\*\*/g, ''))
            .filter(Boolean)
        )
        .filter((row) => row.length > 0);
      if (rows.length > 0) {
        const hasHeader = tableLines.length >= 2 && /^\|[\s:-]+\|$/.test(tableLines[1].replace(/\|[\s:-]+/g, '|---'));
        const [header, ...body] = hasHeader ? rows : [null, ...rows];
        const plainItems = body.map((row) => {
          if (header && header.length === row.length) {
            return row.map((cell, cIdx) => `${header[cIdx]}: ${cell}`).join(' • ');
          }
          return row.join(' — ');
        });
        blocks.push(
          <ul key={`tbl-${i}`} className="space-y-1 pl-0.5">
            {plainItems.map((lineText, idx) => (
              <li key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${isUser ? 'bg-white' : 'bg-[#FF6B00]'}`} />
                <span className="flex-1 min-w-0">{renderInlineSegments(lineText, isUser)}</span>
              </li>
            ))}
          </ul>
        );
        continue;
      }
    }

    if (/^(?:•|-|\*)\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^(?:•|-|\*)\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^(?:•|-|\*)\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="space-y-1 pl-0.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-relaxed">
              <span className={`mt-1.5 w-1.5 h-1.5 rounded-full flex-shrink-0 ${isUser ? 'bg-white' : 'bg-[#FF6B00]'}`} />
              <span className="flex-1 min-w-0">{renderInlineSegments(item, isUser)}</span>
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="space-y-1 pl-0.5">
          {items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2 leading-relaxed">
              <span className={`text-[10px] font-bold mt-0.5 flex-shrink-0 ${isUser ? 'text-white' : 'text-[#FF6B00]'}`}>
                {idx + 1}.
              </span>
              <span className="flex-1 min-w-0">{renderInlineSegments(item, isUser)}</span>
            </li>
          ))}
        </ol>
      );
      continue;
    }

    if (trimmed.startsWith('**') && trimmed.endsWith('**') && trimmed.indexOf('**', 2) === trimmed.length - 2) {
      blocks.push(
        <p key={`b-${i}`} className={`font-bold ${isUser ? 'text-white' : 'text-slate-900'}`}>
          {trimmed.slice(2, -2)}
        </p>
      );
      i += 1;
      continue;
    }

    blocks.push(
      <p key={`p-${i}`} className="leading-relaxed">
        {renderInlineSegments(trimmed, isUser)}
      </p>
    );
    i += 1;
  }

  return blocks;
};

export default function StudentRagChat({
  isOpen,
  onToggle,
  activeEvent,
  onClearActiveEvent,
  onOpenPassModal,
  student,
  events = [],
  isDark = false,
}) {
  const [internalScopeEvent, setInternalScopeEvent] = useState(null);
  const currentScopeEvent = activeEvent || internalScopeEvent;

  const buildWelcomeMessage = () => ({
    id: 'init-1',
    sender: 'bot',
    text: `Hi ${student?.name?.split(' ')[0] || 'there'}! I'm your **EventHub Assistant**.\n\nHow can I help you with campus events, schedules, or passes today?`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  });

  const [threadId, setThreadId] = useState(() => getOrCreateSessionThreadId());
  const [messages, setMessages] = useState(() => {
    try {
      const saved = window.sessionStorage.getItem(RAG_MESSAGES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [buildWelcomeMessage()];
  });
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [aiStatusText, setAiStatusText] = useState('');
  const [ragError, setRagError] = useState(null); // { message: string, failedQuery: string }
  const [isMinimized, setIsMinimized] = useState(false);
  const [liveNotices, setLiveNotices] = useState([]);
  const [trafficAlert, setTrafficAlert] = useState(null); // { level: 'high' | 'limit', message: string }
  const [rpmCooldownSec, setRpmCooldownSec] = useState(0);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (rpmCooldownSec <= 0) return;
    const timer = setInterval(() => {
      setRpmCooldownSec((prev) => {
        if (prev <= 1) {
          setTrafficAlert((cur) => (cur?.level === 'limit' ? null : cur));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [rpmCooldownSec]);

  // Sync internalScopeEvent when activeEvent prop changes
  useEffect(() => {
    if (activeEvent) {
      setInternalScopeEvent(activeEvent);
    }
  }, [activeEvent]);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    try {
      if (Array.isArray(messages) && messages.length > 0) {
        window.sessionStorage.setItem(RAG_MESSAGES_STORAGE_KEY, JSON.stringify(messages.slice(-20)));
      }
    } catch {
      // ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isTyping]);

  // Reset live notices state when scope changes (knowledge base is queried server-side by RAG)
  useEffect(() => {
    setLiveNotices([]);
  }, [currentScopeEvent]);

  // When activeEvent changes (e.g. user clicked "Know Event" on an event card),
  // automatically send a knowledge retrieval query for that event!
  useEffect(() => {
    if (activeEvent && isOpen) {
      const eventName = activeEvent.title || activeEvent.name || 'this event';
      handleAskRag(
        `Tell me everything about ${eventName}: schedule, venue, prerequisites, and attendance guidelines.`,
        activeEvent
      );
    }
  }, [activeEvent]);

  // Local deterministic event knowledge builder
  const buildLocalEventKnowledge = (event, queryText) => {
    const q = (queryText || '').toLowerCase();
    const title = event.title || event.name || 'Campus Event';
    const venue = event.venue || 'Main Campus Auditorium';
    const gate = event.gate || 'Gate 1 (Main Entrance)';
    const dept = event.department || 'Campus Wide';
    const collegeLabel = event.collegename || 'the host college';
    const cat = event.category || 'General';
    const desc = event.description || `Official campus event at ${collegeLabel}.`;

    const startStr = event.startDate ? new Date(event.startDate).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'To be announced';
    const endStr = event.endDate ? new Date(event.endDate).toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'To be announced';
    const regEndStr = event.registrationEndDate ? new Date(event.registrationEndDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : null;

    const feeStr = event.registrationFee && event.registrationFee > 0 ? `₹${event.registrationFee}` : 'Free Entry';
    const teamStr = event.participationType === 'Team'
      ? `Team (${event.teamSize?.min || 1} - ${event.teamSize?.max || 4} members)`
      : 'Individual (Solo)';

    if (q.includes('date') || q.includes('time') || q.includes('timing') || q.includes('when') || q.includes('schedule')) {
      let ans = `**Schedule & Timing for "${title}":**\n\n` +
        `• **Dates:** ${startStr} – ${endStr}\n` +
        (regEndStr ? `• **Registration Closes:** ${regEndStr}\n` : '') +
        `• **Venue & Gate:** ${venue} (${gate})\n` +
        `• **Reporting:** Please arrive at least 15 minutes before scheduled start time.`;
      if (event.foodPassEnabled) {
        ans += `\n• **Food Pass Schedule:** Breakfast 8:00 AM | Lunch 12:00 PM | Dinner 8:00 PM`;
      }
      return ans;
    }

    if (q.includes('venue') || q.includes('location') || q.includes('where') || q.includes('gate') || q.includes('hall')) {
      return `**Venue & Gate Location for "${title}":**\n\n` +
        `📍 **Venue:** ${venue}\n` +
        `🚪 **Designated Gate:** ${gate}\n` +
        `🏢 **Department:** ${dept}\n\n` +
        `Bring your EventHub digital pass for contactless check-in at the gate checkpoint.`;
    }

    if (q.includes('rule') || q.includes('guideline') || q.includes('prerequisite') || q.includes('laptop') || q.includes('requirement')) {
      let ans = `**Rules & Guidelines for "${title}":**\n\n` +
        `• **Participation:** ${teamStr}\n` +
        `• **Student ID:** Valid physical college ID card is mandatory for check-in.\n`;
      if (event.submissionSettings?.isRequired) {
        ans += `• **Project Presentation:** PPT or Google Drive presentation link required (${event.submissionSettings.maxSizeMB || 15}MB max).\n`;
      }
      if (event.rules && Array.isArray(event.rules) && event.rules.length > 0) {
        ans += `\n**Official Rules:**\n` + event.rules.map((r, i) => `${i + 1}. ${r}`).join('\n');
      } else {
        ans += `• **Conduct:** All teams must adhere to campus academic integrity policies. Bring laptops and chargers.`;
      }
      return ans;
    }

    if (q.includes('fee') || q.includes('cost') || q.includes('payment') || q.includes('prize') || q.includes('reward')) {
      return `**Registration Fee & Awards for "${title}":**\n\n` +
        `• **Fee:** ${feeStr}\n` +
        `• **Prizes:** ${Array.isArray(event.prizes) ? event.prizes.join(', ') : (event.prizes || 'Official certificates & awards')}\n` +
        `• **Admit Pass:** Generated instantly upon completing registration.`;
    }

    if (q.includes('food') || q.includes('lunch') || q.includes('breakfast') || q.includes('dinner')) {
      if (event.foodPassEnabled) {
        return `**Food Pass Service for "${title}":**\n\n` +
          `Food passes are active for confirmed registered participants:\n` +
          `• 🍳 **Breakfast:** 8:00 AM – 9:30 AM\n` +
          `• 🍛 **Lunch:** 12:00 PM – 2:00 PM\n` +
          `• 🍲 **Dinner:** 8:00 PM – 9:30 PM\n\n` +
          `Present your 3D Lanyard Pass QR at the dining counter to redeem meals.`;
      } else {
        return `Food passes are not enabled for "${title}". Standard campus canteen and dining facilities are available.`;
      }
    }

    if (q.includes('ppt') || q.includes('drive') || q.includes('presentation') || q.includes('template')) {
      let ans = `**Presentation & PPT Requirements for "${title}":**\n\n`;
      if (event.submissionSettings?.isRequired) {
        ans += `• **Submission:** Required during registration (PPT/PDF up to ${event.submissionSettings.maxSizeMB || 15}MB or Google Drive view link).\n`;
      } else {
        ans += `• **Submission:** Presentation upload is optional.\n`;
      }
      if (event.demoPptUrl) {
        ans += `• **Demo Template:** [Download Demo Presentation](${event.demoPptUrl})\n`;
      }
      return ans;
    }

    // Default comprehensive overview
    return `**Event Overview: ${title}**\n\n` +
      `*${dept} • ${cat}*\n\n` +
      `${desc}\n\n` +
      `• **Schedule:** ${startStr} – ${endStr}\n` +
      `• **Venue:** ${venue} (${gate})\n` +
      `• **Participation:** ${teamStr}\n` +
      `• **Fee:** ${feeStr}\n` +
      (event.foodPassEnabled ? `• **Food Pass:** Enabled (Breakfast 8:00 AM, Lunch 12:00 PM, Dinner 8:00 PM)\n` : '') +
      (event.submissionSettings?.isRequired ? `• **Presentation:** PPT or Drive link required\n` : '') +
      `\nYou can register directly on the event card or ask me any question about schedules, venue, or guidelines!`;
  };

  // Execute RAG Query (Attempts backend API, falls back gracefully to smart local event knowledge engine)
  const handleAskRag = async (queryText, eventScope = currentScopeEvent) => {
    if (!queryText.trim()) return;
    if (rpmCooldownSec > 0) {
      setTrafficAlert({
        level: 'limit',
        message: `High chatbot traffic (30 req/min limit reached). Please wait ${rpmCooldownSec}s.`,
      });
      return;
    }

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: queryText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setRagError(null);
    setAiStatusText('');
    setIsTyping(true);

    try {
      let botResponse = null;
      let targetEvent = eventScope || currentScopeEvent;

      // Dynamically resolve event if query mentions any campus event
      if (!targetEvent && Array.isArray(events) && events.length > 0) {
        const qLower = queryText.toLowerCase();
        targetEvent = events.find((ev) => {
          const t = (ev.title || ev.name || '').toLowerCase();
          if (!t) return false;
          if (qLower.includes(t) || t.includes(qLower)) return true;
          // Check significant words in event title (e.g. 'avlokan', 'hackathon')
          const words = t.split(/[\s-_]+/).filter((w) => w.length > 3 && !['event', 'annual', '2025', '2026', 'fest'].includes(w));
          if (words.length > 0 && words.some((w) => qLower.includes(w))) return true;
          if (ev.category && qLower.includes(ev.category.toLowerCase())) return true;
          return false;
        });

        if (targetEvent) {
          setInternalScopeEvent(targetEvent);
        } else if (events.length === 1) {
          targetEvent = events[0];
          setInternalScopeEvent(targetEvent);
        }
      }

      // 0. Instant local small-talk streaming (0ms network wait, 0 LLM tokens, saves rate-limit quota)
      const qNorm = queryText.toLowerCase().replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim();
      const scopeLabel = targetEvent?.title ? ` for ${targetEvent.title}` : '';
      let instantSmallTalk = '';
      if (/^(h+i+|h+e+y+|h+e+l+o+|h+l+o+|hola|namaste|sup|yo|good\s*(morning|afternoon|evening|night)|gm|ge|gn)(\s+(there|assistant|bot|ai|bro|sir|mam|maam|team))?$/.test(qNorm)) {
        instantSmallTalk = `Hi! I'm your EventHub Assistant${scopeLabel}. Ask me anything about the schedule, venue, gate entry, rules, registration fee, prizes, or deadlines!`;
      } else if (/^(?:(?:ok|okay|okk+|yes|yeah|yep|sure|alright|got\s+it|cool|nice|great|awesome)\s+)?(?:thanks?|thank\s+(?:you|u)|thx|tysm|ty)|^(?:ok|okay|okk+|got\s+it|cool|nice|great|awesome|alright)$/.test(qNorm)) {
        instantSmallTalk = `You're welcome! Let me know if you need any more details${scopeLabel}.`;
      } else if (/^(?:(?:ok|okay|okk+|alright|sure|cool|nice|great|thanks?|thank\s+(?:you|u)|thx)\s+)*(?:bye+|good\s*bye|see\s+(?:you|u)(?:\s+soon|\s+later)?|cya|take\s+care)$/.test(qNorm)) {
        instantSmallTalk = `Goodbye! Feel free to open this chat anytime if you have more questions${scopeLabel}.`;
      }

      if (instantSmallTalk) {
        const msgId = `bot-${Date.now()}`;
        const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const words = instantSmallTalk.match(/\S+\s*/g) || [instantSmallTalk];
        let acc = '';
        setAiStatusText('');
        setMessages((prev) => [
          ...prev,
          {
            id: msgId,
            sender: 'bot',
            text: '',
            source: 'EventHub Assistant',
            relatedEvent: targetEvent || null,
            followUpSuggestions: [],
            timestamp: nowTime,
          },
        ]);
        for (let i = 0; i < words.length; i += 3) {
          acc += words.slice(i, i + 3).join('');
          const snapshot = acc;
          setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, text: snapshot } : m)));
          if (i + 3 < words.length) {
            await new Promise((r) => setTimeout(r, 22));
          }
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === msgId
              ? { ...m, followUpSuggestions: buildLocalFollowUpSuggestions(queryText, targetEvent) }
              : m
          )
        );
        setIsTyping(false);
        return;
      }

      // 1. Always query live backend RAG (scoped to matched event or 'all' active campus events)
      const resolvedEventId = targetEvent?.id || targetEvent?._id;
      const ragTargetId =
        resolvedEventId && typeof resolvedEventId === 'string' && resolvedEventId.length === 24
          ? resolvedEventId
          : 'all';

      let rateLimitErr = null;
      let lastApiError = null;
      let streamedMsgId = null;
      let streamedAny = false;
      const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      try {
        const doneEvt = await queryStudentRagStreamApi(ragTargetId, queryText, threadId, {
          onStatus: (nextStatus) => {
            if (!streamedAny) {
              setAiStatusText(nextStatus);
            }
          },
          onDelta: (_chunk, fullText) => {
            streamedAny = true;
            setAiStatusText('');
            if (!streamedMsgId) {
              streamedMsgId = `bot-${Date.now()}`;
              const createdId = streamedMsgId;
              setMessages((prev) => [
                ...prev,
                {
                  id: createdId,
                  sender: 'bot',
                  text: fullText,
                  source: '',
                  relatedEvent: targetEvent || (events.length === 1 ? events[0] : null),
                  followUpSuggestions: [],
                  timestamp: nowTime,
                },
              ]);
            } else {
              const targetId = streamedMsgId;
              setMessages((prev) =>
                prev.map((m) => (m.id === targetId ? { ...m, text: fullText } : m))
              );
            }
          },
        });

        if (doneEvt?.trafficNotice) {
          setTrafficAlert({
            level: 'high',
            message: doneEvt.trafficNotice.message || `High AI traffic (${doneEvt.trafficNotice.rpmUsed}/${doneEvt.trafficNotice.rpmLimit} req/min).`,
          });
        } else {
          setTrafficAlert(null);
        }

        const finalText = doneEvt?.answer || '';
        const finalFollowUps = Array.isArray(doneEvt?.followUpSuggestions)
          ? doneEvt.followUpSuggestions
          : buildLocalFollowUpSuggestions(queryText, targetEvent);

        if (streamedMsgId) {
          const targetId = streamedMsgId;
          setMessages((prev) =>
            prev.map((m) =>
              m.id === targetId
                ? {
                    ...m,
                    text: finalText || m.text,
                    source: doneEvt?.source || 'EventHub Live RAG',
                    followUpSuggestions: finalFollowUps,
                  }
                : m
            )
          );
          setIsTyping(false);
          setAiStatusText('');
          return;
        }

        if (finalText) {
          botResponse = {
            text: finalText,
            source: doneEvt?.source || 'EventHub Live RAG',
            relatedEvent: targetEvent || (events.length === 1 ? events[0] : null),
            followUpSuggestions: finalFollowUps,
          };
        }
      } catch (streamErr) {
        if (streamErr?.statusCode === 429) {
          rateLimitErr = streamErr;
        } else if (streamedMsgId) {
          // Partial stream already displayed cleanly; stop without duplicating a fallback message
          setIsTyping(false);
          setAiStatusText('');
          return;
        } else {
          // Fallback to non-streaming JSON endpoint if SSE is unavailable
          try {
            const res = await queryStudentRagApi(ragTargetId, queryText, threadId);
            if (res?.data?.trafficNotice) {
              setTrafficAlert({
                level: 'high',
                message: res.data.trafficNotice.message || `High AI traffic (${res.data.trafficNotice.rpmUsed}/${res.data.trafficNotice.rpmLimit} req/min).`,
              });
            } else {
              setTrafficAlert(null);
            }
            const ans = res?.data?.answer || res?.answer;
            if (ans) {
              botResponse = {
                text: ans,
                source: res?.data?.source || 'EventHub Live RAG',
                relatedEvent: targetEvent || (events.length === 1 ? events[0] : null),
                followUpSuggestions: Array.isArray(res?.data?.followUpSuggestions)
                  ? res.data.followUpSuggestions
                  : buildLocalFollowUpSuggestions(queryText, targetEvent),
              };
            }
          } catch (apiErr) {
            lastApiError = apiErr;
            if (apiErr?.statusCode === 429) {
              rateLimitErr = apiErr;
            } else {
              setAiStatusText(AI_STATUS_MESSAGES.fallback);
            }
          }
        }
      }

      if (rateLimitErr) {
        const waitSec = Number(rateLimitErr?.data?.retryAfterSec) || 30;
        const friendlyMsg = classifyAiFailureMessage(rateLimitErr);
        setRpmCooldownSec(waitSec);
        setTrafficAlert({ level: 'limit', message: friendlyMsg });
        setIsTyping(false);
        setAiStatusText('');
        setRagError({
          message: friendlyMsg,
          failedQuery: queryText,
        });
        return;
      }

      // 2. Intelligent Local Event Knowledge Engine (only when backend did not return an answer)
      if (!botResponse) {
        const qLower = queryText.toLowerCase();

        if (targetEvent) {
          const answerText = buildLocalEventKnowledge(targetEvent, queryText);
          botResponse = {
            text: answerText,
            source: 'Official Campus Event Guide',
            relatedEvent: targetEvent,
          };
        } else if (qLower.includes('upcoming') || qLower.includes('events') || qLower.includes('list')) {
          if (Array.isArray(events) && events.length > 0) {
            const listText = events.map((ev) => {
              const dt = ev.startDate ? new Date(ev.startDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }) : 'Upcoming';
              const collegeTag = ev.collegename ? ` • ${ev.collegename}` : '';
              return `• **${ev.title}** (${ev.department || 'Campus'}${collegeTag}) – ${dt} at ${ev.venue || 'Main Hall'}`;
            }).join('\n');
            botResponse = {
              text: `**Upcoming Events Across Colleges:**\n\n${listText}\n\n*Click "Know Event" on any event card or ask me: "Tell me about ${events[0]?.title || 'an event'}"!*`,
              source: 'Campus Event Directory',
            };
          } else {
            botResponse = {
              text: `**Campus Events:**\n\nCheck out the event cards on your Home and Overview tabs to discover hackathons, technical symposia, and cultural fests!`,
              source: 'Campus Event Directory',
            };
          }
        } else if (qLower.includes('how to register') || qLower.includes('registration')) {
          botResponse = {
            text: `**How to Register on EventHub:**\n\n` +
              `1. **Find Event:** Browse upcoming events on your Home or Overview tabs.\n` +
              `2. **Register Team/Solo:** Click **"Register"** on any active event card.\n` +
              `3. **Fill Details:** Add team members (Name, Email, USN) and attach your college student ID card.\n` +
              `4. **Admit Pass:** Once confirmed, your **QR Hall Pass** is emailed to your inbox and your Registration ID appears under **Overview**!`,
            source: 'EventHub Guide',
          };
        } else if (qLower.includes('pass') || qLower.includes('ticket') || qLower.includes('qr') || qLower.includes('gate')) {
          botResponse = {
            text: `**Campus Gate Check-in & Passes:**\n\n` +
              `• **Scannable Pass:** Once your registration is confirmed, your **QR Hall Pass** is sent directly to your registered email (and your Registration ID is shown under **Overview**).\n` +
              `• **Gate Entry:** Display the QR code at the entrance checkpoint. Coordinators will scan it for contactless check-in.\n` +
              `• **Physical ID:** Please carry your physical college ID card as required by campus security.`,
            source: 'Campus Pass Registry',
          };
        } else {
          // Helpful campus assistant greeting with active event suggestions
          const eventSuggestions = Array.isArray(events) && events.length > 0
            ? events.slice(0, 4).map((e) => `• **${e.title}** (${e.department || 'Campus'})`).join('\n')
            : '• AI Innovate Hackathon 2026\n• AI AVLOKAN';

          botResponse = {
            text: `I'm your **EventHub Campus Assistant**! I can answer questions about schedules, venues, rules, food passes, or registration.\n\n` +
              `**Active Campus Events:**\n${eventSuggestions}\n\n` +
              `*Try asking: "Can you tell me about ${events[0]?.title || 'AI AVLOKAN'}?" or "What are the start date and timing schedule?"*`,
            relatedEvent: null,
          };
        }
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: botResponse.text,
          source: botResponse.source || '',
          relatedEvent: botResponse.relatedEvent,
          followUpSuggestions: Array.isArray(botResponse.followUpSuggestions)
            ? botResponse.followUpSuggestions
            : buildLocalFollowUpSuggestions(queryText, botResponse.relatedEvent),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsTyping(false);
      setAiStatusText('');
    } catch (err) {
      setIsTyping(false);
      setAiStatusText('');
      setRagError({
        message: classifyAiFailureMessage(err),
        failedQuery: queryText,
      });
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isTyping) return;
    const q = input;
    setInput('');
    handleAskRag(q);
  };

  const handleClearScope = () => {
    setInternalScopeEvent(null);
    if (onClearActiveEvent) onClearActiveEvent();
  };

  const handleResetChat = () => {
    const nextThread = createRagThreadId();
    setThreadId(nextThread);
    try {
      window.sessionStorage.setItem(RAG_THREAD_STORAGE_KEY, nextThread);
      window.sessionStorage.removeItem(RAG_MESSAGES_STORAGE_KEY);
    } catch {
      // ignore
    }
    setMessages([buildWelcomeMessage()]);
  };

  // Preset suggestion chips based on active scope
  const quickChips = currentScopeEvent
    ? [
        ...(liveNotices.length > 0 ? ['📢 Live Event Updates'] : []),
        'Schedule & Timing',
        'Venue & Gate',
        'Rules & Guidelines',
        ...(currentScopeEvent.foodPassEnabled ? ['Food Pass Timings'] : []),
        ...(currentScopeEvent.submissionSettings?.isRequired ? ['PPT Guidelines'] : []),
        'Entry Pass',
      ]
    : [
        'Upcoming Events',
        'How to register?',
        'Gate Check-in rules',
        'Food Pass details',
      ];

  return (
    <>
      {/* ========================================================
          1. FLOATING ACTION TRIGGER BUTTON (Bottom-Right)
         ======================================================== */}
      <div
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 items-center gap-2 ${
          isOpen ? 'hidden sm:flex' : 'flex'
        }`}
      >
        {/* Help tooltip pill (visible on desktop when chat closed) */}
        {!isOpen && (
          <button
            type="button"
            onClick={onToggle}
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#131622]/90 border border-[#242B3E] text-slate-200 text-xs font-medium shadow-xl hover:border-[#FF6B00]/60 transition-all cursor-pointer backdrop-blur-md animate-fade-in"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>EventHub Assistant</span>
            <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
          </button>
        )}

        {/* Main Floating Circle Button */}
        <button
          type="button"
          onClick={onToggle}
          aria-label="Toggle EventHub AI Chatbot"
          className={`relative w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center transition-all duration-300 shadow-2xl cursor-pointer group ${
            isOpen
              ? 'bg-[#1C2030] text-slate-200 border-2 border-slate-600 rotate-90 scale-95'
              : 'bg-white border-2 border-[#FF6B00] hover:scale-105 shadow-[0_8px_30px_rgb(255,107,0,0.28)]'
          }`}
        >
          {isOpen ? (
            <X className="w-5 h-5 sm:w-6 sm:h-6 stroke-[2.2]" />
          ) : (
            <>
              {/* Ambient Glow Ping */}
              <span className="absolute -top-0.5 -right-0.5 sm:-top-1 sm:-right-1 flex h-3 w-3 sm:h-3.5 sm:w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 sm:h-3.5 sm:w-3.5 bg-emerald-500 border-2 border-white"></span>
              </span>
              <img
                src="/eventhub-logo.png"
                alt="EventHub AI"
                className="w-7 h-7 sm:w-8 sm:h-8 object-contain group-hover:scale-110 transition-transform"
              />
            </>
          )}
        </button>
      </div>

      {/* ========================================================
          2. FLOATING RAG CHATBOT WINDOW (Bottom-Right Popover)
         ======================================================== */}
      {isOpen && (
        <div
          className={`fixed inset-0 sm:inset-auto sm:bottom-24 sm:right-6 z-[80] sm:z-50 w-full sm:w-[420px] sm:max-w-[420px] ${
            isMinimized
              ? 'h-[100dvh] sm:h-[64px]'
              : 'h-[100dvh] sm:h-[600px] sm:max-h-[82vh]'
          } rounded-none sm:rounded-2xl shadow-2xl border-0 sm:border border-slate-200 bg-white sm:bg-white/95 text-slate-900 flex flex-col overflow-hidden transition-all duration-200 sm:backdrop-blur-xl animate-view-fade`}
        >
          {/* Header Bar */}
          <div className="px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] sm:p-3.5 border-b border-slate-200 bg-white flex items-center justify-between flex-shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/eventhub-logo.png"
                alt="EventHub Assistant"
                className="w-9 h-9 object-contain flex-shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-bold text-slate-900 truncate tracking-tight">
                    EventHub Assistant
                  </h3>
                </div>
                <p className="text-[10.5px] text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Online • Event & Campus Helper</span>
                </p>
              </div>
            </div>

            {/* Window Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleResetChat}
                title="New Chat Thread"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                title={isMinimized ? 'Expand' : 'Minimize'}
                className="hidden sm:inline-flex p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {isMinimized ? (
                  <Maximize2 className="w-3.5 h-3.5" />
                ) : (
                  <Minimize2 className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onToggle}
                title="Close Chat"
                aria-label="Close EventHub Assistant"
                className="p-2 sm:p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5 sm:w-4 sm:h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Active Event Context Banner (If scoped) */}
              {currentScopeEvent && (
                <div className="px-3.5 py-2 bg-orange-50 border-b border-orange-200 flex items-center justify-between gap-2 flex-shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono font-bold uppercase text-[#FF6B00] flex-shrink-0">
                      Target Event:
                    </span>
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {currentScopeEvent.title || currentScopeEvent.name}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearScope}
                    className="text-[10px] font-mono text-slate-500 hover:text-slate-800 underline cursor-pointer flex-shrink-0"
                  >
                    Clear Scope
                  </button>
                </div>
              )}

              {/* Live Traffic / 30 RPM Alert Banner */}
              {(trafficAlert || rpmCooldownSec > 0) && (
                <div
                  className={`px-3.5 py-2 border-b flex items-center justify-between gap-2 flex-shrink-0 text-[11px] font-semibold ${
                    rpmCooldownSec > 0 || trafficAlert?.level === 'limit'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                    <span className="truncate">
                      {rpmCooldownSec > 0
                        ? `Traffic limit reached (30/min) — retry in ${rpmCooldownSec}s`
                        : trafficAlert?.message}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTrafficAlert(null)}
                    className="opacity-70 hover:opacity-100 cursor-pointer flex-shrink-0"
                    aria-label="Dismiss traffic alert"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Live Event-Day Updates Ticker (PRD FR-03) */}
              {liveNotices.length > 0 && (
                <div className="px-3.5 py-2 bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200/80 flex items-center justify-between gap-2 flex-shrink-0">
                  <div className="flex items-center gap-2 min-w-0">
                    <Radio className="w-3.5 h-3.5 text-[#FF6B00] animate-pulse flex-shrink-0" />
                    <span className="text-[11px] font-bold text-amber-900 truncate">
                      {liveNotices[0].title}: {liveNotices[0].text}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAskRag(`Tell me details about the live event update: "${liveNotices[0].title}"`)}
                    className="text-[10px] font-mono font-bold text-[#FF6B00] bg-white px-2 py-0.5 rounded border border-orange-200 hover:bg-orange-50 flex-shrink-0 cursor-pointer shadow-2xs"
                  >
                    Details
                  </button>
                </div>
              )}

              {/* Message Thread */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 sm:p-4 pb-5 space-y-3.5 text-[13px] sm:text-xs leading-relaxed no-scrollbar bg-white">
                {messages.map((msg, msgIdx) => {
                  const isUser = msg.sender === 'user';
                  const isLatestBot = !isUser && msgIdx === messages.length - 1;
                  const followUps = isLatestBot && !isTyping && Array.isArray(msg.followUpSuggestions)
                    ? msg.followUpSuggestions
                    : [];
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
                    >
                      <div
                        className={`p-3.5 rounded-2xl max-w-[88%] shadow-xs ${
                          isUser
                            ? 'bg-[#FF6B00] text-white rounded-br-xs'
                            : 'bg-slate-50 text-slate-800 border border-slate-200 rounded-bl-xs'
                        }`}
                      >
                        {/* Structured Markdown Renderer */}
                        <div className="space-y-2 font-normal">
                          {renderStructuredMessage(msg.text, isUser)}
                        </div>
                      </div>

                      {followUps.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 max-w-[92%] pt-1">
                          {followUps.map((qText) => (
                            <button
                              key={qText}
                              type="button"
                              disabled={rpmCooldownSec > 0}
                              onClick={() => handleAskRag(qText)}
                              className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-orange-50/90 hover:bg-orange-100 text-[#C2410C] border border-orange-200/90 transition-colors cursor-pointer disabled:opacity-40 text-left"
                            >
                              ↳ {qText}
                            </button>
                          ))}
                        </div>
                      )}

                      <span className="text-[10px] font-mono text-slate-400 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                })}

                {/* Gemini-style minimal changing text indicator (hidden as soon as first streamed token renders) */}
                {isTyping && !messages[messages.length - 1]?.text?.length ? (
                  <AiThinkingBubble variant="minimal" statusText={aiStatusText} />
                ) : isTyping && messages[messages.length - 1]?.sender === 'user' ? (
                  <AiThinkingBubble variant="minimal" statusText={aiStatusText} />
                ) : null}

                {!isTyping && ragError && (
                  <div className="flex items-start animate-view-fade">
                    <div className="inline-flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-red-50/90 border border-red-200 text-xs text-red-800 shadow-2xs">
                      <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                      <span className="font-medium leading-snug">{ragError.message}</span>
                      <button
                        type="button"
                        onClick={() => {
                          const q = ragError.failedQuery;
                          setRagError(null);
                          if (q) handleAskRag(q);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-100 text-red-700 border border-red-200 font-semibold cursor-pointer flex-shrink-0 transition-colors"
                      >
                        Retry
                      </button>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Bottom Composer Area (Quick Pills + Unified Pill Input + Disclaimer) */}
              <div className="bg-white border-t border-slate-200/80 flex-shrink-0 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] space-y-2">
                {/* Quick Prompt Pills */}
                <div className="relative">
                  <div className="px-3.5 pr-8 flex items-center gap-1.5 overflow-x-auto no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
                    {quickChips.map((chip, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAskRag(chip)}
                        className="px-3 py-1.5 rounded-full text-[11px] font-medium bg-slate-50 hover:bg-orange-50 hover:text-[#FF6B00] hover:border-orange-200 border border-slate-200 text-slate-700 whitespace-nowrap cursor-pointer transition-colors flex-shrink-0"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Unified Pill Composer */}
                <form
                  onSubmit={onSubmit}
                  className="px-3"
                >
                  <div className="flex items-center gap-1.5 pl-4 pr-1.5 py-1.5 rounded-full border border-slate-200 bg-slate-50 focus-within:border-[#FF6B00] transition-colors">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        currentScopeEvent
                          ? `Ask about ${currentScopeEvent.title || 'this event'}...`
                          : "Ask about events, gates, passes..."
                      }
                      className="flex-1 min-w-0 py-1 text-[15px] sm:text-xs bg-transparent border-0 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-0"
                    />
                    <button
                      type="submit"
                      disabled={!input.trim() || isTyping || rpmCooldownSec > 0}
                      aria-label="Send message"
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-all flex-shrink-0 ${
                        !input.trim() || isTyping || rpmCooldownSec > 0
                          ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                          : 'bg-[#FF6B00] hover:bg-[#EA5E00] text-white cursor-pointer shadow-sm'
                      }`}
                      title={rpmCooldownSec > 0 ? `Wait ${rpmCooldownSec}s (30 req/min limit)` : 'Send'}
                    >
                      {rpmCooldownSec > 0 ? (
                        <span className="text-[10px] font-mono font-bold">{rpmCooldownSec}s</span>
                      ) : (
                        <Send className="w-4 h-4 -translate-x-[1px] translate-y-[0.5px]" />
                      )}
                    </button>
                  </div>
                </form>

                <p className="px-4 text-center text-[10px] text-slate-400 leading-tight">
                  AI can make mistakes. Please verify important event details with the organiser.
                </p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
