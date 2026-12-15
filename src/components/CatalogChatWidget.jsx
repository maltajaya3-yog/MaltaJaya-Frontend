import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { AlertCircle, ArrowUp, ArrowUpRight, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { waLink } from '../config/company';
import { WhatsAppIcon } from '../features/company/primitives';
import '../styles/company.css';

const AI_CHAT_ENDPOINT =
  import.meta.env.VITE_AI_CHAT_URL || 'http://127.0.0.1:8000/ai/v1/public/chat';

const OPEN_EVENT = 'maltajaya:open-chat';

/** Buka widget dari mana saja di halaman, opsional langsung mengirim pertanyaan. */
export function openCatalogChat(query) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { query } }));
}

const INITIAL_MESSAGE = {
  id: 'welcome',
  sender: 'assistant',
  text: 'Halo, selamat datang di Maltajaya. Saya bisa membantu mengecek ketersediaan patung dan salib, menjelaskan pilihan ukuran dan warna, serta cara pengemasan dan pemesanan.',
  matchedProducts: [],
  whatsappUrl: null,
};

const QUICK_PROMPTS = [
  { label: 'Patung Bunda Maria 60 cm, tersedia?', query: 'Apakah Patung Bunda Maria 60 cm tersedia untuk 5 buah?' },
  { label: 'Salib dinding kayu 50 cm', query: 'Apakah Salib Dinding kayu 50 cm tersedia?' },
  { label: 'Pengemasan & peti kayu', query: 'Bagaimana pengemasan patung dan kapan sebaiknya pakai peti kayu?' },
  { label: 'Cara memesan untuk toko atau gereja', query: 'Bagaimana cara memesan patung atau salib untuk toko maupun gereja?' },
];

