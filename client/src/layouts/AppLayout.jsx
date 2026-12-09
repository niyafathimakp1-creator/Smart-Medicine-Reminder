import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar, MobileSidebar } from '../components/Sidebar';
import { Topbar } from '../components/Topbar';
import { NotificationBanner } from '../components/NotificationBanner';
import { useReminderPolling } from '../hooks/useReminderPolling';

export function AppLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // While the app is open this raises in-app + browser notifications.
  useReminderPolling();

  return (
    <div className="min-h-screen bg-ink-50">
      <Sidebar />
      <MobileSidebar open={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />

      <div className="lg:pl-[264px]">
        <Topbar onMenu={() => setMobileNavOpen(true)} />

        <main className="mx-auto w-full max-w-[1240px] px-4 pt-5 pb-14 sm:px-6 lg:px-8">
          <NotificationBanner />
          <div className="mt-5">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
