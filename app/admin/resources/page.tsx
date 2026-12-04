'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaLock, FaSignInAlt, FaArrowLeft } from 'react-icons/fa';
import ResourceManager from '@/app/components/ResourceManager';
import { VerifiedOrganization } from '@/lib/caseTypes';

export default function AdminResourcesPage() {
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
        Checking administrator session...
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
            Admin Authorization Required
          </h1>
          <p className="text-sm text-gray-600">
            Please log in with a verified organization/admin account to add, edit, verify, or remove resources.
          </p>
          <Link
            href="/org-login"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-sm font-bold shadow-sm"
          >
            <FaSignInAlt className="w-4 h-4" />
            <span>Sign In</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-10 px-4 sm:px-6">
      <main className="max-w-6xl mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-gray-900">
              Manage Verified Resources (RAG Knowledge Base)
            </h1>
            <p className="text-sm text-gray-600">
              Signed in as <strong>{adminOrg.name}</strong>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/resources"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-800"
            >
              <FaArrowLeft className="w-3 h-3" />
              <span>Public Directory</span>
            </Link>
            <Link
              href="/organization-portal"
              className="px-4 py-2 rounded-xl bg-purple-100 text-xs font-bold text-purple-900"
            >
              Back to Org Portal
            </Link>
          </div>
        </div>

        <ResourceManager />
      </main>
    </div>
  );
}