const CLOSE_MS = 200;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
  const listRef = useRef(null);
  const closeTimer = useRef(0);
  const loadingRef = useRef(false);
  const messagesRef = useRef(messages);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  // Gulir daftar pesan saja (bukan seluruh halaman) ke pesan terbaru.
  useEffect(() => {
    const el = listRef.current;
    if (!el || !isOpen) return;
    el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  }, [messages, isLoading, isOpen]);

  const openPanel = useCallback(() => {
    const dlg = dialogRef.current;
    window.clearTimeout(closeTimer.current);
    if (dlg && !dlg.open) dlg.show();
    setIsOpen(true);
    requestAnimationFrame(() => {
      dlg?.setAttribute('data-open', '');
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const closePanel = useCallback(() => {
    const dlg = dialogRef.current;
    dlg?.removeAttribute('data-open');
    setIsOpen(false);
    closeTimer.current = window.setTimeout(() => {
      if (dlg?.open) dlg.close();
    }, prefersReducedMotion() ? 0 : CLOSE_MS);
    launcherRef.current?.focus({ preventScroll: true });
  }, []);

  const sendQuery = useCallback(async (rawQuery) => {
    const trimmed = rawQuery.trim();
    if (!trimmed || loadingRef.current) return;

    const priorHistory = messagesRef.current
      .filter((m) => m.id !== 'welcome' && !m.isError && !m.refused && m.text)
      .slice(-6)
      .map((m) => ({ role: m.sender === 'user' ? 'user' : 'assistant', content: m.text }));

    setMessages((prev) => [...prev, { id: `user-${Date.now()}`, sender: 'user', text: trimmed }]);
    setDraft('');
    loadingRef.current = true;
    setIsLoading(true);

    try {
      const resp = await fetch(AI_CHAT_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, history: priorHistory }),
      });
      if (!resp.ok) {
        const errBody = await resp.json().catch(() => null);
        throw new Error(errBody?.error?.message || 'Asisten sedang sibuk. Silakan coba lagi sebentar lagi.');
      }
      const data = await resp.json();
      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: data.answer,
        refused: Boolean(data.refused_out_of_context),
        whatsappUrl: data.whatsapp_handoff_url || null,
        escalated: Boolean(data.escalation_analysis?.needs_owner_escalation),
      };
      setMessages((prev) => [...prev, botMsg]);
      setLiveAnnouncement(botMsg.refused ? 'Pertanyaan di luar topik layanan Maltajaya.' : 'Jawaban asisten diterima.');
    } catch (err) {
      const offline = err instanceof TypeError;
      let text = offline
        ? 'Asisten sedang tidak dapat dihubungi. Anda tetap bisa bertanya langsung ke admin kami lewat WhatsApp.'
        : err.message;
      if (offline && import.meta.env.DEV) text += '\n\n(Dev: jalankan layanan MaltaJaya-AI di port 8000.)';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'assistant',
          isError: true,
          text,
          whatsappUrl: waLink(`Halo Admin Maltajaya, saya ingin bertanya: ${trimmed}`),
        },
      ]);
      setLiveAnnouncement('Asisten tidak dapat dihubungi.');
    } finally {
      loadingRef.current = false;
      setIsLoading(false);
    }
  }, []);

  // Tombol di halaman dapat membuka widget lewat openCatalogChat().
  useEffect(() => {
    function onOpen(e) {
      openPanel();
      if (e.detail?.query) sendQuery(e.detail.query);
    }
    window.addEventListener(OPEN_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_EVENT, onOpen);
  }, [openPanel, sendQuery]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // Bayangan tombol mengikuti latar di bawahnya: gelap di section terang, cahaya emas di section gelap.
  const [onDark, setOnDark] = useState(false);
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const btn = launcherRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const y = r.top + r.height / 2;
      const dark = [...document.querySelectorAll('[data-surface="dark"]')].some((el) => {
        const b = el.getBoundingClientRect();
        return b.top <= y && b.bottom >= y;
      });
      setOnDark(dark);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  function handleReset() {
    setMessages([INITIAL_MESSAGE]);
    setLiveAnnouncement('Percakapan dimulai ulang.');
    inputRef.current?.focus();
  }

  function handleSubmit(e) {
    e.preventDefault();
    sendQuery(draft);
  }

  const isFresh = messages.length === 1;

  return (
    <div className="print:hidden">
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      <dialog
        id={dialogId}
        ref={dialogRef}
        aria-labelledby={titleId}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            closePanel();
          }
        }}
        className="chat-panel fixed inset-x-2 bottom-2 z-50 m-0 h-[min(40rem,calc(100dvh-1rem))] w-auto max-w-none flex-col overflow-hidden shadow-float rounded-card bg-paper p-0 text-ink open:flex sm:inset-x-auto sm:right-6 sm:bottom-24 sm:h-[min(38rem,calc(100dvh-8rem))] sm:w-[24rem]"
      >
        {/* Kepala panel */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <span className="relative flex size-10 shrink-0 items-center justify-center rounded-ctl bg-ink" aria-hidden="true">
            <img src="/brand/maltajaya-mark.webp" alt="" className="size-5" width="20" height="20" />
            <span className="absolute right-0 bottom-0 size-2.5 rounded-ctl border-2 border-paper bg-emerald-500" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="font-serif text-[17px] leading-tight font-medium">
              Asisten Maltajaya
            </h2>
            <p className="truncate text-xs text-stone">Stok, ukuran &amp; cara pesan</p>
          </div>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Mulai ulang percakapan"
            title="Mulai ulang"
            className="btn-press inline-flex size-9 items-center justify-center rounded-ctl text-stone hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={closePanel}
            aria-label="Tutup asisten"
            className="btn-press inline-flex size-9 items-center justify-center rounded-ctl text-stone hover:bg-ink/5 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink"
          >
            <X className="size-[18px]" aria-hidden="true" />
          </button>
        </div>

        {/* Percakapan */}
        <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5">
          <ul role="list" className="space-y-5">
            {messages.map((m) => (
              <li key={m.id} className={`chat-msg-in flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                {m.sender === 'user' ? (
                  <p className="max-w-[85%] rounded-ctl rounded-br-[6px] bg-ink px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line text-alabaster">
                    {m.text}
                  </p>
                ) : (
                  <div className="max-w-[92%]">
                    {m.refused && (
                      <p className="mb-2 inline-flex items-center gap-1.5 rounded-ctl bg-amber-100/70 px-2.5 py-1 text-[11px] font-medium text-amber-900">
                        <ShieldAlert className="size-3.5" aria-hidden="true" />
                        Di luar topik layanan Maltajaya
                      </p>
                    )}
                    {m.escalated && (
                      <p className="mb-2 inline-flex items-center gap-1.5 rounded-ctl bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-800">
                        <AlertCircle className="size-3.5" aria-hidden="true" />
                        Diteruskan langsung ke pemilik usaha
                      </p>
                    )}
                    <p
                      className={`text-sm leading-relaxed whitespace-pre-line ${
                        m.isError ? 'rounded-ctl bg-alabaster px-4 py-3 text-ink-soft' : 'text-ink'
                      }`}
                    >
                      {m.text}
                    </p>
                    {m.whatsappUrl && !m.refused && (
                      <a
                        href={m.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-press mt-3 inline-flex min-h-10 items-center gap-2 rounded-ctl bg-whatsapp px-4 text-[13px] font-semibold text-white hover:bg-[#0f5232] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-whatsapp"
                      >
                        <WhatsAppIcon className="size-4" />
                        Lanjutkan dengan admin
                        <span className="sr-only">(membuka WhatsApp di tab baru)</span>
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}

            {isFresh && (
              <li className="chat-msg-in">
                <p className="mb-1 text-sm text-stone">Sering ditanyakan</p>
                <ul role="list" className="divide-y divide-line border-y border-line">
                  {QUICK_PROMPTS.map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => sendQuery(item.query)}
                        className="group flex min-h-11 w-full items-center justify-between gap-3 rounded-chip py-2.5 text-left text-sm text-ink-soft transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:opacity-50"
                      >
                        {item.label}
                        <ArrowUpRight
                          className="size-4 shrink-0 text-stone transition-transform duration-300 ease-[var(--ease-out-quint)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-bronze"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            )}

            {isLoading && (
              <li className="flex items-center gap-2 text-sm text-stone" role="status">
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="typing-dot size-1.5 rounded-ctl bg-bronze" />
                  <span className="typing-dot size-1.5 rounded-ctl bg-bronze" />
                  <span className="typing-dot size-1.5 rounded-ctl bg-bronze" />
                </span>
                Memeriksa katalog…
              </li>
            )}
          </ul>
        </div>

        {/* Kolom tanya */}
        <div className="border-t border-line bg-paper px-3 pt-3 pb-3">
          <form onSubmit={handleSubmit} className="flex items-center gap-2 rounded-ctl border border-line bg-white py-1 pr-1 pl-4 focus-within:border-ink/40">
            <label htmlFor={inputId} className="sr-only">
              Tanyakan patung, salib, ukuran, atau pengiriman
            </label>
            <span id={hintId} className="sr-only">
              Harga dan ongkos kirim dikonfirmasi oleh admin lewat WhatsApp
            </span>
            <input
              id={inputId}
              ref={inputRef}
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={500}
              aria-describedby={hintId}
              placeholder="Tulis pertanyaan Anda…"
              enterKeyHint="send"
              autoComplete="off"
              className="min-h-10 min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-stone focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={isLoading || !draft.trim()}
              aria-label="Kirim pertanyaan"
              className="btn-press inline-flex size-10 shrink-0 items-center justify-center rounded-ctl bg-ink text-alabaster hover:bg-night-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-line disabled:text-stone"
            >
              <ArrowUp className="size-[18px]" aria-hidden="true" />
            </button>
          </form>
          <p className="mt-2 px-2 text-center text-[11px] text-stone" aria-hidden="true">
            Harga &amp; ongkos kirim dikonfirmasi admin lewat WhatsApp.
          </p>
        </div>
      </dialog>

      <button
        ref={launcherRef}
        type="button"
        onClick={isOpen ? closePanel : openPanel}
        data-on-dark={onDark || undefined}
        aria-expanded={isOpen}
        aria-controls={dialogId}
        aria-label={isOpen ? 'Tutup asisten Maltajaya' : 'Buka asisten Maltajaya: tanya stok dan koleksi'}
        className={`btn-press fixed right-4 bottom-4 z-40 items-center gap-3 rounded-ctl bg-ink p-2 text-[15px] sm:pr-5 font-semibold text-alabaster launcher-shadow hover:bg-night-2 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink sm:right-6 sm:bottom-6 ${
          isOpen ? 'hidden sm:inline-flex' : 'inline-flex'
        }`}
      >
        <span className="flex size-10 items-center justify-center rounded-ctl bg-white/[0.08] sm:size-9" aria-hidden="true">
          {isOpen ? (
            <X className="size-[18px]" />
          ) : (
            <img src="/brand/maltajaya-mark.webp" alt="" className="size-[18px]" width="18" height="18" />
          )}
        </span>
        <span className="hidden sm:inline" aria-hidden="true">{isOpen ? 'Tutup' : 'Tanya koleksi'}</span>
      </button>
    </div>
  );
}
