// oxlint-disable react/only-export-components -- App Router가 요구하는 metadata/viewport export
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '복약 관리 담당자 대시보드',
  description: '맡은 환자의 오늘 복약 상태를 확인하고 바로 처리하는 복약 관리 담당자용 대시보드',
};

// 기준 뷰포트 390px, 한 손 조작: 확대 없이 읽히는 크기로 그린다.
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#f2f4f6' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
