'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Shield, 
  AlertTriangle, 
  CheckCircle2, 
  Users, 
  Clock, 
  MapPin, 
  TrendingUp, 
  Download,
  Bell,
  Search,
  Filter,
  Eye,
  Phone,
  MessageSquare,
  Activity,
  BarChart3,
  Calendar,
  ChevronRight,
  Zap,
  Heart,
  Building2,
  LogOut,
  Settings,
  FileText,
  Radio
} from 'lucide-react';

// === Mock Data (Realistic for Ethiopian context) ===
const MOCK_ALERTS = [
  {
    id: 'ALT-2026-0847',
    nickname: 'Sara M.',
    time: '2 min ago',
    location: 'Bole, Addis Ababa',
    coords: { lat: 9.0054, lng: 38.7636 },
    type: 'SOS',
    message: 'Being followed near Bole Medhanialem',
    hasAudio: true,
    status: 'pending',
    severity: 'high',
    userOrg: 'Ethio Telecom'
  },
  {
    id: 'ALT-2026-0846',
    nickname: 'Hanna T.',
    time: '8 min ago',
    location: 'Piassa, Addis Ababa',
    coords: { lat: 9.0320, lng: 38.7469 },
    type: 'SOS',
    message: null,
    hasAudio: true,
    status: 'accepted',
    severity: 'high',
    userOrg: 'Addis Ababa University',
    acceptedBy: 'Officer Dawit'
  },
  {
    id: 'ALT-2026-0845',
    nickname: 'Bethlehem K.',
    time: '23 min ago',
    location: 'Megenagna, Addis Ababa',
    coords: { lat: 9.0154, lng: 38.7832 },
    type: 'SOS',
    message: 'Unsafe taxi, requesting help',
    hasAudio: false,
    status: 'resolved',
    severity: 'medium',
    userOrg: 'Commercial Bank of Ethiopia',
    resolvedAt: '18 min ago'
  },
  {
    id: 'ALT-2026-0844',
    nickname: 'Tigist A.',
    time: '1 hr ago',
    location: 'Kazanchis, Addis Ababa',
    coords: { lat: 9.0200, lng: 38.7520 },
    type: 'SOS',
    message: 'Harassment on minibus',
    hasAudio: true,
    status: 'resolved',
    severity: 'medium',
    userOrg: 'Ethio Telecom',
    resolvedAt: '45 min ago'
  }
];

const MOCK_STATS = {
  totalUsers: 2847,
  activeAlerts: 3,
  resolvedToday: 12,
  avgResponseTime: '4m 32s',
  weeklyGrowth: '+23%',
  monthlyImpact: 184,
  partnerOrgs: 8,
  helperNetwork: 342
};

const MOCK_ACTIVITY = [
  { time: '2 min ago', event: 'New SOS alert triggered by Sara M.', type: 'alert', icon: AlertTriangle },
  { time: '8 min ago', event: 'Officer Dawit accepted alert ALT-2026-0846', type: 'accept', icon: CheckCircle2 },
  { time: '23 min ago', event: 'Bethlehem K. marked safe - case resolved', type: 'resolve', icon: Shield },
  { time: '1 hr ago', event: 'New helper verified: Mulu T. (Bole area)', type: 'helper', icon: Users },
  { time: '2 hr ago', event: 'Monthly impact report generated', type: 'report', icon: FileText }
];

// === Tab Types ===
type TabType = 'overview' | 'alerts' | 'analytics' | 'users' | 'reports';

