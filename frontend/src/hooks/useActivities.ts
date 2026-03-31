import { useState, useEffect, useRef, useCallback } from 'react';
import { activityService, type CreateActivityRequest } from '../services/activityService';
import type { Activity } from '../types/types';

const activityCache = new Map<string, Activity[]>();

export const useActivities = (missionId?: string, date?: string) => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTimeout = useRef<NodeJS.Timeout | null>(null);

  const cacheKey = missionId && date ? `${missionId}|${date}` : null;

  const fetchActivities = useCallback(
    async (force = false) => {
      if (!missionId || !date) return;

      if (!force && activityCache.has(cacheKey!)) {
        setActivities(activityCache.get(cacheKey!)!);
        return;
      }

      try {
        setLoading(true);
        setError(null);

        const data = await activityService.getActivitiesForMission(missionId, date);

        activityCache.set(cacheKey!, data);
        setActivities(data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Failed to fetch activities';
        console.error('Error fetching activities:', err);
        setError(errorMessage);
      } finally {
        setLoading(false);
      }
    },
    [missionId, date, cacheKey]
  );

  useEffect(() => {
    if (!cacheKey) return;

    if (fetchTimeout.current) clearTimeout(fetchTimeout.current);

    fetchTimeout.current = setTimeout(() => {
      fetchActivities();
    }, 120);

    return () => {
      if (fetchTimeout.current) clearTimeout(fetchTimeout.current);
    };
  }, [cacheKey, fetchActivities]);

  const createActivity = async (data: CreateActivityRequest) => {
    const newActivity = await activityService.createActivity(data);

    setActivities((prev) => {
      const updated = [...prev, newActivity];
      if (cacheKey) activityCache.set(cacheKey, updated);
      return updated;
    });

    return newActivity;
  };

  const updateActivity = async (id: string, updates: Partial<CreateActivityRequest>) => {
    const updated = await activityService.updateActivity(id, updates);

    setActivities((prev) => {
      const next = prev.map((a) => (a.id === id ? updated : a));
      if (cacheKey) activityCache.set(cacheKey, next);
      return next;
    });

    return updated;
  };

  const deleteActivity = async (id: string) => {
    await activityService.deleteActivity(id);

    setActivities((prev) => {
      const next = prev.filter((a) => a.id !== id);
      if (cacheKey) activityCache.set(cacheKey, next);
      return next;
    });
  };

  return {
    activities,
    setActivities,
    loading,
    error,
    refetch: () => fetchActivities(true),
    createActivity,
    updateActivity,
    deleteActivity,
  };
};
