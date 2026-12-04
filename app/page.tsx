'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import AskForHelpModal from '@/app/components/AskForHelpModal';
import SurvivorAssistant from '@/app/components/SurvivorAssistant';
import {
  FaShieldAlt,
  FaHeart,
  FaUsers,
  FaMicrophone,
  FaCheckCircle,
  FaLock,
  FaArrowRight,
} from 'react-icons/fa';

const HOW_IT_WORKS_STEPS = [
  {
    title: 'Tell once',
    description:
      'Share your story by voice or text, or upload proof. AI organizes it so you never have to repeat yourself.',
    Icon: FaMicrophone,
    iconWrapperClass: 'bg-purple-100 text-purple-700',
    borderClass: 'border-purple-100',
  },
  {
    title: 'Organizations review',
    description:
      'Verified clinics, legal aid, and shelters see only the summary they need to offer the right help.',
    Icon: FaCheckCircle,
    iconWrapperClass: 'bg-emerald-100 text-emerald-700',
    borderClass: 'border-emerald-100',
  },
  {
    title: 'You choose who knows your name',
    description:
      'Stay anonymous, share first name only, or reveal full details per organization—with a switch to withdraw anytime.',
    Icon: FaLock,
    iconWrapperClass: 'bg-rose-100 text-rose-700',
    borderClass: 'border-rose-100',
  },
];

