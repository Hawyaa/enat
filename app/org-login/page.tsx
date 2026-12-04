'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { FaShieldAlt, FaSignInAlt, FaUserPlus } from 'react-icons/fa';
import { SupportRole } from '@/lib/caseTypes';
import { useLanguage } from '@/contexts/LanguageContext';

const PARTNER_TEST_ACCOUNTS = [
  {
    name: 'AWSAD Safe House (Shelter · Medical · Counseling)',
    email: 'awsad@alewlsh.org',
    pass: 'AwsadSafe#2026',
  },
  {
    name: 'EWLA Legal Aid (Legal)',
    email: 'ewla@alewlsh.org',
    pass: 'EwlaLegal#2026',
  },
  {
    name: 'Gandhi One-Stop Medical Center (Medical · Counseling)',
    email: 'gandhi@alewlsh.org',
    pass: 'GandhiMed#2026',
  },
  {
    name: 'Setaweet Counseling Network (Tier-2 Counseling)',
    email: 'setaweet@alewlsh.org',
    pass: 'Setaweet#2026',
  },
];

export default function OrgLoginPage() {
  const { t } = useLanguage();
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regArea, setRegArea] = useState('');
  const [regDesc, setRegDesc] = useState('');
  const [regRoles, setRegRoles] = useState<SupportRole[]>(['counseling']);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/org-auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      window.dispatchEvent(new Event('alewlsh-org-auth-changed'));
      router.push('/organization-portal');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to log in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/org-auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          area: regArea || 'Addis Ababa',
          roles: regRoles,
          description: regDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      window.dispatchEvent(new Event('alewlsh-org-auth-changed'));
      router.push('/organization-portal');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to register');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/70 to-white py-12 px-4 sm:px-6">
      <main className="max-w-lg mx-auto bg-white rounded-3xl p-6 md:p-8 border border-purple-200 shadow-lg flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
            <FaShieldAlt className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl md:text-2xl font-black text-gray-900">
              {t('org_login.title')}
            </h1>
            <p className="text-xs md:text-sm text-gray-600">
              {t('org_login.subtitle')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-purple-50 border border-purple-100">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-xs md:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'login'
                ? 'bg-white text-purple-800 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FaSignInAlt className="w-3.5 h-3.5" />
            <span>{t('org_login.tab_signin')}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
            }}
            className={`py-2 rounded-xl text-xs md:text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
              mode === 'register'
                ? 'bg-white text-purple-800 shadow-sm'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            <FaUserPlus className="w-3.5 h-3.5" />
            <span>{t('org_login.tab_register')}</span>
          </button>
        </div>

        {errorMsg && (
          <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs md:text-sm">
            {errorMsg}
          </div>
        )}

        {mode === 'login' ? (
          <>
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-gray-700">
                  {t('org_login.email_label')}
                </span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('org_login.email_ph')}
                  className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-600"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-bold text-gray-700">{t('org_login.password_label')}</span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('org_login.password_ph')}
                  className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-600"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-60"
              >
                {submitting ? t('org_login.signing_in') : t('org_login.signin_btn')}
              </button>
            </form>

            <div className="pt-4 border-t border-purple-100 flex flex-col gap-2">
              <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                {t('org_login.demo_heading')}
              </span>
              <div className="flex flex-col gap-1.5">
                {PARTNER_TEST_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.pass);
                    }}
                    className="text-left px-3 py-2 rounded-xl bg-purple-50/60 border border-purple-100 hover:border-purple-400 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="font-semibold text-gray-800">{acc.name}</span>
                    <span className="font-mono text-[11px] text-purple-700 shrink-0">
                      {acc.email}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <form onSubmit={handleRegister} className="flex flex-col gap-3.5">
            <input
              type="text"
              required
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder={t('org_login.reg_name_ph')}
              className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
            />
            <input
              type="email"
              required
              value={regEmail}
              onChange={(e) => setRegEmail(e.target.value)}
              placeholder={t('org_login.reg_email_ph')}
              className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
            />
            <input
              type="password"
              required
              minLength={6}
              value={regPassword}
              onChange={(e) => setRegPassword(e.target.value)}
              placeholder={t('org_login.reg_pass_ph')}
              className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
            />
            <input
              type="text"
              value={regArea}
              onChange={(e) => setRegArea(e.target.value)}
              placeholder={t('org_login.reg_area_ph')}
              className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
            />
            <input
              type="text"
              value={regDesc}
              onChange={(e) => setRegDesc(e.target.value)}
              placeholder={t('org_login.reg_desc_ph')}
              className="px-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
            />
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-bold text-gray-700 mr-1">{t('org_login.roles_label')}</span>
              {(['shelter', 'medical', 'legal', 'counseling'] as SupportRole[]).map(
                (role) => {
                  const checked = regRoles.includes(role);
                  return (
                    <button
                      key={role}
                      type="button"
                      onClick={() =>
                        setRegRoles((prev) =>
                          checked
                            ? prev.length > 1
                              ? prev.filter((r) => r !== role)
                              : prev
                            : [...prev, role]
                        )
                      }
                      className={`px-3 py-1 rounded-full text-xs font-bold border ${
                        checked
                          ? 'bg-purple-700 text-white border-purple-700'
                          : 'bg-purple-50 text-gray-700 border-purple-200'
                      }`}
                    >
                      {t(`report.role_${role}`)}
                    </button>
                  );
                }
              )}
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-md hover:opacity-95 disabled:opacity-60 mt-1"
            >
              {submitting ? t('org_login.registering') : t('org_login.register_btn')}
            </button>
          </form>
        )}
      </main>
    </div>
  );
}
