import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Bot,
  Globe,
  Mic,
  PhoneCall,
  Send,
  ShieldAlert,
  Volume2,
  WifiOff,
} from 'lucide-react';
import { useSettings } from '../contexts/SettingsContext';
import { api } from '../services/api';
import { DISASTER_GUIDES, EMERGENCY_CONTACTS } from '../utils/safetyData';

export const PublicSafetyGuidePage: React.FC = () => {
  const { language, setLanguage } = useSettings();
  const [selectedGuide, setSelectedGuide] = useState(DISASTER_GUIDES[0]);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [userMsg, setUserMsg] = useState('');
  const [aiReply, setAiReply] = useState<any>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOffline(false);
    const onOffline = () => setIsOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    api
      .get('/weather/alerts')
      .then((res) => setAlerts(res.data?.items || []))
      .catch(() => setAlerts([]));

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const speakText = (lines: string[]) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(lines.join('. '));
    utterance.lang = language === 'te' ? 'te-IN' : 'en-IN';
    window.speechSynthesis.speak(utterance);
  };

  const startVoiceInput = () => {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.lang = language === 'te' ? 'te-IN' : 'en-IN';
    recognition.onresult = (event: any) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      setUserMsg(transcript);
    };
    recognition.start();
  };

  const handleAskAI = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userMsg.trim()) return;
    setAsking(true);
    try {
      const res = await api.post('/ai/safety-assistant', {
        emergency_type: selectedGuide.id,
        message: userMsg,
        language,
      });
      setAiReply(res.data);
    } catch {
      setAiReply({
        immediate_actions: selectedGuide.actions[language],
        ai_available: false,
        ai_note:
          language === 'te'
            ? 'నెట్‌వర్క్ అందుబాటులో లేదు. పై తక్షణ భద్రతా సూచనలను పాటించండి.'
            : 'Network unavailable. Follow the preloaded verified safety actions above.',
      });
    } finally {
      setAsking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#101B2D]">
      <header className="bg-[#101B2D] text-white px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="font-bold text-sm flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
          EMERGENCY MANAGEMENT
        </Link>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setLanguage(language === 'en' ? 'te' : 'en')}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5"
          >
            <Globe className="w-3.5 h-3.5 text-blue-400" />
            {language === 'en' ? 'తెలుగు (Telugu)' : 'English'}
          </button>
          <Link
            to="/signin"
            className="px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-xs font-semibold"
          >
            Sign In
          </Link>
          <Link
            to="/citizen-sos"
            className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-red-700 text-xs font-bold"
          >
            SOS
          </Link>
        </div>
      </header>

      {isOffline && (
        <div className="bg-amber-100 border-b border-amber-300 px-4 py-2.5 text-xs text-amber-900 flex items-center justify-center gap-2 font-medium">
          <WifiOff className="w-4 h-4" />
          {language === 'te'
            ? 'ఆఫ్‌లైన్ మోడ్: సేవ్ చేసిన భద్రతా సూచనలు & అత్యవసర నంబర్లు చూపబడుతున్నాయి.'
            : 'Offline Mode Active: Showing cached verified safety instructions and emergency contacts.'}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2">
              <ShieldAlert className="w-7 h-7 text-[#DC2626]" />
              {language === 'te' ? 'తక్షణ విపత్తు భద్రతా మార్గదర్శి' : 'Instant Disaster Safety Guidance'}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              {language === 'te'
                ? 'లాగిన్ అవసరం లేకుండానే తక్షణ భద్రతా చర్యలు చూడండి.'
                : 'Immediate, preloaded protective actions available without login or internet delay.'}
            </p>
          </div>
          <Link
            to="/shelters"
            className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-semibold"
          >
            {language === 'te' ? 'ఆశ్రయ కేంద్రాలు చూడండి' : 'Find Verified Shelters'}
          </Link>
        </div>

        {/* Emergency Contacts (India 112) */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {EMERGENCY_CONTACTS.map((c) => (
            <a
              key={c.number}
              href={`tel:${c.number}`}
              className="bg-white rounded-xl p-4 border border-red-200 hover:border-[#DC2626] flex items-center justify-between shadow-sm"
            >
              <div>
                <p className="text-xs text-slate-600">{c.label[language]}</p>
                <p className="text-xl font-extrabold text-[#DC2626] mt-0.5">{c.number}</p>
              </div>
              <PhoneCall className="w-5 h-5 text-[#DC2626]" />
            </a>
          ))}
        </div>

        {/* Disaster Selector & Instant Preloaded Actions */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <div className="flex flex-wrap gap-2 mb-6">
            {DISASTER_GUIDES.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelectedGuide(g)}
                className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                  selectedGuide.id === g.id
                    ? 'bg-[#101B2D] text-white border-[#101B2D]'
                    : 'bg-[#F5F7FA] text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {g.title[language]}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">{selectedGuide.title[language]}</h2>
            <button
              type="button"
              onClick={() => speakText(selectedGuide.actions[language])}
              className="px-3 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] text-xs font-semibold flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" />
              {language === 'te' ? 'వినండి (Read Aloud)' : 'Read Aloud'}
            </button>
          </div>

          <ul className="space-y-2.5">
            {selectedGuide.actions[language].map((act, idx) => (
              <li
                key={idx}
                className="p-3.5 rounded-xl bg-[#F5F7FA] border border-slate-200 text-sm font-medium flex items-start gap-3"
              >
                <span className="w-6 h-6 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span>{act}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Bilingual AI Safety Assistant */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-2">
            <Bot className="w-5 h-5 text-[#2563EB]" />
            {language === 'te' ? 'AI అత్యవసర భద్రతా సహాయకుడు' : 'AI Emergency Safety Assistant'}
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            {language === 'te'
              ? 'మీ పరిస్థితిని వివరించండి. సహాయకుడు తక్షణ చర్యలను సూచిస్తాడు (రెస్క్యూ బృందాలను పంపడు).'
              : 'Describe your situation. Provides protective guidance in English or Telugu (does not dispatch rescue teams).'}
          </p>

          <form onSubmit={handleAskAI} className="flex flex-wrap gap-2">
            <input
              value={userMsg}
              onChange={(e) => setUserMsg(e.target.value)}
              placeholder={
                language === 'te'
                  ? 'ఉదా: మా ఇంటి చుట్టూ వరద నీరు పెరుగుతోంది...'
                  : 'e.g. Water is entering the ground floor of our home...'
              }
              className="flex-1 min-w-[220px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
            />
            <button
              type="button"
              onClick={startVoiceInput}
              title="Voice Input"
              className="px-3 py-2.5 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100"
            >
              <Mic className="w-4 h-4 text-[#2563EB]" />
            </button>
            <button
              type="submit"
              disabled={asking}
              className="px-5 py-2.5 rounded-lg bg-[#2563EB] text-white text-sm font-semibold flex items-center gap-1.5"
            >
              <Send className="w-4 h-4" />
              {asking ? '...' : language === 'te' ? 'సహాయం అడగండి' : 'Get Guidance'}
            </button>
          </form>

          {aiReply && (
            <div className="mt-4 p-4 rounded-xl bg-[#F5F7FA] border border-slate-200 text-sm space-y-2">
              {aiReply.ai_guidance?.advice && (
                <p className="font-medium text-[#101B2D]">{aiReply.ai_guidance.advice}</p>
              )}
              {aiReply.ai_note && <p className="text-xs text-amber-800">{aiReply.ai_note}</p>}
              {aiReply.disclaimer && <p className="text-xs text-slate-500">{aiReply.disclaimer}</p>}
            </div>
          )}
        </div>

        {/* Verified Public Weather Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-[#F59E0B]" />
            {language === 'te' ? 'ధృవీకరించబడిన వాతావరణ హెచ్చరికలు' : 'Verified Public Weather Alerts'}
          </h2>
          {alerts.length === 0 ? (
            <p className="text-sm text-slate-500">No active verified weather alerts recorded in the database.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3">
              {alerts.map((a) => (
                <div key={a.id} className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 text-xs">
                  <p className="font-bold text-[#101B2D]">{a.title}</p>
                  <p className="text-slate-700 mt-1">{a.description}</p>
                  <p className="text-slate-500 mt-1">
                    Source: {a.source} · {a.alert_type} · {new Date(a.issued_at).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