export default function HomeHero() {
  const [helpModalOpen, setHelpModalOpen] = useState(false);

  return (
    <div className="w-full">
      <section
        id="home-hero"
        className="relative pt-14 pb-10 px-6 md:px-10 w-full overflow-hidden"
      >
      {/* Gradient Background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-50 via-pink-50 to-blue-50 -z-10" />
      
      {/* Decorative Floating Elements */}
      <motion.div
        className="absolute top-20 left-10 w-64 h-64 bg-purple-300/20 rounded-full blur-3xl"
        animate={{
          x: [0, 30, 0],
          y: [0, -20, 0],
          scale: [1, 1.1, 1],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: "easeInOut",
        }}
      />
      
      <motion.div
        className="absolute bottom-20 right-10 w-96 h-96 bg-pink-300/20 rounded-full blur-3xl"
        animate={{
          x: [0, -30, 0],
          y: [0, 20, 0],
          scale: [1, 1.2, 1],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 1,
        }}
      />

      <motion.div
        className="absolute top-1/2 left-1/3 w-48 h-48 bg-blue-300/20 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{
          duration: 6,
          repeat: Infinity,
          ease: "easeInOut",
          delay: 2,
        }}
      />

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center gap-12 md:gap-16 lg:gap-20">
          
          {/* Left Text Content */}
          <motion.div 
            className="flex-1 text-left space-y-8"
            initial={{ opacity: 0, x: -50, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >

            {/* Main Heading */}
            <motion.h1
              className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black leading-tight"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.8 }}
            >
              <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-blue-600 bg-clip-text text-transparent">
                Keeping You Safe,
              </span>
              <br />
              <span className="text-gray-900">Wherever You Go.</span>
            </motion.h1>

            {/* Description */}
            <motion.p
              className="text-lg md:text-xl text-gray-700 leading-relaxed max-w-lg"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              We bring the highest level of safety to every step you take. 
              Experience protection, support, and peace of mind with our comprehensive emergency response system.
            </motion.p>

            {/* Feature Pills */}
            <motion.div
              className="flex flex-wrap gap-3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6, duration: 0.8 }}
            >
              <div className="flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-lg shadow-sm border border-purple-100">
                <FaShieldAlt className="text-purple-600" />
                <span className="text-sm font-medium text-gray-700">24/7 Protection</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-lg shadow-sm border border-pink-100">
                <FaHeart className="text-pink-600" />
                <span className="text-sm font-medium text-gray-700">Instant Response</span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-white/60 backdrop-blur-sm rounded-lg shadow-sm border border-blue-100">
                <FaUsers className="text-blue-600" />
                <span className="text-sm font-medium text-gray-700">Community Support</span>
              </div>
            </motion.div>

            {/* CTA Buttons */}
            <motion.div
              className="flex flex-wrap gap-4 pt-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7, duration: 0.8 }}
            >
              <motion.button
                type="button"
                onClick={() => setHelpModalOpen(true)}
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="group relative px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-bold text-lg shadow-xl hover:shadow-2xl transition-all duration-300 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-pink-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                <span className="relative flex items-center gap-2">
                  Ask for Help
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </motion.button>

              <motion.button
                type="button"
                onClick={() =>
                  document
                    .getElementById('how-it-works')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
                whileHover={{ scale: 1.05, y: -2 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-white text-gray-900 rounded-2xl font-bold text-lg shadow-lg hover:shadow-xl border-2 border-gray-200 hover:border-purple-300 transition-all duration-300"
              >
                Learn More
              </motion.button>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div
              className="flex items-center gap-6 pt-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9, duration: 0.8 }}
            >
              <div className="flex -space-x-2">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-400 border-2 border-white shadow-md"
                  />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  {[...Array(5)].map((_, i) => (
                    <svg key={i} className="w-4 h-4 text-yellow-400 fill-current" viewBox="0 0 20 20">
                      <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
                    </svg>
                  ))}
                </div>
                <p className="text-sm text-gray-600 mt-1">
                  <span className="font-semibold">4.9/5</span> from 2,000+ users
                </p>
              </div>
            </motion.div>
          </motion.div>

          {/* Right Image Section */}
          <motion.div 
            className="flex-1 flex justify-center items-center relative"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, delay: 0.3 }}
          >
            {/* Decorative rings behind image */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              animate={{
                rotate: 360,
              }}
              transition={{
                duration: 30,
                repeat: Infinity,
                ease: "linear",
              }}
            >
              <div className="w-[500px] h-[500px] border-2 border-purple-300/30 rounded-full" />
              <div className="absolute w-[400px] h-[400px] border-2 border-pink-300/30 rounded-full" />
              <div className="absolute w-[300px] h-[300px] border-2 border-blue-300/30 rounded-full" />
            </motion.div>

            {/* Main Image Container */}
            <motion.div
              className="relative z-10 w-full max-w-md"
              animate={{
                y: [0, -10, 0],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: "easeInOut",
              }}
            >
              <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white/50 backdrop-blur-sm bg-white/30">
                {/* Gradient overlay on image */}
                <div className="absolute inset-0 bg-gradient-to-br from-purple-600/10 via-transparent to-pink-600/10 z-10 pointer-events-none" />
                
                <Image
                  src="/home.jpeg"
                  alt="Safety illustration"
                  width={500}
                  height={400}
                  className="w-full h-auto object-cover"
                  priority
                />
              </div>

              {/* Floating badges around image */}
              <motion.div
                className="absolute -top-4 -right-4 bg-white rounded-2xl p-4 shadow-xl border border-purple-100"
                animate={{
                  y: [0, -10, 0],
                  rotate: [0, 5, 0],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center">
                    <FaShieldAlt className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Protected</p>
                    <p className="text-sm font-bold text-gray-900">24/7</p>
                  </div>
                </div>
              </motion.div>

              <motion.div
                className="absolute -bottom-4 -left-4 bg-white rounded-2xl p-4 shadow-xl border border-pink-100"
                animate={{
                  y: [0, 10, 0],
                  rotate: [0, -5, 0],
                }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5,
                }}
              >
                <div className="flex items-center gap-2">
                  <div className="w-10 h-10 bg-gradient-to-br from-pink-400 to-rose-500 rounded-full flex items-center justify-center">
                    <FaHeart className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Response</p>
                    <p className="text-sm font-bold text-gray-900">{"<"}30s</p>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

        </div>
      </div>

      {/* Bottom Wave Decoration */}
      <div className="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full">
          <path
            d="M0 120L60 110C120 100 240 80 360 70C480 60 600 60 720 65C840 70 960 80 1080 85C1200 90 1320 90 1380 90L1440 90V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z"
            fill="white"
            fillOpacity="0.5"
          />
        </svg>
      </div>
    </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="relative py-16 px-6 md:px-10 bg-gradient-to-b from-purple-50/40 via-white to-pink-50/30"
      >
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="bg-white/90 backdrop-blur-sm rounded-3xl p-8 md:p-10 border border-purple-100 shadow-xl"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
                  How it works
                </h2>
                <p className="text-gray-600 mt-1">
                  Private, trauma-informed support with zero account required.
                </p>
              </div>
              <Link
                href="/my-case"
                className="inline-flex items-center gap-2 font-semibold text-purple-700 hover:text-pink-600 hover:underline transition-colors"
              >
                <span>Already have a case code?</span>
                <FaArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {HOW_IT_WORKS_STEPS.map(
                ({ title, description, Icon, iconWrapperClass, borderClass }) => (
                  <div
                    key={title}
                    className={`p-6 rounded-2xl bg-purple-50/40 border ${borderClass} flex flex-col gap-3 hover:shadow-md transition-shadow`}
                  >
                    <span
                      className={`w-11 h-11 rounded-xl ${iconWrapperClass} flex items-center justify-center`}
                    >
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="text-lg font-bold text-gray-900">{title}</h3>
                    <p className="text-sm md:text-base text-gray-600 leading-relaxed">
                      {description}
                    </p>
                  </div>
                )
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <AskForHelpModal
        isOpen={helpModalOpen}
        onClose={() => setHelpModalOpen(false)}
      />

      <SurvivorAssistant />
    </div>
  );
}