import type { NextConfig } from 'next';

// 정적 SPA로 내보낸다 — 외부 API·DB 없이 도는 구성이라 서버 로직이 필요 없고,
// 어디에 올리든 같은 결과가 나온다.
// agentRules: Next가 자동 생성하는 AGENTS.md/CLAUDE.md는 이 저장소에 불필요하다.
// reactCompiler: 리렌더 최적화를 손으로 memo/useMemo를 흩뿌리는 대신 컴파일러에 맡긴다.
const nextConfig: NextConfig = { output: 'export', agentRules: false, reactCompiler: true };

export default nextConfig;
