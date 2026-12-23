import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Users,
  UserPlus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Calendar,
  MapPin,
  Upload,
  FileText,
  Download,
  Link as LinkIcon,
  UtensilsCrossed,
  QrCode,
  ExternalLink,
  Share2,
  Check
} from 'lucide-react';
import { registerForEvent, createTeamRazorpayOrderApi } from '../../api/teams';
import { openRazorpayCheckout } from '../../utils/razorpayCheckout';
import { prepareConstrainedImage } from '../../utils/imageCompressor';

export default function TeamRegistrationModal({
  isOpen,
  onClose,
  event,
  student,
  onRegisterSuccess,
}) {
  if (!isOpen || !event) return null;

  // Team size / Individual mode constraints
  const sourceEv = event?.raw || event;
  const isIndividualEvent =
    String(event?.participationType || sourceEv?.participationType || '').toLowerCase() === 'individual' ||
    Number(event?.teamSize?.max ?? sourceEv?.teamSize?.max) === 1;
  const minMembers = isIndividualEvent ? 1 : (Number(event.teamSize?.min ?? sourceEv?.teamSize?.min) || 2);
  const maxMembers = isIndividualEvent ? 1 : (Number(event.teamSize?.max ?? sourceEv?.teamSize?.max) || 4);

  const [teamName, setTeamName] = useState('');
  const formConfig = event?.formConfiguration || sourceEv?.formConfiguration || {};
  const requireTeammateUsn = formConfig?.requireUsn !== false;
  const submissionSettings = event?.submissionSettings || sourceEv?.submissionSettings || {};
  const facultyTracks =
    formConfig?.collectDomainTrack && Array.isArray(formConfig?.tracks)
      ? formConfig.tracks.map((t) => String(t || '').trim()).filter(Boolean)
      : [];
  const hasTrackField = Boolean(formConfig?.collectDomainTrack && facultyTracks.length > 0);
  const hasConceptField = Boolean(formConfig?.collectProjectConcept);
  const isConceptRequired = Boolean(hasConceptField && formConfig?.requireProjectConcept);
  const initialRegistrationFee =
    Number(event?.registrationFee ?? sourceEv?.registrationFee ?? submissionSettings?.initialRegistrationFee ?? 0) || 0;
  const finalParticipationFee = submissionSettings?.isRequired
    ? Number(submissionSettings?.finalParticipationFee || 0) || 0
    : 0;
  const paymentUpiId = String(event?.paymentUpiId ?? sourceEv?.paymentUpiId ?? '').trim();
  const paymentQrUrl = String(
    event?.paymentQrCode?.url ??
      sourceEv?.paymentQrCode?.url ??
      (typeof event?.paymentQrCode === 'string' ? event.paymentQrCode : '') ??
      ''
  ).trim();
  const paymentCollectionMode = String(
    event?.paymentCollectionMode ?? sourceEv?.paymentCollectionMode ?? 'manual_upi'
  ).trim();
  const isRazorpayMode = false; // Manual UPI + QR flow active for direct organizer payments
  const isPptRequired = Boolean(submissionSettings?.isRequired);
  const showDriveInputOnRegister = Boolean(isPptRequired && initialRegistrationFee === 0);

  const [domainTrack, setDomainTrack] = useState(() => facultyTracks[0] || '');
  const [projectConcept, setProjectConcept] = useState('');
  const [leaderPhone, setLeaderPhone] = useState(student?.phonenumber || '9876543210');

  // Initial Paid Registration UPI Proof (when initialRegistrationFee > 0)
  const [transactionId, setTransactionId] = useState('');
  const [paymentScreenshotFile, setPaymentScreenshotFile] = useState(null);

  // Teammates state (Member #2 onwards; empty for Solo/Individual events)
  const [members, setMembers] = useState(() =>
    isIndividualEvent
      ? []
      : [
          {
            name: '',
            email: '',
            usn: '',
            department: 'AIML',
            role: 'Team Member',
          },
        ]
  );

  const [agreedTerms, setAgreedTerms] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorPulse, setErrorPulse] = useState(0);
  const formBodyRef = useRef(null);

  const scrollFormToTop = () => {
    if (formBodyRef.current) {
      formBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (errorMsg) {
      scrollFormToTop();
    }
  }, [errorMsg, errorPulse]);
  const [qrShared, setQrShared] = useState(false);

  const handleShareQr = async () => {
    if (!paymentQrUrl) return;
    const shareTitle = `${event?.title || sourceEv?.title || 'Event'} Payment QR`;
    const shareText = `Scan QR to pay ₹${initialRegistrationFee}${paymentUpiId ? ` (UPI: ${paymentUpiId})` : ''}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: shareTitle, text: shareText, url: paymentQrUrl });
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(paymentQrUrl);
        setQrShared(true);
        setTimeout(() => setQrShared(false), 2000);
      }
    } catch {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(paymentQrUrl).catch(() => {});
        setQrShared(true);
        setTimeout(() => setQrShared(false), 2000);
      }
    }
  };

  // Team Leader ID Card state
  const hasProfileIdCard = Boolean(student?.idCard?.url || student?.idCard);
  const [selectedIdCardFile, setSelectedIdCardFile] = useState(null);

  // PPT / Pitch Deck Submission State (Google Drive Link Only)
  const [submissionDriveUrl, setSubmissionDriveUrl] = useState('');

  // Custom Form Application Questions
  const [customAnswers, setCustomAnswers] = useState({});
  const handleCustomAnswerChange = (qId, val) => {
    setCustomAnswers((prev) => ({ ...prev, [qId]: val }));
  };

  // Winner Prize Payout Bank Details (only when faculty enabled it & prize > 0)
  const eventHasMonetaryPrize =
    (Number(sourceEv?.prizes?.totalPool) || 0) > 0 ||
    (Number(sourceEv?.prizes?.first) || 0) > 0 ||
    (Number(sourceEv?.prizes?.second) || 0) > 0 ||
    (Number(sourceEv?.prizes?.third) || 0) > 0 ||
    (Array.isArray(sourceEv?.prizes?.tiers) && sourceEv.prizes.tiers.some((t) => Number(t.amount) > 0));
  const requiresWinnerBank =
    Boolean(event?.collectWinnerBankDetails ?? sourceEv?.collectWinnerBankDetails) && eventHasMonetaryPrize;
  const savedProfileBank = (() => {
    if (student?.savedPayoutBank?.accountNumberLast4 && student?.savedPayoutBank?.ifscCode) {
      return student.savedPayoutBank;
    }
    try {
      const cached = JSON.parse(localStorage.getItem('eventhub_user') || '{}');
      if (cached?.savedPayoutBank?.accountNumberLast4 && cached?.savedPayoutBank?.ifscCode) {
        return cached.savedPayoutBank;
      }
    } catch {}
    return null;
  })();
  const hasSavedBank = Boolean(
    savedProfileBank?.accountHolderName && savedProfileBank?.accountNumberLast4 && savedProfileBank?.ifscCode
  );
  const [bankChoiceMode, setBankChoiceMode] = useState(() => (hasSavedBank ? 'saved' : 'new'));
  const [saveNewBankToProfile, setSaveNewBankToProfile] = useState(true);
  const [winnerAccountHolder, setWinnerAccountHolder] = useState(student?.name || '');
  const [winnerAccountNumber, setWinnerAccountNumber] = useState('');
  const [winnerIfscCode, setWinnerIfscCode] = useState('');
  const [winnerBankName, setWinnerBankName] = useState('');

  const totalMemberCount = 1 + members.length;

  const handleAddMember = () => {
    if (totalMemberCount >= maxMembers) {
      setErrorMsg(`Maximum team size for this event is ${maxMembers} members.`);
      return;
    }
    setErrorMsg('');
    setMembers([
      ...members,
      {
        name: '',
        email: '',
        usn: '',
        department: 'CSE',
        role: 'Team Member',
      },
    ]);
  };

  const handleRemoveMember = (index) => {
    if (totalMemberCount <= minMembers) {
      setErrorMsg(`This event requires a minimum of ${minMembers} members.`);
      return;
    }
    setErrorMsg('');
    setMembers(members.filter((_, i) => i !== index));
  };

  const handleMemberChange = (index, field, value) => {
    const updated = [...members];
    updated[index][field] = value;
    setMembers(updated);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setErrorPulse((n) => n + 1);

    const effectiveTeamName = isIndividualEvent
      ? (teamName.trim() || student?.name || 'Solo Participant')
      : teamName.trim();

    if (!isIndividualEvent && !effectiveTeamName) {
      setErrorMsg('Please enter a team name.');
      return;
    }

    if (hasTrackField && !domainTrack.trim()) {
      setErrorMsg('Please select a Track / Category for your entry.');
      return;
    }

    if (isConceptRequired && !projectConcept.trim()) {
      setErrorMsg('Please enter a Project Concept summary for this event.');
      return;
    }

    if (!isIndividualEvent && totalMemberCount < minMembers) {
      setErrorMsg(`At least ${minMembers} members are required.`);
      return;
    }

    if (!isIndividualEvent) {
      for (let i = 0; i < members.length; i++) {
        const m = members[i];
        if (!m.name.trim() || !m.email.trim() || (requireTeammateUsn && !m.usn.trim())) {
          setErrorMsg(
            requireTeammateUsn
              ? `Please fill in Name, Email, and USN for Teammate #${i + 2}.`
              : `Please fill in Name and Email for Teammate #${i + 2}.`
          );
          return;
        }
        if (!m.email.includes('@')) {
          setErrorMsg(`Invalid email address for Teammate #${i + 2}.`);
          return;
        }
      }
    }

    if (!agreedTerms) {
      setErrorMsg('Please agree to the team participation declaration.');
      return;
    }

    if (!hasProfileIdCard && !selectedIdCardFile) {
      setErrorMsg("Team leader's college ID card is required. Please attach your ID card below or upload it in your Profile section.");
      return;
    }

    // Validate Presentation Submission ONLY when unlocked during initial registration (Free + PPT)
    if (showDriveInputOnRegister) {
      const trimmedUrl = submissionDriveUrl.trim();
      if (!trimmedUrl) {
        setErrorMsg('Please provide a Google Drive presentation link for this event.');
        return;
      }
      try {
        const parsedUrl = new URL(trimmedUrl);
        const host = parsedUrl.hostname.toLowerCase();
        const isDrive =
          host === 'drive.google.com' ||
          host === 'docs.google.com' ||
          host.endsWith('.drive.google.com') ||
          host.endsWith('.docs.google.com');
        if (!['http:', 'https:'].includes(parsedUrl.protocol) || !isDrive) {
          setErrorMsg('Only Google Drive or Google Docs presentation links (drive.google.com) are accepted.');
          return;
        }
      } catch {
        setErrorMsg('Please enter a valid Google Drive presentation URL.');
        return;
      }
    }

    // Validate Initial Paid Registration Payment
    if (initialRegistrationFee > 0 && !isRazorpayMode) {
      if (!/^\d{12}$/.test(transactionId.trim())) {
        setErrorMsg('Manual UPI payment requires a valid 12-digit numeric Transaction ID (UTR).');
        return;
      }
      if (!paymentScreenshotFile) {
        setErrorMsg('Please upload your UPI payment proof screenshot to complete registration.');
        return;
      }
    }

    // Validate Custom Registration Questions
    if (Array.isArray(event?.customQuestions)) {
      for (let idx = 0; idx < event.customQuestions.length; idx++) {
        const q = event.customQuestions[idx];
        const qKey = q.id || q._id || `q-${idx}`;
        const ans = customAnswers[qKey];
        if (q.required) {
          if (q.type === 'checkbox') {
            if (!ans) {
              setErrorMsg(`Please confirm: "${q.label}"`);
              return;
            }
          } else if (!ans?.toString().trim()) {
            setErrorMsg(`Please answer the required question: "${q.label}"`);
            return;
          }
        }
      }
    }

    if (requiresWinnerBank && (bankChoiceMode === 'new' || !hasSavedBank)) {
      const cleanAcct = winnerAccountNumber.replace(/\s+/g, '').trim();
      const cleanIfsc = winnerIfscCode.trim().toUpperCase();
      if (winnerAccountHolder.trim().length < 2) {
        setErrorMsg('Please enter the Bank Account Holder Name for prize payout.');
        return;
      }
      if (!/^[0-9]{9,18}$/.test(cleanAcct)) {
        setErrorMsg('Please enter a valid Bank Account Number (9 to 18 digits).');
        return;
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
        setErrorMsg('Please enter a valid 11-character IFSC Code (e.g., SBIN0001234).');
        return;
      }
    }

    const winnerBankPayload = requiresWinnerBank
      ? bankChoiceMode === 'saved' && hasSavedBank
        ? { useSavedBank: true }
        : {
            accountHolderName: winnerAccountHolder.trim(),
            accountNumber: winnerAccountNumber.replace(/\s+/g, '').trim(),
            ifscCode: winnerIfscCode.trim().toUpperCase(),
            bankName: winnerBankName.trim(),
            saveToProfile: Boolean(saveNewBankToProfile),
          }
      : undefined;

    setIsSubmitting(true);

    try {
      const leaderMember = {
        name: student?.name || 'Student Lead',
        email: student?.email || '',
        usn: (student?.usn && !/^[+]?[0-9]{10,15}$/.test(student.usn)) ? student.usn : '',
        phonenumber: leaderPhone || student?.phonenumber || '',
        department: student?.department || student?.deptShort || '',
        role: 'Team Lead',
      };

      const allMembersList = isIndividualEvent ? [leaderMember] : [leaderMember, ...members];
      const targetEventId = event._id || event.id;
      if (!targetEventId) {
        throw new Error('Valid event required for registration.');
      }

      const customAnswersList = (event?.customQuestions || []).map((q, idx) => {
        const qKey = q.id || q._id || `q-${idx}`;
        return {
          questionId: qKey,
          questionLabel: q.label,
          answer:
            q.type === 'checkbox'
              ? customAnswers[qKey]
                ? 'Yes'
                : 'No'
              : customAnswers[qKey] || '',
        };
      });

      let razorpayConfirmation = null;
      if (isRazorpayMode) {
        const orderRes = await createTeamRazorpayOrderApi(targetEventId);
        const orderData = orderRes?.data || orderRes;
        if (!orderData?.orderId || !orderData?.keyId) {
          throw new Error('Unable to initiate Razorpay payment order.');
        }
        razorpayConfirmation = await openRazorpayCheckout({
          keyId: orderData.keyId,
          orderId: orderData.orderId,
          amountPaise: orderData.amountPaise,
          currency: orderData.currency || 'INR',
          name: 'EventHub Registration',
          description: `${event.title} Team Registration Fee`,
          prefill: orderData.prefill || {
            name: student?.name || '',
            email: student?.email || '',
            contact: leaderPhone || student?.phonenumber || '',
          },
          notes: { eventId: String(targetEventId) },
        });
      }

      let res;
      if (selectedIdCardFile || paymentScreenshotFile) {
        // Send as FormData for multipart upload
        const formData = new FormData();
        formData.append('teamName', effectiveTeamName);
        formData.append(
          'paymentMethod',
          initialRegistrationFee > 0 ? (isRazorpayMode ? 'razorpay' : 'manual_upi') : 'free'
        );
        if (hasTrackField && domainTrack.trim()) {
          formData.append('domainTrack', domainTrack.trim());
        }
        if (hasConceptField && projectConcept.trim()) {
          formData.append('projectConcept', projectConcept.trim());
        }
        if (initialRegistrationFee > 0) {
          if (isRazorpayMode && razorpayConfirmation) {
            formData.append('razorpayOrderId', razorpayConfirmation.razorpayOrderId);
            formData.append('razorpayPaymentId', razorpayConfirmation.razorpayPaymentId);
            formData.append('razorpaySignature', razorpayConfirmation.razorpaySignature);
          } else {
            formData.append('transactionId', transactionId.trim());
            if (paymentScreenshotFile) {
              formData.append('paymentScreenshot', paymentScreenshotFile);
            }
          }
        }
        if (selectedIdCardFile) {
          formData.append('leaderIdCard', selectedIdCardFile);
        }
        if (showDriveInputOnRegister && submissionDriveUrl.trim()) {
          formData.append('submissionDriveUrl', submissionDriveUrl.trim());
        }
        formData.append('customAnswers', JSON.stringify(customAnswersList));
        if (winnerBankPayload) {
          formData.append('winnerBankDetails', JSON.stringify(winnerBankPayload));
        }
        formData.append(
          'members',
          JSON.stringify(
            allMembersList.map((m) => ({
              name: m.name,
              email: m.email,
              phonenumber: m.phonenumber || leaderPhone,
              collegeId: m.usn || m.collegeId || '',
              department: m.department || '',
            }))
          )
        );
        res = await registerForEvent(targetEventId, formData);
      } else {
        // Send as JSON payload
        const payload = {
          teamName: effectiveTeamName,
          paymentMethod: initialRegistrationFee > 0 ? (isRazorpayMode ? 'razorpay' : 'free') : 'free',
          ...(isRazorpayMode && razorpayConfirmation ? razorpayConfirmation : {}),
          ...(hasTrackField && domainTrack.trim() ? { domainTrack: domainTrack.trim() } : {}),
          ...(hasConceptField && projectConcept.trim() ? { projectConcept: projectConcept.trim() } : {}),
          submissionDriveUrl: showDriveInputOnRegister ? submissionDriveUrl.trim() : '',
          customAnswers: customAnswersList,
          ...(winnerBankPayload ? { winnerBankDetails: winnerBankPayload } : {}),
          members: allMembersList.map((m) => ({
            name: m.name,
            email: m.email,
            phonenumber: m.phonenumber || leaderPhone,
            collegeId: m.usn || m.collegeId || '',
            department: m.department || '',
          })),
        };
        res = await registerForEvent(targetEventId, payload);
      }
      const createdTeam = res?.data || res;
      if (!createdTeam) {
        throw new Error('Database did not return a valid confirmed registration.');
      }

      if (requiresWinnerBank && createdTeam?.winnerBankDetails?.accountNumberLast4 && (bankChoiceMode === 'new' ? saveNewBankToProfile : false || !hasSavedBank)) {
        try {
          const cachedUser = JSON.parse(localStorage.getItem('eventhub_user') || '{}');
          cachedUser.savedPayoutBank = {
            accountHolderName: createdTeam.winnerBankDetails.accountHolderName,
            accountNumberLast4: createdTeam.winnerBankDetails.accountNumberLast4,
            ifscCode: createdTeam.winnerBankDetails.ifscCode,
            bankName: createdTeam.winnerBankDetails.bankName || '',
          };
          localStorage.setItem('eventhub_user', JSON.stringify(cachedUser));
        } catch {}
      }

      const regNumber =
        createdTeam?.registrationNumber ||
        `REG-${Date.now().toString().slice(-6)}-${Math.floor(1000 + Math.random() * 9000)}`;

      const populatedEventObj =
        typeof createdTeam?.eventId === 'object' && createdTeam.eventId?.title
          ? createdTeam.eventId
          : {
              _id: targetEventId,
              title: event.title,
              venue: event.venue || sourceEv?.venue || 'Main Campus Hall',
              startDate: event.startDate || sourceEv?.startDate,
              endDate: event.endDate || sourceEv?.endDate,
              registrationFee: initialRegistrationFee,
              paymentUpiId,
              submissionSettings,
              formConfiguration: formConfig,
            };

      const derivedStatusLabel =
        createdTeam.registrationStatus === 'confirmed'
          ? `Roster Finalized (${allMembersList.length}/${allMembersList.length} Verified)`
          : createdTeam.paymentStatus === 'pending' && initialRegistrationFee > 0
            ? 'Payment Verification Pending'
            : createdTeam.submissionStatus === 'awaiting_submission'
              ? 'Payment Verified • Submit PPT'
              : createdTeam.submissionStatus === 'pending'
                ? 'PPT Under Review'
                : 'Registration Pending';

      const newTeam = {
        ...createdTeam,
        id: createdTeam._id || createdTeam.id || targetEventId,
        _id: createdTeam._id || createdTeam.id || targetEventId,
        name: createdTeam.teamName || effectiveTeamName,
        event: populatedEventObj.title || event.title,
        eventId: populatedEventObj,
        role: 'Team Lead',
        members: createdTeam.members || allMembersList,
        status: derivedStatusLabel,
        registrationNumber: regNumber,
        registeredAt: new Date().toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }),
        domainTrack: createdTeam.domainTrack || (hasTrackField ? domainTrack : ''),
        projectConcept: createdTeam.projectConcept || (hasConceptField ? projectConcept : ''),
      };

      const newEventPass = {
        id: createdTeam._id || event._id || event.id || Date.now(),
        eventId: String(targetEventId),
        day: event.day || new Date().getDate(),
        month: event.month || 'NOV',
        weekday: event.weekday || 'TUE',
        dateStr: event.dateStr || event.date || 'Campus Event',
        title: populatedEventObj.title || event.title,
        category: event.category || 'General',
        organizer: event.organizer || 'EventHub',
        time: event.time || '10:00 AM',
        venue: populatedEventObj.venue || event.venue || 'Main Campus Hall',
        gate: 'Gate 1 • Main Hall',
        ticketId: regNumber,
        qrCodeVal: createdTeam?.qrCode || '',
        status: derivedStatusLabel,
        registrationStatus: createdTeam?.registrationStatus || 'pending',
        paymentStatus: createdTeam?.paymentStatus || 'not_required',
        submissionStatus: createdTeam?.submissionStatus || 'not_required',
        attendanceRequired: 'Roll Call & ID Check',
        prerequisites: 'Student ID',
        teamName: createdTeam.teamName || effectiveTeamName,
        teamRole: 'Team Lead',
        rawTeam: newTeam,
      };

      setIsSubmitting(false);
      onRegisterSuccess(newTeam, newEventPass);
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      const serverMsg = err.response?.data?.message || err.message || 'Failed to complete registration in database. Please try again.';
      setErrorMsg(serverMsg);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/45 backdrop-blur-xs animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200/90 shadow-2xl flex flex-col overflow-hidden max-h-[92dvh] sm:max-h-[88vh] bg-white text-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ================= LIGHTWEIGHT HEADER ================= */}
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF6B00] shadow-2xs">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                {isIndividualEvent ? 'Event Registration' : 'Team Registration'}
              </h2>
              <p className="text-[11px] text-slate-500">
                {isIndividualEvent
                  ? 'Register your entry & generate your pass'
                  : 'Register team roster & generate entry passes'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ================= FORM BODY (SCROLLABLE) ================= */}
        <form ref={formBodyRef} onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4 no-scrollbar">
          {/* Compact Clean Event Strip */}
          <div className="px-3.5 py-2.5 rounded-xl bg-orange-50/70 border border-orange-100 flex items-center justify-between gap-3 text-xs">
            <div className="min-w-0 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#FF6B00] flex-shrink-0"></span>
              <div className="truncate">
                <span className="font-bold text-slate-900 block truncate">{event.title}</span>
                <span className="text-[10.5px] text-slate-500 flex items-center gap-2 mt-0.5">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {event.date || event.dateStr || '12 Dec 2026'}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {event.venue || 'Campus Center'}
                  </span>
                </span>
              </div>
            </div>

            <div className="text-right flex-shrink-0">
              <span className="text-[10px] font-semibold text-emerald-700 bg-white px-2 py-0.5 rounded-md border border-emerald-200 block shadow-2xs">
                {isIndividualEvent ? 'Solo Entry' : `${minMembers}–${maxMembers} Members`}
              </span>
              <span className="text-[10px] text-slate-600 mt-0.5 block font-semibold">
                {initialRegistrationFee > 0 ? `Reg Fee: ₹${initialRegistrationFee}` : 'Free Entry'}
                {finalParticipationFee > 0 ? ` (+₹${finalParticipationFee} after shortlist)` : ''}
              </span>
            </div>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div role="alert" aria-live="polite" className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-2 animate-view-fade">
              <div className="flex items-center gap-2 min-w-0">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                <span className="font-medium">{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="p-0.5 rounded hover:bg-red-100 text-red-500 cursor-pointer flex-shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* 1. Team / Category Identity */}
          {(!isIndividualEvent || hasTrackField || hasConceptField) && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <span>
                  {isIndividualEvent ? 'Category & Entry Details' : 'Team & Track Details'}
                </span>
              </h3>

              <div className={`grid grid-cols-1 ${!isIndividualEvent && hasTrackField ? 'sm:grid-cols-2' : ''} gap-2.5`}>
                {!isIndividualEvent && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Team Name <span className="text-[#FF6B00]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={teamName}
                      onChange={(e) => setTeamName(e.target.value)}
                      placeholder="e.g. Cyber Knights / XI Strikers"
                      className="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] transition-colors"
                    />
                  </div>
                )}

                {hasTrackField && (
                  <div>
                    <label className="block text-[11px] font-medium text-slate-700 mb-1">
                      Track / Category <span className="text-[#FF6B00]">*</span>
                    </label>
                    <select
                      value={domainTrack}
                      onChange={(e) => setDomainTrack(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] cursor-pointer transition-colors"
                    >
                      {facultyTracks.map((track) => (
                        <option key={track} value={track}>
                          {track}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {hasConceptField && (
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    Project Concept{' '}
                    {isConceptRequired ? (
                      <span className="text-[#FF6B00]">*</span>
                    ) : (
                      <span className="text-slate-400">(Optional)</span>
                    )}
                  </label>
                  <textarea
                    rows={2}
                    required={isConceptRequired}
                    value={projectConcept}
                    onChange={(e) => setProjectConcept(e.target.value)}
                    placeholder="Briefly describe what your team proposes to build..."
                    className="w-full px-3 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] resize-none transition-colors"
                  />
                </div>
              )}
            </div>
          )}

          {/* 2. Participant / Team Leader (Compact Verified Card) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900">
                {isIndividualEvent ? 'Participant (You)' : 'Team Leader (You)'}
              </h3>
              <span className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                Verified
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-black overflow-hidden flex items-center justify-center flex-shrink-0">
                  <img
                    src={
                      student?.profilePicture?.url ||
                      (typeof student?.profilePicture === 'string' ? student.profilePicture : '') ||
                      student?.avatar ||
                      student?.avatarUrl ||
                      '/default-avatar.png'
                    }
                    alt={student?.name || 'Team Leader'}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/default-avatar.png';
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {student?.name || 'Arjun Kumar'}
                    </p>
                    {student?.usn && !/^[+]?[0-9]{10,15}$/.test(student.usn) && (
                      <span className="text-[10px] font-mono text-[#FF6B00] font-semibold">
                        {student.usn}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">
                    {student?.email || 'student@college.edu'} • {student?.collegename || 'Campus'}
                  </p>
                </div>
              </div>

              <div className="w-full sm:w-44 flex-shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                <label className="block text-[10px] font-medium text-slate-600 mb-0.5">
                  Phone Number <span className="text-[#FF6B00]">*</span>
                </label>
                <input
                  type="tel"
                  required
                  value={leaderPhone}
                  onChange={(e) => setLeaderPhone(e.target.value)}
                  placeholder="10-digit number"
                  className="w-full px-2.5 py-1 rounded-lg text-xs font-mono border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>

            {/* College ID Card Status or Upload Box */}
            {hasProfileIdCard ? (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200/90 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span className="font-semibold text-[11px]">
                    College ID Card Verified (Linked from profile)
                  </span>
                </div>
                {student?.idCard?.url && (
                  <a
                    href={student.idCard.url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-emerald-700 hover:text-emerald-900 text-[10.5px] font-bold underline"
                  >
                    View
                  </a>
                )}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-orange-50/80 border border-orange-200/90 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-[#FF6B00]" />
                    College ID Card Required (One-time Upload)
                  </span>
                  <span className="text-[9.5px] text-[#FF6B00] bg-orange-100 font-bold px-2 py-0.5 rounded-full">
                    Saves to Profile
                  </span>
                </div>
                <p className="text-[10.5px] text-slate-600 leading-snug">
                  No ID card was found in your profile. Attach your student ID card image (PNG/JPG) here to complete this registration and save it to your profile for future events.
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <input
                    type="file"
                    id="team-leader-idcard-input"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        try {
                          const compressed = await prepareConstrainedImage(f, { maxKB: 200, maxWidth: 960, maxHeight: 960 });
                          setSelectedIdCardFile(compressed);
                          setErrorMsg('');
                        } catch (err) {
                          setSelectedIdCardFile(null);
                          setErrorMsg(err?.message || 'ID card image must not exceed 200KB.');
                          e.target.value = '';
                        }
                      }
                    }}
                  />
                  <label
                    htmlFor="team-leader-idcard-input"
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-orange-100/50 text-[#FF6B00] border border-orange-300 text-xs font-semibold cursor-pointer shadow-2xs flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[200px]">
                      {selectedIdCardFile ? selectedIdCardFile.name : 'Choose ID Card File'}
                    </span>
                  </label>
                  {selectedIdCardFile && (
                    <span className="text-[10.5px] text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                      Ready to submit
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Registration Fee Payment (Razorpay Checkout OR Manual UPI Screenshot) */}
          {initialRegistrationFee > 0 && (
            <div className="p-3.5 rounded-xl border border-orange-200 bg-orange-50/50 space-y-2.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-orange-200/70">
                <span className="text-xs font-bold text-slate-900">
                  {isRazorpayMode ? 'Instant Online Payment (Razorpay)' : 'Initial Registration Fee Payment'}{' '}
                  <span className="text-[#FF6B00]">*</span>
                </span>
                <span className="text-xs font-mono font-extrabold text-[#FF6B00] bg-white px-2.5 py-0.5 rounded-full border border-orange-200">
                  ₹{initialRegistrationFee}
                </span>
              </div>

              {isRazorpayMode ? (
                <div className="p-2.5 rounded-lg bg-white border border-emerald-200 text-[11px] text-slate-700 leading-relaxed">
                  Click <strong>Pay ₹{initialRegistrationFee} &amp; Register</strong> below to pay securely via UPI, Cards, or Netbanking through Razorpay. Your registration &amp; QR pass verify automatically right after payment.
                </div>
              ) : (
                <>
                  {(paymentQrUrl || paymentUpiId) && (
                    <div className="p-3 rounded-xl bg-white border border-orange-200/80 space-y-2.5">
                      {paymentQrUrl && (
                        <div className="flex flex-col sm:flex-row items-center gap-3">
                          <div className="preserve-light-surface p-2 rounded-xl bg-white border border-slate-200 shadow-2xs flex-shrink-0">
                            <img
                              src={paymentQrUrl}
                              alt="Scan to pay UPI QR"
                              className="w-36 h-36 object-contain rounded-lg"
                            />
                          </div>
                          <div className="space-y-1.5 text-center sm:text-left">
                            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FF6B00] bg-orange-50 px-2.5 py-0.5 rounded-full border border-orange-200">
                              <QrCode className="w-3.5 h-3.5" />
                              <span>Scan QR &amp; Pay ₹{initialRegistrationFee}</span>
                            </div>
                            <p className="text-[11px] text-slate-600 leading-snug">
                              Scan with GPay, PhonePe, Paytm, or any UPI app, then enter the 12-digit UTR &amp; upload your payment screenshot below.
                            </p>
                            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                              <a
                                href={paymentQrUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FF6B00] hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Open Full QR Image</span>
                              </a>
                              <button
                                type="button"
                                onClick={handleShareQr}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-[#FF6B00] bg-orange-50 hover:bg-orange-100/80 px-2.5 py-1 rounded-lg border border-orange-200 transition-colors cursor-pointer"
                              >
                                {qrShared ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-emerald-700">QR Link Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Share2 className="w-3 h-3 text-[#FF6B00]" />
                                    <span>Share QR</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      {paymentUpiId && (
                        <div className="px-3 py-2 rounded-lg bg-orange-50/50 border border-orange-200/60 text-[11px] flex items-center justify-between gap-2">
                          <span className="text-slate-600 font-medium">Official UPI ID:</span>
                          <span className="font-mono font-bold text-slate-900 select-all">{paymentUpiId}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {finalParticipationFee > 0 && (
                    <p className="text-[11px] text-slate-600 leading-snug">
                      Note: Separate PPT/Final round fee of <strong>₹{finalParticipationFee}</strong> applies only after your PPT is shortlisted.
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        12-Digit UPI UTR / Transaction ID <span className="text-[#FF6B00]">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={12}
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="e.g., 412345678901"
                        className="w-full px-3 py-1.5 rounded-lg text-xs font-mono border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Payment Proof Screenshot <span className="text-[#FF6B00]">*</span>
                      </label>
                      <input
                        type="file"
                        id="team-payment-proof-input"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (f) {
                            try {
                              const compressed = await prepareConstrainedImage(f, { maxKB: 250, maxWidth: 1080, maxHeight: 1080 });
                              setPaymentScreenshotFile(compressed);
                              setErrorMsg('');
                            } catch (err) {
                              setPaymentScreenshotFile(null);
                              setErrorMsg(err?.message || 'Payment screenshot must not exceed 250KB.');
                              e.target.value = '';
                            }
                          }
                        }}
                      />
                      <label
                        htmlFor="team-payment-proof-input"
                        className="w-full px-3 py-1.5 rounded-lg bg-white hover:bg-orange-50 text-slate-700 border border-slate-300 text-xs font-semibold cursor-pointer flex items-center gap-1.5 transition-colors"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
                        <span className="truncate">
                          {paymentScreenshotFile ? paymentScreenshotFile.name : 'Upload Screenshot'}
                        </span>
                      </label>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Project Presentation / PPT Submission (Google Drive Link Only — Gated After Payment When Fee > 0) */}
          {isPptRequired && (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 gap-2">
                <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-[#FF6B00]" />
                  <span>
                    Project Concept / PPT Submission {showDriveInputOnRegister && <span className="text-[#FF6B00]">*</span>}
                  </span>
                </span>
                <span className="text-[10px] text-[#FF6B00] bg-orange-100 font-bold px-2 py-0.5 rounded-full whitespace-nowrap">
                  Google Drive Only
                </span>
              </div>

              {(submissionSettings?.organiserNote || submissionSettings?.facultyNote) && (
                <p className="text-[11px] text-slate-600 italic break-words [overflow-wrap:anywhere] whitespace-pre-line">
                  &quot;{submissionSettings.organiserNote || submissionSettings.facultyNote}&quot;
                </p>
              )}

              {/* Demo PPT Template Download Button */}
              {submissionSettings?.demoDocument?.url && (
                <div className="p-2.5 rounded-xl bg-orange-50/80 border border-orange-200/90 flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-[#FF6B00]" />
                    <span className="text-xs font-semibold text-slate-800">
                      Official Demo PPT Template Available
                    </span>
                  </div>
                  <a
                    href={submissionSettings.demoDocument.url}
                    target="_blank"
                    rel="noreferrer"
                    download
                    className="px-2.5 py-1 rounded-lg bg-[#FF6B00] hover:bg-[#e05e00] text-white text-[11px] font-bold shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    Download Demo PPT
                  </a>
                </div>
              )}

              {showDriveInputOnRegister ? (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FF6B00]">
                    <LinkIcon className="w-3.5 h-3.5" />
                    <span>Google Drive Link</span>
                  </div>
                  <input
                    type="url"
                    required
                    value={submissionDriveUrl}
                    onChange={(e) => setSubmissionDriveUrl(e.target.value)}
                    placeholder="https://drive.google.com/file/d/... (Paste Google Drive URL)"
                    className="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                  />
                  <p className="text-[10px] text-slate-400">
                    Make sure Google Drive sharing permissions are set to &quot;Anyone with the link can view&quot;.
                  </p>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900 leading-relaxed">
                  <strong>PPT Unlocks After Payment Verification:</strong> Complete initial registration and pay ₹{initialRegistrationFee}. Once the organizer or coordinator verifies your payment, the <strong>Google Drive Presentation Link</strong> upload box will unlock automatically in your Dashboard &amp; Pass view.
                </div>
              )}
            </div>
          )}

          {/* Custom Form Questions (Configured by Organizer) */}
          {Array.isArray(event?.customQuestions) && event.customQuestions.length > 0 && (
            <div className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
              <h3 className="text-xs font-bold text-slate-900">
                Additional Application Details
              </h3>
              <div className="space-y-2.5">
                {event.customQuestions.map((q, idx) => {
                  const qKey = q.id || q._id || `q-${idx}`;
                  return (
                    <div key={qKey} className="space-y-1">
                      {q.type === 'checkbox' ? (
                        <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 bg-slate-50/50 cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={Boolean(customAnswers[qKey])}
                            onChange={(e) => handleCustomAnswerChange(qKey, e.target.checked)}
                            className="w-4 h-4 rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00]"
                          />
                          <span className="text-[11px] font-semibold text-slate-700">
                            {q.label} {q.required && <span className="text-[#FF6B00]">*</span>}
                          </span>
                        </label>
                      ) : (
                        <>
                          <label className="block text-[11px] font-semibold text-slate-700">
                            {q.label} {q.required && <span className="text-[#FF6B00]">*</span>}
                          </label>
                          {q.type === 'select' && Array.isArray(q.options) && q.options.length > 0 ? (
                            <select
                              value={customAnswers[qKey] || ''}
                              onChange={(e) => handleCustomAnswerChange(qKey, e.target.value)}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                            >
                              <option value="">-- Select Option --</option>
                              {q.options.map((opt, oIdx) => (
                                <option key={oIdx} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : q.type === 'textarea' ? (
                            <textarea
                              rows={2}
                              value={customAnswers[qKey] || ''}
                              onChange={(e) => handleCustomAnswerChange(qKey, e.target.value)}
                              placeholder={`Enter ${q.label}...`}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] resize-none"
                            />
                          ) : (
                            <input
                              type="text"
                              value={customAnswers[qKey] || ''}
                              onChange={(e) => handleCustomAnswerChange(qKey, e.target.value)}
                              placeholder={`Enter ${q.label}...`}
                              className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                            />
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Winner Prize Payout Bank Details (Shown only when faculty enabled it for prize events) */}
          {requiresWinnerBank && (
            <div className="p-3.5 rounded-xl border border-orange-200 bg-orange-50/40 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-bold text-slate-900">
                  Prize Payout Bank Details <span className="text-[#FF6B00]">*</span>
                </h3>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-orange-200 text-[#FF6B00]">
                  {hasSavedBank ? 'Saved Profile Account Available' : 'Encrypted • Saves to Profile'}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-600 leading-snug">
                Requested by the event organiser solely to disburse winning cash prizes securely.
              </p>

              {hasSavedBank && (
                <div className="space-y-2">
                  <label
                    className={`p-3 rounded-xl border flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                      bankChoiceMode === 'saved'
                        ? 'bg-emerald-50/80 border-emerald-300 ring-1 ring-emerald-200'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="radio"
                        name="winner-bank-choice"
                        checked={bankChoiceMode === 'saved'}
                        onChange={() => setBankChoiceMode('saved')}
                        className="mt-0.5 text-emerald-600 cursor-pointer"
                      />
                      <div className="min-w-0 text-xs">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5 flex-wrap">
                          <span>Use Saved Bank Account</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-700 font-semibold">
                            Default
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-slate-700 mt-0.5">
                          {savedProfileBank.accountHolderName} • {savedProfileBank.bankName ? `${savedProfileBank.bankName} • ` : ''}
                          A/C ••••{savedProfileBank.accountNumberLast4} • IFSC {savedProfileBank.ifscCode}
                        </p>
                      </div>
                    </div>
                  </label>

                  <label
                    className={`p-2.5 rounded-xl border flex items-center gap-2.5 cursor-pointer text-xs font-semibold transition-colors ${
                      bankChoiceMode === 'new'
                        ? 'bg-white border-[#FF6B00] ring-1 ring-orange-200 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name="winner-bank-choice"
                      checked={bankChoiceMode === 'new'}
                      onChange={() => setBankChoiceMode('new')}
                      className="text-[#FF6B00] cursor-pointer"
                    />
                    <span>Use a Different Bank Account</span>
                  </label>
                </div>
              )}

              {(!hasSavedBank || bankChoiceMode === 'new') && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Account Holder Name <span className="text-[#FF6B00]">*</span>
                      </label>
                      <input
                        type="text"
                        value={winnerAccountHolder}
                        onChange={(e) => setWinnerAccountHolder(e.target.value)}
                        placeholder="Name as on bank passbook"
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Bank Name (Optional)
                      </label>
                      <input
                        type="text"
                        value={winnerBankName}
                        onChange={(e) => setWinnerBankName(e.target.value)}
                        placeholder="e.g., State Bank of India"
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        Bank Account Number <span className="text-[#FF6B00]">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={winnerAccountNumber}
                        onChange={(e) => setWinnerAccountNumber(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="9 to 18 digit account no."
                        maxLength={18}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        IFSC Code <span className="text-[#FF6B00]">*</span>
                      </label>
                      <input
                        type="text"
                        value={winnerIfscCode}
                        onChange={(e) => setWinnerIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        placeholder="e.g., SBIN0001234"
                        maxLength={11}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono uppercase border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                  </div>

                  {hasSavedBank && (
                    <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={saveNewBankToProfile}
                        onChange={(e) => setSaveNewBankToProfile(e.target.checked)}
                        className="w-3.5 h-3.5 text-[#FF6B00] rounded cursor-pointer"
                      />
                      <span>Update this as my saved profile bank account for future registrations</span>
                    </label>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Food Pass & Gate QR Pass Notice */}
          {(event?.isMealDistributionEnabled !== false || event?.isPassGenerationEnabled !== false) && (
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-2.5 text-xs text-amber-900">
              <UtensilsCrossed className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">
                  {event?.isMealDistributionEnabled !== false && event?.isPassGenerationEnabled !== false
                    ? 'Meal Passes & QR Hall Pass'
                    : event?.isMealDistributionEnabled !== false
                      ? 'Meals & Food Passes Included'
                      : 'QR Gate Hall Pass'}
                </span>
                <p className="text-[11px] text-amber-800 mt-0.5 leading-snug">
                  {event?.isPassGenerationEnabled !== false
                    ? `Once your registration${initialRegistrationFee > 0 ? ' and payment' : ''} is confirmed, your Registration ID and QR Hall Pass${event?.isMealDistributionEnabled !== false ? ' (with meal pass eligibility)' : ''} will be emailed to the registered leader email.`
                    : 'Meals/food tokens will be available during the event once your registration is confirmed by organizers.'}
                </p>
              </div>
            </div>
          )}

          {/* 3. Team Members (Only for Team / Squad Events) */}
          {!isIndividualEvent && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900">
                  Team Members ({totalMemberCount}/{maxMembers})
                </h3>
                <span className="text-[10.5px] text-slate-400">
                  {minMembers} to {maxMembers} members allowed
                </span>
              </div>

              {totalMemberCount < maxMembers && (
                <button
                  type="button"
                  onClick={handleAddMember}
                  className="px-2.5 py-1 rounded-lg text-xs font-semibold text-[#FF6B00] bg-orange-50 hover:bg-[#FF6B00] hover:text-white border border-orange-200 transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Add Teammate</span>
                </button>
              )}
            </div>

            <div className="space-y-2.5">
              {members.map((member, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]"></span>
                      <span>Teammate #{idx + 2}</span>
                    </span>

                    <div className="flex items-center gap-2">
                      {members.length > minMembers - 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(idx)}
                          className="text-slate-400 hover:text-red-500 p-1 rounded transition-colors cursor-pointer"
                          title="Remove teammate"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <input
                        type="text"
                        required
                        value={member.name}
                        onChange={(e) => handleMemberChange(idx, 'name', e.target.value)}
                        placeholder="Full Name *"
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>

                    <div>
                      <input
                        type="text"
                        required={requireTeammateUsn}
                        value={member.usn}
                        onChange={(e) => handleMemberChange(idx, 'usn', e.target.value.toUpperCase())}
                        placeholder={requireTeammateUsn ? 'USN / Roll No *' : 'USN / Roll No (Optional)'}
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs font-mono uppercase border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>

                    <div>
                      <input
                        type="email"
                        required
                        value={member.email}
                        onChange={(e) => handleMemberChange(idx, 'email', e.target.value)}
                        placeholder="College Email *"
                        className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-slate-200 bg-slate-50/50 hover:bg-white focus:bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          )}

          {/* 4. Simple Declaration Checkbox */}
          <div className="pt-2">
            <label className="flex items-start gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={agreedTerms}
                onChange={(e) => setAgreedTerms(e.target.checked)}
                className="mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00] cursor-pointer"
              />
              <span className="text-[11px] text-slate-500 leading-tight">
                {isIndividualEvent
                  ? 'I confirm that I am an enrolled student and agree to event rules and campus guidelines.'
                  : 'All team members are enrolled students and agree to event rules and campus guidelines.'}
              </span>
            </label>
          </div>
        </form>

        {/* ================= STICKY BOTTOM ERROR BAR ================= */}
        {errorMsg && (
          <div role="alert" aria-live="polite" className="px-5 py-2.5 bg-red-50 border-t border-red-200 text-red-700 text-xs flex items-center justify-between gap-2 flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
              <span className="font-semibold truncate" title={errorMsg}>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={scrollFormToTop}
              className="text-[11px] font-bold text-red-700 hover:text-red-900 underline whitespace-nowrap cursor-pointer flex-shrink-0"
            >
              View top ↑
            </button>
          </div>
        )}

        {/* ================= LIGHTWEIGHT FOOTER ================= */}
        <div className="px-4 sm:px-5 py-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between gap-2.5 sm:gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] disabled:opacity-50 text-white transition-all shadow-xs flex items-center gap-1.5 cursor-pointer active:scale-[0.98]"
          >
            {isSubmitting ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                <span>Generating Passes...</span>
              </>
            ) : (
              <>
                <span>
                  {isRazorpayMode ? `Pay ₹${initialRegistrationFee} & Register` : 'Complete Registration'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
