import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Receipt,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  IndianRupee,
  Building2,
  User,
  ShieldCheck,
  Tag
} from 'lucide-react';
import { submitExpenseClaimApi } from '../../api/expenses';
import { prepareConstrainedImage } from '../../utils/imageCompressor';

const EXPENSE_CATEGORIES = [
  'Food',
  'Refreshments',
  'Printing',
  'Decoration',
  'Marketing',
  'Logistics',
  'Equipment',
  'Hardware',
  'Transportation',
  'Prizes',
  'Miscellaneous',
  'Other',
];

export default function FileExpenseClaimModal({
  isOpen,
  onClose,
  events = [],
  defaultEventId = null,
  user = null,
  onClaimSuccess = () => {},
}) {
  if (!isOpen) return null;

  const availableEvents = React.useMemo(() => {
    return Array.isArray(events) ? [...events] : [];
  }, [events]);

  const [selectedEventId, setSelectedEventId] = useState(
    defaultEventId || (availableEvents[0] ? availableEvents[0]._id || availableEvents[0].id : '')
  );

  useEffect(() => {
    if (defaultEventId) {
      setSelectedEventId(defaultEventId);
    } else if (availableEvents[0]) {
      setSelectedEventId(availableEvents[0]._id || availableEvents[0].id);
    }
  }, [defaultEventId, isOpen, availableEvents]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Printing');
  const [otherDetails, setOtherDetails] = useState('');
  const [amount, setAmount] = useState('');
  const [coordinatorUpiId, setCoordinatorUpiId] = useState(
    user?.upiId || (user?.phonenumber ? `${user.phonenumber}@upi` : '')
  );
  const [accountHolderName, setAccountHolderName] = useState(user?.name || '');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [approverRole, setApproverRole] = useState('Faculty'); // 'Faculty' | 'Principal'

  // Bill file upload state
  const [billFile, setBillFile] = useState(null);
  const [billPreview, setBillPreview] = useState(null);
  const fileInputRef = useRef(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/') && file.size > 5 * 1024 * 1024) {
      setErrorMsg('PDF receipt size exceeds 5MB limit.');
      return;
    }

    let finalFile = file;
    if (file.type.startsWith('image/')) {
      try {
        finalFile = await prepareConstrainedImage(file, { maxKB: 200, maxWidth: 1200, maxHeight: 1200 });
      } catch (err) {
        setErrorMsg(err?.message || 'Receipt image must not exceed 200KB.');
        e.target.value = '';
        return;
      }
    }

    setBillFile(finalFile);
    setErrorMsg('');

    if (finalFile.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => setBillPreview(reader.result);
      reader.readAsDataURL(finalFile);
    } else {
      setBillPreview(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedEventId) {
      setErrorMsg('Please select an event for this expense claim.');
      return;
    }
    if (!title.trim()) {
      setErrorMsg('Please enter a claim title / description.');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setErrorMsg('Please enter a valid expense amount in ₹.');
      return;
    }
    const cleanUpi = coordinatorUpiId.trim();
    const cleanAcct = accountNumber.replace(/\s+/g, '').trim();
    const cleanIfsc = ifscCode.trim().toUpperCase();
    const hasAnyBankInput = Boolean(cleanAcct || cleanIfsc);

    if (hasAnyBankInput) {
      if (accountHolderName.trim().length < 2) {
        setErrorMsg('Please enter Account Holder Name for bank settlement.');
        return;
      }
      if (!/^[0-9]{9,18}$/.test(cleanAcct)) {
        setErrorMsg('Bank Account Number must be 9 to 18 digits.');
        return;
      }
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(cleanIfsc)) {
        setErrorMsg('Please enter a valid 11-character IFSC Code (e.g., SBIN0001234).');
        return;
      }
    }

    if (!cleanUpi && !hasAnyBankInput) {
      setErrorMsg('Please provide a Receiving UPI ID or Bank Account Number + IFSC Code for settlement.');
      return;
    }
    if (cleanUpi && !cleanUpi.includes('@')) {
      setErrorMsg('Please provide a valid receiving UPI ID (e.g. yourname@okaxis) or clear it to use bank transfer.');
      return;
    }
    if (!billFile) {
      setErrorMsg('Please attach the purchase bill receipt (Image or PDF).');
      return;
    }

    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('title', title.trim());
      formData.append('category', category);
      if (category === 'Other') {
        formData.append('otherCategoryDetails', otherDetails.trim());
      }
      formData.append('requestedAmount', String(numAmount));
      formData.append('assignedApproverRole', approverRole.toLowerCase());
      if (cleanUpi) {
        formData.append('coordinatorUpiId', cleanUpi);
      }
      if (hasAnyBankInput) {
        formData.append(
          'coordinatorBankDetails',
          JSON.stringify({
            accountHolderName: accountHolderName.trim(),
            accountNumber: cleanAcct,
            ifscCode: cleanIfsc,
            bankName: bankName.trim(),
          })
        );
      }
      formData.append('bill', billFile);

      const res = await submitExpenseClaimApi(selectedEventId, formData);
      const createdClaim = res?.data || res;
      if (!createdClaim || (!createdClaim._id && !createdClaim.id)) {
        throw new Error('Database did not return a valid expense claim record.');
      }

      setIsSubmitting(false);
      onClaimSuccess(createdClaim);
      onClose();
    } catch (err) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Failed to file claim in database.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-view-fade overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl my-auto rounded-3xl border border-slate-200 bg-white shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 tracking-tight">
                File Expense Claim
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-4 no-scrollbar">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Event Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Event <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#FF6B00] bg-white cursor-pointer shadow-2xs"
            >
              {availableEvents.map((ev) => (
                <option key={ev._id || ev.id} value={ev._id || ev.id}>
                  {ev.title || ev.name} ({ev.date || 'Active Term'})
                </option>
              ))}
            </select>
          </div>

          {/* Claim Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Expense Title / Description <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g., Event Flex Banners, Refreshments for Judges"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs placeholder:text-slate-400"
            />
          </div>

          {/* Category & Amount in 2-col Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Expense Category <span className="text-red-500">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#FF6B00] bg-white cursor-pointer shadow-2xs"
              >
                {EXPENSE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Claim Amount (₹) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-slate-400 font-bold text-xs">₹</span>
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-7 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
                />
              </div>
            </div>
          </div>

          {category === 'Other' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Specify Category Details
              </label>
              <input
                type="text"
                placeholder="Describe the nature of this expense"
                value={otherDetails}
                onChange={(e) => setOtherDetails(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
              />
            </div>
          )}

          {/* Receiving UPI ID & Approver Routing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Receiving UPI ID <span className="text-slate-400 font-normal">(or enter Bank below)</span>
              </label>
              <input
                type="text"
                placeholder="e.g., student@okaxis or 9876543210@ybl"
                value={coordinatorUpiId}
                onChange={(e) => setCoordinatorUpiId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:border-[#FF6B00] shadow-2xs"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Approver <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setApproverRole('Faculty')}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    approverRole === 'Faculty'
                      ? 'border-[#FF6B00] bg-orange-50 text-[#FF6B00]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Faculty Mentor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setApproverRole('Principal')}
                  className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    approverRole === 'Principal'
                      ? 'border-[#FF6B00] bg-orange-50 text-[#FF6B00]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Principal Desk</span>
                </button>
              </div>
            </div>
          </div>

          {/* Bank Account & IFSC Code for Coordinator Settlement */}
          <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">
                Bank Account for Settlement (NEFT / IMPS)
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                Encrypted at rest
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Account Holder Name
                </label>
                <input
                  type="text"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="Account holder name"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Bank Name (Optional)
                </label>
                <input
                  type="text"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="e.g., SBI / HDFC"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Account Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={18}
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="9 to 18 digit account no."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  IFSC Code
                </label>
                <input
                  type="text"
                  maxLength={11}
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                  placeholder="e.g., SBIN0001234"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                />
              </div>
            </div>
          </div>

          {/* Bill Receipt Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Bill or Receipt Document <span className="text-red-500">*</span>
            </label>
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*,application/pdf"
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className={`p-4 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center ${
                billFile
                  ? 'border-emerald-300 bg-emerald-50/50'
                  : 'border-slate-300 hover:border-[#FF6B00] bg-slate-50/60 hover:bg-orange-50/30'
              }`}
            >
              {billFile ? (
                <div className="flex items-center justify-center gap-3">
                  {billPreview ? (
                    <img
                      src={billPreview}
                      alt="Receipt preview"
                      className="w-12 h-12 object-cover rounded-lg border border-slate-200 shadow-2xs"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center">
                      <FileText className="w-5 h-5" />
                    </div>
                  )}
                  <div className="text-left">
                    <p className="text-xs font-bold text-slate-900 truncate max-w-xs">{billFile.name}</p>
                    <p className="text-[10px] text-emerald-700 font-mono font-medium">
                      {(billFile.size / 1024).toFixed(1)} KB • Click to replace file
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <UploadCloud className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-xs font-semibold text-slate-700">
                    Click or drag & drop receipt
                  </p>
                  <p className="text-[10px] text-slate-400">
                    PNG, JPG, or PDF up to 5MB
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-200 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#FF6B00] hover:bg-[#EA5E00] text-white shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Submitting Claim...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Submit Expense Claim</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
