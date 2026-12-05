'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  FaCheckCircle,
  FaEdit,
  FaPlus,
  FaTrash,
  FaLock,
  FaSearch,
  FaTimes,
} from 'react-icons/fa';
import {
  RESOURCE_CATEGORY_LABELS,
  ResourceCategory,
  SupportResource,
} from '@/lib/resourceTypes';
import { useLanguage } from '@/contexts/LanguageContext';

const CATEGORIES = Object.keys(RESOURCE_CATEGORY_LABELS) as ResourceCategory[];

export default function ResourceManager() {
  const { t } = useLanguage();
  const [resources, setResources] = useState<SupportResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchText, setSearchText] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [organizationName, setOrganizationName] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('psychological');
  const [contactInfo, setContactInfo] = useState('');
  const [location, setLocation] = useState('');
  const [confidentialLocation, setConfidentialLocation] = useState(false);
  const [eligibility, setEligibility] = useState('');
  const [servicesText, setServicesText] = useState('');
  const [sourceOfInfo, setSourceOfInfo] = useState('');
  const [verified, setVerified] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/resources?includeUnverified=true', {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load services');
      setResources(data.resources || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load services');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const resetForm = () => {
    setEditingId(null);
    setOrganizationName('');
    setCategory('psychological');
    setContactInfo('');
    setLocation('');
    setConfidentialLocation(false);
    setEligibility('');
    setServicesText('');
    setSourceOfInfo('');
    setVerified(true);
    setShowForm(false);
  };

  const openAddForm = () => {
    resetForm();
    setShowForm(true);
  };

  const startEdit = (r: SupportResource) => {
    setEditingId(r.id);
    setOrganizationName(r.organizationName);
    setCategory(r.category);
    setContactInfo(r.contactInfo);
    setLocation(r.location);
    setConfidentialLocation(r.confidentialLocation);
    setEligibility(r.eligibility);
    setServicesText(r.services.join(', '));
    setSourceOfInfo(r.sourceOfInfo);
    setVerified(r.verified);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setNotice(null);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        organizationName,
        category,
        contactInfo,
        location,
        confidentialLocation,
        eligibility,
        services: servicesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        sourceOfInfo,
        verified,
      };
      const res = await fetch('/api/resources', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save');
      setNotice(editingId ? 'Service updated.' : 'New service added.');
      resetForm();
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error saving service');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVerify = async (r: SupportResource) => {
    setErrorMsg(null);
    const res = await fetch('/api/resources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, verified: !r.verified }),
    });
    if (res.ok) {
      setNotice(!r.verified ? `${r.organizationName} is now verified.` : `${r.organizationName} hidden from public view.`);
      await loadAll();
    } else {
      setErrorMsg('Could not update verification status.');
    }
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    const res = await fetch(`/api/resources?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotice('Service removed.');
      await loadAll();
    } else {
      setErrorMsg('Could not delete service.');
    }
  };

  const filtered = resources.filter((r) => {
    const q = searchText.trim().toLowerCase();
    if (!q) return true;
    return (
      r.organizationName.toLowerCase().includes(q) ||
      r.location.toLowerCase().includes(q) ||
      RESOURCE_CATEGORY_LABELS[r.category].toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex flex-col gap-4">
      {errorMsg && (
        <p className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5">
          {errorMsg}
        </p>
      )}
      {notice && (
        <p className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5">
          {notice}
        </p>
      )}

      {/* Search & Add Bar */}
      <div className="bg-white rounded-2xl p-4 border border-purple-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <FaSearch className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder={t('resource_mgr.search_ph')}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900 focus:outline-none focus:border-purple-500"
          />
        </div>

        {!showForm && (
          <button
            type="button"
            onClick={openAddForm}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-sm hover:opacity-95 shrink-0"
          >
            <FaPlus className="w-3 h-3" />
            <span>{t('resource_mgr.add_service')}</span>
          </button>
        )}
      </div>

      {/* Collapsible Simple Add / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-5 border border-purple-200 shadow-sm flex flex-col gap-3"
        >
          <div className="flex items-center justify-between border-b border-purple-100 pb-2">
            <h2 className="text-base font-bold text-gray-900">
              {editingId ? t('resource_mgr.edit_service') : t('resource_mgr.add_new_service')}
            </h2>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-gray-800"
            >
              <FaTimes className="w-3 h-3" />
              <span>{t('resource_mgr.close')}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
              placeholder={t('resource_mgr.org_name_ph')}
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as ResourceCategory)}
              aria-label="Service type"
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {t(`resources_page.cat_${cat}`)}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={contactInfo}
              onChange={(e) => setContactInfo(e.target.value)}
              placeholder={t('resource_mgr.contact_ph')}
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
            />
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('resource_mgr.location_ph')}
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
            />
            <input
              type="text"
              value={eligibility}
              onChange={(e) => setEligibility(e.target.value)}
              placeholder={t('resource_mgr.eligibility_ph')}
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
            />
            <input
              type="text"
              required
              value={sourceOfInfo}
              onChange={(e) => setSourceOfInfo(e.target.value)}
              placeholder={t('resource_mgr.source_ph')}
              className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
            />
          </div>

          <input
            type="text"
            value={servicesText}
            onChange={(e) => setServicesText(e.target.value)}
            placeholder={t('resource_mgr.services_ph')}
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-xs text-gray-900"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-700">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confidentialLocation}
                  onChange={(e) => setConfidentialLocation(e.target.checked)}
                  className="rounded text-purple-600"
                />
                <span>{t('resource_mgr.hide_address')}</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => setVerified(e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>{t('resource_mgr.verified_chk')}</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              {saving ? t('resource_mgr.saving') : editingId ? t('resource_mgr.save_changes') : t('resource_mgr.save_service')}
            </button>
          </div>
        </form>
      )}

      {/* Clean Single-Column Service List */}
      <div className="bg-white rounded-3xl p-5 border border-purple-100 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-900">
            {t('resource_mgr.all_services')} ({filtered.length})
          </h2>
          <span className="text-[11px] text-gray-500">
            {t('resource_mgr.verified_note')}
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 py-4 text-center">{t('common.loading')}</p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-gray-500 py-4 text-center">
            {t('resource_mgr.no_matches')}
          </p>
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-purple-50/30 border border-purple-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase text-purple-700">
                      {t(`resources_page.cat_${r.category}`)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        r.verified
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.verified ? t('resource_mgr.verified') : t('resource_mgr.hidden')}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-gray-900">
                    {r.organizationName}
                  </h3>

                  <p className="text-xs text-gray-700">{r.contactInfo}</p>

                  <p className="text-xs text-gray-500 flex items-center gap-1">
                    {r.confidentialLocation && (
                      <FaLock className="w-3 h-3 text-purple-700 shrink-0" />
                    )}
                    <span>{r.location}</span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleVerify(r)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold ${
                      r.verified
                        ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                        : 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                    }`}
                  >
                    <FaCheckCircle className="w-3 h-3" />
                    <span>{r.verified ? t('resource_mgr.hide_btn') : t('resource_mgr.verify_btn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(r)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-purple-200 text-xs font-bold text-purple-800 hover:bg-purple-50"
                  >
                    <FaEdit className="w-3 h-3" />
                    <span>{t('resource_mgr.edit_btn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                  >
                    <FaTrash className="w-3 h-3" />
                    <span>{t('resource_mgr.delete_btn')}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
