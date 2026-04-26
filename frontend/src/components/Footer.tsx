import Link from 'next/link';
import styles from './Footer.module.css';

const LINKS = {
  Company:  ['About Us', 'Careers', 'Press', 'Blog'],
  Support:  ['Help Center', 'Contact Us', 'Status', 'Accessibility'],
  Legal:    ['Privacy Policy', 'Terms of Use', 'Cookie Preferences', 'Legal Notices'],
  Content:  ['Movies', 'Series', 'Originals', 'New & Popular'],
};

export default function Footer() {
  return (
    <footer className={styles.footer} id="site-footer">
      <div className={`${styles.inner} container`}>
        {/* Top */}
        <div className={styles.top}>
          <div className={styles.brand}>
            <Link href="/" className={styles.logo}>
              <svg width="24" height="24" viewBox="0 0 28 28" fill="none" aria-hidden="true">
                <path d="M4 4h8l6 10-6 10H4l6-10L4 4z" fill="url(#flg1)" />
                <path d="M16 4h8l-6 10 6 10h-8l-6-10 6-10z" fill="url(#flg2)" opacity=".75" />
                <defs>
                  <linearGradient id="flg1" x1="4" y1="4" x2="14" y2="24" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#6c63ff" /><stop offset="1" stopColor="#38bdf8" />
                  </linearGradient>
                  <linearGradient id="flg2" x1="16" y1="4" x2="24" y2="24" gradientUnits="userSpaceOnUse">
                    <stop stopColor="#ff6584" /><stop offset="1" stopColor="#a78bfa" />
                  </linearGradient>
                </defs>
              </svg>
              Stream<strong>Vault</strong>
            </Link>
            <p className={styles.tagline}>Your premium streaming destination. Watch, discover, and binge in stunning 4K quality.</p>
            <div className={styles.socials}>
              <a href="#" aria-label="Twitter" className={styles.social}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#" aria-label="Instagram" className={styles.social}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/></svg>
              </a>
              <a href="#" aria-label="YouTube" className={styles.social}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
              </a>
              <a href="#" aria-label="Discord" className={styles.social}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189z"/></svg>
              </a>
            </div>
          </div>

          <div className={styles.linkGroups}>
            {Object.entries(LINKS).map(([group, links]) => (
              <div key={group} className={styles.group}>
                <h3 className={styles.groupTitle}>{group}</h3>
                <ul className={styles.groupLinks}>
                  {links.map((l) => (
                    <li key={l}><a href="#" className={styles.footerLink}>{l}</a></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom */}
        <div className={styles.bottom}>
          <p className={styles.copy}>© {new Date().getFullYear()} StreamVault, Inc. All rights reserved.</p>
          <p className={styles.language}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            English
          </p>
        </div>
      </div>
    </footer>
  );
}
