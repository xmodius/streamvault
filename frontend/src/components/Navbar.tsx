'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/context/ProfileContext';
import SearchBar from '@/components/SearchBar';
import { useTheme } from 'next-themes';
import { motion, AnimatePresence } from 'framer-motion';
import styles from './Navbar.module.css';

const NAV_LINKS = [
  { label: 'Home',         href: '/' },
  { label: 'Movies',       href: '/browse?type=movie' },
  { label: 'Series',       href: '/series' },
  { label: 'My List',      href: '/my-list' },
];

export default function Navbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { activeProfile, setActiveProfile } = useProfile();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  
  const displayName = typeof user?.displayName === 'string' ? user.displayName : '';
  const avatarInitial = (displayName || 'A').charAt(0).toUpperCase();

  useEffect(() => {
    setMounted(true);
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`${styles.nav} ${scrolled ? styles.scrolled : ''}`} id="main-nav">
      <div className={styles.inner}>
        {/* Logo */}
        <Link href="/" className={styles.logo} id="nav-logo">
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
            <path d="M4 4h8l6 10-6 10H4l6-10L4 4z" fill="url(#lg1)" />
            <path d="M16 4h8l-6 10 6 10h-8l-6-10 6-10z" fill="url(#lg2)" opacity=".75" />
            <defs>
              <linearGradient id="lg1" x1="4" y1="4" x2="14" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#6c63ff" /><stop offset="1" stopColor="#38bdf8" />
              </linearGradient>
              <linearGradient id="lg2" x1="16" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                <stop stopColor="#ff6584" /><stop offset="1" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
          </svg>
          <span>Stream<strong>Vault</strong></span>
        </Link>

        {/* Desktop links */}
        <nav className={styles.links} aria-label="Primary navigation">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={styles.link}>{l.label}</Link>
          ))}
        </nav>

        {/* Actions */}
        <div className={styles.actions}>
          {/* Search */}
          <SearchBar />

          {/* Notification */}
          <button className={styles.iconBtn} aria-label="Notifications" id="nav-notif-btn">
            <BellIcon />
            <span className={styles.dot} />
          </button>

          {/* Theme Toggle */}
          {mounted && (
            <button 
              className={styles.iconBtn} 
              aria-label="Toggle theme" 
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            >
              {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
            </button>
          )}

          {/* Profile / Auth */}
          {user ? (
            <div 
              className={styles.profileMenuWrap} 
              onMouseEnter={() => setProfileDropdownOpen(true)}
              onMouseLeave={() => setProfileDropdownOpen(false)}
            >
              <div className={styles.avatarWrap}>
                <div className={styles.avatarFallback}>
                  {activeProfile ? activeProfile.name.charAt(0).toUpperCase() : avatarInitial}
                </div>
              </div>
              
              {profileDropdownOpen && (
                <div className={styles.profileDropdown}>
                  <Link href="/profile" className={styles.dropdownItem}>Account Settings</Link>
                  <a href="http://localhost:5173" target="_blank" rel="noopener noreferrer" className={styles.dropdownItem}>
                    Admin Panel ↗
                  </a>
                  <button 
                    className={styles.dropdownItem}
                    onClick={() => setActiveProfile(null)}
                  >
                    Switch Profile
                  </button>
                  <hr className={styles.dropdownDivider} />
                  <button 
                    className={styles.dropdownItem}
                    onClick={async () => {
                      await logout();
                      setActiveProfile(null);
                      router.push('/auth');
                    }}
                  >
                    Sign out of StreamVault
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link href="/auth" className={styles.link} id="nav-auth-btn">
              Sign In
            </Link>
          )}

          {/* Hamburger */}
          <button
            className={styles.hamburger}
            onClick={() => setMenuOpen((p) => !p)}
            aria-label="Toggle menu"
            id="nav-menu-btn"
          >
            <span className={menuOpen ? styles.barOpen : ''} />
            <span className={menuOpen ? styles.barOpen : ''} />
            <span className={menuOpen ? styles.barOpen : ''} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {menuOpen && (
          <motion.nav 
            className={styles.mobileMenu} 
            aria-label="Mobile navigation"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.2 }}
          >
            {NAV_LINKS.map((l) => (
              <Link key={l.href} href={l.href} className={styles.mobileLink} onClick={() => setMenuOpen(false)}>
                {l.label}
              </Link>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

function SearchIcon() {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
    </svg>
  );
}
function BellIcon() {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}
function SunIcon() {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}
