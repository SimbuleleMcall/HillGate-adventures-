'use client';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import {
  Mountain, Package, Image, Info, Mail, Bell, Menu, X,
  User, LogOut, LayoutDashboard, Settings, ChevronDown, Search
} from 'lucide-react';
import { useAuthStore, useNotifStore } from '@/store';
import { extractError } from '@/lib/api';
import toast from 'react-hot-toast';
import { clsx } from 'clsx';

const NAV = [
  { label: 'Activities', href: '/activities', icon: Mountain },
  { label: 'Packages',   href: '/packages',   icon: Package },
  { label: 'Gallery',    href: '/gallery',     icon: Image },
  { label: 'About',      href: '/about',       icon: Info },
  { label: 'Contact',    href: '/contact',     icon: Mail },
];

export default function Header() {
  const router   = useRouter();
  const pathname = usePathname();
  const { user, isAuthenticated, isAdmin, logout } = useAuthStore();
  const { notifications, unreadCount, fetch: fetchNotifs, markRead, markAllRead } = useNotifStore();
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [notifOpen,   setNotifOpen]   = useState(false);
  const [userOpen,    setUserOpen]    = useState(false);
  const [searchOpen,  setSearchOpen]  = useState(false);
  const [searchVal,   setSearchVal]   = useState('');
  const [scrolled,    setScrolled]    = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef  = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (isAuthenticated) fetchNotifs();
  }, [isAuthenticated]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userRef.current  && !userRef.current.contains(e.target as Node))  setUserOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Close mobile on route change
  useEffect(() => { setMobileOpen(false); }, [pathname]);

  const handleLogout = async () => {
    try { await logout(); toast.success('Signed out successfully'); router.push('/'); }
    catch (err) { toast.error(extractError(err)); }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchVal.trim()) {
      router.push(`/activities?search=${encodeURIComponent(searchVal.trim())}`);
      setSearchVal(''); setSearchOpen(false);
    }
  };

  const initials = user ? (user.firstName[0] + (user.lastName?.[0] || '')).toUpperCase() : '';

  return (
    <>
      {/* ── Sticky Header ─────────────────────────────── */}
      <header className={clsx(
        'sticky top-0 z-40 transition-shadow duration-300',
        scrolled ? 'shadow-[0_2px_20px_rgba(15,26,20,.4)]' : 'shadow-none'
      )}>
        {/* Admin bar */}
        {isAdmin && (
          <div className="bg-amber px-5 py-1.5 flex items-center justify-between text-xs font-semibold text-white">
            <span className="flex items-center gap-2">
              <Settings size={12} /> Admin Mode
            </span>
            <Link href="/admin" className="opacity-80 hover:opacity-100 underline">Open Dashboard →</Link>
          </div>
        )}

        {/* Top bar */}
        <div className="bg-charcoal-light px-5 py-1.5 hidden md:flex justify-between items-center text-[11px] text-stone">
          <div className="flex gap-5">
            <span>+27 31 000 0000</span>
            <span>info@hillgateadventure.co.za</span>
            <span>Mon–Sun 08:00–18:00</span>
          </div>
          <div className="flex gap-4">
            <Link href="/faq"     className="hover:text-amber transition-colors">Help</Link>
            <Link href="/contact" className="hover:text-amber transition-colors">Find Us</Link>
          </div>
        </div>

        {/* Main nav */}
        <div className="bg-charcoal px-5 py-3.5 stripe-bg">
          <div className="max-w-6xl mx-auto flex items-center gap-6">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2.5 flex-shrink-0 group">
              <div className="w-9 h-9 bg-amber rounded-sm flex items-center justify-center font-display text-base text-white tracking-wider group-hover:bg-amber-light transition-colors">
                HG
              </div>
              <div>
                <div className="font-display text-xl text-white leading-none tracking-widest">HILL GATE</div>
                <div className="text-[9px] text-stone leading-none tracking-[0.25em] uppercase mt-0.5">Adventure</div>
              </div>
            </Link>

            {/* Desktop nav links */}
            <nav className="hidden lg:flex items-center gap-1 flex-1">
              {NAV.map(({ label, href }) => (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    'px-3 py-1.5 rounded-xs text-sm font-medium transition-all duration-200 flex items-center gap-1.5',
                    pathname.startsWith(href)
                      ? 'text-amber bg-white/8'
                      : 'text-cream/70 hover:text-cream hover:bg-white/6'
                  )}
                >
                  {label}
                </Link>
              ))}
            </nav>

            {/* Right actions */}
            <div className="flex items-center gap-1.5 ml-auto">
              {/* Search */}
              <button
                onClick={() => setSearchOpen(true)}
                className="p-2 rounded-xs text-cream/60 hover:text-cream hover:bg-white/8 transition-all"
                aria-label="Search"
              >
                <Search size={17} />
              </button>

              {/* Notifications */}
              {isAuthenticated && (
                <div className="relative" ref={notifRef}>
                  <button
                    onClick={() => { setNotifOpen(v => !v); setUserOpen(false); }}
                    className="p-2 rounded-xs text-cream/60 hover:text-cream hover:bg-white/8 transition-all relative"
                    aria-label="Notifications"
                  >
                    <Bell size={17} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 w-4 h-4 bg-amber rounded-full text-[9px] font-bold text-white flex items-center justify-center leading-none">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>
                  {notifOpen && (
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-lg shadow-card-lg border border-cream-dark overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 border-b border-cream-dark bg-cream">
                        <span className="text-sm font-bold text-charcoal">Notifications</span>
                        <button onClick={markAllRead} className="text-xs text-amber hover:underline">Mark all read</button>
                      </div>
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <p className="text-center py-8 text-stone text-sm">No notifications</p>
                        ) : notifications.map(n => (
                          <div
                            key={n.id}
                            onClick={() => markRead(n.id)}
                            className={clsx(
                              'px-4 py-3 border-b border-cream-dark cursor-pointer hover:bg-cream transition-colors',
                              !n.isRead && 'bg-amber/5'
                            )}
                          >
                            <div className="flex items-start gap-2.5">
                              <div className={clsx('w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0', !n.isRead ? 'bg-amber' : 'bg-transparent')} />
                              <div>
                                <p className={clsx('text-xs font-semibold text-charcoal', !n.isRead && 'font-bold')}>{n.title}</p>
                                <p className="text-xs text-stone mt-0.5 line-clamp-2">{n.body}</p>
                                <p className="text-[10px] text-stone/60 mt-1">{new Date(n.createdAt).toLocaleDateString()}</p>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Auth */}
              {isAuthenticated ? (
                <div className="relative" ref={userRef}>
                  <button
                    onClick={() => { setUserOpen(v => !v); setNotifOpen(false); }}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-xs hover:bg-white/8 transition-all"
                  >
                    <div className="w-7 h-7 bg-amber rounded-full flex items-center justify-center text-xs font-bold text-white">
                      {initials}
                    </div>
                    <span className="text-sm text-cream/80 hidden md:block">{user?.firstName}</span>
                    <ChevronDown size={13} className={clsx('text-stone transition-transform', userOpen && 'rotate-180')} />
                  </button>
                  {userOpen && (
                    <div className="absolute right-0 top-full mt-2 w-48 bg-white rounded-lg shadow-card-lg border border-cream-dark overflow-hidden z-50">
                      <div className="px-3 py-2.5 border-b border-cream-dark bg-cream">
                        <p className="text-xs font-bold text-charcoal">{user?.firstName} {user?.lastName}</p>
                        <p className="text-[10px] text-stone truncate">{user?.email}</p>
                      </div>
                      <Link href="/dashboard" className="flex items-center gap-2 px-3 py-2.5 text-sm text-charcoal hover:bg-cream hover:text-amber transition-colors">
                        <LayoutDashboard size={14} /> My Bookings
                      </Link>
                      <Link href="/dashboard/profile" className="flex items-center gap-2 px-3 py-2.5 text-sm text-charcoal hover:bg-cream hover:text-amber transition-colors">
                        <User size={14} /> Profile
                      </Link>
                      {isAdmin && (
                        <Link href="/admin" className="flex items-center gap-2 px-3 py-2.5 text-sm text-amber font-semibold hover:bg-amber/10 transition-colors">
                          <Settings size={14} /> Admin Panel
                        </Link>
                      )}
                      <div className="border-t border-cream-dark">
                        <button onClick={handleLogout} className="flex items-center gap-2 w-full px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 transition-colors">
                          <LogOut size={14} /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link href="/auth/login"    className="text-sm text-cream/70 hover:text-cream px-3 py-1.5 transition-colors">Sign In</Link>
                  <Link href="/auth/register" className="btn-primary text-sm px-4 py-2 rounded-xs">Get Started</Link>
                </div>
              )}

              {/* Mobile hamburger */}
              <button
                className="lg:hidden p-2 text-cream/70 hover:text-cream hover:bg-white/8 rounded-xs transition-all"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
              >
                <Menu size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Mobile Menu ───────────────────────────────── */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-charcoal/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="absolute right-0 top-0 bottom-0 w-72 bg-charcoal shadow-card-lg flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-white/10">
              <div className="font-display text-lg text-amber tracking-widest">MENU</div>
              <button onClick={() => setMobileOpen(false)} className="p-1.5 rounded-xs bg-white/10 text-white hover:bg-amber transition-colors">
                <X size={16} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-4">
              {NAV.map(({ label, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={clsx(
                    'flex items-center gap-3 px-5 py-3 text-sm font-medium border-b border-white/6 transition-colors',
                    pathname.startsWith(href) ? 'text-amber bg-white/5' : 'text-cream/70 hover:text-cream hover:bg-white/5'
                  )}
                >
                  <Icon size={16} /> {label}
                </Link>
              ))}
              {isAuthenticated && (
                <Link href="/dashboard" className="flex items-center gap-3 px-5 py-3 text-sm font-medium text-cream/70 hover:text-cream border-b border-white/6 transition-colors">
                  <LayoutDashboard size={16} /> My Bookings
                </Link>
              )}
            </nav>
            <div className="p-5 border-t border-white/10">
              {isAuthenticated ? (
                <button onClick={handleLogout} className="w-full btn-danger text-sm py-2.5 rounded-xs">
                  <LogOut size={14} /> Sign Out
                </button>
              ) : (
                <div className="flex flex-col gap-2">
                  <Link href="/auth/login"    className="w-full text-center py-2.5 text-sm text-cream/80 border border-white/20 rounded-xs hover:bg-white/10 transition-colors">Sign In</Link>
                  <Link href="/auth/register" className="w-full text-center py-2.5 text-sm bg-amber text-white rounded-xs hover:bg-amber-light transition-colors font-semibold">Create Account</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Search Overlay ────────────────────────────── */}
      {searchOpen && (
        <div className="fixed inset-0 z-50 bg-charcoal/80 backdrop-blur-sm flex items-start justify-center pt-24 px-4">
          <form onSubmit={handleSearch} className="w-full max-w-xl">
            <div className="relative">
              <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone" />
              <input
                autoFocus
                type="text"
                value={searchVal}
                onChange={e => setSearchVal(e.target.value)}
                placeholder="Search activities, packages…"
                className="w-full pl-12 pr-4 py-4 bg-white rounded-lg text-charcoal text-base shadow-card-lg focus:outline-none focus:ring-2 focus:ring-amber"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="absolute right-4 top-1/2 -translate-y-1/2 text-stone hover:text-charcoal">
                <X size={18} />
              </button>
            </div>
            <p className="text-center text-cream/40 text-xs mt-3">Press Enter to search · Esc to close</p>
          </form>
          <button className="absolute inset-0 -z-10" onClick={() => setSearchOpen(false)} />
        </div>
      )}
    </>
  );
}
