import React, { useState } from 'react';
import {
  Sparkles,
  Users,
  QrCode,
  ArrowRight,
  ArrowDown,
  ShieldCheck,
  Compass,
  Bot
} from 'lucide-react';

export default function EcosystemFlowchartSection() {
  const [activeHoverNode, setActiveHoverNode] = useState(null);

  return (
    <section
      id="workflow-section"
      className="py-14 sm:py-20 bg-gradient-to-b from-[#FFF4E8] via-[#FFFAF5] to-white border-t border-orange-200/50 relative overflow-hidden w-full max-w-[100vw]"
    >
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[350px] bg-orange-100/40 rounded-full blur-3xl pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="text-center max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FFF7ED] text-[#FF6B00] border border-[#FFEDD5] text-sm font-bold uppercase tracking-wider">
            <Compass size={15} className="text-[#FF6B00]" />
            <span>Unified Architecture</span>
          </div>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-black text-[#111827] tracking-tight leading-tight">
            Your campus events are{' '}
            <span className="text-[#FF6B00] relative inline-block">
              everywhere
              <span className="absolute -bottom-1 inset-x-0 h-1 bg-[#FF6B00]/30 rounded-full" />
            </span>
            .<br className="hidden sm:inline" />
            <span className="text-[#9CA3AF] font-bold"> Now, so are </span>
            <span className="text-[#111827]">you</span>.
          </h2>

          <p className="text-base sm:text-lg text-[#6B7280] font-medium max-w-2xl mx-auto">
            A single real-time event operating system synchronizing student registrations, rulebook embeddings, organiser governance, and gate turnstiles.
          </p>
        </div>

        {/* Mobile Workflow Stepper */}
        <div className="flex lg:hidden items-center justify-between px-3 py-2.5 bg-white rounded-2xl border border-[#E5E7EB] shadow-snow overflow-x-auto gap-1">
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] whitespace-nowrap">
            <span className="w-5 h-5 rounded-full bg-[#FF6B00] text-white flex items-center justify-center text-[10px] font-black">1</span>
            <span>Student</span>
          </div>
          <ArrowRight size={12} className="text-gray-300 flex-shrink-0" />
          <div className="flex items-center gap-1 text-[11px] font-bold text-blue-600 whitespace-nowrap">
            <span className="w-5 h-5 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-[10px] font-black">2</span>
            <span>AI RAG</span>
          </div>
          <ArrowRight size={12} className="text-gray-300 flex-shrink-0" />
          <div className="flex items-center gap-1 text-[11px] font-bold text-[#FF6B00] whitespace-nowrap">
            <span className="w-5 h-5 rounded-full bg-orange-100 text-[#FF6B00] flex items-center justify-center text-[10px]">
              <Sparkles size={11} />
            </span>
            <span>AI Core</span>
          </div>
          <ArrowRight size={12} className="text-gray-300 flex-shrink-0" />
          <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 whitespace-nowrap">
            <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center text-[10px] font-black">3</span>
            <span>Organiser</span>
          </div>
          <ArrowRight size={12} className="text-gray-300 flex-shrink-0" />
          <div className="flex items-center gap-1 text-[11px] font-bold text-amber-600 whitespace-nowrap">
            <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-[10px] font-black">4</span>
            <span>Gate</span>
          </div>
        </div>

        {/* Connected Node Flowchart */}
        <div className="relative max-w-5xl mx-auto my-4 sm:my-8 p-4 sm:p-10 rounded-3xl bg-[#F8F9FA]/80 border border-[#E5E7EB] shadow-snow-md">
          <div className="hidden lg:block absolute inset-0 pointer-events-none">
            <svg className="w-full h-full" viewBox="0 0 960 480" fill="none">
              <path
                d="M 480 240 C 360 240, 320 110, 240 110"
                stroke={activeHoverNode === 'student' ? '#FF6B00' : '#E5E7EB'}
                strokeWidth={activeHoverNode === 'student' ? '2.5' : '2'}
                className="transition-colors duration-300"
              />
              <path d="M 480 240 C 360 240, 320 110, 240 110" stroke="#FF6B00" strokeWidth="2" strokeOpacity="0.8" className="animate-dash" />

              <path
                d="M 480 240 C 360 240, 320 370, 240 370"
                stroke={activeHoverNode === 'rag' ? '#3B82F6' : '#E5E7EB'}
                strokeWidth={activeHoverNode === 'rag' ? '2.5' : '2'}
                className="transition-colors duration-300"
              />
              <path d="M 480 240 C 360 240, 320 370, 240 370" stroke="#3B82F6" strokeWidth="2" strokeOpacity="0.8" className="animate-dash" />

              <path
                d="M 480 240 C 600 240, 640 110, 720 110"
                stroke={activeHoverNode === 'faculty' ? '#10B981' : '#E5E7EB'}
                strokeWidth={activeHoverNode === 'faculty' ? '2.5' : '2'}
                className="transition-colors duration-300"
              />
              <path d="M 480 240 C 600 240, 640 110, 720 110" stroke="#10B981" strokeWidth="2" strokeOpacity="0.8" className="animate-dash" />

              <path
                d="M 480 240 C 600 240, 640 370, 720 370"
                stroke={activeHoverNode === 'scanner' ? '#F59E0B' : '#E5E7EB'}
                strokeWidth={activeHoverNode === 'scanner' ? '2.5' : '2'}
                className="transition-colors duration-300"
              />
              <path d="M 480 240 C 600 240, 640 370, 720 370" stroke="#F59E0B" strokeWidth="2" strokeOpacity="0.8" className="animate-dash" />
            </svg>
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
            <div className="lg:col-span-4 space-y-4 sm:space-y-6">
              <div
                onMouseEnter={() => setActiveHoverNode('student')}
                onMouseLeave={() => setActiveHoverNode(null)}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-snow hover:shadow-snow-md hover:border-[#FF6B00] transition-all text-left group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#FF6B00] flex items-center justify-center font-bold">
                    <Users size={20} />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-orange-50 text-[#C2410C] font-bold border border-orange-200">
                    STEP 01
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-[#111827] group-hover:text-[#FF6B00] transition-colors">
                  Student Portal
                </h4>
                <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                  Instant Team Registration & OTP Verification with dynamic repeatable member rosters and UPI reconciliation.
                </p>
              </div>

              <div className="flex lg:hidden justify-center py-1">
                <div className="w-7 h-7 rounded-full bg-orange-100 text-[#FF6B00] flex items-center justify-center shadow-xs">
                  <ArrowDown size={14} className="animate-bounce" />
                </div>
              </div>

              <div
                onMouseEnter={() => setActiveHoverNode('rag')}
                onMouseLeave={() => setActiveHoverNode(null)}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-snow hover:shadow-snow-md hover:border-blue-500 transition-all text-left group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
                    <Bot size={20} />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold border border-blue-200">
                    STEP 02
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-[#111827] group-hover:text-blue-600 transition-colors">
                  AI RAG Chatbot
                </h4>
                <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                  24/7 Qdrant Rulebook Q&A Assistant answering queries about team limits, fees, and guidelines with PII guardrails.
                </p>
              </div>
            </div>

            <div className="flex lg:hidden justify-center py-1">
              <div className="flex flex-col items-center gap-1">
                <div className="w-0.5 h-4 bg-gradient-to-b from-blue-300 to-[#FF6B00]" />
                <div className="w-8 h-8 rounded-full bg-[#FF6B00] text-white flex items-center justify-center shadow-orange-glow">
                  <ArrowDown size={15} />
                </div>
                <div className="w-0.5 h-4 bg-gradient-to-b from-[#FF6B00] to-emerald-300" />
              </div>
            </div>

            <div className="lg:col-span-4 flex flex-col items-center justify-center text-center my-2 lg:my-0">
              <div className="relative group">
                <div className="absolute -inset-4 bg-gradient-to-r from-orange-400 to-amber-500 rounded-3xl blur-xl opacity-30 group-hover:opacity-60 transition-opacity animate-pulse" />
                <div className="relative w-44 sm:w-52 p-6 rounded-3xl bg-white border-2 border-[#FF6B00] shadow-snow-xl text-center space-y-3">
                  <div className="w-16 h-16 rounded-2xl bg-[#FF6B00] text-white flex items-center justify-center mx-auto shadow-orange-glow transition-transform group-hover:scale-105">
                    <Sparkles size={32} />
                  </div>
                  <div>
                    <h3 className="text-lg sm:text-xl font-black text-[#111827] tracking-tight">
                      EventHub AI Core
                    </h3>
                    <p className="text-xs text-[#6B7280] font-medium leading-tight mt-1">
                      Autonomous Event Orchestrator
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] text-[#065F46] border border-[#A7F3D0] text-[10px] font-extrabold tracking-wider">
                    <span className="w-2 h-2 rounded-full bg-[#10B981] animate-ping" />
                    <span>● LIVE AI CO-PILOT</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex lg:hidden justify-center py-1">
              <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shadow-xs">
                <ArrowDown size={14} className="animate-bounce" />
              </div>
            </div>

            <div className="lg:col-span-4 space-y-4 sm:space-y-6">
              <div
                onMouseEnter={() => setActiveHoverNode('faculty')}
                onMouseLeave={() => setActiveHoverNode(null)}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-snow hover:shadow-snow-md hover:border-emerald-500 transition-all text-left group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#10B981] flex items-center justify-center font-bold">
                    <ShieldCheck size={20} />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                    STEP 03
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-[#111827] group-hover:text-emerald-600 transition-colors">
                  Organiser Command
                </h4>
                <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                  PDF Rulebook Vectorization & AI Operations Console for real-time registrations, budgets, and approvals.
                </p>
              </div>

              <div className="flex lg:hidden justify-center py-1">
                <div className="w-7 h-7 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center shadow-xs">
                  <ArrowDown size={14} className="animate-bounce" />
                </div>
              </div>

              <div
                onMouseEnter={() => setActiveHoverNode('scanner')}
                onMouseLeave={() => setActiveHoverNode(null)}
                className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-snow hover:shadow-snow-md hover:border-amber-500 transition-all text-left group"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#F59E0B] flex items-center justify-center font-bold">
                    <QrCode size={20} />
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold border border-amber-200">
                    STEP 04
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-bold text-[#111827] group-hover:text-amber-600 transition-colors">
                  Sub-3ms Gate & Food Scan
                </h4>
                <p className="text-sm text-[#6B7280] mt-1.5 leading-relaxed">
                  Atomic Redis QR Check-In & Meal Pass Validation guaranteeing fast turnstile admissions and double-claim guards.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
