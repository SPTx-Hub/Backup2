// apps/web/next.config.js
/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production';

module.exports = {
  // กันกรณี dev ใช้ eval: เปลี่ยนชนิด source map ไม่ให้ใช้ eval
  webpack(config, { dev }) {
    if (dev) {
      config.devtool = 'cheap-module-source-map'; // หรือ 'source-map'
    }
    return config;
  },

  async headers() {
    if (isDev) {
      // ✅ ปิด CSP ใน dev ชั่วคราว
      return [];
    }
    // ✅ เปิด CSP เฉพาะ production (เข้ม ปลอดภัย)
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; " +
              "script-src 'self'; " +                  // ไม่มี 'unsafe-eval'
              "script-src-elem 'self'; " +             // ให้ตรงกับ script-src
              "style-src 'self' 'unsafe-inline'; " +
              "img-src 'self' blob: data: https:; " +
              "connect-src 'self' https: http:; " +
              "object-src 'none'; base-uri 'self'"
          },
        ],
      },
    ];
  },
};
