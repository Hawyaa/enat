'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  FaCheckCircle,
  FaEdit,
  FaPlus,
  FaTrash,
  FaLock,
} from 'react-icons/fa';
import {
  RESOURCE_CATEGORY_LABELS,
  ResourceCategory,
  SupportResource,
} from '@/lib/resourceTypes';

const CATEGORIES = Object.keys(RESOURCE_CATEGORY_LABELS) as ResourceCategory[];

export default function ResourceManager() {
  const [resources, setResources] = useState<SupportResource[]>([]);
  const [loading, setLoading] = useState(true);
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
      if (!res.ok) throw new Error(data.error || 'Failed to load resources');
      setResources(data.resources || []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load resources');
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
      if (!res.ok) throw new Error(data.error || 'Save failed');
      setNotice(editingId ? 'Resource updated and indexed for RAG.' : 'Verified resource added to RAG knowledge base.');
      resetForm();
      await loadAll();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error saving resource');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVerify = async (r: SupportResource) => {
    const res = await fetch('/api/resources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: r.id, verified: !r.verified }),
    });
    if (res.ok) {
      await loadAll();
    }
  };

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/resources?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setNotice('Resource removed.');
      await loadAll();
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Add / Edit Resource Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-6 border border-purple-200 shadow-sm flex flex-col gap-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            {editingId ? 'Edit Support Resource' : 'Add Verified Resource'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs font-semibold text-gray-500 hover:text-gray-800"
            >
              Cancel edit
            </button>
          )}
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {errorMsg}
          </p>
        )}
        {notice && (
          <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
            {notice}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            type="text"
            required
            value={organizationName}
            onChange={(e) => setOrganizationName(e.target.value)}
            placeholder="Organization name"
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ResourceCategory)}
            aria-label="Category"
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {RESOURCE_CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
            placeholder="Verified contact info (phone / hotline / intake)"
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
          />
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Location (or general area if shelter)"
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
          />
          <input
            type="text"
            value={eligibility}
            onChange={(e) => setEligibility(e.target.value)}
            placeholder="Eligibility requirements"
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
          />
          <input
            type="text"
            required
            value={sourceOfInfo}
            onChange={(e) => setSourceOfInfo(e.target.value)}
            placeholder="Source of information"
            className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
          />
        </div>

        <input
          type="text"
          value={servicesText}
          onChange={(e) => setServicesText(e.target.value)}
          placeholder="Available services (comma-separated, e.g. Safe housing, Legal aid, Counseling)"
          className="px-3.5 py-2 rounded-xl bg-purple-50/40 border border-purple-200 text-sm text-gray-900"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-gray-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={confidentialLocation}
                onChange={(e) => setConfidentialLocation(e.target.checked)}
                className="rounded text-purple-600"
              />
              <span>Confidential shelter location (mask street address)</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={verified}
                onChange={(e) => setVerified(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <span>Verified (included in RAG &amp; /resources)</span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-bold shadow-sm hover:opacity-95 disabled:opacity-60"
          >
            <FaPlus className="w-3 h-3" />
            <span>{saving ? 'Saving...' : editingId ? 'Update Resource' : 'Add Resource'}</span>
          </button>
        </div>
      </form>

      {/* Resource Table / Cards */}
      <div className="bg-white rounded-3xl p-6 border border-purple-100 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">
            Knowledge Base Resources ({resources.length})
          </h3>
          <span className="text-xs text-gray-500">
            Only verified entries are retrieved by the AI assistant
          </span>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500">Loading resources...</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resources.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-2xl bg-purple-50/30 border border-purple-100 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase text-purple-700">
                        {RESOURCE_CATEGORY_LABELS[r.category]}
                      </span>
                      <h4 className="text-sm font-bold text-gray-900">
                        {r.organizationName}
                      </h4>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
                        r.verified
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {r.verified ? 'Verified' : 'Unverified'}
                    </span>
                  </div>

                  <p className="text-xs text-gray-700">
                    <strong>Contact:</strong> {r.contactInfo}
                  </p>
                  <p className="text-xs text-gray-700 inline-flex items-center gap-1">
                    {r.confidentialLocation && (
                      <FaLock className="w-3 h-3 text-purple-700 shrink-0" />
                    )}
                    <span>
                      <strong>Location:</strong> {r.location}
                    </span>
                  </p>
                  <p className="text-xs text-gray-600">
                    <strong>Services:</strong> {r.services.join(', ')}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Source: {r.sourceOfInfo} · Verified: {r.lastVerifiedDate}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-purple-100">
                  <button
                    type="button"
                    onClick={() => handleToggleVerify(r)}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold ${
                      r.verified
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    <FaCheckCircle className="w-3 h-3" />
                    <span>{r.verified ? 'Unverify' : 'Verify'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEdit(r)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-purple-200 text-xs font-bold text-purple-800"
                    >
                      <FaEdit className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(r.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-xs font-bold text-rose-700"
                    >
                      <FaTrash className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
