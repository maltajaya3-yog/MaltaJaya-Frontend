import { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';

const AI_CHAT_ENDPOINT =
  import.meta.env.VITE_AI_CHAT_URL || 'http://127.0.0.1:8000/ai/v1/public/chat';

const INITIAL_MESSAGE = {
  id: 'welcome',
  sender: 'assistant',
  text: 'Selamat datang di Asisten Katalog & Kemitraan B2B Maltajaya (Bantul). Silakan pilih topik cepat di bawah atau ketik nama patung/salib yang ingin dicek ketersediaan stoknya.',
  routedTo: 'welcome',
  refused: false,
  matchedProducts: [],
  whatsappUrl: null,
};

const QUICK_PROMPTS = [
  {
    label: 'Cek Stok Maria 60 cm',
    query: 'Apakah Patung Bunda Maria 60 cm ready stok untuk 5 unit?',
  },
  {
    label: 'Cek Salib Dinding Kayu',
    query: 'Apakah Salib Dinding kayu 50 cm ready stok?',
  },
  {
    label: 'Packing Peti Kayu',
    query: 'Bagaimana standar packing peti kayu untuk pengiriman patung ke luar pulau?',
  },
  {
    label: 'Cara Pesan & Nota A4',
    query: 'Bagaimana prosedur pemesanan grosir mitra toko dan penerbitan Nota A4?',
  },
];

function AvailabilityPill({ band, text }) {
  const tone =
    band === 'ready_stock'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : band === 'limited_stock'
        ? 'bg-amber-50 text-amber-700 border-amber-200'
        : 'bg-brand-50 text-brand-700 border-brand-200';
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${tone}`}>
      {text}
    </span>
  );
}

export default function CatalogChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const dialogId = useId();
  const titleId = useId();
  const inputId = useId();
  const hintId = useId();

  const dialogRef = useRef(null);
  const launcherRef = useRef(null);
  const inputRef = useRef(null);
  const scrollEndRef = useRef(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading, isOpen]);

  function openPanel() {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) {
      dlg.show();
    }
    setIsOpen(true);
    requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
  }

  function closePanel() {
    const dlg = dialogRef.current;
    if (dlg && dlg.open) {
      dlg.close();
    }
    setIsOpen(false);
    requestAnimationFrame(() => {
      launcherRef.current?.focus();
    });
  }

  function togglePanel() {
    if (isOpen) {
      closePanel();
    } else {
      openPanel();
    }
  }

  function handleDialogKeyDown(e) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      closePanel();
    }
  }

  function handleReset() {
    setMessages([INITIAL_MESSAGE]);
    setLiveAnnouncement('Percakapan asisten katalog direset.');
    inputRef.current?.focus();
  }

  async function sendQuery(rawQuery) {
    const trimmed = rawQuery.trim();
    if (!trimmed || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setDraft('');
    setIsLoading(true);

    try {
      const resp = await fetch(AI_CHAT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed }),
      });

      if (!resp.ok) {
        const errBody = await resp.json().catch(() => null);
        throw new Error(
          errBody?.error?.message || 'Layanan Asisten AI sedang tidak merespons. Coba beberapa saat lagi.'
        );
      }

      const data = await resp.json();
      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: data.answer,
        routedTo: data.routed_to,
        detectedIntent: data.detected_intent,
        refused: Boolean(data.refused_out_of_context),
        matchedProducts: data.matched_products || [],
        whatsappUrl: data.whatsapp_handoff_url || null,
        escalated: Boolean(data.escalation_analysis?.needs_owner_escalation),
      };
      setMessages((prev) => [...prev, botMsg]);
      setLiveAnnouncement(
        botMsg.refused
          ? 'Pertanyaan ditolak karena di luar konteks layanan Maltajaya.'
          : 'Jawaban asisten katalog diterima.'
      );
    } catch (err) {
      const errText =
        err instanceof TypeError
          ? 'Tidak dapat terhubung ke server AI lokal (pastikan layanan AI aktif di port 8000).'
          : err.message;
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          isError: true,
          text: errText,
          matchedProducts: [],
          whatsappUrl: null,
        },
      ]);
      setLiveAnnouncement(`Gangguan koneksi asisten: ${errText}`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuery(draft);
  }

  return (
    <div className="print:hidden">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <dialog
        id={dialogId}
        ref={dialogRef}
        aria-labelledby={titleId}
        onKeyDown={handleDialogKeyDown}
        className="fixed right-4 bottom-20 left-auto z-50 m-0 w-[calc(100vw-2rem)] max-w-[24rem] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl open:flex sm:right-6 sm:bottom-22"
      >
        <div className="flex items-center justify-between gap-2 bg-brand-700 px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <span
              className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15 text-brand-50"
              aria-hidden="true"
            >
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id={titleId} className="text-sm font-semibold leading-tight">
                Asisten Katalog &amp; Stok AI
              </h2>
              <p className="text-[11px] text-brand-100">
                Cek stok real-time, packing, &amp; pemesanan B2B
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleReset}
              aria-label="Ulangi percakapan dari awal"
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg text-brand-100 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={closePanel}
              aria-label="Tutup asisten katalog"
              className="inline-flex min-h-8 min-w-8 items-center justify-center rounded-lg text-brand-100 transition hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="max-h-[22rem] min-h-[16rem] flex-1 overflow-y-auto bg-slate-50 px-3.5 py-3">
          <ul role="list" className="space-y-3">
            {messages.map((m) => (
              <li
                key={m.id}
                className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.sender === 'user'
                      ? 'rounded-br-sm bg-brand-700 text-white'
                      : m.isError
                        ? 'rounded-bl-sm border border-red-200 bg-red-50 text-red-800'
                        : 'rounded-bl-sm border border-slate-200/90 bg-white text-slate-800 shadow-[0_1px_2px_rgb(15_23_42/0.04)]'
                  }`}
                >
                  {m.refused && (
                    <div className="mb-1.5 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                      <ShieldAlert className="size-3.5" aria-hidden="true" />
                      <span>Guardrail: Di luar konteks usaha</span>
                    </div>
                  )}

                  {m.escalated && (
                    <div className="mb-1.5 inline-flex items-center gap-1 rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-700">
                      <AlertCircle className="size-3.5" aria-hidden="true" />
                      <span>Prioritas: Diteruskan ke Owner/Manajer</span>
                    </div>
                  )}

                  <p className="whitespace-pre-line">{m.text}</p>

                  {m.matchedProducts?.length > 0 && (
                    <ul role="list" className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2">
                      {m.matchedProducts.map((item) => (
                        <li
                          key={item.sku_code}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[11px] font-semibold text-slate-900">
                              {item.sku_code} · {item.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {item.variant_label} · {item.size_label}
                            </p>
                          </div>
                          <AvailabilityPill
                            band={item.availability_band}
                            text={item.availability_text}
                          />
                        </li>
                      ))}
                    </ul>
                  )}

                  {m.whatsappUrl && !m.refused && (
                    <div className="mt-2.5 pt-1">
                      <a
                        href={m.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
                      >
                        <span>Lanjut Pesan via WhatsApp Admin</span>
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </li>
            ))}

            {isLoading && (
              <li className="flex items-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600">
                  <progress className="sr-only">Memproses pertanyaan katalog</progress>
                  <span className="size-2 animate-pulse rounded-full bg-brand-600" aria-hidden="true" />
                  <span>Memeriksa ketersediaan stok &amp; panduan...</span>
                </div>
              </li>
            )}
          </ul>
          <div ref={scrollEndRef} />
        </div>

        <div className="border-t border-slate-200 bg-white px-3 pt-2 pb-2.5">
          <ul role="list" className="mb-2 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((item) => (
              <li key={item.label}>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => sendQuery(item.query)}
                  className="min-h-6 rounded-full border border-brand-200 bg-brand-50/70 px-2.5 py-1 text-[11px] font-medium text-brand-800 transition hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <label htmlFor={inputId} className="sr-only">
              Pertanyaan stok atau katalog produk Maltajaya
            </label>
            <span id={hintId} className="sr-only">
              Ketik nama patung, salib, aturan packing, atau keluhan pesanan
            </span>
            <input
              id={inputId}
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-describedby={hintId}
              placeholder="Contoh: Patung Bunda Maria 60 cm ready?"
              disabled={isLoading}
              className="block min-h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-600 disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={isLoading || !draft.trim()}
              aria-label="Kirim pertanyaan"
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl bg-brand-700 px-2.5 text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="size-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </dialog>

      <button
        ref={launcherRef}
        type="button"
        onClick={togglePanel}
        aria-expanded={isOpen}
        aria-controls={dialogId}
        className="fixed right-4 bottom-4 z-40 inline-flex min-h-12 items-center gap-2.5 rounded-full bg-brand-700 px-4 py-3 text-sm font-semibold text-white shadow-lg ring-4 ring-brand-700/15 transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-800 sm:right-6 sm:bottom-6"
      >
        <MessageCircle className="size-5 shrink-0" aria-hidden="true" />
        <span>{isOpen ? 'Tutup Chat AI' : 'Tanya Stok & Katalog AI'}</span>
      </button>
    </div>
  );
}
