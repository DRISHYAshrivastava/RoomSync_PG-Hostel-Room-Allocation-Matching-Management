import type { Metadata } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import ToastContainer from '@/components/common/ToastContainer';

// Fonts ship inside the app (the geist package), so nothing is downloaded and it works offline.

export const metadata: Metadata = {
  title: 'RoomSync — Smart PG & Hostel Room Allocation and Roommate Matching',
  description:
    'Smart accommodation discovery, explainable roommate compatibility matching, and PG management.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col text-slate-900 font-sans">
        <AppProvider>
          <div className="flex-1 flex flex-col">{children}</div>
          <ToastContainer />
        </AppProvider>
      </body>
    </html>
  );
}
