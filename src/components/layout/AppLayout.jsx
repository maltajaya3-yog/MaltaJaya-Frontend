import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { CalendarDays, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { ROLE_LABEL } from '../../config/roles';
import { cx } from '../../lib/cx';
import { todayISO } from '../../lib/date';
import { tanggalPanjang } from '../../lib/format';
import { HOME_PATH } from '../RouteGuards';
import { NAV_GROUPS, findNavItem } from './nav';
import { BrandWordmark } from '../BrandLogo';

function Brand() {
  return (
    <Link to={HOME_PATH} className="btn-press flex flex-col items-start gap-1.5 rounded-chip focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink" aria-label="Maltajaya, ke beranda">
      <BrandWordmark className="h-7" />
      <p className="text-xs text-stone">Sistem internal · Studio Malta</p>
    </Link>
  );
}

function SidebarNav({ onNavigate }) {
  const { can } = useAuth();
  const items = NAV_GROUPS.flatMap((g) => g.items).filter((i) => !i.perm || can(i.perm));
  const tiles = items.filter((i) => !i.secondary);
  const rows = items.filter((i) => i.secondary);

  return (
    <nav className="flex-1 overflow-y-auto px-4 py-4" aria-label="Menu utama">
      <ul className="grid grid-cols-2 gap-2.5">
        {tiles.map(({ to, label, short, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              onClick={onNavigate}
              title={label}
              className={({ isActive }) =>
                cx(
                  'btn-press flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-card border text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                  isActive
                    ? 'border-ink bg-ink font-semibold text-alabaster shadow-[0_8px_20px_-12px_rgb(15_34_39/0.6)]'
                    : 'border-ink/10 bg-card text-ink-soft hover:border-ink/30 hover:text-ink',
                )
              }
            >
              <Icon className="size-5" aria-hidden="true" />
              {short}
            </NavLink>
          </li>
        ))}
      </ul>

      {rows.length > 0 && (
        <ul className="mt-4 space-y-1 pt-1">
          {rows.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cx(
                    'btn-press flex items-center gap-3 rounded-ctl px-3 py-2.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                    isActive ? 'bg-ink font-semibold text-alabaster' : 'text-ink-soft hover:bg-[#fffdf9] hover:text-ink',
                  )
                }
              >
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      )}
    </nav>
  );
}

function initials(nama) {
  return nama
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function UserBox() {
  const { user, logout } = useAuth();
  const confirm = useConfirm();

  async function onLogout() {
    const ok = await confirm({
      tone: 'logout',
      title: 'Keluar dari sistem?',
      message: `Anda akan keluar dari akun ${user.nama}. Isian yang belum disimpan di halaman ini akan hilang.`,
      confirmLabel: 'Keluar',
    });
    if (ok) logout();
  }
  return (
    <div className="p-4 pt-2">
      <div className="flex items-center gap-3 rounded-card border border-ink/10 bg-card p-2.5">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-ctl bg-gold-soft/35 text-xs font-bold text-bronze" aria-hidden="true">
          {initials(user.nama)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-800">{user.nama}</p>
          <p className="truncate text-xs text-slate-500">{ROLE_LABEL[user.role]}</p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="btn-press rounded-ctl p-2 text-slate-500 hover:bg-ink/[0.05] hover:text-ink"
          aria-label="Keluar"
          title="Keluar"
        >
          <LogOut className="size-4" />
        </button>
      </div>
    </div>
  );
}

function Breadcrumb() {
  const { pathname } = useLocation();
  const item = findNavItem(pathname);
  if (!item) return null;
  const rest = pathname.slice(item.to.length + 1);
  const detail = rest ? (rest === 'baru' ? 'Baru' : decodeURIComponent(rest)) : null;
  const crumbs = [
    item.to !== HOME_PATH && { label: 'Beranda', to: HOME_PATH },
    { label: item.label, to: detail ? item.to : null },
    detail && { label: detail, to: null },
  ].filter(Boolean);

  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1 text-sm text-slate-500">
        {crumbs.map((c, i) => (
          <li key={c.label} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />}
            {c.to ? (
              <Link to={c.to} className="link-underline truncate decoration-transparent hover:text-ink">
                {c.label}
              </Link>
            ) : (
              <span className="truncate font-medium text-slate-800" aria-current="page">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function AppLayout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col lg:flex print:hidden">
        <div className="px-5 pt-5 pb-1">
          <Brand />
        </div>
        <SidebarNav />
        <UserBox />
      </aside>

      {/* Header + drawer mobile. Tombol menu jadi Dialog.Trigger supaya fokus kembali ke sana saat drawer ditutup. */}
      <Dialog.Root open={open} onOpenChange={setOpen}>
      <header className="sticky top-0 z-30 flex items-center justify-between bg-alabaster/90 shadow-[0_6px_16px_-14px_rgb(15_34_39/0.35)] px-4 py-2.5 backdrop-blur lg:hidden print:hidden">
        <Brand />
        <Dialog.Trigger className="btn-press rounded-ctl p-2 text-ink hover:bg-ink/[0.05]" aria-label="Buka menu">
          <Menu className="size-5" />
        </Dialog.Trigger>
      </header>
      {/* Drawer mobile: Radix Dialog untuk kunci fokus, Esc, dan kunci scroll; tampilan tetap sama. */}
        <Dialog.Portal>
          <div className="fixed inset-0 z-40 lg:hidden print:hidden">
            <Dialog.Overlay className="overlay-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]" />
            <Dialog.Content aria-describedby={undefined} className="drawer-in absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-canvas shadow-xl outline-none">
              <Dialog.Title className="sr-only">Menu utama</Dialog.Title>
              <div className="flex items-center justify-between px-5 pt-4 pb-1">
                <Brand />
                <Dialog.Close className="btn-press rounded-ctl p-2 text-slate-500 hover:bg-[#fffdf9] hover:text-ink" aria-label="Tutup menu">
                  <X className="size-5" />
                </Dialog.Close>
              </div>
              <SidebarNav onNavigate={() => setOpen(false)} />
              <UserBox />
            </Dialog.Content>
          </div>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="lg:py-3 lg:pr-3 lg:pl-64 print:p-0">
        <div className="min-h-[calc(100dvh-1.5rem)] bg-paper lg:rounded-card lg:shadow-[0_1px_2px_rgb(122_86_12/0.04),0_12px_36px_-24px_rgb(15_34_39/0.2)] print:min-h-0 print:border-0 print:bg-white print:shadow-none">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 pt-5 sm:px-8 print:hidden">
            <Breadcrumb />
            <p className="hidden shrink-0 items-center gap-1.5 text-xs text-slate-500 sm:flex">
              <CalendarDays className="size-3.5" aria-hidden="true" />
              {tanggalPanjang(todayISO())}
            </p>
          </div>
          <main className="mx-auto max-w-7xl px-4 pt-4 pb-10 sm:px-8 print:max-w-none print:p-0">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
}
