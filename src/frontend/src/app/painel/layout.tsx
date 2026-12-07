'use client';

import React from 'react';
import { OrganizerSidebar } from '@/components/OrganizerSidebar';
import styles from './OrganizerLayout.module.css';

export default function OrganizerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={styles.shell}>
      <OrganizerSidebar />
      <main className={styles.main}>{children}</main>
    </div>
  );
}
