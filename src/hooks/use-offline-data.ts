"use client";

import { useState, useEffect, useCallback } from "react";
import { getCachedShifts, saveShiftsToCache, CachedShift } from "@/lib/storage/shift-cache";
import { getCachedProfile, saveProfileToCache, CachedProfile } from "@/lib/storage/profile-cache";
import { getCachedLeaveRequests, saveLeaveRequestsToCache, CachedLeaveRequest } from "@/lib/storage/leave-cache";
import { getCachedActivity, saveActivityToCache, CachedActivity } from "@/lib/storage/activity-cache";

export function useOfflineShifts(initialShifts: CachedShift[] = []) {
  const [shifts, setShifts] = useState<CachedShift[]>(initialShifts);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);

  const syncShifts = useCallback(async (newShifts: CachedShift[]) => {
    setShifts(newShifts);
    await saveShiftsToCache(newShifts);
  }, []);

  useEffect(() => {
    if (initialShifts.length > 0) {
      saveShiftsToCache(initialShifts);
    } else {
      getCachedShifts().then((cached) => {
        if (cached && cached.length > 0) {
          setShifts(cached);
          setIsFromCache(true);
        }
      });
    }
  }, [initialShifts]);

  return { shifts, syncShifts, isFromCache };
}

export function useOfflineProfile(initialProfile: CachedProfile | null = null) {
  const [profile, setProfile] = useState<CachedProfile | null>(initialProfile);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);

  const syncProfile = useCallback(async (newProfile: CachedProfile) => {
    setProfile(newProfile);
    await saveProfileToCache(newProfile);
  }, []);

  useEffect(() => {
    if (initialProfile) {
      saveProfileToCache(initialProfile);
    } else {
      getCachedProfile().then((cached) => {
        if (cached) {
          setProfile(cached);
          setIsFromCache(true);
        }
      });
    }
  }, [initialProfile]);

  return { profile, syncProfile, isFromCache };
}

export function useOfflineLeave(initialLeave: CachedLeaveRequest[] = []) {
  const [leaveRequests, setLeaveRequests] = useState<CachedLeaveRequest[]>(initialLeave);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);

  const syncLeave = useCallback(async (newLeave: CachedLeaveRequest[]) => {
    setLeaveRequests(newLeave);
    await saveLeaveRequestsToCache(newLeave);
  }, []);

  useEffect(() => {
    if (initialLeave.length > 0) {
      saveLeaveRequestsToCache(initialLeave);
    } else {
      getCachedLeaveRequests().then((cached) => {
        if (cached && cached.length > 0) {
          setLeaveRequests(cached);
          setIsFromCache(true);
        }
      });
    }
  }, [initialLeave]);

  return { leaveRequests, syncLeave, isFromCache };
}

export function useOfflineActivity(initialActivity: CachedActivity[] = []) {
  const [activity, setActivity] = useState<CachedActivity[]>(initialActivity);
  const [isFromCache, setIsFromCache] = useState<boolean>(false);

  const syncActivity = useCallback(async (newActivity: CachedActivity[]) => {
    setActivity(newActivity);
    await saveActivityToCache(newActivity);
  }, []);

  useEffect(() => {
    if (initialActivity.length > 0) {
      saveActivityToCache(initialActivity);
    } else {
      getCachedActivity().then((cached) => {
        if (cached && cached.length > 0) {
          setActivity(cached);
          setIsFromCache(true);
        }
      });
    }
  }, [initialActivity]);

  return { activity, syncActivity, isFromCache };
}
