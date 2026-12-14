import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // API는 항상 상대경로(/api/...)로 호출한다.
    // 운영: CloudFront가 /api/*를 백엔드로 전달 / 로컬: 이 프록시가 Spring(8080)으로 전달
    // 경로를 자르지 않는다(rewrite 금지). 백엔드 컨트롤러가 /api prefix를 가지고 있다.
    proxy: {
      '/api': { target: 'http://localhost:8080' },
    },
  },
})
