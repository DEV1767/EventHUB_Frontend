import React, { useState, useEffect } from 'react';
import {
  Calendar,
  QrCode,
  Download,
  RotateCcw,
  CheckCircle2,
  Users,
  MapPin,
  Sparkles,
  ArrowUpRight,
  Maximize2,
  X,
  Clock
} from 'lucide-react';
import { fetchTeamQrPass } from '../../api/teams';

export default function StudentIdPass({
  event,
  student,
  isModal = false,
  onClose,
  onAskAi,
  onOpenModal,
}) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isEnlarged, setIsEnlarged] = useState(false);

  const eventData = event || {
    id: 'pass-0',
    title: 'Event Pass',
    dateStr: '',
    time: '',
    venue: '',
    gate: '',
    ticketId: '',
    qrCodeVal: '',
    status: 'Confirmed Entry',
    teamName: null,
  };

  const studentData = student || {
    name: 'Student',
    usn: '',
    collegename: '',
    department: '',
    semester: '',
    email: '',
  };

  // Determine if card is in enlarged/big mode
  const isBig = isModal || isEnlarged;

  const rawTeam = eventData.rawTeam || {};
  const regStatus = eventData.registrationStatus || rawTeam.registrationStatus || 'confirmed';
  const isConfirmedPass = regStatus === 'confirmed';
  const [fetchedQrVal, setFetchedQrVal] = useState('');

  useEffect(() => {
    const existing = eventData.qrCodeVal;
    const isRealDataUrl = typeof existing === 'string' && existing.startsWith('data:image/');
    const teamId = rawTeam._id || rawTeam.id || eventData.id;
    if (isConfirmedPass && !isRealDataUrl && teamId && !String(teamId).startsWith('pass-')) {
      let active = true;
      fetchTeamQrPass(teamId)
        .then((res) => {
          const qr = res?.data?.qrCode;
          if (active && typeof qr === 'string' && qr.startsWith('data:image/')) {
            setFetchedQrVal(qr);
          }
        })
        .catch(() => {});
      return () => {
        active = false;
      };
    }
  }, [isConfirmedPass, eventData.qrCodeVal, eventData.id, rawTeam._id, rawTeam.id]);

  const effectiveQrVal =
    fetchedQrVal ||
    (typeof eventData.qrCodeVal === 'string' && eventData.qrCodeVal.startsWith('data:image/')
      ? eventData.qrCodeVal
      : '');
  const hasRealQr = Boolean(effectiveQrVal);

  const badgeLabel = !isConfirmedPass
    ? rawTeam.paymentStatus === 'pending' && Number(rawTeam.amountPaid || rawTeam.eventId?.registrationFee || 0) > 0
      ? 'Payment Pending'
      : rawTeam.submissionStatus === 'awaiting_submission'
        ? 'Submit PPT'
        : rawTeam.submissionStatus === 'pending'
          ? 'PPT Review'
          : rawTeam.submissionStatus === 'shortlisted' && rawTeam.finalPayment?.status === 'pending'
            ? 'Final Fee Due'
            : regStatus === 'cancelled'
              ? 'Cancelled'
              : 'Pending'
    : 'Confirmed';

  const handleCardClick = () => {
    if (!isBig) {
      if (onOpenModal) {
        onOpenModal(eventData);
      } else {
        setIsEnlarged(true);
      }
    } else {
      setIsFlipped((prev) => !prev);
    }
  };

  const handleCloseEnlarged = (e) => {
    e?.stopPropagation();
    if (isModal && onClose) {
      onClose();
    } else {
      setIsEnlarged(false);
      setIsFlipped(false);
    }
  };

  /* ================================================================
     1. SMALL / COMPACT CARD VIEW (Shown in Dashboard Grid)
     ================================================================ */
  if (!isBig) {
    return (
      <div className="flex flex-col items-center select-none py-1 group">
        {/* Compact Lanyard Strap & Metallic Ring */}
        <div className="flex flex-col items-center z-10 transition-transform duration-300 group-hover:-translate-y-0.5">
          {/* Small Woven Strap */}
          <div className="w-6 h-7 bg-gradient-to-b from-[#B83800] via-[#FF6B00] to-[#E65100] shadow-2xs relative overflow-hidden flex flex-col items-center justify-center border-x border-[#9E3000]">
            <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(45deg,#000,#000_2px,transparent_2px,transparent_4px)]"></div>
            <span className="text-[6px] font-black tracking-widest text-white/90 uppercase rotate-90 whitespace-nowrap">
              EVH
            </span>
          </div>

          {/* Mini Metallic Swivel Clasp */}
          <div className="flex flex-col items-center -mt-0.5 pointer-events-none">
            <div className="w-2.5 h-2 rounded-full border border-slate-300 bg-gradient-to-b from-slate-200 to-slate-400"></div>
            <div className="w-1.5 h-2 bg-gradient-to-b from-slate-300 to-slate-500 -mt-0.5 rounded-b-xs"></div>
          </div>
        </div>

        {/* Small Card Container: Click anywhere to make BIG */}
        <div
          onClick={handleCardClick}
          className="relative w-[235px] sm:w-[250px] h-[345px] sm:h-[360px] -mt-1 cursor-pointer transition-all duration-300 hover:scale-[1.02] hover:shadow-xl rounded-2xl bg-white border border-gray-200 overflow-hidden flex flex-col justify-between shadow-md"
          title="Click to enlarge ID Pass"
        >
          {/* Top Orange Header Band */}
          <div className="bg-gradient-to-r from-[#FF7A1A] to-[#FF6B00] pt-2 pb-2 px-3 text-white flex items-center justify-between shadow-xs">
            {/* Slot Punch */}
            <div className="w-8 h-1.5 rounded-full bg-[#1C1917]/80 shadow-inner mx-auto absolute top-1.5 left-1/2 -translate-x-1/2"></div>

            <div className="flex items-center gap-1.5 mt-1">
              <div className="w-4 h-4 rounded bg-white p-0.5 flex items-center justify-center shadow-2xs">
                <img src="/eventhub-logo.png" alt="EventHub" className="w-full h-full object-contain" />
              </div>
              <span className="font-extrabold text-xs tracking-tight">EVENTHUB</span>
            </div>

            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-white text-[#FF6B00] shadow-2xs mt-1">
              OFFICIAL PASS
            </span>
          </div>

          {/* Small Card Center Content */}
          <div className="px-3.5 py-2 flex flex-col items-center text-center space-y-2 flex-1 my-auto">
            {/* Student Avatar */}
            <div className="relative mt-1">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-orange-400 to-[#FF6B00] p-0.5 shadow-sm">
                <div className="w-full h-full rounded-[10px] bg-black overflow-hidden flex items-center justify-center text-white font-bold text-base font-mono">
                  <img
                    src={studentData.avatar || '/default-avatar.png'}
                    alt={studentData.name}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/default-avatar.png';
                    }}
                  />
                </div>
              </div>
              <div
                className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs border border-white"
                title="Verified Student"
              >
                <CheckCircle2 className="w-2.5 h-2.5 stroke-[3]" />
              </div>
            </div>

            {/* Student Identity */}
            <div>
              <h4 className="text-[13px] font-extrabold text-slate-900 tracking-tight leading-tight truncate max-w-[200px]">
                {studentData.name}
              </h4>
              {studentData.usn && !/^[+]?[0-9]{10,15}$/.test(studentData.usn) ? (
                <p className="text-[10px] font-mono font-bold text-[#FF6B00]">
                  {studentData.usn}
                </p>
              ) : eventData.ticketId ? (
                <p className="text-[10px] font-mono font-bold text-[#FF6B00]">
                  {eventData.ticketId}
                </p>
              ) : null}
              <p className="text-[9px] text-slate-500 font-medium truncate max-w-[200px]">
                {[String(studentData.collegename || '').toUpperCase(), studentData.department].filter(Boolean).join(' • ')}
                {studentData.semester ? ` (${studentData.semester})` : ''}
              </p>
            </div>

            {/* Enrolled Event Mini Box */}
            <div className="w-full p-2 rounded-xl bg-orange-50/80 border border-orange-200/90 text-left space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-bold uppercase tracking-wider text-[#FF6B00]">
                  ENROLLED EVENT
                </span>
                <span
                  className={`text-[8px] font-bold px-1.5 py-0.2 rounded ${
                    isConfirmedPass
                      ? 'text-emerald-600 bg-emerald-100'
                      : 'text-amber-700 bg-amber-100'
                  }`}
                >
                  {isConfirmedPass ? 'Active' : 'Pending'}
                </span>
              </div>
              <p className="text-[11px] font-bold text-slate-900 truncate leading-snug">
                {eventData.title}
              </p>
              <div className="flex items-center justify-between text-[9px] text-slate-500 pt-0.5">
                <span className="truncate max-w-[120px]">{eventData.venue}</span>
                <span className="font-mono font-semibold text-slate-700">{eventData.gate}</span>
              </div>
            </div>

            {/* Mini QR Preview & Ticket Tag */}
            <div className="flex items-center justify-between w-full px-1 pt-1 text-[9px] text-slate-500">
              <div className="flex items-center gap-1.5">
                {hasRealQr ? (
                  <img
                    src={effectiveQrVal}
                    alt="Pass QR"
                    className="preserve-light-surface w-5 h-5 rounded-xs border border-slate-200 object-contain p-[1px]"
                  />
                ) : (
                  <Clock className="w-4 h-4 text-amber-500" />
                )}
                <span className="font-mono text-[8.5px] font-semibold truncate max-w-[115px]">
                  {eventData.ticketId}
                </span>
              </div>
              <span
                className={`font-bold text-[8.5px] ${
                  isConfirmedPass ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {badgeLabel}
              </span>
            </div>
          </div>

          {/* Bottom "Click to Enlarge" Action Bar */}
          <div className="px-3 py-2 bg-slate-50 border-t border-gray-100 flex items-center justify-between">
            <span className="text-[10px] font-medium text-slate-500">
              Tap card to view pass
            </span>
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FF6B00] group-hover:bg-[#EA5E00] text-white text-[10px] font-bold shadow-xs transition-colors">
              <span>Enlarge</span>
              <ArrowUpRight className="w-3 h-3" />
            </div>
          </div>
        </div>

        {/* Quick Save and AI Buttons under Small Card */}
        <div className="flex items-center gap-2 mt-2.5 w-[235px] sm:w-[250px]">
          {onAskAi && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onAskAi(eventData);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#1C2030] hover:bg-[#282F48] text-slate-200 border border-[#2D3550] text-[10.5px] font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
              title="Ask AI about this event"
            >
              <Sparkles className="w-3 h-3 text-[#FF6B00]" />
              <span>Know Event</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCardClick}
            className="flex-1 py-1.5 rounded-lg bg-orange-100 hover:bg-[#FF6B00] hover:text-white text-[#FF6B00] border border-orange-200 text-[10.5px] font-bold transition-all shadow-2xs cursor-pointer flex items-center justify-center gap-1"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Enlarge Pass</span>
          </button>
        </div>
      </div>
    );
  }

  /* ================================================================
     2. BIG / ENLARGED PASS VIEW (Modal or Expanded View)
     ================================================================ */
  return (
    <div className="w-full flex flex-col items-center justify-center select-none py-1 animate-view-fade">
      {/* Lanyard Strap & Metallic Lobster Clasp Assembly */}
      <div className="flex flex-col items-center z-10">
        {/* Woven Fabric Strap */}
        <div className="w-8 h-9 bg-gradient-to-b from-[#B83800] via-[#FF6B00] to-[#E65100] shadow-sm relative overflow-hidden flex flex-col items-center justify-center border-x border-[#9E3000]">
          <div className="absolute inset-0 opacity-25 bg-[repeating-linear-gradient(45deg,#000,#000_2px,transparent_2px,transparent_4px)]"></div>
          <span className="text-[7px] font-black tracking-widest text-white/90 uppercase rotate-90 whitespace-nowrap">
            EVENTHUB
          </span>
        </div>

        {/* Metallic Swivel Lobster Clasp & Ring */}
        <div className="flex flex-col items-center -mt-0.5 z-20 pointer-events-none">
          <div className="w-3.5 h-2.5 rounded-full border-2 border-slate-300 bg-gradient-to-b from-slate-200 via-slate-400 to-slate-500 shadow-xs"></div>
          <div className="w-2 h-2.5 bg-gradient-to-r from-slate-300 via-slate-100 to-slate-400 rounded-xs shadow-xs -mt-0.5 border border-slate-400"></div>
          <div className="w-1.5 h-3 bg-gradient-to-b from-slate-400 to-slate-600 rounded-b-xs shadow-xs -mt-0.5 border-x border-slate-500"></div>
        </div>
      </div>

      {/* 3D FLIPPABLE BIG ID CARD CONTAINER */}
      <div
        className="relative w-[300px] sm:w-[330px] min-h-[490px] -mt-1 cursor-pointer select-none"
        style={{ perspective: '1200px' }}
        onClick={() => setIsFlipped((prev) => !prev)}
        title={isFlipped ? 'Tap anywhere to view front' : 'Tap anywhere to flip card for rules'}
      >
        <div
          className="w-full h-full transition-transform duration-500 ease-in-out"
          style={{
            transformStyle: 'preserve-3d',
            willChange: 'transform',
            transform: isFlipped ? 'rotateY(180deg) translateZ(0)' : 'rotateY(0deg) translateZ(0)',
          }}
        >
          {/* ================= FRONT SIDE OF BIG ID PASS ================= */}
          <div
            className="w-full h-full bg-white rounded-[26px] shadow-2xl border border-gray-200 overflow-hidden flex flex-col justify-between text-slate-800"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'translateZ(1px)',
            }}
          >
            {/* Top Lanyard Punch Slot */}
            <div className="w-full flex justify-center pt-2 pb-0.5 bg-gradient-to-r from-[#FF7A1A] to-[#FF6B00]">
              <div className="w-11 h-2 rounded-full bg-[#1C1917] shadow-inner"></div>
            </div>

            {/* Top Orange Header Bar */}
            <div className="bg-gradient-to-r from-[#FF7A1A] to-[#FF6B00] px-4 py-2.5 text-white flex items-center justify-between shadow-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded bg-white p-0.5 flex items-center justify-center shadow-2xs">
                  <img src="/eventhub-logo.png" alt="EventHub" className="w-full h-full object-contain" />
                </div>
                <span className="font-extrabold text-sm tracking-tight">EVENTHUB</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#FF6B00] shadow-xs">
                  OFFICIAL PASS
                </span>
                {/* Flip Button in Header */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFlipped(true);
                  }}
                  className="px-2 py-0.5 rounded-full bg-black/20 hover:bg-black/30 text-white text-[9px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                  title="Flip to back"
                >
                  <span>Rules</span>
                  <RotateCcw className="w-2.5 h-2.5" />
                </button>
              </div>
            </div>

            {/* Card Body */}
            <div className="p-4 flex flex-col items-center text-center space-y-2.5 flex-1">
              {/* Student Photo with Verified Beacon (Clean Badge Sized) */}
              <div className="relative mt-1 flex-shrink-0">
                <div className="w-24 h-24 sm:w-28 sm:h-28 max-w-[112px] max-h-[112px] aspect-square rounded-2xl bg-gradient-to-tr from-orange-400 to-[#FF6B00] p-0.5 shadow-md flex-shrink-0 mx-auto">
                  <div className="w-full h-full rounded-[14px] bg-black overflow-hidden flex items-center justify-center text-white font-bold text-xl font-mono">
                    <img
                      src={studentData.avatar || '/default-avatar.png'}
                      alt={studentData.name}
                      className="w-full h-full object-cover rounded-[14px]"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = '/default-avatar.png';
                      }}
                    />
                  </div>
                </div>
                <div
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-xs border-2 border-white"
                  title="Verified Student"
                >
                  <CheckCircle2 className="w-3 h-3 stroke-[3]" />
                </div>
              </div>

              {/* Student Identity */}
              <div>
                <h3 className="text-base font-extrabold text-slate-900 tracking-tight leading-snug">
                  {studentData.name}
                </h3>
                {studentData.usn && !/^[+]?[0-9]{10,15}$/.test(studentData.usn) ? (
                  <p className="text-[11px] font-mono font-bold text-[#FF6B00] mt-0.5">
                    {studentData.usn}
                  </p>
                ) : eventData.ticketId ? (
                  <p className="text-[11px] font-mono font-bold text-[#FF6B00] mt-0.5">
                    Reg ID: {eventData.ticketId}
                  </p>
                ) : null}
                <p className="text-[10px] text-slate-500 font-medium">
                  {[String(studentData.collegename || '').toUpperCase(), studentData.department].filter(Boolean).join(' • ')}
                  {studentData.semester ? ` (${studentData.semester})` : ''}
                </p>
              </div>

              {/* Event & Team Box */}
              <div className="w-full p-2.5 rounded-xl bg-orange-50/70 border border-orange-200/80 text-left space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-bold uppercase tracking-wider text-[#FF6B00]">
                    ENROLLED EVENT
                  </span>
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                      isConfirmedPass
                        ? 'text-emerald-600 bg-emerald-100'
                        : 'text-amber-700 bg-amber-100'
                    }`}
                  >
                    {isConfirmedPass ? 'Active Pass' : badgeLabel}
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-900 truncate">{eventData.title}</p>
                <div className="flex items-center justify-between text-[10px] text-slate-600 pt-0.5">
                  <span className="flex items-center gap-1 truncate max-w-[130px]">
                    <MapPin className="w-2.5 h-2.5 text-[#FF6B00]" />
                    {eventData.venue}
                  </span>
                  <span className="font-mono font-semibold text-slate-800">{eventData.gate}</span>
                </div>

                {/* Team Details Row */}
                <div className="mt-1 pt-1 border-t border-orange-200/60 flex items-center justify-between text-[10px]">
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <Users className="w-3 h-3 text-[#FF6B00]" />
                    Team:
                  </span>
                  <span className="font-bold text-slate-900">
                    {eventData.teamName
                      ? `${eventData.teamName} (${eventData.teamRole === 'Team Member' ? 'Member' : 'Lead'})`
                      : 'Individual Attendee'}
                  </span>
                </div>
              </div>

              {/* Scannable QR Code */}
              <div className="preserve-light-surface p-2.5 bg-white rounded-xl border border-gray-200 shadow-inner flex flex-col items-center">
                {hasRealQr ? (
                  <img
                    src={effectiveQrVal}
                    alt={`QR Pass ${eventData.ticketId}`}
                    className="w-24 h-24 object-contain"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-lg bg-amber-50 border border-dashed border-amber-300 flex flex-col items-center justify-center p-2 text-center gap-1">
                    <Clock className="w-5 h-5 text-amber-600" />
                    <span className="text-[9.5px] font-bold text-amber-800 leading-tight">
                      {isConfirmedPass ? 'Loading QR...' : 'QR Unlocks After Confirmation'}
                    </span>
                  </div>
                )}
                <span className="font-mono text-[8.5px] font-bold text-slate-600 mt-1 tracking-wider">
                  {eventData.ticketId}
                </span>
              </div>
            </div>

            {/* Bottom Security Info & Flip Control (BARCODE REMOVED) */}
            <div className="px-4 py-2.5 bg-slate-50 border-t border-gray-100 flex flex-col items-center">
              <div className="w-full grid grid-cols-3 text-center text-[8px] font-mono font-semibold text-slate-500 pb-2 border-b border-gray-200/60">
                <div>
                  <span className="block text-slate-400 text-[7px]">PLATFORM</span>
                  EVENTHUB
                </div>
                <div>
                  <span className="block text-slate-400 text-[7px]">ACCESS</span>
                  <span className="text-[#FF6B00]">CAMPUS-WIDE</span>
                </div>
                <div>
                  <span className="block text-slate-400 text-[7px]">PASS</span>
                  OFFICIAL 2026
                </div>
              </div>

              {/* Clean Flip Action Control */}
              <div className="flex items-center justify-between w-full pt-2">
                <span className="text-[9.5px] font-mono text-slate-400">
                  TAP CARD TO FLIP FOR RULES
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsFlipped(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 hover:bg-[#FF6B00] border border-orange-200 hover:border-[#FF6B00] text-[#FF6B00] hover:text-white text-[10px] font-bold transition-all shadow-2xs cursor-pointer"
                >
                  <span>Flip to Rules</span>
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* ================= BACK SIDE OF BIG ID PASS (NO CUSTOM EMAILS) ================= */}
          <div
            className="w-full h-full bg-white rounded-[26px] shadow-2xl border border-gray-200 overflow-hidden flex flex-col justify-between text-slate-800 p-4 absolute inset-0"
            style={{
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              transform: 'rotateY(180deg) translateZ(1px)',
            }}
          >
            {/* Top Lanyard Punch Slot */}
            <div className="w-full flex justify-center -mt-2 pb-2">
              <div className="w-11 h-2 rounded-full bg-[#1C1917] shadow-inner"></div>
            </div>

            <div className="space-y-3 flex-1 overflow-y-auto no-scrollbar text-xs">
              <div className="flex items-center justify-between border-b border-gray-200 pb-2">
                <span className="font-extrabold text-xs text-[#FF6B00]">
                  CAMPUS ENTRY GUIDELINES
                </span>
                <span className="text-[10px] font-mono text-slate-400">RULES</span>
              </div>

              <div className="space-y-2.5 text-[11px] text-slate-600 leading-relaxed">
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="font-bold text-slate-800 text-[11px]">Reporting & Attendance:</p>
                  <p className="text-[10.5px] text-slate-500 mt-1 leading-normal">
                    Arrive at {eventData.venue} at least 15 minutes prior to start time. Valid college ID must be presented upon request.
                  </p>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <p className="font-bold text-slate-800 text-[11px]">Code of Conduct:</p>
                  <p className="text-[10.5px] text-slate-500 mt-1 leading-normal">
                    All participants must uphold academic integrity. Possession of prohibited equipment leads to disqualification.
                  </p>
                </div>

                {/* Team Details Box on Back */}
                <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200 text-[10.5px]">
                  <p className="font-bold text-slate-900 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#FF6B00]" />
                    Registered Team: {eventData.teamName || 'Solo Participant'}
                  </p>
                  <p className="text-slate-600 mt-1">
                    Lead: {studentData.name} {studentData.usn && !/^[+]?[0-9]{10,15}$/.test(studentData.usn) ? `• ${studentData.usn}` : ''}
                  </p>
                </div>

                {/* Gate Scanner Verification Protocol */}
                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-[10.5px]">
                  <p className="font-bold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    Gate Scanner Checkpoint
                  </p>
                  <p className="text-emerald-700/80 mt-1 leading-normal">
                    Show the front QR code at Gate 2 entrance. Re-entry requires official hall stamp.
                  </p>
                </div>
              </div>
            </div>

            {/* Bottom Flip Back Bar */}
            <div className="pt-2.5 border-t border-gray-100 flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-mono">TAP CARD TO FLIP BACK</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsFlipped(false);
                }}
                className="flex items-center gap-1 px-3 py-1 rounded-full bg-orange-50 hover:bg-[#FF6B00] border border-orange-200 hover:border-[#FF6B00] text-[#FF6B00] hover:text-white font-bold transition-all shadow-2xs cursor-pointer"
              >
                <span>Front</span>
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons Below Pass */}
      <div className="flex items-center gap-2 mt-4 w-[295px] sm:w-[325px]">
        {onAskAi && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAskAi(eventData);
            }}
            className="px-3 py-2 rounded-xl bg-[#1C2030] hover:bg-[#282F48] text-slate-200 border border-[#2D3550] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            title="Ask Assistant about this event"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#FF6B00]" />
            <span>Know Event</span>
          </button>
        )}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            alert(`Admit pass ${eventData.ticketId} saved to your device.`);
          }}
          className="flex-1 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 cursor-pointer flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Save Pass
        </button>
        {(isModal || isEnlarged) && (
          <button
            type="button"
            onClick={handleCloseEnlarged}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-300 hover:bg-gray-100 text-slate-700 bg-white transition-colors cursor-pointer flex items-center gap-1"
          >
            <X className="w-3.5 h-3.5" />
            <span>Close</span>
          </button>
        )}
      </div>
    </div>
  );
}
