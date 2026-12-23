import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Calendar,
  MapPin,
  Users,
  UserPlus,
  FileText,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Settings,
  Upload,
  Image,
  Info,
  Layers,
  Tag,
  HelpCircle,
  Check,
  Building2,
  Award,
  FileUp,
  Sliders,
  IndianRupee,
  UtensilsCrossed,
  Bot,
  Download,
  Link,
  QrCode
} from 'lucide-react';
import { createEventApi, fetchEventById, updateEventApi } from '../../api/events';
import { prepareConstrainedImage } from '../../utils/imageCompressor';
import { getRulebookDownloadUrl } from '../../utils/safeUrl';

const parseBoolFlag = (val, fallback) => {
  if (val === undefined || val === null) return fallback;
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (clean === 'false' || clean === '0' || clean === 'no') return false;
    if (clean === 'true' || clean === '1' || clean === 'yes') return true;
  }
  return Boolean(val);
};

// Canonical Categories directly matching backend Mongoose EventSchema & Joi validator
const DB_CATEGORIES = [
  { id: 'Hackathon', label: 'Hackathon', desc: 'Code sprint, hackathons & prototype builds' },
  { id: 'Technical', label: 'Technical', desc: 'Technical symposiums, coding & design contests' },
  { id: 'Workshop', label: 'Workshop', desc: 'Hands-on practical training & bootcamps' },
  { id: 'Seminar', label: 'Seminar', desc: 'Guest lectures, keynotes & academic talks' },
  { id: 'Cultural', label: 'Cultural', desc: 'Arts, music, drama & fest celebrations' },
  { id: 'Sports', label: 'Sports', desc: 'Inter-department athletic tournaments' },
  { id: 'Other', label: 'Other', desc: 'Special campus initiatives' },
];

const COMMON_DEPARTMENTS = [
  'AIML',
  'CSE',
  'ISE',
  'ECE',
  'EEE',
  'MECH',
  'CIVIL',
  'MBA',
  'MCA',
  'BASIC SCIENCES',
  'CAMPUS WIDE',
];

const PRESET_RULES = [
  'All participants must carry their student ID cards.',
  'Participants must report to the venue 15 minutes before the scheduled start time.',
  'Mandatory attendance roll call required at the allocated gate scanner.',
  'Strict anti-plagiarism and originality verification enforced for code/artifacts.',
  'Use of unauthorized hardware or software tools will lead to immediate disqualification.',
];

const PRESET_RULES_BY_CATEGORY = {
  Hackathon: PRESET_RULES,
  Technical: [
    'All participants must carry their student ID cards.',
    'Participants must report to the venue 15 minutes before the scheduled start time.',
    'Mandatory attendance roll call required at the allocated gate scanner.',
    'Mobile phones and unauthorized reference material are prohibited unless permitted.',
    'Judge and quizmaster decisions are final and binding.',
  ],
  Sports: [
    'All squad members must carry valid college ID cards for ground verification.',
    'Teams must report to the ground/court 20 minutes before match time (walkover after 10 min delay).',
    'Proper sports attire and footwear are mandatory for all players.',
    'Standard tournament rules apply; umpire/referee decisions are final.',
  ],
  Cultural: [
    'All participants must carry their college ID cards.',
    'Performers must report backstage 30 minutes prior to their slot.',
    'Audio tracks or stage props must be submitted to coordinators before the event.',
    'Decorum and campus guidelines must be strictly maintained during performances.',
  ],
  Workshop: [
    'All attendees must carry their student ID cards.',
    'Check-in via QR gate scanner is mandatory to receive participation certificates.',
    'Participants should arrive 15 minutes early for system/lab setup.',
    'Bring your laptop & charger if required by the instructor.',
  ],
  Seminar: [
    'All attendees must carry their student ID cards.',
    'Please arrive at the auditorium 15 minutes before the session begins.',
    'QR check-in attendance is required for E-Certificate eligibility.',
    'Maintain auditorium etiquette and keep phones on silent mode.',
  ],
  Other: PRESET_RULES,
};

const EVENT_TEMPLATES = [
  {
    id: 'hackathon',
    label: 'Hackathon / Tech Sprint',
    badge: 'Team · 2–4',
    category: 'Hackathon',
    participationType: 'Team',
    minTeamSize: 2,
    maxTeamSize: 4,
    maxParticipants: 100,
    hasPrizes: true,
    requireSubmissionDoc: false,
    collectDomainTrack: true,
    tracks: ['AI & ML', 'Web / App Dev', 'FinTech / Open Innovation'],
    collectProjectConcept: true,
    requireProjectConcept: false,
    customQuestions: [],
    venueHint: 'Tech Park Innovation Complex, Hall 4',
    descHint:
      'Join us for a hands-on team hackathon. Build innovative prototypes, pitch to industry mentors, and compete for cash prizes & certificates.',
  },
  {
    id: 'cricket',
    label: 'Cricket / Team Sport',
    badge: 'Squad · 11–15',
    category: 'Sports',
    participationType: 'Team',
    minTeamSize: 11,
    maxTeamSize: 15,
    maxParticipants: 32,
    hasPrizes: true,
    requireSubmissionDoc: false,
    collectDomainTrack: false,
    tracks: [],
    collectProjectConcept: false,
    requireProjectConcept: false,
    customQuestions: [
      {
        id: 'q-sport-cat',
        label: 'Team Division / Category',
        type: 'select',
        options: ['Men', 'Women'],
        optionsText: 'Men, Women',
        required: true,
      },
      {
        id: 'q-captain-jersey',
        label: 'Captain Jersey Size & Playing Notes',
        type: 'text',
        options: [],
        required: false,
      },
    ],
    venueHint: 'Main College Cricket Ground',
    descHint:
      'Inter-department / inter-college tournament. Register your complete squad (playing XI + substitutes), complete captain check-in, and view fixture updates.',
  },
  {
    id: 'quiz',
    label: 'Quiz / Debate Contest',
    badge: 'Team · 2–3',
    category: 'Technical',
    participationType: 'Team',
    minTeamSize: 2,
    maxTeamSize: 3,
    maxParticipants: 80,
    hasPrizes: true,
    requireSubmissionDoc: false,
    collectDomainTrack: true,
    tracks: ['General Tech Quiz', 'Coding & Aptitude', 'Science & GK'],
    collectProjectConcept: false,
    requireProjectConcept: false,
    customQuestions: [],
    venueHint: 'Auditorium / Seminar Hall 2',
    descHint:
      'Fast-paced multi-round quiz competition testing speed, logic, and domain knowledge. Register solo or with your quiz partner.',
  },
  {
    id: 'workshop',
    label: 'Workshop / Seminar',
    badge: 'Solo · Individual',
    category: 'Workshop',
    participationType: 'Individual',
    minTeamSize: 1,
    maxTeamSize: 1,
    maxParticipants: 150,
    hasPrizes: false,
    requireSubmissionDoc: false,
    collectDomainTrack: false,
    tracks: [],
    collectProjectConcept: false,
    requireProjectConcept: false,
    customQuestions: [
      {
        id: 'q-laptop',
        label: 'Will you bring your own laptop?',
        type: 'select',
        options: ['Yes', 'No (Need Lab System)'],
        optionsText: 'Yes, No (Need Lab System)',
        required: true,
      },
    ],
    venueHint: 'CSE / AIML Seminar Hall',
    descHint:
      'Interactive hands-on session led by domain experts. Register individually to reserve your seat and receive your QR entry pass & certificate.',
  },
  {
    id: 'cultural',
    label: 'Cultural / Stage Event',
    badge: 'Group · 2–8',
    category: 'Cultural',
    participationType: 'Team',
    minTeamSize: 2,
    maxTeamSize: 8,
    maxParticipants: 60,
    hasPrizes: true,
    requireSubmissionDoc: false,
    collectDomainTrack: true,
    tracks: ['Group Dance', 'Band / Music', 'Skit & Drama'],
    collectProjectConcept: false,
    requireProjectConcept: false,
    customQuestions: [
      {
        id: 'q-audio-req',
        label: 'Track / Stage Mic Requirements',
        type: 'text',
        options: [],
        required: false,
      },
    ],
    venueHint: 'Main Open-Air Auditorium',
    descHint:
      'Celebrate talent and creativity on stage! Register your act or troupe, share performance requirements, and get your entry pass.',
  },
];

const PRESET_BANNERS = [
  {
    category: 'Hackathon',
    url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=1200&auto=format&fit=crop&q=80',
    label: 'Tech Arena',
  },
  {
    category: 'Technical',
    url: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&auto=format&fit=crop&q=80',
    label: 'Code Matrix',
  },
  {
    category: 'Workshop',
    url: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=1200&auto=format&fit=crop&q=80',
    label: 'Innovation Lab',
  },
  {
    category: 'Cultural',
    url: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=1200&auto=format&fit=crop&q=80',
    label: 'Stage Spotlight',
  },
  {
    category: 'Seminar',
    url: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=1200&auto=format&fit=crop&q=80',
    label: 'Keynote Auditorium',
  },
];

