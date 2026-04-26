'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/context/ProfileContext';
import styles from './profile.module.css';

const TIER_COLORS: Record<string, string> = {
  free: '#6b7280',
  basic: '#3b82f6',
  standard: '#8b5cf6',
  premium: '#f59e0b',
};

const TIER_LABELS: Record<string, string> = {
  free: 'Free',
  basic: 'Basic',
  standard: 'Standard',
  premium: 'Premium',
};

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const { profiles, activeProfile, setActiveProfile, addProfile, updateProfile, deleteProfile } = useProfile();
  
  const [activeTab, setActiveTab] = useState<'overview' | 'profiles' | 'settings'>('overview');
  
  // Profile editing state
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  if (!user) {
    return (
      <div className={styles.page}>
        <div className="container pt-32 text-center">
          <h2>Please sign in to view your profile.</h2>
          <Link href="/auth" className="btn btn-primary mt-4">Sign In</Link>
        </div>
      </div>
    );
  }

  const subscriptionTier = user.subscriptionTier || 'premium';
  const tierProps = { style: { backgroundColor: TIER_COLORS[subscriptionTier] } as React.CSSProperties };

  return (
    <div className={styles.page}>
      {/* Header */}
      <div className={styles.header}>
        <div className={`${styles.headerInner} container`}>
          <div className={styles.userInfo}>
            <div className={styles.avatarLarge}>
              <span>{(activeProfile?.name || user.displayName || user.email || 'A').charAt(0).toUpperCase()}</span>
            </div>
            <div>
              <h1 className={styles.name}>{user.displayName || 'StreamVault Member'}</h1>
              <p className={styles.email}>{user.email}</p>
              <span
                className={styles.tierBadge}
                {...tierProps}
              >
                {TIER_LABELS[subscriptionTier]}
              </span>
            </div>
          </div>
          <button className="btn btn-ghost" onClick={logout}>Sign Out</button>
        </div>
      </div>

      {/* Tabs */}
      <div className={`${styles.tabs} container`}>
        <button className={`${styles.tab} ${activeTab === 'overview' ? styles.activeTab : ''}`} onClick={() => setActiveTab('overview')}>
          Overview
        </button>
        <button className={`${styles.tab} ${activeTab === 'profiles' ? styles.activeTab : ''}`} onClick={() => setActiveTab('profiles')}>
          Manage Profiles
        </button>
        <button className={`${styles.tab} ${activeTab === 'settings' ? styles.activeTab : ''}`} onClick={() => setActiveTab('settings')}>
          Account Settings
        </button>
      </div>

      <div className={`${styles.content} container`}>
        {/* ─── Overview Tab ─── */}
        {activeTab === 'overview' && (
          <div className={styles.section}>
            <h2>Account Overview</h2>
            <div className={styles.infoCard}>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Member Since</span>
                <span className={styles.infoValue}>
                  {user.createdAt ? new Date(user.createdAt).getFullYear() : '—'}
                </span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Current Plan</span>
                <span className={styles.infoValue}>{TIER_LABELS[subscriptionTier]}</span>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Active Profile</span>
                <span className={styles.infoValue}>{activeProfile?.name || 'None selected'}</span>
              </div>
            </div>
          </div>
        )}

        {/* ─── Manage Profiles Tab ─── */}
        {activeTab === 'profiles' && (
          <div className={styles.section}>
            <h2>Manage Profiles</h2>
            <p className="text-gray-400 mb-8">
              Add, edit, or remove profiles for people sharing this account.
            </p>

            <div className={styles.profileGrid}>
              {profiles.map(profile => (
                <div key={profile.id} className={`${styles.profileCard} ${activeProfile?.id === profile.id ? styles.profileActive : ''}`}>
                  {editingProfileId === profile.id ? (
                    <div className={styles.editProfileForm}>
                      <input 
                        type="text" 
                        value={editName} 
                        onChange={e => setEditName(e.target.value)}
                        className={styles.input}
                        autoFocus
                        title="Profile Name"
                        placeholder="Enter profile name"
                        aria-label="Profile Name"
                      />
                      <div className={styles.editActions}>
                        <button 
                          className="btn btn-primary" 
                          onClick={() => {
                            if (editName.trim()) updateProfile(profile.id, editName, profile.avatarUrl);
                            setEditingProfileId(null);
                          }}
                        >
                          Save
                        </button>
                        <button className="btn btn-ghost" onClick={() => setEditingProfileId(null)}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className={styles.avatarWrap} onClick={() => setActiveProfile(profile.id)}>
                        <span className="text-3xl font-bold text-white">{profile.name.charAt(0).toUpperCase()}</span>
                      </div>
                      <h3 className={styles.profileName}>{profile.name}</h3>
                      <div className={styles.profileActions}>
                        <button 
                          className="btn btn-ghost" 
                          onClick={() => { setEditingProfileId(profile.id); setEditName(profile.name); }}
                        >
                          Edit
                        </button>
                        {profiles.length > 1 && (
                          <button 
                            className="btn btn-ghost text-red-400 hover:text-red-300 border-red-400/30" 
                            onClick={() => deleteProfile(profile.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}

              {profiles.length < 5 && !editingProfileId && (
                <div 
                  className={`${styles.profileCard} ${styles.addProfileCard}`}
                  onClick={() => {
                    const name = prompt('Enter new profile name:');
                    if (name) addProfile(name);
                  }}
                >
                  <div className={styles.addIcon}>+</div>
                  <h3 className={styles.profileName}>Add Profile</h3>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── Settings Tab ─── */}
        {activeTab === 'settings' && (
          <div className={styles.section}>
            <h2>Account Settings</h2>
            <div className={styles.infoCard}>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Email</span>
                <span className={styles.infoValue}>{user.email}</span>
                <button className="btn btn-ghost">Change</button>
              </div>
              <div className={styles.infoRow}>
                <span className={styles.infoLabel}>Password</span>
                <span className={styles.infoValue}>********</span>
                <button className="btn btn-ghost">Update</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
