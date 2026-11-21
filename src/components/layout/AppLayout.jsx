import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { CalendarDays, ChevronRight, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABEL } from '../../config/roles';
import { cx } from '../../lib/cx';
import { todayISO } from '../../lib/date';
import { tanggalPanjang } from '../../lib/format';
import { HOME_PATH } from '../RouteGuards';
import { NAV_GROUPS, findNavItem } from './nav';

function Brand() {
  return (
    <Link to={HOME_PATH} className="flex items-center gap-2.5 rounded-lg">
      <div className="flex size-9 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white" aria-hidden="true">
        M
      </div>
      <div className="leading-tight">
        <p className="text-[15px] font-bold text-slate-900">Maltajaya</p>
        <p className="text-xs text-slate-500">Sistem Internal</p>
      </div>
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
                  'flex h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border text-[13px] transition-colors',
                  isActive
                    ? 'border-brand-700 bg-brand-50 font-semibold text-brand-800 shadow-[0_0_0_3px_rgb(34_63_143/0.08)]'
                    : 'border-transparent bg-white text-slate-700 hover:border-slate-200 hover:text-slate-900',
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
        <ul className="mt-4 space-y-2 border-t border-slate-200/80 pt-4">
          {rows.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
                    isActive ? 'bg-brand-50 font-semibold text-brand-800 ring-1 ring-brand-700' : 'bg-white/70 text-slate-700 hover:bg-white',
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
  return (
    <div className="p-4 pt-2">
      <div className="flex items-center gap-3 rounded-xl bg-white p-2.5 shadow-[0_1px_2px_rgb(15_23_42/0.05)]">
        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800" aria-hidden="true">
          {initials(user.nama)}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-800">{user.nama}</p>
          <p className="truncate text-xs text-slate-500">{ROLE_LABEL[user.role]}</p>
        </div>
        <button
          type="button"
          onClick={logout}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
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
              <Link to={c.to} className="truncate hover:text-slate-800">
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

      {/* Header + drawer mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden print:hidden">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Buka menu"
          aria-expanded={open}
        >
          <Menu className="size-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden print:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-canvas shadow-xl">
            <div className="flex items-center justify-between px-5 pt-4 pb-1">
              <Brand />
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-500 hover:bg-white" aria-label="Tutup menu">
                <X className="size-5" />
              </button>
            </div>
            <SidebarNav onNavigate={() => setOpen(false)} />
            <UserBox />
          </aside>
        </div>
      )}

      <div className="lg:py-3 lg:pr-3 lg:pl-64 print:p-0">
        <div className="min-h-[calc(100dvh-1.5rem)] bg-slate-50/70 lg:rounded-2xl lg:border lg:border-white lg:shadow-[0_1px_3px_rgb(15_23_42/0.06)] print:min-h-0 print:border-0 print:bg-white print:shadow-none">
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900 sm:px-6 lg:rounded-t-2xl print:hidden">
            Prototype — semua data di aplikasi ini adalah <strong>data sintetis</strong>, bukan data operasional Maltajaya.
          </div>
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
