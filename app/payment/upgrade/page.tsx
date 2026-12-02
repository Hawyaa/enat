'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  ArrowLeft, 
  Sparkles, 
  Check, 
  Building2, 
  GraduationCap, 
  Shield, 
  Heart,
  Users,
  Mail,
  Loader2,
  Globe,
  TrendingUp,
  FileText,
  MapPin
} from 'lucide-react';

// === Institutional Pricing Configuration (ETB-focused, realistic for Ethiopia) ===
interface InstitutionalPlan {
  name: string;
  icon: React.ReactNode;
  price: string;
  priceNote: string;
  description: string;
  features: string[];
  idealFor: string;
  cta: string;
  gradient: string;
  iconBg: string;
  contactType: string;
}

const INSTITUTIONAL_PLANS: InstitutionalPlan[] = [
  {
    name: 'Corporate Safety',
    icon: <Building2 className="w-6 h-6" />,
    price: '50–100 ETB',
    priceNote: 'per employee / year',
    description: 'Protect your female workforce with enterprise-grade safety infrastructure and CSR reporting.',
    features: [
      'Unlimited employee accounts',
      'Corporate safety dashboard',
      'Anonymous impact & usage reports',
      'ESG/CSR reporting integration',
      'Custom onboarding & training',
      'Dedicated account manager',
      'Multi-language support (Amharic, English)',
      'Priority 24/7 support line'
    ],
    idealFor: 'Telecom, banking, and companies with 500+ female employees',
    cta: 'Request Corporate Demo',
    gradient: 'from-purple-500 to-indigo-600',
    iconBg: 'bg-purple-100 text-purple-600',
    contactType: 'corporate'
  },
  {
    name: 'NGO & Donor Programs',
    icon: <Heart className="w-6 h-6" />,
    price: '250K–800K ETB',
    priceNote: 'per project / year',
    description: 'Deploy evidence-based GBV prevention tools with donor-ready impact reporting.',
    features: [
      'Full platform deployment',
      'Anonymous location-based data',
      'Donor-ready impact reports',
      'Real-time GBV trend analytics',
      'Custom program branding',
      'Multi-region deployment',
      'API access for data integration',
      'Dedicated program manager'
    ],
    idealFor: 'Local NGOs, international donors, and women\'s rights organizations',
    cta: 'Schedule Program Meeting',
    gradient: 'from-rose-500 to-pink-600',
    iconBg: 'bg-rose-100 text-rose-600',
    contactType: 'ngo'
  },
  {
    name: 'University Campus',
    icon: <GraduationCap className="w-6 h-6" />,
    price: '75K–125K ETB',
    priceNote: 'per year / institution',
    description: 'Campus-wide safety system with trained student helper network.',
    features: [
      'All students & staff covered',
      'Campus safety dashboard',
      'Trained student helper program',
      'Safe route planning for campus',
      'Emergency response coordination',
      'Parent & guardian communication',
      'Accreditation-ready safety reports',
      '24/7 campus emergency line'
    ],
    idealFor: 'Public universities and private colleges in Ethiopia',
    cta: 'Request Campus Demo',
    gradient: 'from-emerald-500 to-teal-600',
    iconBg: 'bg-emerald-100 text-emerald-600',
    contactType: 'university'
  },
  {
    name: 'Government & Police',
    icon: <Shield className="w-6 h-6" />,
    price: '500K–1.5M ETB',
    priceNote: 'per area / year',
    description: 'Modern dispatch system with evidence management and case tracking.',
    features: [
      'Real-time alert dispatch',
      'Evidence chain of custody',
      'Case management portal',
      'Officer verification system',
      'Dispatch performance analytics',
      'Integration with existing systems',
      'Training for officers & staff',
      'Station-by-station rollout support'
    ],
    idealFor: 'Police stations, city commissions, and public safety agencies',
    cta: 'Request Government Briefing',
    gradient: 'from-blue-500 to-cyan-600',
    iconBg: 'bg-blue-100 text-blue-600',
    contactType: 'government'
  }
];

function PricingPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [selectedContact, setSelectedContact] = useState<string | null>(null);
  const [showContactForm, setShowContactForm] = useState(false);

  const returnTo = searchParams.get('returnTo') || '/safety';

  const handleBack = () => {
    router.push(returnTo);
  };

  const handleContactClick = (contactType: string) => {
    setSelectedContact(contactType);
    setShowContactForm(true);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    setTimeout(() => {
      setLoading(false);
      setShowContactForm(false);
      alert('Thank you! Our partnerships team will contact you within 24 hours.');
      setSelectedContact(null);
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 relative overflow-hidden">
      
      <motion.div 
        className="absolute top-20 left-10 w-[500px] h-[500px] bg-purple-300/20 rounded-full blur-3xl pointer-events-none"
        animate={{ x: [0, 50, 0], y: [0, -40, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="absolute bottom-20 right-10 w-[600px] h-[600px] bg-pink-300/20 rounded-full blur-3xl pointer-events-none"
        animate={{ x: [0, -50, 0], y: [0, 40, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />

      <motion.button
        onClick={handleBack}
        className="fixed top-6 left-6 z-50 flex items-center gap-2 px-4 py-2 bg-white/80 backdrop-blur-sm rounded-full shadow-md border border-white/60 text-gray-700 hover:bg-white transition-all hover:scale-105"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm font-semibold">Back</span>
      </motion.button>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 lg:py-24">
        
        {/* Hero Section */}
        <motion.div 
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-gray-900 mb-4 leading-tight">
            <span className="bg-gradient-to-r from-purple-600 via-pink-600 to-rose-600 bg-clip-text text-transparent">
              Free for Women, Forever.
            </span>
          </h1>
          
          <p className="text-xl text-gray-700 max-w-3xl mx-auto leading-relaxed mb-6">
            Alehulsh is <strong>100% free for all women and girls</strong> in Ethiopia. No subscriptions, no paywalls, no barriers when safety matters most.
          </p>

      
        </motion.div>

        {/* Why Free Section */}
        <motion.div 
          className="mb-16 bg-white/80 backdrop-blur-xl rounded-3xl p-8 md:p-10 shadow-xl border border-white/60"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
        >
          <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-6 text-center">
            Why is it free for women?
          </h2>
          
          <div className="grid md:grid-cols-3 gap-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Heart className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Mission-Driven</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Safety should never be a luxury. Every woman deserves protection, regardless of income.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-rose-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Affordable Reality</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                In Ethiopia, even small fees create barriers. Free removes friction when seconds matter.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-emerald-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2">Community Powered</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Organizations who care about women's safety fund the platform, not the women themselves.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Institutional Pricing Cards */}
        <motion.div 
          className="mb-16"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <h2 className="text-3xl md:text-4xl font-black text-gray-900 text-center mb-4">
            For Organizations
          </h2>
          <p className="text-lg text-gray-700 text-center mb-12 max-w-2xl mx-auto">
            Companies, NGOs, universities, and government agencies fund Alehulsh to protect the women in their communities.
          </p>

          <div className="grid md:grid-cols-2 gap-8">
            {INSTITUTIONAL_PLANS.map((plan, index) => (
              <motion.div
                key={plan.name}
                className="relative bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/60 hover:shadow-2xl transition-all"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + (index * 0.1) }}
                whileHover={{ y: -4 }}
              >
                <div className="flex items-start gap-4 mb-6">
                  <div className={`w-14 h-14 ${plan.iconBg} rounded-2xl flex items-center justify-center flex-shrink-0`}>
                    {plan.icon}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-2xl font-black text-gray-900 mb-1">{plan.name}</h3>
                    <p className="text-gray-600 text-sm">{plan.idealFor}</p>
                  </div>
                </div>

                <div className="mb-6 pb-6 border-b border-gray-200">
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="text-3xl font-black text-gray-900">{plan.price}</span>
                    <span className="text-gray-600 text-sm">{plan.priceNote}</span>
                  </div>
                  <p className="text-gray-700 text-sm leading-relaxed">{plan.description}</p>
                </div>

                <div className="space-y-3 mb-8">
                  {plan.features.map((feature, i) => (
                    <motion.div 
                      key={i}
                      className="flex items-start gap-3"
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.6 + (i * 0.05) }}
                    >
                      <Check className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                      <span className="text-gray-700 text-sm">{feature}</span>
                    </motion.div>
                  ))}
                </div>

                <motion.button
                  onClick={() => handleContactClick(plan.contactType)}
                  className={`w-full py-4 bg-gradient-to-r ${plan.gradient} text-white rounded-2xl font-bold text-base shadow-lg hover:shadow-xl transition-all`}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                >
                  {plan.cta}
                </motion.button>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Trust Indicators */}
        <motion.div 
          className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 md:p-10 shadow-xl border border-white/60"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
        >
          <h2 className="text-2xl font-black text-gray-900 text-center mb-8">
            Why Organizations Choose Alehulsh
          </h2>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Globe className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2 text-sm">Built for Ethiopia</h3>
              <p className="text-gray-600 text-xs">Amharic-first, offline-capable, local emergency integration</p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-rose-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <FileText className="w-6 h-6 text-rose-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2 text-sm">Donor-Ready Data</h3>
              <p className="text-gray-600 text-xs">Anonymous impact reports for funders and stakeholders</p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <Shield className="w-6 h-6 text-emerald-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2 text-sm">Enterprise Security</h3>
              <p className="text-gray-600 text-xs">AES-256 encryption, GDPR-compliant, row-level security</p>
            </div>

            <div className="text-center">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                <MapPin className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="font-bold text-gray-900 mb-2 text-sm">Police Integration</h3>
              <p className="text-gray-600 text-xs">Direct dispatch to verified emergency responders</p>
            </div>
          </div>
        </motion.div>

        {/* Final CTA */}
        <motion.div 
          className="text-center mt-16"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
        >
          <h2 className="text-2xl md:text-3xl font-black text-gray-900 mb-4">
            Ready to protect your community?
          </h2>
          <p className="text-gray-700 mb-8 max-w-2xl mx-auto">
            Join the organizations making Ethiopia safer for women. Our partnerships team will respond within 24 hours.
          </p>

          <motion.button
            onClick={() => setShowContactForm(true)}
            className="inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-bold text-lg shadow-xl hover:shadow-2xl transition-all"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <Mail className="w-5 h-5" />
            Contact Partnerships Team
          </motion.button>
        </motion.div>
      </div>

      {/* Contact Form Modal */}
      {showContactForm && (
        <motion.div
          className="fixed inset-0 bg-gray-900/40 backdrop-blur-md z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
          >
            <h3 className="text-2xl font-black text-gray-900 mb-2">
              {selectedContact ? `Partner with us` : 'Get in Touch'}
            </h3>
            <p className="text-gray-600 mb-6">
              Tell us about your organization and we'll reach out within 24 hours.
            </p>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-purple-500 transition-all"
                  placeholder="Your organization"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Your Email
                </label>
                <input
                  type="email"
                  required
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-purple-500 transition-all"
                  placeholder="you@organization.com"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Message
                </label>
                <textarea
                  required
                  rows={4}
                  className="w-full px-4 py-3 bg-gray-50 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-purple-500 transition-all resize-none"
                  placeholder="Tell us about your needs..."
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowContactForm(false);
                    setSelectedContact(null);
                  }}
                  className="flex-1 px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-xl font-semibold transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Mail className="w-4 h-4" />
                      Send Message
                    </>
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 flex items-center justify-center">
        <div className="text-gray-900 text-xl font-semibold animate-pulse flex items-center gap-2">
          <Loader2 className="animate-spin" size={24} />
          Loading...
        </div>
      </div>
    }>
      <PricingPageContent />
    </Suspense>
  );
}