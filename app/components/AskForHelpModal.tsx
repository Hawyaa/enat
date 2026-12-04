'use client';

import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FaExclamationTriangle,
  FaFileAlt,
  FaArrowRight,
  FaTimes,
} from 'react-icons/fa';

interface AskForHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AskForHelpModal({
  isOpen,
  onClose,
}: AskForHelpModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="help-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gray-900/50 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 bg-white rounded-3xl max-w-lg w-full p-6 md:p-8 border border-purple-100 shadow-2xl flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="help-modal-title"
                  className="text-xl md:text-2xl font-bold text-gray-900"
                >
                  How can we help you right now?
                </h2>
                <p className="text-sm md:text-base text-gray-600 mt-1">
                  Choose the path that fits your situation.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="w-9 h-9 rounded-full bg-purple-50 text-gray-700 flex items-center justify-center hover:bg-purple-100 transition-colors shrink-0"
              >
                <FaTimes className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <Link
                href="/emergency"
                onClick={onClose}
                className="p-5 rounded-2xl bg-rose-50/80 border border-rose-200 hover:border-rose-500 transition-colors flex items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4">
                  <span className="w-12 h-12 rounded-full bg-rose-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <FaExclamationTriangle className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-rose-950">
                      I&apos;m in danger now
                    </h3>
                    <p className="text-xs md:text-sm text-rose-900/80 mt-0.5">
                      Send an instant SOS alert, call for help, or share your safe location.
                    </p>
                  </div>
                </div>
                <FaArrowRight className="w-4 h-4 text-rose-700 group-hover:translate-x-1 transition-transform shrink-0" />
              </Link>

              <Link
                href="/report"
                onClick={onClose}
                className="p-5 rounded-2xl bg-purple-50/60 border border-purple-200 hover:border-purple-600 transition-colors flex items-center justify-between gap-4 group"
              >
                <div className="flex items-center gap-4">
                  <span className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                    <FaFileAlt className="w-5 h-5" />
                  </span>
                  <div>
                    <h3 className="text-base font-bold text-gray-900">
                      I want to report or get support
                    </h3>
                    <p className="text-xs md:text-sm text-gray-600 mt-0.5">
                      Start an anonymous case, save evidence, or connect with verified organizations.
                    </p>
                  </div>
                </div>
                <FaArrowRight className="w-4 h-4 text-purple-700 group-hover:translate-x-1 transition-transform shrink-0" />
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
