'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import LanguageSwitcher from './LanguageSwitcher';
import { FaBars, FaTimes, FaExclamationTriangle } from 'react-icons/fa';

interface NavItem {
  href: string;
  labelKey: string;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/', labelKey: 'navigation.home' },
  { href: '/emergency', labelKey: 'navigation.emergency' },
  // { href: '/safety', labelKey: 'navigation.safe_path' },
  { href: '/womenForWomen', labelKey: 'navigation.women_for_women' },
  { href: '/payment/upgrade', labelKey: 'navigation.subscriptions' },
];

export default function Navbar() {
  const { t } = useLanguage();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleNavClick = () => setIsMenuOpen(false);

  return (
    <nav className="fixed w-full z-50 top-0 bg-[#FFECFC] shadow-sm border-b border-[#9E199A]/20">
      {/* DESKTOP NAVBAR */}
      <div className="hidden md:flex max-w-7xl mx-auto px-6 h-16 items-center justify-between">
        <div className="flex items-center space-x-3">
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

        <div className="flex items-center gap-8">
          {NAV_ITEMS.map(({ href, labelKey }) => (
            <motion.div key={href} whileHover={{ scale: 1.05, y: -1 }}>
              <Link
                href={href}
                className="text-sm font-medium text-[#653126] hover:text-[#9E199A] transition-colors"
                onClick={handleNavClick}
              >
                {t(labelKey)}
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="flex items-center gap-4">
          <LanguageSwitcher />
          <Link href="/emergency">
            <motion.button
              className="px-5 py-2 text-sm font-semibold bg-[#9E199A] text-[#FFECFC] rounded-lg hover:opacity-90 transition-all flex items-center gap-2 shadow-sm"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
            >
              <FaExclamationTriangle className="w-4 h-4" />
              {t('navigation.ask_for_help') || 'Ask for Help'}
            </motion.button>
          </Link>
        </div>
      </div>

      {/* MOBILE NAVBAR */}
      <div className="md:hidden flex justify-between items-center px-4 h-14">
        <Link href="/" className="flex items-center space-x-2" onClick={handleNavClick}>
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

        <div className="flex items-center gap-3">
          <div className="scale-90">
            <LanguageSwitcher />
          </div>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-[#653126] hover:text-[#9E199A] transition-colors"
            aria-label="Toggle Menu"
          >
            {isMenuOpen ? <FaTimes className="w-5 h-5" /> : <FaBars className="w-5 h-5" />}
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
            className="md:hidden bg-[#FFECFC] border-t border-[#9E199A]/20 overflow-hidden px-4 py-4 flex flex-col gap-3"
          >
            <Link href="/emergency" onClick={handleNavClick}>
              <button className="w-full px-4 py-3 text-sm font-semibold bg-[#9E199A] text-[#FFECFC] rounded-lg flex items-center justify-center gap-2 shadow-sm">
                <FaExclamationTriangle className="w-4 h-4" />
                {t('navigation.ask_for_help') || 'Ask for Help'}
              </button>
            </Link>

            {NAV_ITEMS.map(({ href, labelKey }) => (
              <Link
                key={href}
                href={href}
                onClick={handleNavClick}
                className="text-sm font-medium text-[#653126] py-2 border-b border-[#9E199A]/10 hover:text-[#9E199A]"
              >
                {t(labelKey)}
              </Link>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}