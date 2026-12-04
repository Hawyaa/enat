'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  FaCheckCircle,
  FaLock,
  FaSearch,
  FaShieldAlt,
  FaCog,
} from 'react-icons/fa';
import {
  RESOURCE_CATEGORY_LABELS,
  ResourceCategory,
  SupportResource,
} from '@/lib/resourceTypes';
import { VerifiedOrganization } from '@/lib/caseTypes';
import {
  cacheResourcesLocally,
  getOfflineResources,
} from '@/lib/offlineSupport';

const ALL_CATEGORIES = Object.keys(RESOURCE_CATEGORY_LABELS) as ResourceCategory[];

export default function ResourcesDirectoryPage() {
  const { t } = useLanguage();
  const [resources, setResources] = useState<SupportResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'all' | ResourceCategory>('all');
  const [query, setQuery] = useState('');
  const [authedAdmin, setAuthedAdmin] = useState<VerifiedOrganization | null>(null);

  useEffect(() => {
    fetch('/api/resources', { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error('offline');
        return res.json();
      })
      .then((data) => {
        const list = Array.isArray(data.resources) ? data.resources : [];
        if (list.length > 0) {
          cacheResourcesLocally(list);
          setResources(list);
          setOfflineMode(false);
        } else {
          setResources(getOfflineResources());
          setOfflineMode(true);
        }
      })
      .catch(() => {
        setResources(getOfflineResources());
        setOfflineMode(true);
      })
      .finally(() => setLoading(false));

    fetch('/api/org-auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (data.organization?.verified) {
          setAuthedAdmin(data.organization);
        }
      })
      .catch(() => {});
  }, []);

  const filtered = resources.filter((r) => {
    const catOk = selectedCategory === 'all' || r.category === selectedCategory;
    const q = query.trim().toLowerCase();
    const searchOk =
      !q ||
      r.organizationName.toLowerCase().includes(q) ||
      r.location.toLowerCase().includes(q) ||
      r.services.some((s) => s.toLowerCase().includes(q));
    return catOk && searchOk;
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-pink-50/60 to-white py-10 px-4 sm:px-6">
      <main className="max-w-6xl mx-auto flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
              <FaShieldAlt className="w-3 h-3" />
              <span>{t('resources_page.badge')}</span>
            </span>
            <h1 className="text-3xl font-black text-gray-900">
              {t('resources_page.title')}
            </h1>
            <p className="text-sm md:text-base text-gray-600 mt-1">
              {t('resources_page.subtitle')}
            </p>
            {offlineMode && (
              <span className="inline-block mt-2 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-bold">
                {t('resources_page.offline_badge')}
              </span>
            )}
          </div>

          {authedAdmin && (
            <Link
              href="/admin/resources"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-sm hover:opacity-95"
            >
              <FaCog className="w-3.5 h-3.5" />
              <span>{t('org_portal.manage_resources')}</span>
            </Link>
          )}
        </div>

        {/* Search & Category Filter */}
        <div className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm flex flex-col gap-3">
          <div className="relative">
            <FaSearch className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('resources_page.search_placeholder')}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900 focus:outline-none focus:border-purple-500"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-purple-700 text-white'
                  : 'bg-purple-50 text-gray-700 border border-purple-200'
              }`}
            >
              {t('resources_page.all_categories')} ({resources.length})
            </button>
            {ALL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  selectedCategory === cat
                    ? 'bg-purple-700 text-white'
                    : 'bg-purple-50 text-gray-700 border border-purple-200'
                }`}
              >
                {t(`resources_page.cat_${cat}`)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500 border border-purple-100">
            {t('resources_page.loading')}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-sm text-gray-500 border border-purple-100">
            {t('resources_page.empty')}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filtered.map((r) => (
              <article
                key={r.id}
                className="bg-white rounded-2xl p-6 border border-purple-100 shadow-sm flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-purple-700">
                        {t(`resources_page.cat_${r.category}`)}
                      </span>
                      <h2 className="text-lg font-bold text-gray-900">
                        {r.organizationName}
                      </h2>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold shrink-0">
                      <FaCheckCircle className="w-3 h-3" />
                      <span>{t('resources_page.verified_badge')}</span>
                    </span>
                  </div>

                  <p className="text-sm text-gray-800">
                    <strong>{t('resources_page.contact_label')}</strong> {r.contactInfo}
                  </p>
                  <p className="text-sm text-gray-700 flex items-center gap-1.5">
                    {r.confidentialLocation && (
                      <FaLock className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                    )}
                    <span>
                      <strong>{t('resources_page.location_label')}</strong> {r.location}
                    </span>
                  </p>
                  <p className="text-xs text-gray-600">
                    <strong>{t('resources_page.eligibility_label')}</strong> {r.eligibility}
                  </p>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {r.services.map((s) => (
                      <span
                        key={s}
                        className="px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-100 text-xs text-purple-900"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-purple-100 text-[11px] text-gray-500 flex flex-wrap justify-between gap-2">
                  <span>{t('resources_page.source_label')} {r.sourceOfInfo}</span>
                  <span>{t('resources_page.verified_date_label')} {r.lastVerifiedDate}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
