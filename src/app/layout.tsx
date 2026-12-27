// oxlint-disable react/only-export-components -- App Router가 요구하는 metadata/viewport export
import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '오늘 전화할 환자',
  description: '맡은 환자 중 오늘 전화할 사람을 급한 순서로 보여 주고, 통화 결과를 남기는 복약 관리 담당자용 화면',
};

// 기준 뷰포트 390px, 한 손 조작: 확대 없이 읽히는 크기로 그린다.
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="min-h-dvh font-sans antialiased">{children}</body>
    </html>
  );
}
