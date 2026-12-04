'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import AskForHelpModal from './AskForHelpModal';
import { VerifiedOrganization } from '@/lib/caseTypes';
import {
  FaBars,
  FaTimes,
  FaExclamationTriangle,
  FaSignOutAlt,
  FaSignInAlt,
} from 'react-icons/fa';

interface NavItem {
  href: string;
  labelKey: string;
  fallback: string;
}

const PUBLIC_NAV_ITEMS: NavItem[] = [
  { href: '/', labelKey: 'navigation.home', fallback: 'Home' },
  { href: '/emergency', labelKey: 'navigation.emergency', fallback: 'Emergency' },
  { href: '/report', labelKey: 'navigation.report', fallback: 'Report' },
  { href: '/my-case', labelKey: 'navigation.my_case', fallback: 'My Case' },
  { href: '/resources', labelKey: 'navigation.resources', fallback: 'Resources' },
  {
    href: '/womenForWomen',
    labelKey: 'navigation.women_for_women',
    fallback: 'Women for Women',
  },
];

const ORG_NAV_ITEM: NavItem = {
  href: '/organization-portal',
  labelKey: 'navigation.org_portal',
  fallback: 'Org Portal',
};

export default function Navbar() {
  const { t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [helpModalOpen, setHelpModalOpen] = useState(false);
  const [authedOrg, setAuthedOrg] = useState<VerifiedOrganization | null>(null);

  useEffect(() => {
    let active = true;
    const syncSession = () => {
      fetch('/api/org-auth/me', { cache: 'no-store' })
        .then((res) => res.json())
        .then((data) => {
          if (active) setAuthedOrg(data.organization || null);
        })
        .catch(() => {
          if (active) setAuthedOrg(null);
        });
    };

    syncSession();
    window.addEventListener('alewlsh-org-auth-changed', syncSession);
    return () => {
      active = false;
      window.removeEventListener('alewlsh-org-auth-changed', syncSession);
    };
  }, [pathname]);

  const handleNavClick = () => setIsMenuOpen(false);

  const handleQuickExit = () => {
    window.location.replace('https://www.weather.com');
  };

  const handleLogout = async () => {
    await fetch('/api/org-auth/logout', { method: 'POST' });
    setAuthedOrg(null);
    setIsMenuOpen(false);
    window.dispatchEvent(new Event('alewlsh-org-auth-changed'));
    if (pathname === '/organization-portal') {
      router.push('/');
    }
  };

  const navItems = authedOrg
    ? [
        ...PUBLIC_NAV_ITEMS.slice(0, 5),
        ORG_NAV_ITEM,
        ...PUBLIC_NAV_ITEMS.slice(5),
      ]
    : PUBLIC_NAV_ITEMS;

  const loginLabel =
    t('navigation.login') === 'navigation.login' ? 'Login' : t('navigation.login');
  const logoutLabel =
    t('navigation.logout') === 'navigation.logout'
      ? 'Logout'
      : t('navigation.logout');

  return (
    <>
      <nav className="fixed w-full z-50 top-0 bg-[#FFECFC] shadow-sm border-b border-[#9E199A]/20">
        {/* DESKTOP NAVBAR */}
        <div className="hidden lg:flex max-w-7xl mx-auto px-6 h-16 items-center justify-between gap-4">
          <div className="flex items-center space-x-3 shrink-0">
            <Image
              src="/logo.jpg"
              alt={t('common.logo_alt') || 'Alewlsh Logo'}
              width={36}
              height={36}
              className="w-9 h-9 rounded-full object-cover border border-[#9E199A]"
            />
            <Link
              href="/"
              className="text-lg font-bold text-[#9E199A] hover:opacity-80 transition-opacity"
            >
              {t('common.app_name') || 'Alewlsh'}
            </Link>
          </div>

          <div className="flex items-center gap-5">
            {navItems.map(({ href, labelKey, fallback }) => {
              const isActive = pathname === href;
              const label = t(labelKey);
              return (
                <motion.div key={href} whileHover={{ scale: 1.04, y: -1 }}>
                  <Link
                    href={href}
                    className={`text-sm font-semibold py-1 transition-colors whitespace-nowrap ${
                      isActive
                        ? 'text-[#9E199A] border-b-2 border-[#9E199A]'
                        : 'text-[#653126] hover:text-[#9E199A]'
                    }`}
                    onClick={handleNavClick}
                  >
                    {label === labelKey ? fallback : label}
                  </Link>
                </motion.div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />

            <button
              type="button"
              onClick={handleQuickExit}
              title="Leave this site immediately"
              className="px-3 py-2 text-xs font-bold bg-rose-600 text-white rounded-full hover:bg-rose-700 transition-colors flex items-center gap-1.5 shadow-sm whitespace-nowrap"
            >
              <FaSignOutAlt className="w-3.5 h-3.5" />
              <span>
                {t('navigation.quick_exit') === 'navigation.quick_exit'
                  ? 'Quick Exit'
                  : t('navigation.quick_exit')}
              </span>
            </button>

            <motion.button
              type="button"
              onClick={() => setHelpModalOpen(true)}
              className="px-3.5 py-2 text-xs md:text-sm font-semibold bg-[#9E199A] text-[#FFECFC] rounded-lg hover:opacity-90 transition-all flex items-center gap-1.5 shadow-sm whitespace-nowrap"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
            >
              <FaExclamationTriangle className="w-3.5 h-3.5" />
              {t('navigation.ask_for_help') || 'Ask for Help'}
            </motion.button>

            {authedOrg ? (
              <button
                type="button"
                onClick={handleLogout}
                className="px-3 py-2 text-xs font-bold border border-[#9E199A]/40 bg-white text-[#9E199A] rounded-lg hover:bg-[#9E199A]/10 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <FaSignOutAlt className="w-3.5 h-3.5" />
                <span>{logoutLabel}</span>
              </button>
            ) : (
              <Link
                href="/org-login"
                className="px-3.5 py-2 text-xs md:text-sm font-semibold border border-[#9E199A] bg-white text-[#9E199A] rounded-lg hover:bg-[#9E199A]/10 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <FaSignInAlt className="w-3.5 h-3.5" />
                <span>{loginLabel}</span>
              </Link>
            )}
          </div>
        </div>

        {/* MOBILE NAVBAR */}
        <div className="lg:hidden flex justify-between items-center px-4 h-16 gap-2">
          <Link
            href="/"
            className="flex items-center space-x-2 shrink-0"
            onClick={handleNavClick}
          >
            <Image
              src="/logo.jpg"
              alt="Logo"
              width={32}
              height={32}
              className="rounded-full border border-[#9E199A]"
            />
            <span className="text-sm font-bold text-[#653126]">
              {t('common.app_name') || 'Alewlsh'}
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleQuickExit}
              title="Leave this site immediately"
              className="px-2.5 py-1.5 text-xs font-bold bg-rose-600 text-white rounded-full hover:bg-rose-700 transition-colors flex items-center gap-1 shadow-sm"
            >
              <FaSignOutAlt className="w-3 h-3" />
              <span>Quick Exit</span>
            </button>
            <div className="scale-90">
              <LanguageSwitcher />
            </div>
            <button
              type="button"
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="p-2 text-[#653126] hover:text-[#9E199A] transition-colors"
              aria-label="Toggle Menu"
            >
              {isMenuOpen ? (
                <FaTimes className="w-5 h-5" />
              ) : (
                <FaBars className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* MOBILE MENU DROPDOWN */}
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden bg-[#FFECFC] border-t border-[#9E199A]/20 overflow-hidden px-4 py-4 flex flex-col gap-3"
            >
              <button
                type="button"
                onClick={() => {
                  handleNavClick();
                  setHelpModalOpen(true);
                }}
                className="w-full px-4 py-3 text-sm font-semibold bg-[#9E199A] text-[#FFECFC] rounded-lg flex items-center justify-center gap-2 shadow-sm"
              >
                <FaExclamationTriangle className="w-4 h-4" />
                {t('navigation.ask_for_help') || 'Ask for Help'}
              </button>

              {authedOrg ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full px-4 py-2.5 text-sm font-semibold border border-[#9E199A] bg-white text-[#9E199A] rounded-lg flex items-center justify-center gap-2"
                >
                  <FaSignOutAlt className="w-4 h-4" />
                  <span>
                    {logoutLabel} ({authedOrg.name})
                  </span>
                </button>
              ) : (
                <Link
                  href="/org-login"
                  onClick={handleNavClick}
                  className="w-full px-4 py-2.5 text-sm font-semibold border border-[#9E199A] bg-white text-[#9E199A] rounded-lg flex items-center justify-center gap-2"
                >
                  <FaSignInAlt className="w-4 h-4" />
                  <span>Organization {loginLabel}</span>
                </Link>
              )}

              {navItems.map(({ href, labelKey, fallback }) => {
                const label = t(labelKey);
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={handleNavClick}
                    className={`text-sm font-medium py-2 border-b border-[#9E199A]/10 hover:text-[#9E199A] ${
                      pathname === href
                        ? 'text-[#9E199A] font-bold'
                        : 'text-[#653126]'
                    }`}
                  >
                    {label === labelKey ? fallback : label}
                  </Link>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <AskForHelpModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
      />
    </>
  );
}
