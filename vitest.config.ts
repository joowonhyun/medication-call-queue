import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // globals: @testing-library/react의 자동 cleanup은 전역 afterEach가 있을 때만 등록된다.
  // 없으면 컴포넌트 테스트 간 DOM이 누적돼 getByText가 "multiple elements"로 깨진다.
  test: { environment: 'jsdom', globals: true },
});
