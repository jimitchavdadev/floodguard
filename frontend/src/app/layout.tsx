import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FloodGuard — Urban Flood Early Warning',
  description: 'Rainfall ingestion, drainage telemetry, XGBoost flood risk forecasting, and crew dispatch.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
