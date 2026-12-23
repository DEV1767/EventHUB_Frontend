import React, { useEffect, useState } from 'react';
import { AlertCircle, Bug, CheckCircle2, ImagePlus, Send, X } from 'lucide-react';
import { submitIssueReportApi } from '../../api/issues';
import {
  clearServer500Issue,
  getAutoCapturedContext,
  getLastCapturedError,
  subscribeServer500Issue,
} from '../../utils/issueReporter';

const CATEGORIES = [
  'Technical error',
  'Registration problem',
  'Payment problem',
  'AI chatbot problem',
  'Event information incorrect',
  'Login/authentication problem',
  'Other',
];

const MAX_SCREENSHOT_BYTES = 200 * 1024;

export default function ReportIssueModal() {
  const [has500Issue, setHas500Issue] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [category, setCategory] = useState('Technical error');
  const [description, setDescription] = useState('');
  const [expectedBehaviour, setExpectedBehaviour] = useState('');
  const [actualBehaviour, setActualBehaviour] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedReportId, setSubmittedReportId] = useState('');
  const [capturedError, setCapturedError] = useState(null);

  useEffect(() => {
    return subscribeServer500Issue(setHas500Issue);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setCapturedError(getLastCapturedError());
      setErrorMsg('');
    }
  }, [isOpen]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setScreenshotFile(null);
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please attach a PNG, JPG, or WEBP screenshot.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_SCREENSHOT_BYTES) {
      setErrorMsg('Screenshot must be 200 KB or smaller.');
      e.target.value = '';
      return;
    }
    setErrorMsg('');
    setScreenshotFile(file);
  };

  const handleReset = () => {
    setDescription('');
    setExpectedBehaviour('');
    setActualBehaviour('');
    setScreenshotFile(null);
    setErrorMsg('');
    setSubmittedReportId('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (description.trim().length < 5) {
      setErrorMsg('Please describe the issue (at least 5 characters).');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const ctx = getAutoCapturedContext();
      const formData = new FormData();
      formData.append('category', category);
      formData.append('title', description.trim().slice(0, 120));
      formData.append('description', description.trim());
      if (expectedBehaviour.trim()) formData.append('expectedBehaviour', expectedBehaviour.trim());
      if (actualBehaviour.trim()) formData.append('actualBehaviour', actualBehaviour.trim());
      formData.append('pageUrl', ctx.pageUrl);
      formData.append('route', ctx.route);
      formData.append('browserInfo', ctx.browserInfo);
      formData.append('deviceInfo', ctx.deviceInfo);

      if (capturedError) {
        if (capturedError.errorMessage) formData.append('errorMessage', capturedError.errorMessage);
        if (capturedError.stackTrace) formData.append('stackTrace', capturedError.stackTrace);
        if (capturedError.apiEndpoint) formData.append('apiEndpoint', capturedError.apiEndpoint);
        if (capturedError.httpStatus) formData.append('httpStatus', String(capturedError.httpStatus));
        if (capturedError.requestId) formData.append('requestId', capturedError.requestId);
      }

      if (screenshotFile) {
        formData.append('screenshot', screenshotFile);
      }

      const res = await submitIssueReportApi(formData);
      setSubmittedReportId(res?.data?.reportId || 'Submitted');
      clearServer500Issue();
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to submit report right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!has500Issue && !isOpen) return null;

  return (
    <>
      {/* Floating Report an Issue Button (only visible when a 500 server issue occurs) */}
      {has500Issue && (
        <div className="fixed bottom-5 left-4 sm:bottom-6 sm:left-6 z-[45] inline-flex items-center gap-1 rounded-full bg-white/95 border border-red-200 hover:border-[#FF6B00] shadow-snow-xl backdrop-blur-md pr-1.5 transition-all">
          <button
            type="button"
            onClick={() => {
              setSubmittedReportId('');
              setIsOpen(true);
            }}
            className="inline-flex items-center gap-2 pl-3 pr-1.5 py-2 text-xs font-bold text-[#111827] cursor-pointer"
          >
            <span className="w-5 h-5 rounded-full bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
              <Bug className="w-3.5 h-3.5" />
            </span>
            <span>Report an Issue</span>
          </button>
          <button
            type="button"
            onClick={() => clearServer500Issue()}
            aria-label="Dismiss issue report button"
            className="p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {isOpen && (
        <div className="fixed inset-0 z-[90] bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="relative w-full max-w-lg bg-white rounded-t-3xl rounded-b-none sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh]">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-orange-50 border border-orange-200 text-[#FF6B00] flex items-center justify-center">
                  <Bug className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900">Report an Issue</h2>
                  <p className="text-xs text-slate-500">Help us fix bugs or incorrect event details</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close issue modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submittedReportId ? (
              <div className="p-6 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Report Submitted</h3>
                <p className="text-xs text-slate-600 max-w-sm mx-auto">
                  Thank you! Your report has been logged for our team with reference ID{' '}
                  <span className="font-mono font-bold text-slate-900">{submittedReportId}</span>.
                </p>
                <div className="pt-2 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      handleReset();
                      setIsOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-[#111827] text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-3.5">
                {errorMsg && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Issue Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#FF6B00]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Issue Description <span className="text-[#FF6B00]">*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what happened..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:border-[#FF6B00]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Expected Behaviour</label>
                    <textarea
                      rows={2}
                      value={expectedBehaviour}
                      onChange={(e) => setExpectedBehaviour(e.target.value)}
                      placeholder="What should happen?"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Actual Behaviour</label>
                    <textarea
                      rows={2}
                      value={actualBehaviour}
                      onChange={(e) => setActualBehaviour(e.target.value)}
                      placeholder="What actually happened?"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-800 focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Screenshot (Optional, PNG/JPG/WEBP, max 200 KB)
                  </label>
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-orange-50/40 cursor-pointer text-xs text-slate-600">
                    <span className="flex items-center gap-2 truncate">
                      <ImagePlus className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                      <span className="truncate">
                        {screenshotFile ? screenshotFile.name : 'Attach screenshot'}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-500 space-y-0.5">
                  <div className="font-semibold text-slate-700">Auto-captured context (no passwords or tokens):</div>
                  <div className="truncate">Route: {typeof window !== 'undefined' ? window.location.pathname : '/'}</div>
                  {capturedError?.errorMessage && (
                    <div className="truncate text-amber-700">
                      Recent error: {capturedError.errorMessage}
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{submitting ? 'Submitting...' : 'Submit Report'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
