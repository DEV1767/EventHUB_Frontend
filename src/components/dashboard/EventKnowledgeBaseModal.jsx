import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  UploadCloud,
  FileText,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Send,
  Bell,
  Clock,
  RefreshCw,
  Bot,
  ShieldCheck,
  Database,
  Radio,
  Check,
  FileCheck
} from 'lucide-react';
import {
  uploadEventDocumentPdfApi,
  syncEventNoticeApi,
  fetchEventKnowledgeBaseApi,
  toggleEventAiChatApi,
  queryStudentRagApi
} from '../../api/ai';
import { renderStructuredMessage } from './StudentRagChat';

export default function EventKnowledgeBaseModal({ event, isOpen, onClose, onEventUpdated }) {
  const [activeTab, setActiveTab] = useState('documents'); // 'documents' | 'notices' | 'test'
  const [isLoading, setIsLoading] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [notices, setNotices] = useState([]);
  const [isAiChatEnabled, setIsAiChatEnabled] = useState(true);
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', message: string }

  // PDF Upload Form State
  const [selectedFile, setSelectedFile] = useState(null);
  const [docTitle, setDocTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Live Notice Form State
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeText, setNoticeText] = useState('');
  const [noticePriority, setNoticePriority] = useState('info'); // 'info' | 'urgent' | 'schedule'
  const [isBroadcasting, setIsBroadcasting] = useState(false);

  // Test Assistant Query State
  const [testQuery, setTestQuery] = useState('');
  const [testResponse, setTestResponse] = useState(null);
  const [isTesting, setIsTesting] = useState(false);

  const eventId = event?._id || event?.id;

  // Load knowledge base data whenever modal opens
  useEffect(() => {
    if (isOpen && eventId) {
      loadKnowledgeBase();
    }
  }, [isOpen, eventId]);

  const loadKnowledgeBase = async () => {
    if (!eventId) return;
    setIsLoading(true);
    setFeedback(null);
    try {
      const res = await fetchEventKnowledgeBaseApi(eventId);
      const data = res?.data || {};
      setDocuments(data.documents || []);
      setNotices(data.notices || []);
      if (typeof data.event?.isAiChatEnabled === 'boolean') {
        setIsAiChatEnabled(data.event.isAiChatEnabled);
      }
    } catch (err) {
      console.error('Failed to load knowledge base:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleAi = async () => {
    try {
      const res = await toggleEventAiChatApi(eventId);
      const newState = res?.data?.isAiChatEnabled;
      setIsAiChatEnabled(newState);
      setFeedback({
        type: 'success',
        message: `Student AI Assistant is now ${newState ? 'enabled' : 'disabled'} for this event.`
      });
      if (onEventUpdated) onEventUpdated();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to toggle AI chat status'
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        setFeedback({ type: 'error', message: 'Only PDF documents can be uploaded for event knowledge.' });
        return;
      }
      setSelectedFile(file);
      if (!docTitle) {
        setDocTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      setFeedback(null);
    }
  };

  const handleUploadDocument = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: 'error', message: 'Please select a PDF document to upload.' });
      return;
    }

    setIsUploading(true);
    setFeedback(null);

    try {
      await uploadEventDocumentPdfApi(eventId, selectedFile, docTitle.trim());
      setFeedback({
        type: 'success',
        message: `Successfully uploaded "${selectedFile.name}". Knowledge base updated.`
      });
      setSelectedFile(null);
      setDocTitle('');
      if (fileInputRef.current) fileInputRef.current.value = '';
      await loadKnowledgeBase();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to process and upload PDF document.'
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleBroadcastNotice = async (e) => {
    e.preventDefault();
    if (!noticeText.trim()) {
      setFeedback({ type: 'error', message: 'Please enter the announcement or update content.' });
      return;
    }

    setIsBroadcasting(true);
    setFeedback(null);

    try {
      await syncEventNoticeApi(
        eventId,
        noticeText.trim(),
        noticeTitle.trim() || 'Event Day Announcement',
        noticePriority
      );
      setFeedback({
        type: 'success',
        message: 'Live notice posted! Student assistant has been updated.'
      });
      setNoticeTitle('');
      setNoticeText('');
      setNoticePriority('info');
      await loadKnowledgeBase();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.message || 'Failed to broadcast event notice.'
      });
    } finally {
      setIsBroadcasting(false);
    }
  };

  const handleTestQuery = async (e) => {
    if (e) e.preventDefault();
    if (!testQuery.trim()) return;

    setIsTesting(true);
    setTestResponse(null);

    try {
      const res = await queryStudentRagApi(eventId, testQuery.trim());
      const answer = res?.data?.answer || res?.answer || 'Response generated from event knowledge.';
      setTestResponse({
        answer,
        query: testQuery.trim(),
        source: 'Event Knowledge Base',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      });
    } catch (err) {
      setTestResponse({
        answer: err.message || 'Unable to test query. Please ensure backend services are active.',
        query: testQuery.trim(),
        source: 'System Notice',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isError: true
      });
    } finally {
      setIsTesting(false);
    }
  };

  if (!isOpen || !event) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div className="relative w-full max-w-4xl bg-white rounded-t-3xl rounded-b-none sm:rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[94dvh] sm:max-h-[92vh] animate-scale-up">
        
        {/* ========================================================
            1. RESPONSIVE MODAL HEADER
            Adapts cleanly between 360px mobile view and desktop
           ======================================================== */}
        <div className="p-3.5 sm:px-6 sm:py-4 border-b border-slate-200 bg-slate-50 flex-shrink-0">
          {/* Top Row: Icon + Title + Close Button */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-orange-100 border border-orange-200 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                <Database className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Event Knowledge Base
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-500 truncate hidden sm:block">
                  {event.title} • {event.category || 'General'}
                </p>
              </div>
            </div>

            {/* Actions: Desktop Toggle + Close */}
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={handleToggleAi}
                className={`hidden sm:inline-flex px-3 py-1.5 rounded-xl border text-xs font-semibold items-center gap-1.5 cursor-pointer transition-colors ${
                  isAiChatEnabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-100 text-slate-500 border-slate-300 hover:bg-slate-200'
                }`}
                title="Toggle Student AI Assistant for this event"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>AI Chat: {isAiChatEnabled ? 'Enabled' : 'Disabled'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile-Only Sub-Row: Event Name & AI Toggle Pill */}
          <div className="sm:hidden mt-2 pt-2 border-t border-slate-200/60 flex items-center justify-between gap-2">
            <p className="text-[11px] text-slate-600 font-medium truncate flex-1 min-w-0">
              {event.title}
            </p>
            <button
              type="button"
              onClick={handleToggleAi}
              className={`px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer transition-colors flex-shrink-0 ${
                isAiChatEnabled
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-500 border-slate-300'
              }`}
            >
              <Bot className="w-3 h-3" />
              <span>{isAiChatEnabled ? 'AI Chat Active' : 'AI Chat Off'}</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Alert */}
        {feedback && (
          <div
            className={`px-3.5 sm:px-5 py-2.5 flex items-center justify-between gap-3 text-xs border-b ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              )}
              <span className="truncate">{feedback.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-400 hover:text-slate-600 cursor-pointer flex-shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Navigation Tabs - Responsive Scrollable Row */}
        <div className="flex items-center border-b border-slate-200 bg-white px-3 sm:px-5 gap-2 sm:gap-4 overflow-x-auto no-scrollbar scrollbar-none flex-shrink-0">
          {[
            { id: 'documents', label: 'Documents (PDF)', icon: FileText, count: documents.length },
            { id: 'notices', label: 'Live Updates', icon: Radio, count: notices.length },
            { id: 'test', label: 'Test Assistant', icon: Sparkles },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setFeedback(null);
                }}
                className={`flex items-center gap-1.5 py-2.5 sm:py-3 border-b-2 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer flex-shrink-0 ${
                  isActive
                    ? 'border-[#FF6B00] text-[#FF6B00]'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                      isActive ? 'bg-orange-100 text-[#FF6B00]' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content Body - Responsive Padding */}
        <div className="p-3.5 sm:p-5 overflow-y-auto flex-1 space-y-4 sm:space-y-5 bg-slate-50/50">
          
          {/* TAB 1: UPLOAD DOCUMENTS (PDF) */}
          {activeTab === 'documents' && (
            <div className="space-y-4">
              {/* Document Ingestion Card */}
              <div className="p-3.5 sm:p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3.5">
                <div className="flex items-start sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                      Upload Official Event PDF
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={loadKnowledgeBase}
                    disabled={isLoading}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer transition-colors flex-shrink-0"
                    title="Refresh records"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <form onSubmit={handleUploadDocument} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Document Title
                      </label>
                      <input
                        type="text"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="e.g. Official Rulebook & Guidelines"
                        className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Select PDF File
                      </label>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/pdf"
                        onChange={handleFileChange}
                        className="w-full text-xs text-slate-500 file:mr-2.5 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-orange-50 file:text-[#FF6B00] hover:file:bg-orange-100 cursor-pointer"
                      />
                    </div>
                  </div>

                  {selectedFile && (
                    <div className="p-2.5 sm:p-3 rounded-xl bg-orange-50/60 border border-orange-200/80 flex items-center justify-between text-xs text-slate-700 gap-2 flex-wrap">
                      <div className="flex items-center gap-2 min-w-0 truncate">
                        <FileText className="w-4 h-4 text-[#FF6B00] flex-shrink-0" />
                        <span className="font-semibold truncate">{selectedFile.name}</span>
                        <span className="text-slate-400 font-mono text-[11px] flex-shrink-0">
                          ({Math.round(selectedFile.size / 1024)} KB)
                        </span>
                      </div>
                      <span className="text-[10px] font-mono font-bold text-[#FF6B00] bg-white px-2 py-0.5 rounded border border-orange-200 flex-shrink-0">
                        Ready to Upload
                      </span>
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isUploading || !selectedFile}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isUploading ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Uploading Document...</span>
                        </>
                      ) : (
                        <>
                          <UploadCloud className="w-3.5 h-3.5" />
                          <span>Upload Document</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Indexed Documents Table */}
              <div className="p-3.5 sm:p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Event Documents ({documents.length})
                  </h3>
                  <span className="text-[10px] sm:text-[11px] font-mono text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                    Active Reference
                  </span>
                </div>

                {documents.length === 0 ? (
                  <div className="p-6 sm:p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-1.5">
                    <FileText className="w-7 h-7 sm:w-8 sm:h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No documents uploaded yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                    {documents.map((doc, idx) => (
                      <div
                        key={doc._id || idx}
                        className="p-3 sm:p-3.5 bg-white hover:bg-slate-50 flex items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-orange-50 border border-orange-200 text-[#FF6B00] flex items-center justify-center flex-shrink-0">
                            <FileCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          </div>
                          <div className="min-w-0">
                            <h4 className="text-xs font-bold text-slate-900 truncate">
                              {doc.title || doc.filename}
                            </h4>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5 truncate">
                              {doc.filename} • Uploaded{' '}
                              {new Date(doc.createdAt || doc.uploadedAt || Date.now()).toLocaleDateString()}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 flex-shrink-0">
                          <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Active</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: LIVE EVENT-DAY UPDATES / FLASH NOTICES */}
          {activeTab === 'notices' && (
            <div className="space-y-4">
              {/* Broadcast Notice Form */}
              <div className="p-3.5 sm:p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3.5">
                <div className="flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#FF6B00] animate-pulse" />
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Post Live Event-Day Update
                  </h3>
                </div>

                <form onSubmit={handleBroadcastNotice} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Notice Headline
                      </label>
                      <input
                        type="text"
                        value={noticeTitle}
                        onChange={(e) => setNoticeTitle(e.target.value)}
                        placeholder="e.g. Round 2 Venue Relocated to Seminar Hall 3"
                        className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                        Priority Level
                      </label>
                      <select
                        value={noticePriority}
                        onChange={(e) => setNoticePriority(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-700 font-medium focus:outline-none focus:border-[#FF6B00] cursor-pointer"
                      >
                        <option value="info">Normal (General Info)</option>
                        <option value="urgent">Urgent / High Priority</option>
                        <option value="schedule">Schedule / Venue Change</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                      Update Message
                    </label>
                    <textarea
                      rows={3}
                      value={noticeText}
                      onChange={(e) => setNoticeText(e.target.value)}
                      placeholder="e.g. Coding round starts at 02:30 PM in Seminar Hall 3. Lunch tokens are available at Counter B."
                      className="w-full px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                    />
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={isBroadcasting || !noticeText.trim()}
                      className="w-full sm:w-auto px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#EA5E00] text-white text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isBroadcasting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Posting Update...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Post Update</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Active Notices Stream */}
              <div className="p-3.5 sm:p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Live Event Updates ({notices.length})
                  </h3>
                  <span className="text-[10px] sm:text-[11px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 font-semibold">
                    Live
                  </span>
                </div>

                {notices.length === 0 ? (
                  <div className="p-6 sm:p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-1.5">
                    <Bell className="w-7 h-7 sm:w-8 sm:h-8 text-slate-300 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No live notices posted yet</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {notices.map((n, idx) => (
                      <div
                        key={n._id || idx}
                        className={`p-3.5 rounded-xl border transition-all ${
                          n.priority === 'urgent'
                            ? 'bg-red-50/50 border-red-200'
                            : n.priority === 'schedule'
                            ? 'bg-amber-50/50 border-amber-200'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span
                              className={`text-[9.5px] font-mono font-bold uppercase px-1.5 py-0.5 rounded ${
                                n.priority === 'urgent'
                                  ? 'bg-red-100 text-red-700'
                                  : n.priority === 'schedule'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-orange-100 text-[#FF6B00]'
                              }`}
                            >
                              {n.priority === 'urgent' ? 'Urgent' : n.priority === 'schedule' ? 'Schedule' : 'Notice'}
                            </span>
                            <h4 className="text-xs font-bold text-slate-900">
                              {n.title}
                            </h4>
                          </div>

                          <span className="text-[10px] font-mono text-slate-400 flex-shrink-0">
                            {new Date(n.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>

                        <p className="text-xs text-slate-700 leading-relaxed">
                          {n.text}
                        </p>

                        <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400 font-mono">
                          <span>By {n.authorName || 'Coordinator'}</span>
                          <span className="text-emerald-600 font-semibold flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            <span>Active in Assistant</span>
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: TEST ASSISTANT */}
          {activeTab === 'test' && (
            <div className="space-y-4">
              <div className="p-3.5 sm:p-5 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3.5">
                <div>
                  <h3 className="text-xs sm:text-sm font-bold text-slate-900">
                    Test Assistant Answers
                  </h3>
                </div>

                {/* Quick Test Query Suggestions */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono uppercase text-slate-400 font-bold">Quick test:</span>
                  {[
                    'When does Round 2 start?',
                    'Where is the event venue?',
                    'What are the team prerequisites?',
                    'Lunch timing & meal counter'
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => {
                        setTestQuery(sample);
                        handleTestQuery();
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] bg-slate-100 hover:bg-orange-50 hover:text-[#FF6B00] text-slate-700 transition-colors cursor-pointer border border-slate-200"
                    >
                      {sample}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleTestQuery} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={testQuery}
                    onChange={(e) => setTestQuery(e.target.value)}
                    placeholder="Ask a question about schedules, venue, or rules..."
                    className="flex-1 px-3 py-2 rounded-xl text-xs bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-[#FF6B00]"
                  />
                  <button
                    type="submit"
                    disabled={isTesting || !testQuery.trim()}
                    className="w-full sm:w-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isTesting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                    )}
                    <span>Ask Question</span>
                  </button>
                </form>

                {/* Test Output Box */}
                {testResponse && (
                  <div
                    className={`p-3.5 sm:p-4 rounded-xl border space-y-2 ${
                      testResponse.isError
                        ? 'bg-red-50/60 border-red-200'
                        : 'bg-orange-50/40 border-orange-200/80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <div className="flex items-center gap-1.5 font-bold text-slate-700">
                        <Bot className="w-3.5 h-3.5 text-[#FF6B00]" />
                        <span>Assistant Answer</span>
                      </div>
                      <span className="text-slate-400">{testResponse.timestamp}</span>
                    </div>

                    <div className="text-xs text-slate-800 leading-relaxed font-sans space-y-2">
                      {renderStructuredMessage(testResponse.answer, false)}
                    </div>

                    <div className="pt-2 border-t border-orange-200/60 flex items-center justify-between text-[10px] font-mono text-slate-500">
                      <span className="truncate max-w-[200px]">Query: "{testResponse.query}"</span>
                      <span className="text-orange-700 font-semibold">{testResponse.source}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Responsive Footer */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-end text-xs text-slate-500 flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer text-xs"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}