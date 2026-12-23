import React, { useState } from 'react';
import {
  RotateCcw,
  Calendar,
  Mail,
  Copy,
  Check,
  CalendarDays,
  ArrowRight,
  ShieldCheck,
  X,
  CheckCircle2,
  Clock,
  PartyPopper,
  Code2,
  Gamepad2,
  GraduationCap,
  AlertCircle
} from 'lucide-react';
import { bookCallApi } from './api/public';

export default function HangingLanyardCard({ scrollProgress = 0, isMobile = false, onCardInteract }) {
  const [isFlipped, setIsFlipped] = useState(false);

  // Custom Event Contact Emails
  const contactEmails = [
    {
      id: 1,
      name: 'Shivam',
      email: 'shivamchy076@gmail.com',
    },
    {
      id: 2,
      name: 'Vikram',
      email: 'vikramsingh0007770@gmail.com',
    },
  ];

  const [copiedId, setCopiedId] = useState(null);

  // Call Schedule Modal States
  const [isScheduleOpen, setIsScheduleOpen] = useState(false);
  const [callDate, setCallDate] = useState('');
  const [callTime, setCallTime] = useState('11:30 AM');
  const [eventType, setEventType] = useState('Cultural Fests');
  const [callerName, setCallerName] = useState('');
  const [callerPhone, setCallerPhone] = useState('');
  const [callerEmail, setCallerEmail] = useState('');
  const [callerCollege, setCallerCollege] = useState('');
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingId, setBookingId] = useState('');

  const hostableEvents = [
    { id: 'fest', label: 'Cultural Fests', icon: PartyPopper },
    { id: 'hackathon', label: 'Hackathons', icon: Code2 },
    { id: 'gaming', label: 'Gaming & Esports', icon: Gamepad2 },
    { id: 'workshop', label: 'Tech Workshops', icon: GraduationCap },
  ];

  const timeSlots = ['10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM'];

  const setQuickDate = (days) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    setCallDate(d.toISOString().split('T')[0]);
  };

  const handleCopy = (e, email, id) => {
    e.stopPropagation();
    onCardInteract?.();
    navigator.clipboard.writeText(email);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    setBookingLoading(true);
    setBookingError('');
    try {
      const res = await bookCallApi({
        requestType: 'book_call',
        name: callerName.trim(),
        phone: callerPhone.trim(),
        email: callerEmail.trim(),
        collegeName: callerCollege.trim(),
        preferredDate: callDate,
        timeSlot: callTime,
        topic: `Host an Event: ${eventType}`,
        sourcePage: 'lanyard_card',
      });
      setBookingId(res?.data?.bookingId || '');
      setBookingConfirmed(true);
    } catch (err) {
      setBookingError(err?.message || 'Unable to book call right now. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  const closeScheduleModal = () => {
    setIsScheduleOpen(false);
    setBookingConfirmed(false);
    setBookingError('');
    setBookingId('');
  };

  return (
    <div className="w-full flex flex-col items-center justify-center pt-0 pb-1 sm:pt-1 sm:pb-2 relative select-none">
      
      {/* =========================================================
          CONTINUOUS SWAYING ASSEMBLY (Lanyard Strap + Clip + ID Card)
         ========================================================= */}
      <div className="flex flex-col items-center animate-lanyard-sway origin-top">
        
        {/* --- 1. LANYARD STRAP (Slightly larger, gently tilted toward left) --- */}
        <div className="relative flex flex-col items-center origin-bottom -rotate-[2deg] sm:-rotate-[5deg] transition-transform duration-300">
          {/* Main Woven Texture Strap with printed EVENTHUB */}
          <div className="w-[30px] sm:w-[44px] lg:w-[46px] h-[28px] sm:h-[56px] lg:h-[60px] bg-gradient-to-b from-[#C43E00] via-[#FF6B00] to-[#E65100] shadow-md relative overflow-hidden flex flex-col items-center justify-between border-x border-[#9E3300]/40 rounded-t-xs">
            {/* Woven fabric texture pattern */}
            <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(45deg,#000,#000_2px,transparent_2px,transparent_4px)]"></div>
            
            {/* Printed EVENTHUB branding running vertically */}
            <div className="relative z-10 flex flex-col items-center justify-around h-full py-0.5 sm:py-1 text-white font-black text-[7px] sm:text-[9px] tracking-[0.25em] rotate-180 opacity-95 [writing-mode:vertical-rl]">
              <span>EVENTHUB</span>
            </div>
          </div>

          {/* Small Woven Side Tag / Badge Clip labeled "EVENTHUB" */}
          <div className="absolute -right-3.5 sm:-right-5 top-2 sm:top-3.5 bg-white border border-gray-200 text-[#FF6B00] px-1 sm:px-1.5 py-0.5 rounded-xs shadow-xs flex items-center gap-1 font-black text-[6px] sm:text-[8px] tracking-wider uppercase rotate-12 z-20 pointer-events-none">
            <span>EVENTHUB</span>
          </div>

          {/* Metal Strap Clamp */}
          <div className="w-[18px] sm:w-[26px] h-[5px] sm:h-[8px] bg-gradient-to-r from-gray-400 via-gray-200 to-gray-500 rounded-xs shadow-xs border border-gray-400 -mt-0.5 z-10"></div>
        </div>

        {/* --- 2. METALLIC SWIVEL HOOK / CLIP ASSEMBLY (Hanging Straight Down into Card Slot) --- */}
        <div className="flex flex-col items-center -mt-1 z-10 pointer-events-none">
          {/* Metal Swivel Ring */}
          <div className="w-[10px] sm:w-[15px] h-[10px] sm:h-[15px] rounded-full border-2 border-gray-300 bg-transparent shadow-inner"></div>

          {/* Chrome Swivel Hook / Lobster Clasp */}
          <div className="w-[11px] sm:w-[15px] h-[12px] sm:h-[20px] bg-gradient-to-r from-gray-300 via-white to-gray-400 rounded-t-xs rounded-b-sm border border-gray-400 shadow-sm flex items-center justify-center -mt-1">
            <div className="w-[2px] sm:w-[3px] h-[7px] sm:h-[10px] bg-gray-500 rounded-full"></div>
          </div>
        </div>

        {/* --- 3. 3D FLIPPABLE ID CARD CONTAINER WITH PHYSICS SCROLL PARALLAX --- */}
        <div
          className="perspective-1000 -mt-0.5"
          style={{
            transform: isMobile
              ? `perspective(1000px) scale(${0.92 - scrollProgress * 0.12}) translateY(-${scrollProgress * 20}px) rotateX(${scrollProgress * 8}deg)`
              : undefined,
            opacity: isMobile ? Math.max(1 - scrollProgress * 1.05, 0) : 1,
            filter: isMobile ? `blur(${scrollProgress * 2}px)` : undefined,
            transition: 'transform 0.18s ease-out, opacity 0.18s ease-out, filter 0.18s ease-out',
          }}
        >
          {/* 
            Entire outer 3D card wrapper:
            - Tap anywhere on Front -> Flips to Back (rotateY(180deg))
            - Tap anywhere on Back -> Flips back to Front (rotateY(0deg))
            - Uses spring cubic-bezier(0.34, 1.56, 0.64, 1) for tactile 3D snap
          */}
          <div
            onClick={() => {
              onCardInteract?.();
              setIsFlipped((prev) => !prev);
            }}
            className={`w-[248px] xs:w-[264px] sm:w-[330px] lg:w-[350px] xl:w-[370px] h-[348px] xs:h-[368px] sm:h-[475px] lg:h-[500px] xl:h-[525px] relative preserve-3d cursor-pointer group ${
              isFlipped ? 'rotate-y-180' : ''
            }`}
            style={{
              transition: 'transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}
            title={isFlipped ? "Tap anywhere to return to front" : "Tap anywhere to flip card"}
          >
            
            {/* =========================================================
                FRONT SIDE (Theme-Matched Clean ID Card — No Photo)
               ========================================================= */}
            <div className="absolute inset-0 w-full h-full backface-hidden rounded-2xl sm:rounded-3xl bg-white shadow-2xl border border-gray-200/90 overflow-hidden flex flex-col justify-between text-gray-900 select-none">
              
              {/* TOP SECTION: Slot Cutout & Orange Header Band */}
              <div className="bg-gradient-to-r from-[#FF7A1A] to-[#FF6B00] pt-1 sm:pt-2.5 pb-1 sm:pb-2.5 px-3 sm:px-5 text-white relative">
                {/* Punch-hole cutout slot for the lanyard clip */}
                <div className="w-9 sm:w-12 h-2 sm:h-3 bg-[#421700]/70 rounded-full mx-auto mb-1 sm:mb-2 border border-black/30 shadow-inner flex items-center justify-center">
                  <div className="w-3 sm:w-4 h-1 bg-[#1A0A00] rounded-full"></div>
                </div>

                {/* Brand Header Band */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-white p-0.5 flex items-center justify-center shadow-2xs">
                      <img src="/eventhub-logo.png" alt="EventHub" className="w-full h-full object-contain" />
                    </div>
                    <span className="font-extrabold text-[11px] sm:text-base tracking-tight">EVENTHUB</span>
                  </div>

                  {/* Official Pass Pill */}
                  <span className="text-[7.5px] sm:text-[10px] font-black uppercase tracking-wider bg-white/25 px-1.5 sm:px-2.5 py-0.5 rounded-full border border-white/30 text-white">
                    OFFICIAL PASS
                  </span>
                </div>
              </div>

              {/* CENTER VISUAL: Sleek Glowing Orange Emblem + Brand Punchlines */}
              <div className="px-3 sm:px-5 py-1.5 sm:py-4 flex flex-col items-center text-center my-auto">
                {/* Glowing Brand Emblem */}
                <div className="relative mb-1.5 sm:mb-3">
                  <div className="w-11 h-11 xs:w-12 xs:h-12 sm:w-20 sm:h-20 lg:w-22 lg:h-22 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-[#FF6B00] via-[#FF8533] to-[#FFA066] p-[2px] sm:p-[2.5px] shadow-md sm:shadow-lg shadow-orange-500/25 group-hover:scale-105 transition-transform duration-300">
                    <div className="w-full h-full bg-white rounded-[10px] sm:rounded-[14px] flex items-center justify-center relative overflow-hidden p-1.5 sm:p-2">
                      <div className="absolute inset-0 bg-orange-50/50"></div>
                      <img
                        src="/eventhub-logo.png"
                        alt="EventHub"
                        className="w-full h-full object-contain relative z-10"
                      />
                    </div>
                  </div>
                </div>

                {/* Headline */}
                <h3 className="text-sm xs:text-base sm:text-xl font-extrabold text-[#111827] tracking-tight">
                  EventHub
                </h3>

                {/* Bold Catchy Punchline 1 */}
                <p className="text-[11px] xs:text-xs sm:text-[14px] lg:text-[15px] font-bold text-gray-900 leading-snug mt-0.5 sm:mt-1.5 max-w-[230px] sm:max-w-[270px]">
                  Where Campus Culture <span className="text-[#FF6B00]">Connects</span>
                </p>

                {/* Catchy Punchline 2 */}
                <p className="text-[9.5px] xs:text-[10px] sm:text-[12px] text-gray-500 mt-0.5 sm:mt-1 max-w-[220px] sm:max-w-[260px] leading-relaxed">
                  Discover upcoming events, collaborate with teams, and never miss out on campus action.
                </p>
              </div>

              {/* BOTTOM SECTION: Mini Metadata Grid, Barcode & "Flip for more" Pill */}
              <div className="preserve-light-surface px-2.5 sm:px-5 pb-2 sm:pb-3 pt-1.5 sm:pt-2.5 bg-[#FBFBFC] border-t border-gray-100">
                {/* Metadata Grid */}
                <div className="grid grid-cols-3 gap-1 sm:gap-2 pb-1.5 sm:pb-2.5 border-b border-gray-200/70 font-mono uppercase">
                  <div>
                    <span className="block text-[7.5px] sm:text-[10px] font-semibold text-gray-400 tracking-wider">PLATFORM</span>
                    <span className="font-bold text-gray-900 truncate block text-[10px] sm:text-[13px] mt-0.5">EventHub</span>
                  </div>
                  <div>
                    <span className="block text-[7.5px] sm:text-[10px] font-semibold text-gray-400 tracking-wider">ACCESS</span>
                    <span className="font-bold text-[#FF6B00] truncate block text-[10px] sm:text-[13px] mt-0.5">All Campus</span>
                  </div>
                  <div>
                    <span className="block text-[7.5px] sm:text-[10px] font-semibold text-gray-400 tracking-wider">PASS</span>
                    <span className="font-bold text-gray-900 truncate block text-[10px] sm:text-[13px] mt-0.5">Official 2026</span>
                  </div>
                </div>

                {/* Barcode & Flip Indicator Row */}
                <div className="flex items-center justify-between pt-1 sm:pt-2">
                  {/* Decorative Barcode */}
                  <div className="flex items-center gap-[1.5px] sm:gap-[2.5px] opacity-80" title="Pass Barcode">
                    <div className="w-[1.2px] sm:w-[2px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[2.5px] sm:w-[3.5px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1.2px] sm:w-[2px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1px] sm:w-[1.5px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[2px] sm:w-[3px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1.2px] sm:w-[2px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1.5px] sm:w-[2.5px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[1px] h-3.5 sm:h-6 bg-gray-900"></div>
                    <div className="w-[2px] sm:w-[3px] h-3.5 sm:h-6 bg-gray-900"></div>
                  </div>

                  {/* "Flip for more" Pill Indicator */}
                  <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-0.5 sm:py-1.5 rounded-full bg-orange-50 group-hover:bg-[#FF6B00] border border-[#FED7AA] group-hover:border-[#FF6B00] text-[#FF6B00] group-hover:text-white text-[8.5px] sm:text-[11.5px] font-bold transition-all shadow-xs">
                    <span>Flip for more</span>
                    <RotateCcw className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 group-hover:rotate-180 transition-transform duration-500" />
                  </div>
                </div>
              </div>

            </div>


            {/* =========================================================
                BACK SIDE (Tap-Anywhere Two-Way Flip Back + Contacts)
               ========================================================= */}
            <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-2xl sm:rounded-3xl bg-white shadow-2xl border border-gray-200 overflow-hidden flex flex-col justify-between text-gray-900 select-none">
              
              {/* TOP SECTION: Slot Cutout & Magnetic-stripe Style Orange Header */}
              <div>
                {/* Slot Cutout Area */}
                <div className="pt-1.5 sm:pt-2 pb-1 sm:pb-1.5 bg-gray-50 border-b border-gray-100">
                  <div className="w-10 sm:w-12 h-2.5 sm:h-3 bg-[#421700]/70 rounded-full mx-auto border border-black/30 shadow-inner flex items-center justify-center">
                    <div className="w-3.5 sm:w-4 h-1 bg-[#1A0A00] rounded-full"></div>
                  </div>
                </div>

                {/* Magnetic-stripe style orange accent bar */}
                <div className="bg-gradient-to-r from-[#FF6B00] to-[#E65100] px-3.5 sm:px-5 py-2 sm:py-2.5 text-white flex items-center justify-between">
                  <span className="text-[10px] sm:text-xs font-extrabold uppercase tracking-widest flex items-center gap-1.5">
                    HOST AN EVENT • EVENTHUB
                  </span>
                  
                  {/* Subtle Flip Back Pill */}
                  <span className="text-[9px] sm:text-[11px] font-bold text-white/95 bg-black/25 px-2 sm:px-2.5 py-0.5 rounded-full flex items-center gap-1">
                    <span>Front</span>
                    <RotateCcw className="w-2.5 h-2.5" />
                  </span>
                </div>
              </div>

              {/* CARD BODY */}
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3.5 flex-1 overflow-y-auto space-y-2.5 sm:space-y-4 no-scrollbar">
                
                {/* 1. HOSTABLE CAMPUS EVENTS */}
                <div>
                  <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                    <span className="text-[10px] sm:text-xs font-bold text-gray-900 uppercase tracking-tight flex items-center gap-1.5">
                      <CalendarDays className="w-3.5 h-3.5 text-[#FF6B00]" />
                      Hostable Campus Events
                    </span>
                    <span className="text-[8.5px] sm:text-[10px] font-bold text-[#FF6B00] bg-orange-50 px-2 py-0.5 rounded-full border border-orange-200 whitespace-nowrap flex-shrink-0">
                      Live on Campus
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-semibold text-gray-800">
                    {hostableEvents.map((evt) => {
                      const IconComp = evt.icon;
                      return (
                        <div
                          key={evt.id}
                          className="bg-gray-50 hover:bg-orange-50/70 border border-gray-100 hover:border-orange-200 rounded-lg px-2 py-1.5 sm:px-2.5 sm:py-2 flex items-center gap-1.5 sm:gap-2 transition-colors shadow-2xs"
                        >
                          <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-md bg-white border border-gray-200/80 flex items-center justify-center flex-shrink-0 text-[#FF6B00] shadow-xs">
                            <IconComp className="w-3 h-3 sm:w-3.5 sm:h-3.5 stroke-[2.2]" />
                          </div>
                          <span className="truncate">{evt.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 2. FOR CUSTOM EVENTS, CONTACT US */}
                <div className="pt-2 sm:pt-2.5 border-t border-gray-100">
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold text-gray-900 uppercase tracking-tight mb-1.5 sm:mb-2">
                    <Mail className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>For Custom Events, Contact Us:</span>
                  </div>

                  <div className="space-y-1.5 sm:space-y-2">
                    {contactEmails.map((item) => (
                      <div
                        key={item.id}
                        className="px-2.5 sm:px-3.5 py-1.5 sm:py-2.5 rounded-xl bg-orange-50/70 border border-orange-100 hover:border-orange-300 transition-colors flex items-center justify-between group/contact"
                      >
                        <div className="overflow-hidden pr-2 flex-1 min-w-0">
                          <span className="text-[10px] sm:text-xs font-bold text-gray-900 uppercase tracking-tight block leading-tight">
                            {item.name}
                          </span>
                          <span
                            className="text-[11px] sm:text-xs font-semibold text-gray-700 truncate font-mono block select-all mt-0.5"
                            title={item.email}
                          >
                            {item.email}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleCopy(e, item.email, item.id)}
                          className={`p-1 sm:p-2 rounded-lg text-xs transition-colors cursor-pointer flex-shrink-0 ${
                            copiedId === item.id
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-white hover:bg-gray-100 text-gray-600 border border-gray-200'
                          }`}
                          title="Copy email"
                        >
                          {copiedId === item.id ? (
                            <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-gray-500" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

              </div>

              {/* PROMINENT BUTTON: "Host an Event • Book a Call" */}
              <div className="p-2.5 sm:p-3 bg-gray-50/80 border-t border-gray-100 flex flex-col items-center">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCardInteract?.();
                    setQuickDate(1);
                    setIsScheduleOpen(true);
                  }}
                  className="w-full py-2 sm:py-3 px-3 sm:px-3.5 rounded-full bg-[#FF6B00] hover:bg-[#EA5E00] active:scale-[0.985] text-white font-bold text-xs sm:text-sm shadow-float transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span>Host an Event • Book a Call</span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </button>

                <p className="text-[9px] sm:text-[10.5px] text-gray-400 mt-1 sm:mt-1.5 text-center">
                  Tap anywhere on card to flip back
                </p>
              </div>

            </div>

          </div>
        </div>

      </div>

      {/* =========================================================
          SCHEDULE A CALL MODAL (Date, Time Slot & Email Picker)
         ========================================================= */}
      {isScheduleOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-view-fade"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="w-full max-w-sm bg-white rounded-t-3xl rounded-b-none sm:rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]">
            
            {/* Header */}
            <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-orange-500 to-[#FF6B00] text-white flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-white" />
                <h4 className="text-sm font-bold">Host an Event • Book a Call</h4>
              </div>
              <button
                type="button"
                onClick={closeScheduleModal}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-5 text-xs text-gray-800 space-y-3 flex-1 min-h-0 overflow-y-auto overscroll-contain">
              {bookingError && (
                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-[11px] text-red-700 font-medium flex items-start gap-2">
                  <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                  <span>{bookingError}</span>
                </div>
              )}

              {!bookingConfirmed ? (
                <form onSubmit={handleScheduleSubmit} className="space-y-3">
                  {/* Event Type Picker */}
                  <div>
                    <label className="font-semibold text-gray-700 text-[11px] block mb-1">
                      Select Event Type
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {hostableEvents.map((et) => {
                        const IconComp = et.icon;
                        return (
                          <button
                            key={et.id}
                            type="button"
                            onClick={() => setEventType(et.label)}
                            className={`py-2 px-2.5 rounded-xl border text-left font-semibold text-[10.5px] transition-colors flex items-center gap-2 cursor-pointer ${
                              eventType === et.label
                                ? 'bg-orange-50 border-[#FF6B00] text-[#FF6B00] font-bold shadow-xs'
                                : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
                            }`}
                          >
                            <IconComp className="w-3.5 h-3.5 flex-shrink-0 text-[#FF6B00]" />
                            <span className="truncate">{et.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Date Picker */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="font-semibold text-gray-700 text-[11px]">Pick a Date</label>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          onClick={() => setQuickDate(0)}
                          className="px-1.5 py-0.5 rounded bg-gray-100 hover:bg-orange-100 text-[9px] font-semibold cursor-pointer"
                        >
                          Today
                        </button>
                        <button
                          type="button"
                          onClick={() => setQuickDate(1)}
                          className="px-1.5 py-0.5 rounded bg-gray-100 hover:bg-orange-100 text-[9px] font-semibold cursor-pointer"
                        >
                          Tomorrow
                        </button>
                      </div>
                    </div>
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().split('T')[0]}
                      value={callDate}
                      onChange={(e) => setCallDate(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs font-medium focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>

                  {/* Time Slot Picker */}
                  <div>
                    <label className="font-semibold text-gray-700 text-[11px] block mb-1">Preferred Time</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {timeSlots.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setCallTime(slot)}
                          className={`py-1.5 px-2 rounded-lg border text-center font-bold text-[11px] transition-colors cursor-pointer ${
                            callTime === slot
                              ? 'bg-[#FF6B00] text-white border-[#FF6B00]'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:border-gray-300'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Attendee Info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="font-semibold text-gray-700 text-[11px] block mb-1">Organizer / Your Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Rahul Sharma"
                        value={callerName}
                        onChange={(e) => setCallerName(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                    <div>
                      <label className="font-semibold text-gray-700 text-[11px] block mb-1">Phone / WhatsApp *</label>
                      <input
                        type="tel"
                        required
                        placeholder="+91 98765 43210"
                        value={callerPhone}
                        onChange={(e) => setCallerPhone(e.target.value)}
                        className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 text-[11px] block mb-1">College Email *</label>
                    <input
                      type="email"
                      required
                      placeholder="rahul@college.edu"
                      value={callerEmail}
                      onChange={(e) => setCallerEmail(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>

                  <div>
                    <label className="font-semibold text-gray-700 text-[11px] block mb-1">College Name *</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. JNNCE Shivamogga"
                      value={callerCollege}
                      onChange={(e) => setCallerCollege(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-gray-300 text-xs focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>

                  {/* Confirm CTA */}
                  <button
                    type="submit"
                    disabled={bookingLoading}
                    className="w-full py-2.5 rounded-full bg-[#FF6B00] hover:bg-[#EA5E00] text-white font-bold text-xs shadow-float transition-all flex items-center justify-center gap-1.5 cursor-pointer mt-1"
                  >
                    {bookingLoading ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        <span>Submitting Request...</span>
                      </>
                    ) : (
                      <>
                        <CalendarDays className="w-3.5 h-3.5" />
                        <span>Confirm Event Booking</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* Success Confirmation */
                <div className="py-3 text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-7 h-7" />
                  </div>
                  <div>
                    <h5 className="font-bold text-base text-gray-900">Event Host Request Booked!</h5>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Your request has been logged. Our EventHub team will contact you on{' '}
                      <span className="font-semibold text-gray-700">{callerPhone}</span> or{' '}
                      <span className="font-semibold text-gray-700">{callerEmail}</span>.
                    </p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 text-left font-mono text-[10px] space-y-1">
                    {bookingId && (
                      <div><span className="text-gray-400">Booking ID:</span> <span className="font-bold text-gray-800">{bookingId}</span></div>
                    )}
                    <div><span className="text-gray-400">Event Type:</span> <span className="font-bold text-[#FF6B00]">{eventType}</span></div>
                    <div><span className="text-gray-400">Date:</span> <span className="font-bold">{callDate}</span></div>
                    <div><span className="text-gray-400">Time:</span> <span className="font-bold">{callTime}</span></div>
                    <div><span className="text-gray-400">College:</span> <span className="font-bold text-gray-800">{callerCollege}</span></div>
                    <div className="pt-1.5 text-[9px] text-gray-500 font-sans border-t border-gray-200 mt-1">
                      Direct contacts: <span className="font-mono text-gray-700">shivamchy076@gmail.com</span> &amp; <span className="font-mono text-gray-700">vikramsingh0007770@gmail.com</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={closeScheduleModal}
                    className="w-full py-2 rounded-full bg-[#111827] text-white text-xs font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
