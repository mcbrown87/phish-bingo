'use client';

import { CircleUser, ClipboardPlus, Trophy, X } from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { SignOutButton } from './sign-out-button';
import styles from './app-header.module.css';

const views = [
  { id: 'create', label: 'Create Cards', Icon: ClipboardPlus },
  { id: 'results', label: 'Results', Icon: Trophy },
] as const;

export function AppHeader({ view, userLabel, createShow }: {
  view: 'create' | 'results';
  userLabel?: string | null;
  createShow?: string;
}) {
  const drawer = useRef<HTMLDialogElement>(null);
  const [accountOpen, setAccountOpen] = useState(false);

  function openAccount() {
    drawer.current?.showModal();
    setAccountOpen(true);
  }

  return (
    <header className={styles.header}>
      <div className={styles.topRow}>
        <h1>Phish Bingo</h1>
        {userLabel ? (
          <div className={styles.desktopAccount}>
            <span>{userLabel}</span>
            <SignOutButton />
          </div>
        ) : <Link href="/login">Sign in</Link>}
      </div>
      {userLabel && (
        <>
          <nav className={styles.nav} aria-label="Primary navigation">
            <div className={styles.navItems}>
              {views.map(({ id, label, Icon }) => (
                <Link key={id} href={{
                  pathname: '/',
                  query: id === 'create' ? { show: createShow } : { view: 'results', createShow },
                }} className={styles.navItem} aria-current={view === id ? 'page' : undefined}>
                  <Icon size={20} aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
              <button type="button" className={`${styles.navItem} ${styles.mobileAccount}`}
                aria-label="Open account menu" aria-haspopup="dialog" aria-expanded={accountOpen}
                onClick={openAccount}>
                <CircleUser size={20} aria-hidden="true" />
                <span>Account</span>
              </button>
            </div>
          </nav>
          <dialog ref={drawer} className={styles.drawer} aria-labelledby="account-menu-title"
            onClose={() => setAccountOpen(false)}
            onClick={(event) => {
              if (event.target === event.currentTarget) event.currentTarget.close();
            }}>
            <div className={styles.drawerPanel}>
              <div className={styles.drawerHandle} aria-hidden="true" />
              <div className={styles.topRow}>
                <div>
                  <h2 id="account-menu-title">Account</h2>
                  <p>{userLabel}</p>
                </div>
                <button type="button" className={styles.closeButton} aria-label="Close account menu"
                  onClick={() => drawer.current?.close()}>
                  <X size={20} aria-hidden="true" />
                </button>
              </div>
              <div className={styles.drawerActions}><SignOutButton /></div>
            </div>
          </dialog>
        </>
      )}
    </header>
  );
}
