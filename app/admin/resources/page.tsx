'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaLock, FaSignInAlt, FaArrowLeft } from 'react-icons/fa';
import ResourceManager from '@/app/components/ResourceManager';
import { VerifiedOrganization } from '@/lib/caseTypes';
import { useLanguage } from '@/contexts/LanguageContext';

export default function AdminResourcesPage() {
  const { t } = useLanguage();
  const [authChecked, setAuthChecked] = useState(false);
  const [adminOrg, setAdminOrg] = useState<VerifiedOrganization | null>(null);

  useEffect(() => {
    fetch('/api/org-auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => setAdminOrg(data.organization || null))
      .catch(() => setAdminOrg(null))
      .finally(() => setAuthChecked(true));
  }, []);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-purple-50 py-16 text-center text-sm text-purple-700 font-semibold">
        {t('common.loading')}
      </div>
    );
  }

  if (!adminOrg || !adminOrg.verified) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-16 px-4">
        <div className="max-w-md mx-auto bg-white rounded-3xl p-8 border border-purple-200 shadow-sm text-center flex flex-col items-center gap-4">
          <span className="w-12 h-12 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
            <FaLock className="w-5 h-5" />
          </span>
          <h1 className="text-xl font-bold text-gray-900">
            {t('admin_resources.login_required_title')}
          </h1>
          <p className="text-sm text-gray-600">
            {t('admin_resources.login_required_desc')}
          </p>
          <Link
            href="/org-login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-sm"
          >
            <FaSignInAlt className="w-4 h-4" />
            <span>{t('admin_resources.go_login')}</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/50 to-white py-10 px-4">
      <main className="max-w-3xl mx-auto flex flex-col gap-5">
        <header className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black text-gray-900">
              {t('admin_resources.title')}
            </h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {t('admin_resources.signed_in_as')} <strong>{adminOrg.name}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/resources"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-800 hover:bg-purple-50"
            >
              <FaArrowLeft className="w-3 h-3" />
              <span>{t('admin_resources.public_directory')}</span>
            </Link>
            <Link
              href="/organization-portal"
              className="px-3.5 py-2 rounded-xl bg-purple-100 text-xs font-bold text-purple-900 hover:bg-purple-200"
            >
              {t('admin_resources.org_portal')}
            </Link>
          </div>
        </header>

        <ResourceManager />
      </main>
    </div>
  );
}