export default function EventFormBuilderModal({
  isOpen,
  onClose,
  onSaveEvent,
  facultyUser,
  initialEvent = null,
  isDark = false,
}) {
  if (!isOpen) return null;

  const isEditMode = Boolean(initialEvent && (initialEvent._id || initialEvent.id));

  // 3-Step Wizard Navigation
  // 1: 'essentials' | 2: 'participation' | 3: 'governance'
  const [activeStep, setActiveStep] = useState('essentials');

  // ==========================================
  // STEP 1: EVENT ESSENTIALS (DB Schema Core)
  // ==========================================
  const [title, setTitle] = useState(initialEvent?.title || '');
  const [description, setDescription] = useState(
    initialEvent?.description ||
      'Join us for an exciting campus event organized by the department. Showcase your skills, collaborate with peers, and win certificates and awards.'
  );
  const [category, setCategory] = useState(initialEvent?.category || 'Hackathon');
  const [otherCategoryDetails, setOtherCategoryDetails] = useState(
    initialEvent?.otherCategoryDetails || ''
  );
  const [department, setDepartment] = useState(
    initialEvent?.department || facultyUser?.department || 'AIML'
  );
  const [venue, setVenue] = useState(
    initialEvent?.venue || 'Tech Park Innovation Complex, Hall 4'
  );
  const [gate, setGate] = useState(initialEvent?.gate || 'Gate 2 • Main Hall');

  // Dates formatting helper (YYYY-MM-DDTHH:mm)
  const formatInputDateTime = (dateObj) => {
    try {
      const d = dateObj ? new Date(dateObj) : new Date();
      if (isNaN(d.getTime())) return '';
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
    } catch {
      return '';
    }
  };

  const defaultStart = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    d.setHours(9, 0, 0, 0);
    return formatInputDateTime(d);
  }, []);

  const defaultEnd = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 8);
    d.setHours(18, 0, 0, 0);
    return formatInputDateTime(d);
  }, []);

  const defaultRegEnd = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    d.setHours(23, 59, 0, 0);
    return formatInputDateTime(d);
  }, []);

  const [startDate, setStartDate] = useState(
    initialEvent?.startDate ? formatInputDateTime(initialEvent.startDate) : defaultStart
  );
  const [endDate, setEndDate] = useState(
    initialEvent?.endDate ? formatInputDateTime(initialEvent.endDate) : defaultEnd
  );
  const [registrationEndDate, setRegistrationEndDate] = useState(
    initialEvent?.registrationEndDate
      ? formatInputDateTime(initialEvent.registrationEndDate)
      : defaultRegEnd
  );

  // Banner selection or upload (Fixed 1280×720 / 16:9 ratio matching hero box on Phone & Laptop)
  const [bannerUrl, setBannerUrl] = useState(() => {
    const raw = initialEvent?.banner?.url || initialEvent?.bannerUrl || '';
    if (!raw) return '';
    const isOldPreset = PRESET_BANNERS.some((p) => raw.includes(p.url.split('?')[0]));
    return isOldPreset ? '' : raw;
  });
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const [bannerSizeNote, setBannerSizeNote] = useState(null);
  const bannerInputRef = useRef(null);

  const handleBannerFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Inspect original dimensions so organizer gets immediate feedback on fixed 16:9 banner size
    const objectUrl = URL.createObjectURL(file);
    const probeImg = new window.Image();
    probeImg.onload = () => {
      const w = probeImg.naturalWidth || 0;
      const h = probeImg.naturalHeight || 0;
      URL.revokeObjectURL(objectUrl);
      if (w > 0 && h > 0) {
        const ratioDiff = Math.abs(w / h - 16 / 9);
        if (ratioDiff <= 0.12 && w >= 960) {
          setBannerSizeNote({
            type: 'ok',
            text: `✓ ${w} × ${h} px (16:9 Fixed Banner — displays identically on Phone & Laptop)`,
          });
        } else {
          setBannerSizeNote({
            type: 'warn',
            text: `Uploaded ${w} × ${h} px. Required fixed banner size is 1280 × 720 px (16:9) so the same banner shows cleanly on both Phone & Laptop without cropping.`,
          });
        }
      }
    };
    probeImg.onerror = () => URL.revokeObjectURL(objectUrl);
    probeImg.src = objectUrl;

    try {
      const compressed = await prepareConstrainedImage(file, {
        maxKB: 200,
        maxWidth: 1280,
        maxHeight: 720,
      });
      setBannerFile(compressed);
      const reader = new FileReader();
      reader.onload = () => {
        setBannerPreview(reader.result);
      };
      reader.readAsDataURL(compressed);
    } catch (err) {
      setBannerSizeNote({
        type: 'warn',
        text: err?.message || 'Banner image must not exceed 200KB.',
      });
      e.target.value = '';
    }
  };

  // ==========================================
  // STEP 2: PARTICIPATION & REGISTRATION SCHEMA
  // ==========================================
  const [participationType, setParticipationType] = useState(
    initialEvent?.participationType || 'Team'
  );
  const [minTeamSize, setMinTeamSize] = useState(initialEvent?.teamSize?.min || 2);
  const [maxTeamSize, setMaxTeamSize] = useState(initialEvent?.teamSize?.max || 4);
  const [maxParticipants, setMaxParticipants] = useState(
    initialEvent?.maxParticipants || 100
  );
  const [eligibility, setEligibility] = useState(
    initialEvent?.eligibility || 'Open to all enrolled undergraduate students'
  );
  const [isPaidEvent, setIsPaidEvent] = useState(
    Boolean(initialEvent?.registrationFee && Number(initialEvent.registrationFee) > 0)
  );
  const [registrationFee, setRegistrationFee] = useState(
    initialEvent?.registrationFee || initialEvent?.submissionSettings?.initialRegistrationFee || 0
  );
  const [paymentUpiId, setPaymentUpiId] = useState(
    initialEvent?.paymentUpiId || ''
  );
  const [paymentHydrated, setPaymentHydrated] = useState(() =>
    !isEditMode || (initialEvent?.paymentUpiId !== undefined && initialEvent?.paymentQrCode !== undefined)
  );
  const [paymentUpiDirty, setPaymentUpiDirty] = useState(false);
  const [paymentQrFile, setPaymentQrFile] = useState(null);
  const [paymentQrPreview, setPaymentQrPreview] = useState(
    initialEvent?.paymentQrCode?.url || ''
  );
  const [removePaymentQrCode, setRemovePaymentQrCode] = useState(false);
  const [prizeTiers, setPrizeTiers] = useState(() => {
    if (Array.isArray(initialEvent?.prizes?.tiers) && initialEvent.prizes.tiers.length > 0) {
      return initialEvent.prizes.tiers.map((t, idx) => ({
        id: `pt-${idx}-${Date.now()}`,
        label: t.label || `Prize #${idx + 1}`,
        amount: t.amount ?? '',
        rewardNote: t.rewardNote || '',
      }));
    }
    const legacy = [];
    if ((Number(initialEvent?.prizes?.first) || 0) > 0) {
      legacy.push({ id: 'pt-1', label: '1st Prize', amount: initialEvent.prizes.first, rewardNote: '' });
    }
    if ((Number(initialEvent?.prizes?.second) || 0) > 0) {
      legacy.push({ id: 'pt-2', label: '2nd Prize', amount: initialEvent.prizes.second, rewardNote: '' });
    }
    if ((Number(initialEvent?.prizes?.third) || 0) > 0) {
      legacy.push({ id: 'pt-3', label: '3rd Prize', amount: initialEvent.prizes.third, rewardNote: '' });
    }
    if (legacy.length > 0) return legacy;
    return [
      { id: 'pt-1', label: '1st Prize', amount: '', rewardNote: '' },
      { id: 'pt-2', label: '2nd Prize', amount: '', rewardNote: '' },
      { id: 'pt-3', label: '3rd Prize', amount: '', rewardNote: '' },
    ];
  });
  const [prizeOtherNote, setPrizeOtherNote] = useState(
    initialEvent?.prizes?.otherNote || ''
  );
  const [collectWinnerBankDetails, setCollectWinnerBankDetails] = useState(
    parseBoolFlag(initialEvent?.collectWinnerBankDetails, false)
  );
  const [hasPrizes, setHasPrizes] = useState(() => {
    if (!isEditMode) return true;
    const pool = Number(initialEvent?.prizes?.totalPool) || 0;
    const hasTiers =
      Array.isArray(initialEvent?.prizes?.tiers) &&
      initialEvent.prizes.tiers.some((t) => Number(t.amount) > 0 || t.rewardNote);
    return pool > 0 || Number(initialEvent?.prizes?.first) > 0 || hasTiers;
  });

  const handleAddPrizeTier = () => {
    const nextIdx = prizeTiers.length + 1;
    const suffix = nextIdx === 1 ? 'st' : nextIdx === 2 ? 'nd' : nextIdx === 3 ? 'rd' : 'th';
    setPrizeTiers((prev) => [
      ...prev,
      { id: `pt-${Date.now()}`, label: `${nextIdx}${suffix} Prize`, amount: '', rewardNote: '' },
    ]);
  };

  const handleUpdatePrizeTier = (id, field, val) => {
    setPrizeTiers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: val } : t))
    );
  };

  const handleRemovePrizeTier = (id) => {
    setPrizeTiers((prev) => prev.filter((t) => t.id !== id));
  };

  // Teammate Form Verification Fields
  const [requireUsn, setRequireUsn] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.requireUsn, true)
  );
  const [requirePhone, setRequirePhone] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.requirePhone, true)
  );
  const [requireDepartment, setRequireDepartment] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.requireDepartment, true)
  );
  const [requireRole, setRequireRole] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.requireRole, true)
  );
  const [collectDomainTrack, setCollectDomainTrack] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.collectDomainTrack, false)
  );
  const [customTracks, setCustomTracks] = useState(() =>
    Array.isArray(initialEvent?.formConfiguration?.tracks)
      ? initialEvent.formConfiguration.tracks.filter(Boolean)
      : []
  );
  const [newTrackInput, setNewTrackInput] = useState('');
  const [collectProjectConcept, setCollectProjectConcept] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.collectProjectConcept, false)
  );
  const [requireProjectConcept, setRequireProjectConcept] = useState(() =>
    parseBoolFlag(initialEvent?.formConfiguration?.requireProjectConcept, false)
  );

  const handleAddTrack = () => {
    const clean = newTrackInput.trim();
    if (!clean) return;
    if (customTracks.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setNewTrackInput('');
      return;
    }
    setCustomTracks((prev) => [...prev, clean]);
    setNewTrackInput('');
  };

  const handleRemoveTrack = (idx) => {
    setCustomTracks((prev) => prev.filter((_, i) => i !== idx));
  };

  // Custom Form Questions (Configured by Organizer)
  const [customQuestions, setCustomQuestions] = useState(() => {
    const rawList = initialEvent?.customQuestions || initialEvent?.formConfiguration?.customQuestions || [];
    return Array.isArray(rawList)
      ? rawList.map((q, i) => ({
          ...q,
          id: q.id || q._id || `q-${i}-${Date.now()}`,
          type: q.type || 'text',
          options: Array.isArray(q.options) ? q.options : [],
          optionsText: Array.isArray(q.options) ? q.options.join(', ') : (q.optionsText || ''),
        }))
      : [];
  });

  const handleAddQuestion = () => {
    setCustomQuestions([
      ...customQuestions,
      {
        id: `q-${Date.now()}`,
        label: '',
        type: 'text',
        options: [],
        optionsText: '',
        required: false,
      },
    ]);
  };

  const handleRemoveQuestion = (id) => {
    setCustomQuestions(customQuestions.filter((q) => q.id !== id));
  };

  const handleUpdateQuestion = (id, field, val) => {
    setCustomQuestions(
      customQuestions.map((q) => (q.id === id ? { ...q, [field]: val } : q))
    );
  };

  // ==========================================
  // STEP 3: RULES, BUDGET & SUBMISSIONS
  // ==========================================
  const [totalEventBudget, setTotalEventBudget] = useState(() => {
    return Number(initialEvent?.budget?.totalAllocated ?? initialEvent?.budget ?? 0);
  });

  const [budgetCategories, setBudgetCategories] = useState(() => {
    if (initialEvent?.budget?.categories && Array.isArray(initialEvent?.budget?.categories) && initialEvent.budget.categories.length > 0) {
      return initialEvent.budget.categories.map((c) => ({
        name: c.name,
        allocated: Number(c.allocatedAmount ?? c.allocated ?? 0),
      }));
    }
    return [
      { name: 'Food', allocated: 0 },
      { name: 'Printing', allocated: 0 },
      { name: 'Prizes', allocated: 0 },
      { name: 'Equipment', allocated: 0 },
      { name: 'Logistics', allocated: 0 },
      { name: 'Decoration', allocated: 0 },
    ];
  });

  const [budgetHydrated, setBudgetHydrated] = useState(() =>
    !isEditMode || (initialEvent?.budget !== undefined && initialEvent?.budget !== null)
  );
  const [budgetDirty, setBudgetDirty] = useState(false);

  const handleBudgetCategoryChange = (index, value) => {
    const num = Math.max(0, Number(value) || 0);
    setBudgetDirty(true);
    setBudgetCategories((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], allocated: num };
      return copy;
    });
  };

  const totalAllocatedSum = budgetCategories.reduce((sum, c) => sum + (c.allocated || 0), 0);
  const unallocatedBuffer = Math.max(0, totalEventBudget - totalAllocatedSum);
  const isBudgetOverAllocated = totalAllocatedSum > totalEventBudget;

  // Abstract / Pitch Deck Requirement (Google Drive Only)
  const [requireSubmissionDoc, setRequireSubmissionDoc] = useState(() =>
    parseBoolFlag(initialEvent?.submissionSettings?.isRequired, false)
  );
  const [submissionNote, setSubmissionNote] = useState(() =>
    isEditMode
      ? (initialEvent?.submissionSettings?.organiserNote ?? initialEvent?.submissionSettings?.facultyNote ?? '')
      : (initialEvent?.submissionSettings?.organiserNote || initialEvent?.submissionSettings?.facultyNote ||
          'Share 5-slide project concept presentation via Google Drive link')
  );
  const [maxDocSizeMB, setMaxDocSizeMB] = useState(
    initialEvent?.submissionSettings?.maxSizeMB || 15
  );
  const [requirePostShortlistConfirmation, setRequirePostShortlistConfirmation] = useState(() =>
    parseBoolFlag(
      initialEvent?.submissionSettings?.requirePostShortlistConfirmation,
      (Number(initialEvent?.submissionSettings?.finalParticipationFee) || 0) > 0 ||
        Boolean(initialEvent?.submissionSettings?.isRequired)
    )
  );
  const [chargeFinalPptFee, setChargeFinalPptFee] = useState(
    (Number(initialEvent?.submissionSettings?.finalParticipationFee) || 0) > 0
  );
  const [finalParticipationFee, setFinalParticipationFee] = useState(
    Number(initialEvent?.submissionSettings?.finalParticipationFee) || 0
  );

  // Demo PPT Template File
  const [demoPptFile, setDemoPptFile] = useState(null);
  const [existingDemoDoc, setExistingDemoDoc] = useState(
    initialEvent?.submissionSettings?.demoDocument || null
  );

  // Official Rulebook PDF (Max 5 MB, downloadable by students)
  const [rulebookFile, setRulebookFile] = useState(null);
  const [existingRulebookDoc, setExistingRulebookDoc] = useState(
    initialEvent?.rulebookDocument || null
  );
  const [removeRulebookDoc, setRemoveRulebookDoc] = useState(false);

  // Gate / Hall Pass QR Generation
  const [isPassGenerationEnabled, setIsPassGenerationEnabled] = useState(() =>
    parseBoolFlag(initialEvent?.isPassGenerationEnabled, true)
  );

  // Meal Pass Distribution & Food Slots
  const [isMealDistributionEnabled, setIsMealDistributionEnabled] = useState(() =>
    parseBoolFlag(initialEvent?.isMealDistributionEnabled, true)
  );
  const [foodSlots, setFoodSlots] = useState(() => {
    if (Array.isArray(initialEvent?.foodSlots)) {
      if (isEditMode || initialEvent.foodSlots.length > 0) {
        return initialEvent.foodSlots;
      }
    }
    return [
      { slotId: 'breakfast', name: 'Morning Breakfast', startTime: '08:00 AM', endTime: '10:30 AM', isActive: true },
      { slotId: 'lunch', name: 'Afternoon Lunch', startTime: '12:00 PM', endTime: '02:30 PM', isActive: true },
      { slotId: 'dinner', name: 'Evening Dinner', startTime: '08:00 PM', endTime: '10:00 PM', isActive: true },
    ];
  });

  const handleAddFoodSlot = () => {
    const newId = `slot_${Date.now()}`;
    setFoodSlots([
      ...foodSlots,
      { slotId: newId, name: 'Refreshment / Snack', startTime: '04:00 PM', endTime: '05:30 PM', isActive: true },
    ]);
  };

  const handleUpdateFoodSlot = (index, field, value) => {
    setFoodSlots((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const handleRemoveFoodSlot = (index) => {
    setFoodSlots((prev) => prev.filter((_, i) => i !== index));
  };

  // AI Event Assistant Toggle
  const [isAiChatEnabled, setIsAiChatEnabled] = useState(() =>
    parseBoolFlag(initialEvent?.isAiChatEnabled, true)
  );

  // Certificate Grant
  const [certificateProvided, setCertificateProvided] = useState(() =>
    parseBoolFlag(initialEvent?.certificate?.isProvided, true)
  );
  const [certificateType, setCertificateType] = useState(
    initialEvent?.certificate?.type || 'Participation'
  );

  const [selectedTemplateId, setSelectedTemplateId] = useState(isEditMode ? '' : 'hackathon');

  const applyEventTemplate = (tpl) => {
    if (!tpl) return;
    setSelectedTemplateId(tpl.id);
    setCategory(tpl.category);
    setParticipationType(tpl.participationType);
    if (tpl.participationType === 'Team') {
      setMinTeamSize(tpl.minTeamSize);
      setMaxTeamSize(tpl.maxTeamSize);
    }
    setMaxParticipants(tpl.maxParticipants);
    setHasPrizes(tpl.hasPrizes);
    if (!tpl.hasPrizes) {
      setCollectWinnerBankDetails(false);
    }
    setRequireSubmissionDoc(Boolean(tpl.requireSubmissionDoc));
    setCollectDomainTrack(Boolean(tpl.collectDomainTrack));
    setCustomTracks(Array.isArray(tpl.tracks) ? tpl.tracks : []);
    setCollectProjectConcept(Boolean(tpl.collectProjectConcept));
    setRequireProjectConcept(Boolean(tpl.requireProjectConcept));
    setCustomQuestions(Array.isArray(tpl.customQuestions) ? tpl.customQuestions : []);
    const catRules = PRESET_RULES_BY_CATEGORY[tpl.category] || PRESET_RULES;
    setRules(catRules.slice(0, 3));
    if (!isEditMode) {
      setVenue(tpl.venueHint);
      setDescription(tpl.descHint);
    }
    setErrorMsg('');
  };

  // Rules & Guidelines
  const [rules, setRules] = useState(() => {
    if (Array.isArray(initialEvent?.rules) && (isEditMode || initialEvent.rules.length > 0)) {
      return initialEvent.rules;
    }
    return PRESET_RULES.slice(0, 3);
  });
  const [newRuleInput, setNewRuleInput] = useState('');
  const [termsAndConditions, setTermsAndConditions] = useState(() =>
    isEditMode
      ? (initialEvent?.termsAndConditions ?? '')
      : (initialEvent?.termsAndConditions ||
          'By registering, students agree to abide by the university disciplinary code. Organizers reserve the right to verify registration credentials.')
  );

  useEffect(() => {
    const editId = initialEvent?._id || initialEvent?.id;
    if (
      !isEditMode ||
      !editId ||
      (initialEvent?.formConfiguration !== undefined && budgetHydrated && paymentHydrated)
    ) return;
    let active = true;
    fetchEventById(editId)
      .then((res) => {
        const fresh = res?.data;
        if (!active || !fresh) return;
        if (fresh.paymentUpiId !== undefined && !paymentUpiDirty) {
          setPaymentUpiId(fresh.paymentUpiId || '');
        }
        if (fresh.paymentQrCode?.url && !paymentQrFile && !removePaymentQrCode) {
          setPaymentQrPreview(fresh.paymentQrCode.url);
        }
        setPaymentHydrated(true);
        if (fresh.budget && typeof fresh.budget === 'object') {
          setTotalEventBudget((prev) => (budgetDirty ? prev : Number(fresh.budget.totalAllocated ?? 0)));
          if (!budgetDirty && Array.isArray(fresh.budget.categories) && fresh.budget.categories.length > 0) {
            setBudgetCategories(
              fresh.budget.categories.map((c) => ({
                name: c.name,
                allocated: Number(c.allocatedAmount ?? c.allocated ?? 0),
              }))
            );
          }
          setBudgetHydrated(true);
        }
        if (fresh.formConfiguration) {
          setRequireUsn(parseBoolFlag(fresh.formConfiguration.requireUsn, true));
          setRequirePhone(parseBoolFlag(fresh.formConfiguration.requirePhone, true));
          setRequireDepartment(parseBoolFlag(fresh.formConfiguration.requireDepartment, true));
          setRequireRole(parseBoolFlag(fresh.formConfiguration.requireRole, true));
          setCollectDomainTrack(parseBoolFlag(fresh.formConfiguration.collectDomainTrack, false));
          setCustomTracks(Array.isArray(fresh.formConfiguration.tracks) ? fresh.formConfiguration.tracks.filter(Boolean) : []);
          setCollectProjectConcept(parseBoolFlag(fresh.formConfiguration.collectProjectConcept, false));
          setRequireProjectConcept(parseBoolFlag(fresh.formConfiguration.requireProjectConcept, false));
        }
        if (typeof fresh.isPassGenerationEnabled === 'boolean') {
          setIsPassGenerationEnabled(fresh.isPassGenerationEnabled);
        }
        if (typeof fresh.isMealDistributionEnabled === 'boolean') {
          setIsMealDistributionEnabled(fresh.isMealDistributionEnabled);
        }
        if (typeof fresh.isAiChatEnabled === 'boolean') {
          setIsAiChatEnabled(fresh.isAiChatEnabled);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isEditMode, initialEvent?._id, initialEvent?.id, initialEvent?.formConfiguration]);

  const handleAddRule = () => {
    if (!newRuleInput.trim()) return;
    setRules([...rules, newRuleInput.trim()]);
    setNewRuleInput('');
  };

  const handleRemoveRule = (index) => {
    setRules(rules.filter((_, i) => i !== index));
  };

  // State & Validation Error
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorPulse, setErrorPulse] = useState(0);
  const modalBodyRef = useRef(null);

  const scrollModalToTop = () => {
    if (modalBodyRef.current) {
      modalBodyRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (errorMsg) {
      scrollModalToTop();
    }
  }, [errorMsg, errorPulse]);

  // Validate Step 1
  const validateStep1 = () => {
    if (!title.trim() || title.trim().length < 3) {
      setErrorMsg('Event title is required (minimum 3 characters).');
      return false;
    }
    if (!description.trim() || description.trim().length < 10) {
      setErrorMsg('Event description is required (minimum 10 characters).');
      return false;
    }
    if (category === 'Other' && (!otherCategoryDetails.trim() || otherCategoryDetails.trim().length < 3)) {
      setErrorMsg('Please specify details for the "Other" category (minimum 3 characters).');
      return false;
    }
    if (!venue.trim()) {
      setErrorMsg('Event venue / campus location is required.');
      return false;
    }
    if (!startDate || !endDate) {
      setErrorMsg('Please select valid event start and end dates.');
      return false;
    }
    const startT = new Date(startDate).getTime();
    const endT = new Date(endDate).getTime();
    if (!isEditMode && startT <= Date.now() - 300000) {
      setErrorMsg('Event Start Date must be in the future.');
      return false;
    }
    if (endT <= startT) {
      setErrorMsg('Event End Date must be after the Event Start Date.');
      return false;
    }
    if (registrationEndDate) {
      const regEndT = new Date(registrationEndDate).getTime();
      const fmtRangeDate = (ms) =>
        new Date(ms).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      if (regEndT >= startT) {
        setErrorMsg(
          `Registration deadline must close strictly before Event Start (${fmtRangeDate(startT)}). Choose a cutoff between Now and ${fmtRangeDate(startT - 60000)}.`
        );
        return false;
      }
      if (!isEditMode && regEndT <= Date.now() - 300000) {
        setErrorMsg(
          `Registration deadline must be in the future (between ${fmtRangeDate(Date.now() + 60000)} and ${fmtRangeDate(startT - 60000)}).`
        );
        return false;
      }
    }
    setErrorMsg('');
    return true;
  };

  // Validate Step 2
  const validateStep2 = () => {
    if (participationType === 'Team') {
      const minNum = Number(minTeamSize);
      const maxNum = Number(maxTeamSize);
      if (minNum < 2 || minNum > 25) {
        setErrorMsg('Minimum team size must be between 2 and 25 members.');
        return false;
      }
      if (maxNum < minNum || maxNum > 30) {
        setErrorMsg('Maximum team size must be between minimum size and 30 members.');
        return false;
      }
    }
    for (const q of customQuestions) {
      if (!String(q.label || '').trim()) {
        setErrorMsg('Please enter a label for every custom application question or remove empty ones.');
        return false;
      }
      if (q.type === 'select') {
        const opts = (q.optionsText || (Array.isArray(q.options) ? q.options.join(',') : ''))
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);
        if (opts.length < 2) {
          setErrorMsg(`Dropdown question "${q.label}" needs at least 2 comma-separated options.`);
          return false;
        }
      }
    }
    if (Number(maxParticipants) < 1) {
      setErrorMsg('Maximum capacity must be at least 1 participant.');
      return false;
    }
    if (isPaidEvent && Number(registrationFee) <= 0) {
      setErrorMsg('Please enter a valid registration fee or select Free entry.');
      return false;
    }
    if (collectDomainTrack && customTracks.length === 0) {
      setErrorMsg('Please add at least one Track / Domain option or disable Track selection.');
      return false;
    }
    setErrorMsg('');
    return true;
  };

  // Validate Step 3
  const validateStep3 = () => {
    if (rules.length === 0) {
      setErrorMsg('At least one rule or guideline is required.');
      return false;
    }
    if (requireSubmissionDoc && chargeFinalPptFee && Number(finalParticipationFee) <= 0) {
      setErrorMsg('Please enter a valid Final / PPT Selection fee amount or uncheck the PPT fee option.');
      return false;
    }
    setErrorMsg('');
    return true;
  };

  const handleNext = () => {
    setErrorPulse((n) => n + 1);
    if (activeStep === 'essentials') {
      if (validateStep1()) setActiveStep('participation');
    } else if (activeStep === 'participation') {
      if (validateStep2()) setActiveStep('governance');
    }
  };

  // ==========================================
  // FINAL SUBMISSION (DB Schema & API Integration)
  // ==========================================
  const handlePublish = async (e) => {
    e.preventDefault();
    setErrorPulse((n) => n + 1);
    if (!validateStep1()) {
      setActiveStep('essentials');
      return;
    }
    if (!validateStep2()) {
      setActiveStep('participation');
      return;
    }
    if (!validateStep3()) {
      setActiveStep('governance');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const nowMs = Date.now();
      const startMs = new Date(startDate).getTime();
      let regEndIso;
      if (registrationEndDate) {
        regEndIso = new Date(registrationEndDate).toISOString();
      } else {
        // Fallback: 1 hour before start or 80% between now and start
        const fallbackMs = Math.min(startMs - 3600000, nowMs + Math.max(1800000, (startMs - nowMs) * 0.8));
        regEndIso = new Date(fallbackMs).toISOString();
      }
      const startIso = new Date(startDate).toISOString();
      const endIso = new Date(endDate).toISOString();

      const numBudget = Number(totalEventBudget) || 0;
      const numFee = isPaidEvent ? Number(registrationFee) : 0;
      const cleanedTiers = hasPrizes
        ? prizeTiers
            .filter((t) => t.label?.trim() || Number(t.amount) > 0 || t.rewardNote?.trim())
            .map((t, idx) => ({
              label: t.label?.trim() || `Prize #${idx + 1}`,
              amount: Math.max(0, Number(t.amount) || 0),
              rewardNote: (t.rewardNote || '').trim(),
            }))
        : [];
      const totalPrizePool = cleanedTiers.reduce((s, t) => s + t.amount, 0);
      const prizesPayload = {
        first: cleanedTiers[0]?.amount || 0,
        second: cleanedTiers[1]?.amount || 0,
        third: cleanedTiers[2]?.amount || 0,
        totalPool: totalPrizePool,
        tiers: cleanedTiers,
        otherNote: prizeOtherNote.trim(),
      };
      const normalizedCustomQuestions = customQuestions
        .filter((q) => String(q.label || '').trim())
        .map((q, idx) => {
          const parsedOptions =
            q.type === 'select' || q.type === 'radio'
              ? String(q.optionsText ?? (Array.isArray(q.options) ? q.options.join(',') : ''))
                  .split(',')
                  .map((opt) => opt.trim())
                  .filter(Boolean)
              : [];
          return {
            id: q.id || `q-${idx}-${Date.now()}`,
            label: String(q.label || '').trim(),
            type: q.type || 'text',
            options: parsedOptions,
            required: Boolean(q.required),
          };
        });
      const minTeam = participationType === 'Team' ? Number(minTeamSize) : 1;
      const maxTeam = participationType === 'Team' ? Number(maxTeamSize) : 1;

      // Backend Schema Payload (Matches Joi createEventSchema & Mongoose EventSchema)
      const payload = {
        title: title.trim(),
        description: description.trim(),
        category,
        ...(category === 'Other' && { otherCategoryDetails: otherCategoryDetails.trim() }),
        department: department.trim().toUpperCase(),
        venue: venue.trim(),
        startDate: startIso,
        endDate: endIso,
        registrationStartDate: new Date(nowMs).toISOString(),
        registrationEndDate: regEndIso,
        participationType,
        ...(participationType === 'Team' && {
          minTeamSize: minTeam,
          maxTeamSize: maxTeam,
        }),
        maxParticipants: Number(maxParticipants),
        registrationFee: numFee,
        ...(!isEditMode || paymentUpiDirty
          ? {
              paymentUpiId: paymentUpiId.trim(),
              ...(isEditMode && paymentUpiDirty ? { paymentUpiDirty: 'true' } : {}),
            }
          : {}),
        paymentCollectionMode: 'manual_upi',
        eligibility: eligibility.trim() || 'Open to all students',
        certificate: {
          isProvided: Boolean(certificateProvided),
          type: certificateProvided ? certificateType : 'None',
        },
        prizes: prizesPayload,
        collectWinnerBankDetails: totalPrizePool > 0 ? Boolean(collectWinnerBankDetails) : false,
        rules,
        termsAndConditions: termsAndConditions.trim(),
        ...(!isEditMode || budgetDirty
          ? {
              budget: {
                totalAllocated: numBudget,
                totalSpent: isEditMode ? Number(initialEvent?.budget?.totalSpent || 0) : 0,
                categories: budgetCategories
                  .filter((c) => (c.allocated || 0) > 0)
                  .map((c) => {
                    const existingCat = isEditMode
                      ? (initialEvent?.budget?.categories || []).find((ec) => ec.name === c.name)
                      : null;
                    return {
                      name: c.name,
                      allocatedAmount: Number(c.allocated) || 0,
                      spentAmount: Number(existingCat?.spentAmount ?? existingCat?.spent ?? 0) || 0,
                    };
                  }),
              },
              ...(isEditMode && budgetDirty ? { budgetDirty: 'true' } : {}),
            }
          : {}),
        submissionSettings: {
          isRequired: Boolean(requireSubmissionDoc),
          submissionMode: 'drive_only',
          requirePostShortlistConfirmation: Boolean(
            requireSubmissionDoc &&
              (requirePostShortlistConfirmation || (chargeFinalPptFee && Number(finalParticipationFee) > 0))
          ),
          organiserNote: submissionNote.trim(),
          maxSizeMB: Number(maxDocSizeMB),
          initialRegistrationFee: numFee,
          finalParticipationFee:
            requireSubmissionDoc && chargeFinalPptFee
              ? Math.max(0, Number(finalParticipationFee) || 0)
              : 0,
        },
        formConfiguration: {
          requireUsn: Boolean(requireUsn),
          requirePhone: Boolean(requirePhone),
          requireDepartment: Boolean(requireDepartment),
          requireRole: Boolean(requireRole),
          collectDomainTrack: Boolean(collectDomainTrack && customTracks.length > 0),
          tracks: collectDomainTrack ? customTracks : [],
          collectProjectConcept: Boolean(collectProjectConcept),
          requireProjectConcept: Boolean(collectProjectConcept && requireProjectConcept),
        },
        isAiChatEnabled: Boolean(isAiChatEnabled),
        isPassGenerationEnabled: Boolean(isPassGenerationEnabled),
        isMealDistributionEnabled: Boolean(isMealDistributionEnabled),
        foodSlots,
        customQuestions: normalizedCustomQuestions,
      };

      // Prepare FormData for multipart upload (banner, demo PPT)
      const formData = new FormData();
      Object.keys(payload).forEach((key) => {
        if (typeof payload[key] === 'object' && payload[key] !== null) {
          formData.append(key, JSON.stringify(payload[key]));
        } else {
          formData.append(key, String(payload[key]));
        }
      });

      if (bannerFile) {
        formData.append('banner', bannerFile);
      } else {
        formData.append('bannerUrl', bannerUrl || '');
      }

      if (demoPptFile) {
        formData.append('demoDocument', demoPptFile);
      }

      if (rulebookFile) {
        formData.append('rulebookDocument', rulebookFile);
      } else if (removeRulebookDoc) {
        formData.append('removeRulebookDocument', 'true');
      }

      if (paymentQrFile) {
        formData.append('paymentQrCode', paymentQrFile);
      } else if (removePaymentQrCode) {
        formData.append('removePaymentQrCode', 'true');
      }

      let createdEvent = null;
      try {
        if (isEditMode) {
          const editId = initialEvent._id || initialEvent.id;
          const res = await updateEventApi(editId, formData);
          if (res?.data) createdEvent = res.data;
          else if (res?._id || res?.id) createdEvent = res;
        } else {
          const res = await createEventApi(formData);
          if (res?.data) createdEvent = res.data;
          else if (res?._id || res?.id) createdEvent = res;
        }
      } catch (apiErr) {
        setIsSubmitting(false);
        setErrorMsg(apiErr.message || 'Failed to publish event to database.');
        return;
      }

      if (!createdEvent || (!createdEvent._id && !createdEvent.id)) {
        setIsSubmitting(false);
        setErrorMsg('Database did not return a valid saved event.');
        return;
      }

      // Format Date string for UI cards
      const sDateObj = new Date(startDate);
      const eDateObj = new Date(endDate);
      const dateStr = `${sDateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' })} – ${eDateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })}`;

      // Frontend compiled event object from saved backend record
      const compiledEvent = {
        ...createdEvent,
        _id: createdEvent._id || createdEvent.id,
        id: createdEvent._id || createdEvent.id,
        title: createdEvent.title || title.trim(),
        description: createdEvent.description || description.trim(),
        category: createdEvent.category || category,
        department: createdEvent.department || department.trim().toUpperCase(),
        venue: createdEvent.venue || venue.trim(),
        gate: createdEvent.gate || gate.trim(),
        date: dateStr,
        dateStr,
        startDate: createdEvent.startDate || startIso,
        endDate: createdEvent.endDate || endIso,
        registrationStartDate: createdEvent.registrationStartDate || new Date(nowMs).toISOString(),
        registrationEndDate: createdEvent.registrationEndDate || regEndIso,
        participationType: createdEvent.participationType || participationType,
        isTeamEvent: (createdEvent.participationType || participationType) === 'Team',
        teamSize: createdEvent.teamSize || { min: minTeam, max: maxTeam },
        maxParticipants: createdEvent.maxParticipants || Number(maxParticipants),
        registeredCount: createdEvent.registeredCount || 0,
        registrationFee: createdEvent.registrationFee !== undefined ? createdEvent.registrationFee : numFee,
        paymentUpiId: createdEvent.paymentUpiId !== undefined ? createdEvent.paymentUpiId : paymentUpiId.trim(),
        paymentQrCode: createdEvent.paymentQrCode || (paymentQrPreview ? { url: paymentQrPreview, public_id: '' } : { url: '', public_id: '' }),
        paymentCollectionMode: createdEvent.paymentCollectionMode || 'manual_upi',
        prizes: createdEvent.prizes || prizesPayload,
        collectWinnerBankDetails:
          createdEvent.collectWinnerBankDetails !== undefined
            ? Boolean(createdEvent.collectWinnerBankDetails)
            : totalPrizePool > 0 && Boolean(collectWinnerBankDetails),
        status: createdEvent.status || 'Upcoming',
        registrationStatus: createdEvent.registrationStatus || 'Open',
        rules: createdEvent.rules || rules,
        termsAndConditions: createdEvent.termsAndConditions !== undefined ? createdEvent.termsAndConditions : termsAndConditions.trim(),
        eligibility: createdEvent.eligibility || eligibility.trim(),
        budget: createdEvent.budget || {
          totalAllocated: numBudget,
          totalSpent: 0,
          categories: budgetCategories.filter((c) => (c.allocated || 0) > 0),
        },
        submissionSettings: createdEvent.submissionSettings || payload.submissionSettings,
        certificate: createdEvent.certificate || payload.certificate,
        isAiChatEnabled:
          createdEvent.isAiChatEnabled !== undefined
            ? Boolean(createdEvent.isAiChatEnabled)
            : Boolean(isAiChatEnabled),
        isPassGenerationEnabled:
          createdEvent.isPassGenerationEnabled !== undefined
            ? Boolean(createdEvent.isPassGenerationEnabled)
            : Boolean(isPassGenerationEnabled),
        isMealDistributionEnabled:
          createdEvent.isMealDistributionEnabled !== undefined
            ? Boolean(createdEvent.isMealDistributionEnabled)
            : Boolean(isMealDistributionEnabled),
        foodSlots: createdEvent.foodSlots || foodSlots,
        customQuestions: createdEvent.customQuestions || normalizedCustomQuestions,
        banner: createdEvent.banner || {
          url: bannerPreview || bannerUrl,
          public_id: '',
        },
        bannerUrl: createdEvent.banner?.url || bannerPreview || bannerUrl,
        formConfiguration: createdEvent.formConfiguration || payload.formConfiguration,
        organizer: createdEvent.organizer || `${facultyUser?.name || 'Event Organiser'} (${department})`,
        organizerRole: 'Organiser In-Charge',
        organizerEmail: facultyUser?.email || 'organiser@campus.edu',
        coordinators: createdEvent.coordinators || [],
        isPublished: true,
      };

      setIsSubmitting(false);
      onSaveEvent(compiledEvent);
      onClose();
    } catch (publishErr) {
      setIsSubmitting(false);
      setErrorMsg(publishErr.message || 'An unexpected error occurred while saving the event.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-slate-950/70 backdrop-blur-sm animate-view-fade"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl sm:my-auto rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[90vh] text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ========================================================
            MODAL HEADER: Clean, Professional, Minimal
           ======================================================== */}
        <div className="px-4 sm:px-6 pt-5 pb-3.5 sm:pt-8 sm:pb-5 border-b border-slate-100 flex items-center justify-between bg-white flex-shrink-0">
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            {isEditMode ? 'Edit Event' : 'Create Event'}
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========================================================
            STEPPER NAVIGATION: Clean, Minimal, Modern Breadcrumb
           ======================================================== */}
        <div className="border-b border-slate-100 bg-slate-50/60 px-4 sm:px-6 py-2.5 sm:py-3 flex-shrink-0">
          {/* Desktop & Tablet Stepper */}
          <div className="hidden sm:flex items-center justify-between">
            {[
              { id: 'essentials', num: 1, title: 'Event Details' },
              { id: 'participation', num: 2, title: 'Registration & Teams' },
              { id: 'governance', num: 3, title: 'Rules & Submissions' },
            ].map((step, idx) => {
              const isActive = activeStep === step.id;
              const isCompleted =
                (step.id === 'essentials' && activeStep !== 'essentials') ||
                (step.id === 'participation' && activeStep === 'governance');

              return (
                <div key={step.id} className="flex items-center flex-1 last:flex-none">
                  <button
                    type="button"
                    onClick={() => {
                      if (step.id === 'essentials') setActiveStep('essentials');
                      else if (step.id === 'participation' && validateStep1()) setActiveStep('participation');
                      else if (step.id === 'governance' && validateStep1() && validateStep2()) setActiveStep('governance');
                    }}
                    className="flex items-center gap-2.5 text-left cursor-pointer group"
                  >
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all flex-shrink-0 ${
                        isActive
                          ? 'bg-[#FF6B00] text-white shadow-xs ring-2 ring-orange-200'
                          : isCompleted
                          ? 'bg-emerald-500 text-white'
                          : 'bg-slate-200 text-slate-500 group-hover:bg-slate-300'
                      }`}
                    >
                      {isCompleted ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : step.num}
                    </div>
                    <span
                      className={`text-xs font-bold whitespace-nowrap transition-colors ${
                        isActive
                          ? 'text-[#FF6B00]'
                          : isCompleted
                          ? 'text-slate-900'
                          : 'text-slate-500 group-hover:text-slate-700'
                      }`}
                    >
                      {step.title}
                    </span>
                  </button>

                  {idx < 2 && (
                    <div className="flex-1 mx-4 h-px bg-slate-200" />
                  )}
                </div>
              );
            })}
          </div>

          {/* Mobile Stepper (< sm) */}
          <div className="sm:hidden space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white text-[11px] font-bold flex items-center justify-center">
                  {activeStep === 'essentials' ? '1' : activeStep === 'participation' ? '2' : '3'}
                </span>
                <span className="text-xs font-bold text-slate-900">
                  {activeStep === 'essentials'
                    ? 'Event Details'
                    : activeStep === 'participation'
                    ? 'Registration & Teams'
                    : 'Rules & Submissions'}
                </span>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                Step {activeStep === 'essentials' ? '1' : activeStep === 'participation' ? '2' : '3'} of 3
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                onClick={() => setActiveStep('essentials')}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  activeStep === 'essentials' ? 'bg-[#FF6B00]' : 'bg-emerald-500'
                }`}
              />
              <button
                type="button"
                onClick={() => { if (validateStep1()) setActiveStep('participation'); }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  activeStep === 'participation'
                    ? 'bg-[#FF6B00]'
                    : activeStep === 'governance'
                    ? 'bg-emerald-500'
                    : 'bg-slate-200'
                }`}
              />
              <button
                type="button"
                onClick={() => { if (validateStep1() && validateStep2()) setActiveStep('governance'); }}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  activeStep === 'governance' ? 'bg-[#FF6B00]' : 'bg-slate-200'
                }`}
              />
            </div>
          </div>
        </div>

        {/* ========================================================
            MODAL BODY: Structured, Readable, Non-Messy
           ======================================================== */}
        <div ref={modalBodyRef} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 sm:space-y-6 no-scrollbar bg-slate-50/30">
          {errorMsg && (
            <div role="alert" aria-live="polite" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between gap-2.5 shadow-xs animate-view-fade">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
                <span className="font-medium">{errorMsg}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="p-1 rounded-lg hover:bg-red-100 text-red-500 cursor-pointer flex-shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* ====================================================
              STEP 1: EVENT ESSENTIALS (DB Schema Core)
             ==================================================== */}
          {activeStep === 'essentials' && (
            <div className="space-y-5 animate-view-fade">
              {/* Quick Event Type Presets */}
              <div className="p-4 sm:p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                      Quick Event Preset (Optional)
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    Auto-configures squad size, rules &amp; form fields for any event type
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                  {EVENT_TEMPLATES.map((tpl) => {
                    const active = selectedTemplateId === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyEventTemplate(tpl)}
                        className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          active
                            ? 'bg-[#FFF7ED] border-[#FF6B00] ring-1 ring-[#FF6B00]/25'
                            : 'bg-slate-50/70 border-slate-200 hover:border-orange-300 hover:bg-orange-50/40'
                        }`}
                      >
                        <div className="text-xs font-extrabold text-slate-900 leading-snug">
                          {tpl.label}
                        </div>
                        <div className="text-[10.5px] font-semibold text-[#FF6B00] mt-0.5">
                          {tpl.badge}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Event Title */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-800 mb-1.5">
                    Event Title <span className="text-[#FF6B00]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., National Engineering Hackathon 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm font-semibold border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FF6B00] shadow-2xs transition-all"
                  />
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <label className="block text-xs font-semibold text-slate-800">
                      About The Event / Description <span className="text-[#FF6B00]">*</span>
                    </label>
                  </div>
                  <textarea
                    rows={6}
                    required
                    maxLength={50000}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Write event overview, schedule, judging criteria, eligibility, and prizes..."
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FF6B00] shadow-2xs transition-all leading-relaxed resize-y"
                  />
                  <div className="flex items-center justify-end text-[11px] text-slate-400 mt-1">
                    <span className="font-mono">
                      {(description.trim() ? description.trim().split(/\s+/).length : 0).toLocaleString()} / 5,000 words ({description.length.toLocaleString()} chars)
                    </span>
                  </div>
                </div>
              </div>

              {/* Category, Department & Venue */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#FF6B00]" />
                  <span>Category & Department</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Category Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Category Track <span className="text-[#FF6B00]">*</span>
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] cursor-pointer shadow-2xs"
                    >
                      {DB_CATEGORIES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label} ({c.desc})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Department Selector */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Organizing Department <span className="text-[#FF6B00]">*</span>
                    </label>
                    <div className="flex gap-2">
                      <select
                        value={COMMON_DEPARTMENTS.includes(department) ? department : 'OTHER'}
                        onChange={(e) => {
                          if (e.target.value !== 'OTHER') setDepartment(e.target.value);
                          else setDepartment('');
                        }}
                        className="px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] cursor-pointer shadow-2xs"
                      >
                        {COMMON_DEPARTMENTS.map((dept) => (
                          <option key={dept} value={dept}>
                            {dept}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value.toUpperCase())}
                        placeholder="e.g. AIML, CSE"
                        className="flex-1 px-3 py-2.5 rounded-xl text-xs font-semibold uppercase border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                      />
                    </div>
                  </div>
                </div>

                {/* Conditional Other Category Details */}
                {category === 'Other' && (
                  <div className="pt-2 animate-view-fade">
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Specify Custom Category Details <span className="text-[#FF6B00]">*</span>
                    </label>
                    <input
                      type="text"
                      value={otherCategoryDetails}
                      onChange={(e) => setOtherCategoryDetails(e.target.value)}
                      placeholder="e.g., Inter-Collegiate Robotics Rover Challenge"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-orange-200 bg-orange-50/40 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                )}

                {/* Venue & Gate */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span>Physical Venue / Hall <span className="text-[#FF6B00]">*</span></span>
                    </label>
                    <input
                      type="text"
                      required
                      value={venue}
                      onChange={(e) => setVenue(e.target.value)}
                      placeholder="e.g., Tech Park Innovation Complex, Bay 4"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Gate Entry / Scanner Point
                    </label>
                    <input
                      type="text"
                      value={gate}
                      onChange={(e) => setGate(e.target.value)}
                      placeholder="e.g., Gate 2 • Main Hall Scanner Desk"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                    />
                  </div>
                </div>
              </div>

              {/* Schedule & Registration Deadline */}
              {(() => {
                const nowMinIso = formatInputDateTime(new Date(Date.now() + 60000));
                const startMsVal = startDate ? new Date(startDate).getTime() : NaN;
                const minEndIso = !isNaN(startMsVal)
                  ? formatInputDateTime(new Date(startMsVal + 60000))
                  : nowMinIso;
                const maxRegEndIso = !isNaN(startMsVal)
                  ? formatInputDateTime(new Date(startMsVal - 60000))
                  : '';
                const fmtHuman = (ms) =>
                  new Date(ms).toLocaleString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                return (
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                    <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#FF6B00]" />
                      <span>Schedule & Deadlines</span>
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Event Start Date & Time <span className="text-[#FF6B00]">*</span>
                        </label>
                        <input
                          type="datetime-local"
                          required
                          min={isEditMode ? undefined : nowMinIso}
                          value={startDate}
                          onChange={(e) => {
                            const nextStart = e.target.value;
                            setStartDate(nextStart);
                            const nextStartMs = new Date(nextStart).getTime();
                            if (!isNaN(nextStartMs)) {
                              const curEndMs = endDate ? new Date(endDate).getTime() : NaN;
                              if (isNaN(curEndMs) || curEndMs <= nextStartMs) {
                                setEndDate(formatInputDateTime(new Date(nextStartMs + 9 * 3600000)));
                              }
                              const curRegMs = registrationEndDate ? new Date(registrationEndDate).getTime() : NaN;
                              if (isNaN(curRegMs) || curRegMs >= nextStartMs) {
                                const minAllowed = Date.now() + 60000;
                                const suggestedReg = Math.max(minAllowed, nextStartMs - 3600000);
                                if (suggestedReg < nextStartMs) {
                                  setRegistrationEndDate(formatInputDateTime(new Date(suggestedReg)));
                                }
                              }
                            }
                          }}
                          className="w-full px-3 py-2.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Event End Date & Time <span className="text-[#FF6B00]">*</span>
                        </label>
                        <input
                          type="datetime-local"
                          required
                          min={minEndIso}
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Registration Cutoff Deadline <span className="text-[#FF6B00]">*</span>
                        </label>
                        <input
                          type="datetime-local"
                          required
                          min={isEditMode ? undefined : nowMinIso}
                          max={maxRegEndIso || undefined}
                          value={registrationEndDate}
                          onChange={(e) => setRegistrationEndDate(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Banner Visual Customizer */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Image className="w-4 h-4 text-[#FF6B00]" />
                      <span>Event Cover Banner</span>
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {(bannerPreview || bannerUrl) && (
                      <button
                        type="button"
                        onClick={() => {
                          setBannerFile(null);
                          setBannerPreview(null);
                          setBannerUrl('');
                          setBannerSizeNote(null);
                        }}
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => bannerInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload 1280×720 Banner</span>
                    </button>
                  </div>
                  <input
                    ref={bannerInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleBannerFileChange}
                    className="hidden"
                  />
                </div>

                {bannerPreview || bannerUrl ? (
                  <div className="w-full aspect-[16/9] max-h-60 rounded-2xl overflow-hidden relative border border-slate-200 bg-slate-950">
                    <img
                      src={bannerPreview || bannerUrl}
                      alt="Banner Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => bannerInputRef.current?.click()}
                    className="w-full aspect-[16/9] max-h-60 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#FF6B00] bg-slate-50 hover:bg-orange-50/40 transition-colors flex flex-col items-center justify-center gap-1.5 px-4 text-center cursor-pointer"
                  >
                    <Upload className="w-5 h-5 text-[#FF6B00]" />
                    <span className="text-xs font-bold text-slate-800">
                      Upload 1280 × 720 px (16:9) Event Banner
                    </span>
                  </button>
                )}

                {bannerSizeNote && (
                  <p
                    className={`text-[11px] font-medium px-3 py-2 rounded-xl border ${
                      bannerSizeNote.type === 'ok'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-amber-50 border-amber-200 text-amber-800'
                    }`}
                  >
                    {bannerSizeNote.text}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* ====================================================
              STEP 2: PARTICIPATION & REGISTRATION SCHEMA
             ==================================================== */}
          {activeStep === 'participation' && (
            <div className="space-y-5 animate-view-fade">
              {/* Participation Mode Selection */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Participation Mode & Team Size
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => setParticipationType('Team')}
                    className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex items-start gap-3.5 ${
                      participationType === 'Team'
                        ? 'bg-orange-50/60 border-orange-300 ring-2 ring-[#FF6B00]/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        participationType === 'Team'
                          ? 'bg-[#FF6B00] text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">Team Collaboration</span>
                        {participationType === 'Team' && (
                          <span className="w-2 h-2 rounded-full bg-[#FF6B00]"></span>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setParticipationType('Individual')}
                    className={`p-4 rounded-2xl border text-left cursor-pointer transition-all flex items-start gap-3.5 ${
                      participationType === 'Individual'
                        ? 'bg-orange-50/60 border-orange-300 ring-2 ring-[#FF6B00]/20 shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        participationType === 'Individual'
                          ? 'bg-[#FF6B00] text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <UserPlus className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">Individual Entry</span>
                        {participationType === 'Individual' && (
                          <span className="w-2 h-2 rounded-full bg-[#FF6B00]"></span>
                        )}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Team Constraints Bounds */}
                {participationType === 'Team' && (
                  <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-view-fade">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Minimum Team Members (including Leader)
                      </label>
                      <input
                        type="number"
                        min="2"
                        max="25"
                        value={minTeamSize}
                        onChange={(e) => setMinTeamSize(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Maximum Team Size Allowed
                      </label>
                      <input
                        type="number"
                        min={minTeamSize}
                        max="30"
                        value={maxTeamSize}
                        onChange={(e) => setMaxTeamSize(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Capacity, Eligibility & Registration Fee */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-[#FF6B00]" />
                  <span>Capacity & Registration Fee</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Maximum Participant Capacity <span className="text-[#FF6B00]">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={maxParticipants}
                      onChange={(e) => setMaxParticipants(e.target.value)}
                      placeholder="e.g., 100"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Eligibility Scope
                    </label>
                    <input
                      type="text"
                      value={eligibility}
                      onChange={(e) => setEligibility(e.target.value)}
                      placeholder="e.g., Open to all engineering branches"
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                    />
                  </div>
                </div>

                {/* Free vs Paid Fee Toggle */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Registration Fee</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={isPaidEvent}
                        onChange={(e) => {
                          setIsPaidEvent(e.target.checked);
                          if (!e.target.checked) setRegistrationFee(0);
                          else if (registrationFee === 0) setRegistrationFee(250);
                        }}
                        className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                      />
                      <span>Charge Entry Fee</span>
                    </label>

                    {isPaidEvent && (
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-xs font-semibold text-slate-900 shadow-2xs animate-view-fade">
                        <span className="text-[#FF6B00] font-bold">₹</span>
                        <input
                          type="number"
                          min="1"
                          value={registrationFee}
                          onChange={(e) => setRegistrationFee(e.target.value)}
                          className="w-20 bg-transparent text-slate-900 focus:outline-none font-bold"
                          placeholder="Amount"
                        />
                      </div>
                    )}
                  </div>
                </div>

                {(isPaidEvent || (requireSubmissionDoc && chargeFinalPptFee)) && (
                  <div className="pt-3 border-t border-slate-100 space-y-3 animate-view-fade">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Official Payment UPI ID (Optional)
                        </label>
                        <input
                          type="text"
                          value={paymentUpiId}
                          onChange={(e) => {
                          setPaymentUpiDirty(true);
                          setPaymentUpiId(e.target.value);
                        }}
                          placeholder="e.g., collegeevent@okicici or 9876543210@ybl"
                          className="w-full px-3.5 py-2 rounded-xl text-xs font-mono border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                          Upload Payment QR Code (Optional)
                        </label>
                        <input
                          type="file"
                          id="faculty-payment-qr-upload"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const compressed = await prepareConstrainedImage(file, {
                                maxKB: 200,
                                maxWidth: 1000,
                                maxHeight: 1000,
                              });
                              setPaymentQrFile(compressed);
                              setPaymentQrPreview(URL.createObjectURL(compressed));
                              setRemovePaymentQrCode(false);
                              setErrorMsg('');
                            } catch (err) {
                              setErrorMsg(err?.message || 'QR image must be under 200KB.');
                              e.target.value = '';
                            }
                          }}
                        />
                        {paymentQrPreview ? (
                          <div className="flex items-center gap-3 p-2 rounded-xl border border-orange-200 bg-orange-50/40">
                            <img
                              src={paymentQrPreview}
                              alt="Payment QR Preview"
                              className="preserve-light-surface w-12 h-12 rounded-lg object-contain bg-white border border-slate-200 p-0.5 flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-[11px] font-bold text-slate-800 truncate">
                                {paymentQrFile?.name || 'Uploaded Payment QR'}
                              </p>
                              <div className="flex items-center gap-2 mt-1">
                                <label
                                  htmlFor="faculty-payment-qr-upload"
                                  className="text-[11px] font-semibold text-[#FF6B00] hover:underline cursor-pointer"
                                >
                                  Change
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPaymentQrFile(null);
                                    setPaymentQrPreview('');
                                    setRemovePaymentQrCode(true);
                                  }}
                                  className="text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <label
                            htmlFor="faculty-payment-qr-upload"
                            className="w-full px-3.5 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 hover:bg-orange-50/50 hover:border-[#FF6B00] text-xs font-semibold text-slate-700 flex items-center gap-2 cursor-pointer transition-colors"
                          >
                            <QrCode className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                            <span>Upload UPI QR Image (Max 200KB)</span>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Conditional Registration Fields: Track / Domain & Project Concept */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Optional Registration Form Fields
                  </h3>
                </div>

                {/* Track / Domain Option & Creator */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Enable Track / Domain Selection
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={collectDomainTrack}
                      onChange={(e) => setCollectDomainTrack(e.target.checked)}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer flex-shrink-0"
                    />
                  </label>

                  {collectDomainTrack && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200/70 animate-view-fade">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={newTrackInput}
                          onChange={(e) => setNewTrackInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddTrack();
                            }
                          }}
                          placeholder="e.g., AI & Healthcare, FinTech, Open Innovation"
                          className="flex-1 px-3 py-2 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                        />
                        <button
                          type="button"
                          onClick={handleAddTrack}
                          className="px-3 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold flex items-center gap-1 cursor-pointer flex-shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Track</span>
                        </button>
                      </div>

                      {customTracks.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {customTracks.map((trk, tIdx) => (
                            <span
                              key={`${trk}-${tIdx}`}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-orange-50 border border-orange-200 text-xs font-semibold text-slate-800"
                            >
                              <span>{trk}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveTrack(tIdx)}
                                className="text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Remove track"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-amber-700 font-medium">
                          Add at least one track/domain above. Students will only see tracks you add here.
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Project Concept Toggle */}
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2">
                  <label className="flex items-center justify-between gap-3 cursor-pointer select-none">
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">
                        Ask for Project Concept / Idea Summary
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={collectProjectConcept}
                      onChange={(e) => {
                        setCollectProjectConcept(e.target.checked);
                        if (!e.target.checked) setRequireProjectConcept(false);
                      }}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer flex-shrink-0"
                    />
                  </label>

                  {collectProjectConcept && (
                    <label className="flex items-center gap-2 pt-2 border-t border-slate-200/70 text-xs font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requireProjectConcept}
                        onChange={(e) => setRequireProjectConcept(e.target.checked)}
                        className="w-3.5 h-3.5 text-[#FF6B00] rounded"
                      />
                      <span>Make Project Concept mandatory</span>
                    </label>
                  )}
                </div>
              </div>

              {/* Flexible Event Prizes & Participation Rewards */}
              {(() => {
                const livePrizePool = hasPrizes
                  ? prizeTiers.reduce(
                      (sum, t) => sum + (Math.max(0, Number(t.amount) || 0)),
                      0
                    )
                  : 0;
                return (
                  <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-3 flex-wrap">
                        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <Award className="w-4 h-4 text-[#FF6B00]" />
                          <span>Prizes &amp; Participant Rewards</span>
                        </h3>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer select-none px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200">
                          <input
                            type="checkbox"
                            checked={hasPrizes}
                            onChange={(e) => {
                              setHasPrizes(e.target.checked);
                              if (!e.target.checked) setCollectWinnerBankDetails(false);
                            }}
                            className="w-3.5 h-3.5 text-[#FF6B00] rounded cursor-pointer"
                          />
                          <span>Award Prizes</span>
                        </label>
                      </div>
                      {hasPrizes && (
                        <div className="flex items-center gap-2">
                          {livePrizePool > 0 && (
                            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-orange-50 text-[#FF6B00] border border-orange-200">
                              Pool: ₹{livePrizePool.toLocaleString()}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={handleAddPrizeTier}
                            className="px-3 py-1.5 rounded-xl text-xs font-bold bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Prize</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {hasPrizes && (
                      <>
                        {prizeTiers.length === 0 ? (
                      <div className="p-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 text-center space-y-2">
                        <p className="text-xs text-slate-500">
                          No specific cash/position prize tiers added yet.
                        </p>
                        <button
                          type="button"
                          onClick={handleAddPrizeTier}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FF6B00] text-white hover:bg-[#EA5E00] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add First Prize Tier</span>
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {prizeTiers.map((tier, idx) => (
                          <div
                            key={tier.id}
                            className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                          >
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                                Position / Category #{idx + 1}
                              </label>
                              <input
                                type="text"
                                value={tier.label}
                                onChange={(e) => handleUpdatePrizeTier(tier.id, 'label', e.target.value)}
                                placeholder="e.g., 1st Prize / Best UI"
                                className="w-full px-3 py-2 rounded-lg text-xs font-semibold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                                Amount (₹)
                              </label>
                              <div className="relative">
                                <span className="absolute left-2.5 top-2 text-[#FF6B00] font-bold text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  value={tier.amount}
                                  onChange={(e) => handleUpdatePrizeTier(tier.id, 'amount', e.target.value)}
                                  placeholder="0"
                                  className="w-full pl-6 pr-2.5 py-2 rounded-lg text-xs font-bold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                                />
                              </div>
                            </div>
                            <div className="sm:col-span-4">
                              <label className="block text-[10px] font-semibold text-slate-500 mb-1">
                                Extra Perk (Optional)
                              </label>
                              <input
                                type="text"
                                value={tier.rewardNote}
                                onChange={(e) => handleUpdatePrizeTier(tier.id, 'rewardNote', e.target.value)}
                                placeholder="e.g., Trophy + Internship"
                                className="w-full px-3 py-2 rounded-lg text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end sm:pt-4">
                              <button
                                type="button"
                                onClick={() => handleRemovePrizeTier(tier.id)}
                                className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                                title="Remove prize tier"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Other / Rest of Students Reward Option */}
                    <div className="pt-3 border-t border-slate-100 space-y-2">
                      <label className="block text-xs font-semibold text-slate-800">
                        Other / Participation Rewards (For Rest of Students)
                      </label>
                      <input
                        type="text"
                        value={prizeOtherNote}
                        onChange={(e) => setPrizeOtherNote(e.target.value)}
                        placeholder="e.g., Rest of the participating students will receive verified E-Certificates & Goodies"
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                      />
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[
                          'All remaining participants will receive verified E-Certificates.',
                          'Certificates + Participation Goodies for all attendees.',
                          'Merit Certificates for finalists & E-Certificates for all participants.',
                        ].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setPrizeOtherNote(preset)}
                            className="text-[10.5px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-orange-50 text-slate-600 hover:text-[#FF6B00] border border-slate-200 hover:border-orange-200 transition-colors cursor-pointer"
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Collect Student Winner Bank Account + IFSC (Only when event has a cash prize) */}
                    <div className="pt-3 border-t border-slate-100">
                      <label
                        className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all ${
                          livePrizePool > 0
                            ? collectWinnerBankDetails
                              ? 'bg-orange-50/70 border-orange-300 cursor-pointer'
                              : 'bg-slate-50/80 border-slate-200 hover:border-orange-200 cursor-pointer'
                            : 'bg-slate-50 border-slate-200 opacity-65 cursor-not-allowed'
                        }`}
                      >
                        <input
                          type="checkbox"
                          disabled={livePrizePool <= 0}
                          checked={livePrizePool > 0 && collectWinnerBankDetails}
                          onChange={(e) => setCollectWinnerBankDetails(e.target.checked)}
                          className="mt-0.5 rounded border-slate-300 text-[#FF6B00] focus:ring-[#FF6B00] cursor-pointer disabled:cursor-not-allowed"
                        />
                        <div className="space-y-0.5">
                          <span className="block text-xs font-bold text-slate-900">
                            Ask registering students for Bank Account Number &amp; IFSC Code (Prize Payout)
                          </span>
                        </div>
                      </label>
                    </div>
                      </>
                    )}
                  </div>
                );
              })()}

              {/* Teammate Verification Fields (Only relevant for Team events) */}
              {participationType === 'Team' && (
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <h3 className="text-sm font-bold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                  <span>Required Teammate Details</span>
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {[
                    { label: 'University USN', state: requireUsn, setter: setRequireUsn },
                    { label: 'Phone Number', state: requirePhone, setter: setRequirePhone },
                    { label: 'Department / Branch', state: requireDepartment, setter: setRequireDepartment },
                    { label: 'Assigned Role', state: requireRole, setter: setRequireRole },
                  ].map((field, idx) => (
                    <label
                      key={idx}
                      className={`flex items-center gap-2.5 p-3 rounded-xl border text-xs font-semibold cursor-pointer select-none transition-all ${
                        field.state
                          ? 'bg-orange-50/50 border-orange-200 text-slate-900'
                          : 'bg-slate-50 border-slate-200 text-slate-600'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={field.state}
                        onChange={(e) => field.setter(e.target.checked)}
                        className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                      />
                      <span>{field.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              )}

              {/* Custom Form Application Questions */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      Custom Application Questions
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-orange-50 hover:bg-orange-100 text-[#FF6B00] border border-orange-200 transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Question</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {customQuestions.map((q, idx) => (
                    <div
                      key={q.id || idx}
                      className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 space-y-2 shadow-2xs"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <input
                          type="text"
                          value={q.label}
                          onChange={(e) => handleUpdateQuestion(q.id, 'label', e.target.value)}
                          placeholder="e.g., Batting Role / T-Shirt Size / Laptop Required"
                          className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                        />
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <select
                            value={q.type}
                            onChange={(e) => handleUpdateQuestion(q.id, 'type', e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg text-xs bg-white border border-slate-200 text-slate-800 focus:outline-none cursor-pointer"
                          >
                            <option value="text">Short Text</option>
                            <option value="select">Dropdown Choice</option>
                            <option value="textarea">Paragraph</option>
                            <option value="checkbox">Yes / No Checkbox</option>
                          </select>

                          <label className="flex items-center gap-1 text-[11px] text-slate-600 font-medium px-2 py-1 rounded bg-white border border-slate-200 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(q.required)}
                              onChange={(e) => handleUpdateQuestion(q.id, 'required', e.target.checked)}
                              className="w-3.5 h-3.5 text-[#FF6B00] rounded"
                            />
                            <span>Required</span>
                          </label>

                          <button
                            type="button"
                            onClick={() => handleRemoveQuestion(q.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                            title="Remove question"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {q.type === 'select' && (
                        <input
                          type="text"
                          value={q.optionsText ?? (Array.isArray(q.options) ? q.options.join(', ') : '')}
                          onChange={(e) => handleUpdateQuestion(q.id, 'optionsText', e.target.value)}
                          placeholder="Comma-separated options (e.g., Batsman, Bowler, All-rounder, Wicketkeeper)"
                          className="w-full px-3 py-1.5 rounded-lg text-xs bg-white border border-orange-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#FF6B00]"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ====================================================
              STEP 3: RULES, GUIDELINES & SUBMISSIONS
             ==================================================== */}
          {activeStep === 'governance' && (
            <div className="space-y-5 animate-view-fade">
              {/* Project Abstract / Document Upload Requirement */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <FileUp className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Project Document / Presentation Submission
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={requireSubmissionDoc}
                      onChange={(e) => setRequireSubmissionDoc(e.target.checked)}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                    />
                    <span>Require Document</span>
                  </label>
                </div>

                {requireSubmissionDoc && (
                  <div className="space-y-3 pt-1 animate-view-fade">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                        Instructions / Guidelines for Student Google Drive Submission
                      </label>
                      <input
                        type="text"
                        value={submissionNote}
                        onChange={(e) => setSubmissionNote(e.target.value)}
                        placeholder="e.g. Share 5-slide project concept presentation via Google Drive link"
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                      />
                    </div>

                    {/* Two-Stage PPT Charge & Post-Shortlist Confirmation Settings */}
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">
                            Post-PPT Shortlist Confirmation &amp; Separate PPT/Final Fee
                          </span>
                          <span className="text-[11px] text-slate-500">
                            Initial Registration Fee: <strong>{isPaidEvent && Number(registrationFee) > 0 ? `₹${registrationFee}` : 'Free'}</strong>
                            {chargeFinalPptFee && Number(finalParticipationFee) > 0
                              ? ` • After PPT Shortlist: ₹${finalParticipationFee}`
                              : ' • Confirm after PPT shortlist'}
                          </span>
                        </div>
                      </div>

                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={requirePostShortlistConfirmation}
                          onChange={(e) => setRequirePostShortlistConfirmation(e.target.checked)}
                          className="w-3.5 h-3.5 text-[#FF6B00] rounded"
                        />
                        <span>Confirm entry &amp; issue Hall QR Pass only after PPT is shortlisted</span>
                      </label>

                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/80">
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={chargeFinalPptFee}
                            onChange={(e) => {
                              setChargeFinalPptFee(e.target.checked);
                              if (!e.target.checked) setFinalParticipationFee(0);
                              else if (!finalParticipationFee) setFinalParticipationFee(200);
                            }}
                            className="w-3.5 h-3.5 text-[#FF6B00] rounded"
                          />
                          <span>Charge separate PPT / Final selection fee after shortlisting</span>
                        </label>

                        {chargeFinalPptFee && (
                          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-xs font-semibold text-slate-900">
                            <span className="text-[#FF6B00] font-bold">₹</span>
                            <input
                              type="number"
                              min="1"
                              value={finalParticipationFee}
                              onChange={(e) => setFinalParticipationFee(e.target.value)}
                              className="w-20 bg-transparent text-slate-900 focus:outline-none font-bold"
                              placeholder="Amount"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Official Demo PPT Template Upload */}
                    <div className="p-3.5 rounded-xl bg-orange-50/50 border border-orange-200/80 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Download className="w-3.5 h-3.5 text-[#FF6B00]" />
                          Official Demo Presentation / Template (Optional)
                        </label>
                        <span className="text-[10px] text-[#FF6B00] font-semibold bg-orange-100/80 px-2 py-0.5 rounded-full">
                          Student Downloadable
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                          type="file"
                          id="faculty-demo-ppt-upload"
                          accept=".ppt,.pptx,.pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setDemoPptFile(file);
                          }}
                        />
                        <label
                          htmlFor="faculty-demo-ppt-upload"
                          className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-[#FF6B00] text-xs font-semibold text-slate-800 cursor-pointer shadow-2xs flex items-center gap-1.5 transition-colors"
                        >
                          <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
                          <span>{demoPptFile ? demoPptFile.name : 'Upload Demo PPT Template'}</span>
                        </label>

                        {demoPptFile && (
                          <button
                            type="button"
                            onClick={() => setDemoPptFile(null)}
                            className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                          >
                            Remove
                          </button>
                        )}

                        {!demoPptFile && existingDemoDoc?.url && (
                          <a
                            href={existingDemoDoc.url}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            Current Template Attached
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Official Event Rulebook PDF (Max 5 MB) */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#FF6B00]" />
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        Event Rulebook PDF
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Optional PDF (max 5 MB). Students can download it directly from event cards &amp; details.
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-orange-50 text-[#FF6B00] border border-orange-200 font-semibold">
                    PDF • Max 5 MB
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <input
                    type="file"
                    id="faculty-rulebook-pdf-upload"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
                        setErrorMsg('Rulebook must be a PDF file.');
                        return;
                      }
                      if (file.size > 5 * 1024 * 1024) {
                        setErrorMsg('Rulebook PDF size must not exceed 5 MB.');
                        return;
                      }
                      setErrorMsg('');
                      setRulebookFile(file);
                      setRemoveRulebookDoc(false);
                    }}
                  />
                  <label
                    htmlFor="faculty-rulebook-pdf-upload"
                    className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-orange-50 border border-slate-200 hover:border-[#FF6B00] text-xs font-semibold text-slate-800 cursor-pointer shadow-2xs flex items-center gap-1.5 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5 text-[#FF6B00]" />
                    <span>{rulebookFile ? rulebookFile.name : 'Upload Rulebook PDF'}</span>
                  </label>

                  {rulebookFile && (
                    <button
                      type="button"
                      onClick={() => setRulebookFile(null)}
                      className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                    >
                      Remove
                    </button>
                  )}

                  {!rulebookFile && !removeRulebookDoc && existingRulebookDoc?.url && (
                    <div className="flex items-center gap-2">
                      <a
                        href={getRulebookDownloadUrl(
                          existingRulebookDoc.url,
                          initialEvent?._id || initialEvent?.id
                        )}
                        target="_blank"
                        rel="noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-semibold flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" />
                        <span>{existingRulebookDoc.originalName || 'Rulebook Attached'}</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setRemoveRulebookDoc(true)}
                        className="text-[11px] text-rose-600 hover:text-rose-800 font-semibold cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Gate / Hall Pass Generation Toggle */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      QR Hall Pass &amp; Gate Entry Pass
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isPassGenerationEnabled}
                      onChange={(e) => setIsPassGenerationEnabled(e.target.checked)}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                    />
                    <span>Generate QR Passes</span>
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {isPassGenerationEnabled
                    ? requireSubmissionDoc
                      ? 'PPT shortlisting is active — QR Hall Passes will generate and email only after teams are shortlisted and confirmed.'
                      : 'Confirmed participants will receive a scannable QR Hall Pass (inline + PNG attachment) via email.'
                    : 'QR Hall Passes disabled — pass send actions are hidden and participants will only receive their Registration ID confirmation email.'}
                </p>
                {isEditMode && initialEvent?.isPassGenerationEnabled === false && isPassGenerationEnabled && (
                  <p className="text-[11px] font-semibold text-[#FF6B00] bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5">
                    Eligible confirmed teams will automatically receive their QR Hall Passes via email when you save changes.
                  </p>
                )}
              </div>

              {/* Food Pass & Meal Distribution Configuration */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <UtensilsCrossed className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Food Passes &amp; Meal Distribution
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isMealDistributionEnabled}
                      onChange={(e) => setIsMealDistributionEnabled(e.target.checked)}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                    />
                    <span>Providing Meals / Food Passes</span>
                  </label>
                </div>

                {isMealDistributionEnabled && (
                  <div className="space-y-3 pt-1 animate-view-fade">
                    <div className="space-y-2">
                      {foodSlots.map((slot, sIdx) => (
                        <div
                          key={slot.slotId || sIdx}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 flex-1">
                            <span className="w-6 h-6 rounded-full bg-orange-100 text-[#FF6B00] flex items-center justify-center font-bold text-[10.5px]">
                              {sIdx + 1}
                            </span>
                            <input
                              type="text"
                              value={slot.name}
                              onChange={(e) => handleUpdateFoodSlot(sIdx, 'name', e.target.value)}
                              placeholder="Meal Name (e.g. Morning Breakfast)"
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-900 focus:outline-none focus:border-[#FF6B00] w-full sm:w-48 text-xs"
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1">
                              <span className="text-slate-500 text-[11px]">From:</span>
                              <input
                                type="text"
                                value={slot.startTime}
                                onChange={(e) => handleUpdateFoodSlot(sIdx, 'startTime', e.target.value)}
                                placeholder="08:00 AM"
                                className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-center font-medium text-slate-900 focus:outline-none focus:border-[#FF6B00] text-xs"
                              />
                            </div>
                            <div className="flex items-center gap-1">
                              <span className="text-slate-500 text-[11px]">To:</span>
                              <input
                                type="text"
                                value={slot.endTime}
                                onChange={(e) => handleUpdateFoodSlot(sIdx, 'endTime', e.target.value)}
                                placeholder="10:00 AM"
                                className="w-24 px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-center font-medium text-slate-900 focus:outline-none focus:border-[#FF6B00] text-xs"
                              />
                            </div>

                            <button
                              type="button"
                              onClick={() => handleRemoveFoodSlot(sIdx)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                              title="Remove Meal Slot"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={handleAddFoodSlot}
                        className="px-3 py-1.5 rounded-xl border border-dashed border-[#FF6B00] text-[#FF6B00] hover:bg-orange-50/60 font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Meal Slot</span>
                      </button>

                      <span className="text-[11px] text-slate-400">
                        {foodSlots.length} pass slots configured
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* AI Assistant for Event Knowledge */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Campus AI Event Assistant
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={isAiChatEnabled}
                      onChange={(e) => setIsAiChatEnabled(e.target.checked)}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                    />
                    <span>Enable AI Chat</span>
                  </label>
                </div>
              </div>

              {/* Certificate Grant Policy */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Certificates
                    </h3>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={certificateProvided}
                      onChange={(e) => setCertificateProvided(e.target.checked)}
                      className="w-4 h-4 text-[#FF6B00] rounded focus:ring-0 cursor-pointer"
                    />
                    <span>Issue Certificate</span>
                  </label>
                </div>

                {certificateProvided && (
                  <div className="flex items-center gap-4 pt-1 animate-view-fade">
                    <span className="text-xs text-slate-600">Certificate Type:</span>
                    <div className="flex items-center gap-2">
                      {['Participation', 'Merit', 'Appreciation'].map((type) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => setCertificateType(type)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                            certificateType === type
                              ? 'bg-orange-50 text-[#FF6B00] border-orange-300 font-bold shadow-2xs'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Event Budget & Spending Caps (PRD Module 4) */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Event Budget & Spending Caps
                    </h3>
                  </div>
                  {totalEventBudget > 0 && (
                    <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-md ${
                      isBudgetOverAllocated
                        ? 'bg-red-50 text-red-600 border border-red-200'
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {isBudgetOverAllocated
                        ? `Over by ₹${(totalAllocatedSum - totalEventBudget).toLocaleString()}`
                        : `Buffer: ₹${unallocatedBuffer.toLocaleString()}`
                      }
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Total Authorized Event Budget (₹)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="500"
                        value={totalEventBudget || ''}
                        onChange={(e) => {
                          setBudgetDirty(true);
                          setTotalEventBudget(Math.max(0, Number(e.target.value) || 0));
                        }}
                        placeholder="e.g. 50000 (Enter 0 if zero-budget event)"
                        className="w-full pl-8 pr-3.5 py-2.5 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                      />
                    </div>
                  </div>

                  {totalEventBudget > 0 && (
                    <div className="space-y-2 pt-1 animate-view-fade">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-700">Category Spending Caps:</span>
                        <span className="text-[11px] text-slate-400 font-mono">Allocated: ₹{totalAllocatedSum.toLocaleString()} / ₹{totalEventBudget.toLocaleString()}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {budgetCategories.map((cat, cIdx) => (
                          <div key={cat.name} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/90 space-y-1">
                            <span className="text-[11px] font-semibold text-slate-700 block truncate">{cat.name}</span>
                            <div className="relative">
                              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[10px] text-slate-400 font-bold">₹</span>
                              <input
                                type="number"
                                min="0"
                                value={cat.allocated || ''}
                                onChange={(e) => handleBudgetCategoryChange(cIdx, e.target.value)}
                                placeholder="0"
                                className="w-full pl-6 pr-2 py-1 text-xs font-bold rounded-lg bg-white border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Institutional Code of Conduct & Rules */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                    <h3 className="text-sm font-bold text-slate-900">
                      Rules & Guidelines <span className="text-[#FF6B00]">*</span>
                    </h3>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {rules.length} Rules Enforced
                  </span>
                </div>

                {/* Rules List */}
                <div className="space-y-2">
                  {rules.map((rule, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50/80 border border-slate-200 flex items-center justify-between text-xs gap-3 shadow-2xs"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-bold flex items-center justify-center flex-shrink-0 mt-0.5">
                          {idx + 1}
                        </span>
                        <span className="text-slate-800 leading-relaxed font-medium">{rule}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveRule(idx)}
                        className="p-1 text-slate-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors cursor-pointer flex-shrink-0"
                        title="Remove rule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {/* Add Custom Rule */}
                <div className="flex items-center gap-2 pt-2">
                  <input
                    type="text"
                    value={newRuleInput}
                    onChange={(e) => setNewRuleInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRule();
                      }
                    }}
                    placeholder="Type rule or guideline and press Add..."
                    className="flex-1 px-3.5 py-2.5 rounded-xl text-xs border border-slate-200 bg-white text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddRule}
                    className="px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-xs cursor-pointer flex-shrink-0"
                  >
                    Add Rule
                  </button>
                </div>

                {/* Preset Rule Quick-Add Chips */}
                <div className="pt-2">
                  <span className="text-[10px] uppercase text-slate-400 font-bold block mb-1.5">
                    Quick suggestions:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(PRESET_RULES_BY_CATEGORY[category] || PRESET_RULES)
                      .filter((pr) => !rules.includes(pr))
                      .map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setRules([...rules, preset])}
                        className="px-2.5 py-1 rounded-lg text-[10.5px] bg-slate-100 hover:bg-orange-50 hover:text-[#FF6B00] hover:border-orange-200 text-slate-600 border border-slate-200 transition-colors text-left flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate max-w-[280px]">{preset}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Terms and Conditions */}
              <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs space-y-2">
                <label className="block text-xs font-bold text-slate-900">
                  Terms & Conditions
                </label>
                <textarea
                  rows={2}
                  value={termsAndConditions}
                  onChange={(e) => setTermsAndConditions(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl text-xs border border-slate-200 bg-white text-slate-800 focus:outline-none focus:border-[#FF6B00] shadow-2xs leading-relaxed"
                />
              </div>
            </div>
          )}
        </div>

        {/* ========================================================
            STICKY BOTTOM ERROR BAR (Always visible near action buttons)
           ======================================================== */}
        {errorMsg && (
          <div role="alert" aria-live="polite" className="px-6 py-2.5 bg-red-50 border-t border-red-200 text-red-700 text-xs flex items-center justify-between gap-3 flex-shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-600" />
              <span className="font-semibold truncate" title={errorMsg}>{errorMsg}</span>
            </div>
            <button
              type="button"
              onClick={scrollModalToTop}
              className="text-[11px] font-bold text-red-700 hover:text-red-900 underline whitespace-nowrap cursor-pointer flex-shrink-0"
            >
              View top ↑
            </button>
          </div>
        )}

        {/* ========================================================
            MODAL FOOTER: Clear Progress Actions & Real API Trigger
           ======================================================== */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:pb-4 border-t border-slate-200 bg-white flex items-center justify-between gap-2 sm:gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2.5">
            {activeStep !== 'essentials' && (
              <button
                type="button"
                onClick={() => {
                  if (activeStep === 'governance') setActiveStep('participation');
                  else if (activeStep === 'participation') setActiveStep('essentials');
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            )}

            {activeStep !== 'governance' ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-black text-white transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handlePublish}
                disabled={isSubmitting}
                className="px-6 py-2.5 rounded-xl text-xs font-bold bg-[#FF6B00] hover:bg-[#EA5E00] text-white transition-all shadow-md shadow-orange-500/20 flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Saving Event...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>{isEditMode ? 'Save Changes' : 'Publish Event'}</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
