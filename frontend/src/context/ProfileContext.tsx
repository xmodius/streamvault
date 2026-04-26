'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface Profile {
  id: string;
  name: string;
  avatarUrl: string;
  isKids: boolean;
}

export interface WatchProgress {
  id: string;
  type: 'movie' | 'series';
  progress: number; // 0 to 1
  lastWatched: number; // timestamp
}

interface ProfileContextType {
  profiles: Profile[];
  activeProfile: Profile | null;
  addProfile: (name: string, isKids?: boolean) => void;
  updateProfile: (id: string, name: string, avatarUrl: string) => void;
  deleteProfile: (id: string) => void;
  setActiveProfile: (id: string | null) => void;
  
  // My List
  myList: string[];
  toggleMyList: (contentId: string) => void;
  isInMyList: (contentId: string) => boolean;

  // Watch History
  watchHistory: Record<string, WatchProgress>;
  updateWatchProgress: (contentId: string, type: 'movie' | 'series', progress: number) => void;
  getWatchProgress: (contentId: string) => number;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

const STORAGE_KEY = 'sv_profiles_state';

interface PersistedState {
  profiles: Profile[];
  activeProfileId: string | null;
  // mapped by profileId
  myLists: Record<string, string[]>;
  watchHistories: Record<string, Record<string, WatchProgress>>;
}

const DEFAULT_STATE: PersistedState = {
  profiles: [
    { id: 'default-1', name: 'User 1', avatarUrl: '/avatars/1.png', isKids: false },
    { id: 'default-2', name: 'Kids', avatarUrl: '/avatars/2.png', isKids: true }
  ],
  activeProfileId: null,
  myLists: {},
  watchHistories: {}
};

export function ProfileProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from local storage
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        try {
          setState(JSON.parse(stored));
        } catch {
          setState(DEFAULT_STATE);
        }
      } else {
        setState(DEFAULT_STATE);
      }
      setIsLoaded(true);
    }
  }, []);

  // Save to local storage on change
  useEffect(() => {
    if (isLoaded && typeof window !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }
  }, [state, isLoaded]);

  const activeProfile = state.profiles.find(p => p.id === state.activeProfileId) || null;
  
  // Specific data for active profile
  const myList = state.activeProfileId ? (state.myLists[state.activeProfileId] || []) : [];
  const watchHistory = state.activeProfileId ? (state.watchHistories[state.activeProfileId] || {}) : {};

  const addProfile = (name: string, isKids: boolean = false) => {
    const newProfile: Profile = {
      id: `prof-${Date.now()}`,
      name,
      avatarUrl: `/avatars/${Math.floor(Math.random() * 4) + 1}.png`,
      isKids
    };
    setState(s => ({
      ...s,
      profiles: [...s.profiles, newProfile],
      myLists: { ...s.myLists, [newProfile.id]: [] },
      watchHistories: { ...s.watchHistories, [newProfile.id]: {} }
    }));
  };

  const updateProfile = (id: string, name: string, avatarUrl: string) => {
    setState(s => ({
      ...s,
      profiles: s.profiles.map(p => p.id === id ? { ...p, name, avatarUrl } : p)
    }));
  };

  const deleteProfile = (id: string) => {
    setState(s => {
      const newProfiles = s.profiles.filter(p => p.id !== id);
      const newMyLists = { ...s.myLists };
      delete newMyLists[id];
      const newWatchHistories = { ...s.watchHistories };
      delete newWatchHistories[id];

      return {
        ...s,
        profiles: newProfiles,
        activeProfileId: s.activeProfileId === id ? null : s.activeProfileId,
        myLists: newMyLists,
        watchHistories: newWatchHistories
      };
    });
  };

  const setActiveProfile = (id: string | null) => {
    setState(s => ({ ...s, activeProfileId: id }));
  };

  const toggleMyList = (contentId: string) => {
    if (!state.activeProfileId) return;
    setState(s => {
      const pId = s.activeProfileId!;
      const list = s.myLists[pId] || [];
      const isCurrentlyInList = list.includes(contentId);
      
      const newList = isCurrentlyInList 
        ? list.filter(id => id !== contentId) 
        : [...list, contentId];
        
      return {
        ...s,
        myLists: { ...s.myLists, [pId]: newList }
      };
    });
  };

  const isInMyList = (contentId: string) => {
    return myList.includes(contentId);
  };

  const updateWatchProgress = (contentId: string, type: 'movie' | 'series', progress: number) => {
    if (!state.activeProfileId) return;
    setState(s => {
      const pId = s.activeProfileId!;
      const hist = s.watchHistories[pId] || {};
      
      return {
        ...s,
        watchHistories: {
          ...s.watchHistories,
          [pId]: {
            ...hist,
            [contentId]: {
              id: contentId,
              type,
              progress,
              lastWatched: Date.now()
            }
          }
        }
      };
    });
  };

  const getWatchProgress = (contentId: string) => {
    return watchHistory[contentId]?.progress || 0;
  };

  if (!isLoaded) return null; // Prevent hydration mismatch

  return (
    <ProfileContext.Provider value={{
      profiles: state.profiles,
      activeProfile,
      addProfile,
      updateProfile,
      deleteProfile,
      setActiveProfile,
      myList,
      toggleMyList,
      isInMyList,
      watchHistory,
      updateWatchProgress,
      getWatchProgress
    }}>
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (context === undefined) {
    throw new Error('useProfile must be used within a ProfileProvider');
  }
  return context;
}
