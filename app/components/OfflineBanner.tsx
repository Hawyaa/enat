'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FaWifi, FaPhone, FaCheckCircle } from 'react-icons/fa';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  buildEmergencySmsUri,
  cacheResourcesLocally,
  listOfflinePanics,
  listOfflineReports,
  listTrustedContacts,
  syncQueuedOfflinePanics,
  syncQueuedOfflineReports,
} from '@/lib/offlineSupport';

export default function OfflineBanner() {
  const { t } = useLanguage();
  const [isOffline, setIsOffline] = useState(false);
  const [queuedCount, setQueuedCount] = useState(0);
  const [syncedCodes, setSyncedCodes] = useState<string[]>([]);
  const [syncedPanicCount, setSyncedPanicCount] = useState(0);

  const refreshQueueCount = useCallback(() => {
    setQueuedCount(listOfflineReports().length + listOfflinePanics().length);
  }, []);

  const attemptSync = useCallback(async () => {
    if (!navigator.onLine) return;
    const [synced, panicSent] = await Promise.all([
      syncQueuedOfflineReports(),
      syncQueuedOfflinePanics(),
    ]);
    if (synced.length > 0) {
      setSyncedCodes((prev) => [
        ...new Set([...prev, ...synced.map((c) => c.code)]),
      ]);
    }
    if (panicSent > 0) {
      setSyncedPanicCount((prev) => prev + panicSent);
    }
    refreshQueueCount();
  }, [refreshQueueCount]);

  useEffect(() => {
    // Purge any older service worker caches and update SW immediately
    if ('caches' in window) {
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((k) => k.startsWith('kelela-offline-') && k !== 'kelela-offline-v3')
              .map((k) => caches.delete(k))
          )
        )
        .catch(() => {});
    }

    // Register offline service worker cleanly on root scope
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }

    // Warm verified directory cache cleanly on online visits
    if (navigator.onLine) {
      fetch('/api/resources')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && Array.isArray(data.resources)) {
            cacheResourcesLocally(data.resources);
          }
        })
        .catch(() => {});
    }

    const syncStatus = () => {
      const offlineNow = !navigator.onLine;
      setIsOffline(offlineNow);
      refreshQueueCount();
      if (!offlineNow) {
        attemptSync();
      }
    };

    const timer = setTimeout(syncStatus, 0);
    window.addEventListener('online', syncStatus);
    window.addEventListener('offline', syncStatus);
    window.addEventListener('kelela-offline-queue-changed', refreshQueueCount);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', syncStatus);
      window.removeEventListener('offline', syncStatus);
      window.removeEventListener('kelela-offline-queue-changed', refreshQueueCount);
    };
  }, [attemptSync, refreshQueueCount]);

  if (
    !isOffline &&
    queuedCount === 0 &&
    syncedCodes.length === 0 &&
    syncedPanicCount === 0
  ) {
    return null;
  }

  return (
    <div className="px-4 py-2 border-b text-xs">
      {isOffline && (
        <div className="max-w-5xl mx-auto rounded-xl bg-amber-50 border border-amber-300 text-amber-950 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <FaWifi className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>
              {t('offline_banner.active_prefix')}
              {queuedCount === 1
                ? ` ${t('offline_banner.drafts_suffix_one')}`
                : queuedCount > 1
                ? ` (${queuedCount} ${t('offline_banner.drafts_suffix_many')})`
                : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="tel:991"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold"
            >
              <FaPhone className="w-3 h-3" />
              <span>{t('offline_banner.call_991')}</span>
            </a>
            <a
              href="tel:7755"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-700 text-white font-bold"
            >
              <FaPhone className="w-3 h-3" />
              <span>{t('offline_banner.helpline_7755')}</span>
            </a>
            <a
              href={buildEmergencySmsUri(
                listTrustedContacts(),
                { lat: 9.03, lng: 38.74 },
                'Offline SOS'
              )}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold"
            >
              {t('offline_banner.send_sms')}
            </a>
            <Link
              href="/resources"
              className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold"
            >
              {t('offline_banner.resources')}
            </Link>
          </div>
        </div>
      )}

      {!isOffline && (syncedCodes.length > 0 || syncedPanicCount > 0) && (
        <div className="max-w-5xl mx-auto rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-semibold">
            <FaCheckCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>
              {t('offline_banner.back_online')}{' '}
              {syncedCodes.length > 0 && (
                <>
                  {t('offline_banner.report_sent')}{' '}
                  <strong className="font-mono">{syncedCodes.join(', ')}</strong>).{' '}
                </>
              )}
              {syncedPanicCount > 0 && <>{t('offline_banner.panic_synced')}</>}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {syncedCodes.length > 0 && (
              <Link
                href="/my-case"
                className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold"
              >
                {t('offline_banner.open_my_case')}
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setSyncedCodes([]);
                setSyncedPanicCount(0);
              }}
              className="text-emerald-800 font-bold hover:underline"
            >
              {t('offline_banner.dismiss')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
