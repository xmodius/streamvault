'use client';

import { useProfile } from '@/context/ProfileContext';
import styles from './ProfileSelector.module.css';

const AVATAR_COLORS = [
  'linear-gradient(135deg, #e50914, #b20710)',
  'linear-gradient(135deg, #6366f1, #8b5cf6)',
  'linear-gradient(135deg, #f59e0b, #ef4444)',
  'linear-gradient(135deg, #10b981, #059669)',
  'linear-gradient(135deg, #3b82f6, #1d4ed8)',
];

export default function ProfileSelector() {
  const { profiles, activeProfile, setActiveProfile, addProfile } = useProfile();

  // If a profile is selected, we don't render the selector overlay
  if (activeProfile) return null;

  return (
    <div className={styles.overlay}>
      <div className={styles.content}>
        <h1 className={styles.title}>Who&apos;s watching?</h1>
        
        <div className={styles.profileList}>
          {profiles.map((profile, i) => (
            <div 
              key={profile.id} 
              className={styles.profileCard}
              onClick={() => setActiveProfile(profile.id)}
            >
              <div 
                className={styles.avatarWrap}
                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
              >
                <span className={styles.avatarInitial}>
                  {profile.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <span className={styles.name}>{profile.name}</span>
            </div>
          ))}

          {/* Add Profile Button */}
          {profiles.length < 5 && (
            <div 
              className={styles.profileCard}
              onClick={() => {
                const name = prompt('Enter profile name:');
                if (name) addProfile(name);
              }}
            >
              <div className={`${styles.avatarWrap} ${styles.addAvatar}`}>
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
              </div>
              <span className={styles.name}>Add Profile</span>
            </div>
          )}
        </div>

        <button className={styles.manageBtn} onClick={() => alert('Manage profiles coming soon! Use the Profile page for now.')}>
          Manage Profiles
        </button>
      </div>
    </div>
  );
}
