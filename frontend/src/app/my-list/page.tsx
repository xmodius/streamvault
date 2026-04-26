'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import ContentCard from '@/components/ContentCard';
import { MOVIES, SERIES_LIST, Movie, Series } from '@/lib/data';
import { type ListType } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/context/ProfileContext';
import styles from './mylist.module.css';

type ListTab = ListType;

// Mock user lists
const MOCK_LISTS: Record<ListTab, (Movie | Series)[]> = {
  watchlist: [MOVIES[0], SERIES_LIST[0], MOVIES[3], SERIES_LIST[2], MOVIES[6]],
  favorites: [MOVIES[1], SERIES_LIST[1], MOVIES[7], SERIES_LIST[4]],
  completed: [MOVIES[2], MOVIES[4], SERIES_LIST[2]],
};

const TAB_ICONS: Record<ListTab, React.JSX.Element> = {
  watchlist: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
    </svg>
  ),
  favorites: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  ),
  completed: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
};

export default function MyListPage() {
  const { user } = useAuth();
  const { myList, activeProfile } = useProfile();
  const [activeTab, setActiveTab] = useState<ListTab>('watchlist');
  const [items, setItems] = useState<(Movie | Series)[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeTab === 'watchlist') {
      const allContent = [...MOVIES, ...SERIES_LIST];
      const savedItems = myList.map(id => allContent.find(c => c.id === id)).filter(Boolean) as (Movie | Series)[];
      setItems(savedItems);
    } else {
      // For Favorites and Completed, fall back to mock lists since the context only tracks watchlist
      setItems(MOCK_LISTS[activeTab]);
    }
  }, [activeTab, myList]);

  if (!user) {
    return <div className={styles.page}><div className="container" style={{ paddingTop: '8rem' }}>Please <Link href="/auth">sign in</Link> to use My List.</div></div>;
  }
  
  if (!activeProfile) {
    return <div className={styles.page}><div className="container" style={{ paddingTop: '8rem' }}>Please select a profile to view your list.</div></div>;
  }

  return (
    <div className={styles.page}>
      <div className={`${styles.header} container`}>
        <h1 className={styles.title}>My List</h1>
        <p className={styles.subtitle}>
          Your personal collection of movies and series
        </p>
      </div>

      {/* List Tabs */}
      <div className={`${styles.tabs} container`}>
        {(Object.keys(MOCK_LISTS) as ListTab[]).map(tab => (
          <button
            key={tab}
            className={`${styles.tab} ${activeTab === tab ? styles.activeTab : ''}`}
            onClick={() => setActiveTab(tab)}
            id={`mylist-tab-${tab}`}
          >
            {TAB_ICONS[tab]}
            <span>{tab.charAt(0).toUpperCase() + tab.slice(1)}</span>
            <span className={styles.tabCount}>{tab === activeTab ? items.length : MOCK_LISTS[tab].length}</span>
          </button>
        ))}
      </div>

      {/* Content Grid */}
      <div className={`${styles.content} container`}>
        {loading ? (
          <div className={styles.empty}><p>Loading your list...</p></div>
        ) : error ? (
          <div className={styles.empty}><p>Unable to load list: {error}</p></div>
        ) : items.length > 0 ? (
          <div className={styles.grid}>
            {items.map(item => (
              <ContentCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" style={{ color: 'var(--clr-text-faint)', marginBottom: '1rem' }}>
              <rect x="2" y="2" width="20" height="20" rx="3" />
              <path d="M12 8v8M8 12h8" />
            </svg>
            <h3>Nothing here yet</h3>
            <p>Start browsing and add titles to your {activeTab}!</p>
            <a href="/browse" className="btn btn-primary" style={{ marginTop: '1rem' }}>
              Browse Content
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