export default function OrgDashboardPage() {
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'accepted' | 'resolved'>('all');
  const [selectedAlert, setSelectedAlert] = useState<string | null>(null);

  const filteredAlerts = MOCK_ALERTS.filter(alert => {
    const matchesSearch = alert.nickname.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         alert.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         alert.location.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filterStatus === 'all' || alert.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const handleAcceptAlert = (alertId: string) => {
    alert(`Alert ${alertId} accepted! Dispatching nearest responders.`);
  };

  const handleExportReport = () => {
    alert('Generating CSR Impact Report PDF...\nThis will include:\n• Anonymous incident data\n• Response time metrics\n• Geographic heatmaps\n• User engagement stats');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50 to-rose-50 relative overflow-hidden">
      {/* Background Blobs */}
      <motion.div 
        className="absolute top-20 right-10 w-[600px] h-[600px] bg-purple-300/10 rounded-full blur-3xl pointer-events-none"
        animate={{ x: [0, 30, 0], y: [0, -20, 0] }}
        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div 
        className="absolute bottom-20 left-10 w-[500px] h-[500px] bg-pink-300/10 rounded-full blur-3xl pointer-events-none"
        animate={{ x: [0, -30, 0], y: [0, 20, 0] }}
        transition={{ duration: 18, repeat: Infinity, ease: "easeInOut", delay: 2 }}
      />

      {/* Top Navigation Bar */}
      <div className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-white/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Org */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-purple-600 to-pink-600 rounded-xl flex items-center justify-center shadow-lg">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-black text-gray-900 text-lg">Alehulsh</h1>
                <p className="text-xs text-gray-600">Partner Portal</p>
              </div>
            </div>

            {/* Org Info */}
            <div className="hidden md:flex items-center gap-3 px-4 py-2 bg-purple-50 rounded-xl border border-purple-200">
              <Building2 className="w-4 h-4 text-purple-600" />
              <div>
                <p className="text-sm font-semibold text-gray-900">Ethio Telecom</p>
                <p className="text-xs text-gray-600">Corporate Safety Plan</p>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-3">
              <button className="relative p-2 bg-white rounded-xl border border-gray-200 hover:bg-gray-50 transition-all">
                <Bell className="w-5 h-5 text-gray-700" />
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 rounded-full text-[10px] text-white flex items-center justify-center font-bold">3</span>
              </button>
              <button className="p-2 bg-white rounded-xl border border-gray-200 hover:bg-gray-50 transition-all">
                <Settings className="w-5 h-5 text-gray-700" />
              </button>
              <div className="w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold text-sm shadow-md">
                MT
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 relative z-10">
        
        {/* Page Header */}
        <motion.div 
          className="mb-8"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-3xl md:text-4xl font-black text-gray-900 mb-2">
                Safety Command Center
              </h2>
              <p className="text-gray-600">
                Monitor alerts, track impact, and protect your community in real-time
              </p>
            </div>
            <motion.button
              onClick={handleExportReport}
              className="inline-flex items-center gap-2 px-5 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-2xl font-semibold shadow-lg shadow-purple-500/30 hover:shadow-xl transition-all"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Download className="w-4 h-4" />
              Export CSR Report
            </motion.button>
          </div>
        </motion.div>

        {/* Tab Navigation */}
        <motion.div 
          className="mb-8 bg-white/80 backdrop-blur-xl rounded-2xl p-2 shadow-lg border border-white/60 inline-flex gap-1 overflow-x-auto"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          {[
            { id: 'overview', label: 'Overview', icon: Activity },
            { id: 'alerts', label: 'Active Alerts', icon: AlertTriangle },
            { id: 'analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'users', label: 'Users', icon: Users },
            { id: 'reports', label: 'Reports', icon: FileText }
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm transition-all whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg'
                    : 'text-gray-700 hover:bg-white hover:shadow-sm'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </motion.div>

        {/* Content Area */}
        <AnimatePresence mode="wait">
          
          {/* === OVERVIEW TAB === */}
          {activeTab === 'overview' && (
            <motion.div
              key="overview"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: 'Protected Users', value: MOCK_STATS.totalUsers.toLocaleString(), icon: Users, color: 'from-purple-500 to-indigo-600', trend: MOCK_STATS.weeklyGrowth },
                  { label: 'Active Alerts', value: MOCK_STATS.activeAlerts, icon: AlertTriangle, color: 'from-rose-500 to-pink-600', trend: 'Live' },
                  { label: 'Resolved Today', value: MOCK_STATS.resolvedToday, icon: CheckCircle2, color: 'from-emerald-500 to-teal-600', trend: '+18%' },
                  { label: 'Avg Response', value: MOCK_STATS.avgResponseTime, icon: Clock, color: 'from-amber-500 to-orange-600', trend: '-12%' }
                ].map((stat, i) => {
                  const Icon = stat.icon;
                  return (
                    <motion.div
                      key={stat.label}
                      className="bg-white/80 backdrop-blur-xl rounded-2xl p-5 shadow-lg border border-white/60"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.1 }}
                      whileHover={{ y: -2 }}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className={`w-11 h-11 bg-gradient-to-br ${stat.color} rounded-xl flex items-center justify-center shadow-md`}>
                          <Icon className="w-5 h-5 text-white" />
                        </div>
                        <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                          {stat.trend}
                        </span>
                      </div>
                      <p className="text-2xl font-black text-gray-900 mb-1">{stat.value}</p>
                      <p className="text-sm text-gray-600">{stat.label}</p>
                    </motion.div>
                  );
                })}
              </div>

              {/* Two Column Layout */}
              <div className="grid md:grid-cols-3 gap-6">
                
                {/* Recent Alerts (2 cols) */}
                <div className="md:col-span-2 bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/60">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-xl font-black text-gray-900">Recent Alerts</h3>
                    <button 
                      onClick={() => setActiveTab('alerts')}
                      className="text-sm font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1"
                    >
                      View All <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="space-y-3">
                    {MOCK_ALERTS.slice(0, 3).map((alert) => (
                      <motion.div
                        key={alert.id}
                        className="flex items-start gap-4 p-4 bg-gray-50 rounded-2xl border border-gray-200 hover:bg-white hover:shadow-md transition-all cursor-pointer"
                        whileHover={{ x: 2 }}
                        onClick={() => setSelectedAlert(alert.id)}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          alert.status === 'pending' ? 'bg-rose-100' :
                          alert.status === 'accepted' ? 'bg-amber-100' : 'bg-emerald-100'
                        }`}>
                          {alert.status === 'pending' && <AlertTriangle className="w-5 h-5 text-rose-600" />}
                          {alert.status === 'accepted' && <Radio className="w-5 h-5 text-amber-600" />}
                          {alert.status === 'resolved' && <CheckCircle2 className="w-5 h-5 text-emerald-600" />}
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div>
                              <p className="font-bold text-gray-900">{alert.nickname}</p>
                              <p className="text-xs text-gray-500">{alert.id} • {alert.time}</p>
                            </div>
                            <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                              alert.severity === 'high' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                            }`}>
                              {alert.severity.toUpperCase()}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mb-1 line-clamp-1">
                            {alert.message || 'No message - SOS triggered'}
                          </p>
                          <div className="flex items-center gap-3 text-xs text-gray-500">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {alert.location}
                            </span>
                            {alert.hasAudio && (
                              <span className="flex items-center gap-1 text-purple-600">
                                <MessageSquare className="w-3 h-3" /> Audio
                              </span>
                            )}
                          </div>
                        </div>

                        {alert.status === 'pending' && (
                          <motion.button
                            onClick={(e) => { e.stopPropagation(); handleAcceptAlert(alert.id); }}
                            className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg flex-shrink-0"
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                          >
                            Accept
                          </motion.button>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Live Activity Feed (1 col) */}
                <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/60">
                  <div className="flex items-center justify-between mb-5">
                    <h3 className="text-xl font-black text-gray-900">Live Activity</h3>
                    <div className="flex items-center gap-1.5">
                      <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                      <span className="text-xs font-semibold text-emerald-600">Live</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    {MOCK_ACTIVITY.map((activity, i) => {
                      const Icon = activity.icon;
                      return (
                        <motion.div
                          key={i}
                          className="flex items-start gap-3"
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1 }}
                        >
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            activity.type === 'alert' ? 'bg-rose-100' :
                            activity.type === 'accept' ? 'bg-amber-100' :
                            activity.type === 'resolve' ? 'bg-emerald-100' :
                            activity.type === 'helper' ? 'bg-purple-100' : 'bg-blue-100'
                          }`}>
                            <Icon className={`w-4 h-4 ${
                              activity.type === 'alert' ? 'text-rose-600' :
                              activity.type === 'accept' ? 'text-amber-600' :
                              activity.type === 'resolve' ? 'text-emerald-600' :
                              activity.type === 'helper' ? 'text-purple-600' : 'text-blue-600'
                            }`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900 leading-tight">{activity.event}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{activity.time}</p>
                          </div>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Impact Highlights */}
              <div className="grid md:grid-cols-3 gap-4">
                {[
                  { title: 'Monthly Rescues', value: MOCK_STATS.monthlyImpact, subtitle: 'Women safely assisted', icon: Heart, color: 'rose' },
                  { title: 'Partner Organizations', value: MOCK_STATS.partnerOrgs, subtitle: 'Active institutional partners', icon: Building2, color: 'purple' },
                  { title: 'Verified Helpers', value: MOCK_STATS.helperNetwork, subtitle: 'Trained female responders', icon: Shield, color: 'emerald' }
                ].map((item, i) => {
                  const Icon = item.icon;
                  return (
                    <motion.div
                      key={item.title}
                      className="bg-gradient-to-br from-white/80 to-white/60 backdrop-blur-xl rounded-2xl p-5 shadow-lg border border-white/60"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 + i * 0.1 }}
                    >
                      <div className={`w-12 h-12 bg-${item.color}-100 rounded-xl flex items-center justify-center mb-3`}>
                        <Icon className={`w-6 h-6 text-${item.color}-600`} />
                      </div>
                      <p className="text-3xl font-black text-gray-900 mb-1">{item.value}</p>
                      <p className="font-semibold text-gray-900 text-sm mb-1">{item.title}</p>
                      <p className="text-xs text-gray-600">{item.subtitle}</p>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* === ALERTS TAB === */}
          {activeTab === 'alerts' && (
            <motion.div
              key="alerts"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              {/* Filters */}
              <div className="bg-white/80 backdrop-blur-xl rounded-2xl p-4 shadow-lg border border-white/60 flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, ID, or location..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-2 border-gray-200 rounded-xl text-sm focus:outline-none focus:border-purple-500 transition-all"
                  />
                </div>
                <div className="flex gap-2">
                  {(['all', 'pending', 'accepted', 'resolved'] as const).map((status) => (
                    <button
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${
                        filterStatus === status
                          ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Alerts List */}
              <div className="space-y-4">
                {filteredAlerts.map((alert, i) => (
                  <motion.div
                    key={alert.id}
                    className="bg-white/80 backdrop-blur-xl rounded-3xl p-6 shadow-xl border border-white/60"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-start gap-4">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                          alert.status === 'pending' ? 'bg-rose-100' :
                          alert.status === 'accepted' ? 'bg-amber-100' : 'bg-emerald-100'
                        }`}>
                          {alert.status === 'pending' && <AlertTriangle className="w-6 h-6 text-rose-600" />}
                          {alert.status === 'accepted' && <Radio className="w-6 h-6 text-amber-600" />}
                          {alert.status === 'resolved' && <CheckCircle2 className="w-6 h-6 text-emerald-600" />}
                        </div>
                        <div>
                          <h4 className="font-black text-gray-900 text-lg">{alert.nickname}</h4>
                          <p className="text-sm text-gray-500">{alert.id} • {alert.time}</p>
                          <p className="text-xs text-gray-600 mt-1">Organization: {alert.userOrg}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                          alert.severity === 'high' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-700'
                        }`}>
                          {alert.severity.toUpperCase()} SEVERITY
                        </span>
                        <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                          alert.status === 'pending' ? 'bg-rose-100 text-rose-700' :
                          alert.status === 'accepted' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {alert.status.toUpperCase()}
                        </span>
                      </div>
                    </div>

                    {alert.message && (
                      <div className="mb-4 p-4 bg-gray-50 rounded-2xl border border-gray-200">
                        <p className="text-sm font-semibold text-gray-700 mb-1">Message:</p>
                        <p className="text-gray-900">&quot;{alert.message}&quot;</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-4 mb-4 text-sm">
                      <div className="flex items-center gap-2 text-gray-700">
                        <MapPin className="w-4 h-4 text-purple-600" />
                        <span className="font-medium">{alert.location}</span>
                      </div>
                      {alert.hasAudio && (
                        <div className="flex items-center gap-2 text-purple-600 bg-purple-50 px-3 py-1 rounded-full">
                          <MessageSquare className="w-4 h-4" />
                          <span className="font-semibold text-xs">Audio Evidence</span>
                        </div>
                      )}
                      {alert.acceptedBy && (
                        <div className="flex items-center gap-2 text-amber-700 bg-amber-50 px-3 py-1 rounded-full">
                          <Shield className="w-4 h-4" />
                          <span className="font-semibold text-xs">Accepted by {alert.acceptedBy}</span>
                        </div>
                      )}
                      {alert.resolvedAt && (
                        <div className="flex items-center gap-2 text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                          <CheckCircle2 className="w-4 h-4" />
                          <span className="font-semibold text-xs">Resolved {alert.resolvedAt}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-3">
                      {alert.status === 'pending' && (
                        <>
                          <motion.button
                            onClick={() => handleAcceptAlert(alert.id)}
                            className="flex-1 min-w-[140px] px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-600 text-white rounded-xl font-bold text-sm shadow-lg hover:shadow-xl flex items-center justify-center gap-2"
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                          >
                            <Zap className="w-4 h-4" />
                            Accept & Dispatch
                          </motion.button>
                          <button className="px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold text-sm hover:bg-gray-200 flex items-center gap-2">
                            <Phone className="w-4 h-4" />
                            Call User
                          </button>
                        </>
                      )}
                      <button className="px-5 py-3 bg-purple-100 text-purple-700 rounded-xl font-semibold text-sm hover:bg-purple-200 flex items-center gap-2">
                        <Eye className="w-4 h-4" />
                        View Details
                      </button>
                      <a
                        href={`https://maps.google.com/?q=${alert.coords.lat},${alert.coords.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-5 py-3 bg-blue-100 text-blue-700 rounded-xl font-semibold text-sm hover:bg-blue-200 flex items-center gap-2"
                      >
                        <MapPin className="w-4 h-4" />
                        Open Map
                      </a>
                    </div>
                  </motion.div>
                ))}

                {filteredAlerts.length === 0 && (
                  <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-12 shadow-xl border border-white/60 text-center">
                    <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
                      <CheckCircle2 className="w-10 h-10 text-emerald-600" />
                    </div>
                    <h3 className="text-xl font-black text-gray-900 mb-2">All Clear! ✨</h3>
                    <p className="text-gray-600">No alerts match your current filters.</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* === ANALYTICS TAB === */}
          {activeTab === 'analytics' && (
            <motion.div
              key="analytics"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/60">
                <h3 className="text-2xl font-black text-gray-900 mb-2">Impact Analytics</h3>
                <p className="text-gray-600 mb-6">Anonymous data showing safety trends in your coverage area</p>

                {/* Mock Chart Placeholder */}
                <div className="h-64 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl border-2 border-dashed border-purple-200 flex items-center justify-center mb-6">
                  <div className="text-center">
                    <BarChart3 className="w-12 h-12 text-purple-400 mx-auto mb-2" />
                    <p className="text-gray-600 font-semibold">Weekly Alert Trends Chart</p>
                    <p className="text-sm text-gray-500">Interactive chart would render here</p>
                  </div>
                </div>

                {/* Trend Stats */}
                <div className="grid md:grid-cols-4 gap-4">
                  {[
                    { label: 'This Week', value: '47', trend: '-12%' },
                    { label: 'This Month', value: '184', trend: '+8%' },
                    { label: 'Peak Hours', value: '6-9 PM', trend: 'Evening' },
                    { label: 'Top Area', value: 'Bole', trend: 'Urban' }
                  ].map((stat, i) => (
                    <div key={stat.label} className="bg-gray-50 rounded-2xl p-4 border border-gray-200">
                      <p className="text-sm text-gray-600 mb-1">{stat.label}</p>
                      <p className="text-2xl font-black text-gray-900">{stat.value}</p>
                      <p className="text-xs text-emerald-600 font-semibold mt-1">{stat.trend}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hotspot Map Placeholder */}
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/60">
                <h3 className="text-xl font-black text-gray-900 mb-4">Anonymous Risk Heatmap</h3>
                <div className="h-80 bg-gradient-to-br from-blue-50 to-purple-50 rounded-2xl border-2 border-dashed border-purple-200 flex items-center justify-center">
                  <div className="text-center">
                    <MapPin className="w-12 h-12 text-purple-400 mx-auto mb-2" />
                    <p className="text-gray-600 font-semibold">Interactive Risk Map</p>
                    <p className="text-sm text-gray-500">Shows anonymized incident hotspots across Addis Ababa</p>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-4 text-center">
                  📊 All location data is GPS-blurred to 200m and user IDs are anonymized before display
                </p>
              </div>
            </motion.div>
          )}

          {/* === USERS TAB === */}
          {activeTab === 'users' && (
            <motion.div
              key="users"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/60">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="text-2xl font-black text-gray-900">Your Protected Community</h3>
                    <p className="text-gray-600">{MOCK_STATS.totalUsers.toLocaleString()} users enrolled</p>
                  </div>
                  <button className="px-5 py-2.5 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl font-semibold text-sm shadow-lg">
                    + Invite Users
                  </button>
                </div>

                {/* User Breakdown */}
                <div className="grid md:grid-cols-3 gap-4 mb-6">
                  <div className="bg-purple-50 rounded-2xl p-5 border border-purple-200">
                    <p className="text-sm text-purple-700 font-semibold mb-1">Active This Week</p>
                    <p className="text-3xl font-black text-purple-900">1,842</p>
                    <p className="text-xs text-purple-600 mt-1">64.7% engagement</p>
                  </div>
                  <div className="bg-pink-50 rounded-2xl p-5 border border-pink-200">
                    <p className="text-sm text-pink-700 font-semibold mb-1">New This Month</p>
                    <p className="text-3xl font-black text-pink-900">247</p>
                    <p className="text-xs text-pink-600 mt-1">+12% vs last month</p>
                  </div>
                  <div className="bg-rose-50 rounded-2xl p-5 border border-rose-200">
                    <p className="text-sm text-rose-700 font-semibold mb-1">Helpers Verified</p>
                    <p className="text-3xl font-black text-rose-900">{MOCK_STATS.helperNetwork}</p>
                    <p className="text-xs text-rose-600 mt-1">Across 12 zones</p>
                  </div>
                </div>

                {/* Departments */}
                <h4 className="font-black text-gray-900 mb-4">Enrollment by Department</h4>
                <div className="space-y-3">
                  {[
                    { name: 'Engineering', count: 487, percentage: 85 },
                    { name: 'Customer Service', count: 623, percentage: 92 },
                    { name: 'Finance & Admin', count: 198, percentage: 78 },
                    { name: 'Sales & Marketing', count: 534, percentage: 88 },
                    { name: 'Operations', count: 412, percentage: 81 }
                  ].map((dept) => (
                    <div key={dept.name} className="bg-gray-50 rounded-2xl p-4 border border-gray-200">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900">{dept.name}</span>
                        <span className="text-sm text-gray-600">{dept.count} users</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <motion.div
                          className="bg-gradient-to-r from-purple-500 to-pink-500 h-2 rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${dept.percentage}%` }}
                          transition={{ duration: 1, delay: 0.5 }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{dept.percentage}% enrollment rate</p>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {/* === REPORTS TAB === */}
          {activeTab === 'reports' && (
            <motion.div
              key="reports"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="bg-white/80 backdrop-blur-xl rounded-3xl p-8 shadow-xl border border-white/60">
                <h3 className="text-2xl font-black text-gray-900 mb-2">Impact Reports</h3>
                <p className="text-gray-600 mb-6">Download ready-made reports for CSR, ESG, and donor reporting</p>

                <div className="grid md:grid-cols-2 gap-4">
                  {[
                    { title: 'Monthly Impact Report', desc: 'Summary of alerts, responses, and safety outcomes', date: 'August 2026', icon: Calendar, color: 'purple' },
                    { title: 'CSR/ESG Report', desc: 'Anonymized data for corporate social responsibility', date: 'Q3 2026', icon: FileText, color: 'rose' },
                    { title: 'Donor Impact Brief', desc: 'Measurable outcomes for grant reporting', date: 'July 2026', icon: TrendingUp, color: 'emerald' },
                    { title: 'Safety Trends Analysis', desc: 'Geographic and temporal risk patterns', date: 'Last 90 days', icon: BarChart3, color: 'blue' }
                  ].map((report, i) => {
                    const Icon = report.icon;
                    return (
                      <motion.div
                        key={report.title}
                        className="bg-gray-50 rounded-2xl p-5 border-2 border-gray-200 hover:border-purple-300 hover:shadow-lg transition-all cursor-pointer"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: i * 0.1 }}
                        whileHover={{ y: -2 }}
                      >
                        <div className="flex items-start gap-4 mb-3">
                          <div className={`w-12 h-12 bg-${report.color}-100 rounded-xl flex items-center justify-center flex-shrink-0`}>
                            <Icon className={`w-6 h-6 text-${report.color}-600`} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-black text-gray-900 mb-1">{report.title}</h4>
                            <p className="text-sm text-gray-600 mb-2">{report.desc}</p>
                            <p className="text-xs text-gray-500">{report.date}</p>
                          </div>
                        </div>
                        <button className="w-full py-2.5 bg-white border-2 border-gray-200 rounded-xl font-semibold text-sm text-gray-900 hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 hover:text-white hover:border-transparent transition-all flex items-center justify-center gap-2">
                          <Download className="w-4 h-4" />
                          Download PDF
                        </button>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Privacy Note */}
                <div className="mt-6 p-4 bg-emerald-50 rounded-2xl border-2 border-emerald-200">
                  <div className="flex items-start gap-3">
                    <Shield className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold text-emerald-900 mb-1">Privacy-First Reporting</p>
                      <p className="text-sm text-emerald-700">
                        All reports contain only anonymized data. GPS coordinates are blurred to 200m, user IDs are replaced with codes, and no personally identifiable information is ever included.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}