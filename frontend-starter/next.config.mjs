/** @type {import('next').NextConfig} */
const nextConfig = {
  // Muster A (n8n-Webhook) braucht keine Rewrites — das Frontend ruft den Webhook direkt.
  // Für Muster B (FastAPI-Proxy) hier einkommentieren:
  // async rewrites() {
  //   const backend = process.env.BACKEND_URL || "http://127.0.0.1:8080";
  //   return [{ source: "/api/:path*", destination: `${backend}/:path*` }];
  // },

  // Kein Turbopack-Cache für `next build`: Der Bau-Server behält `.next/cache` von Bau zu Bau. Mit Cache kam
  // ein einmal gecachter Fehler auch nach der Reparatur wieder (03.12.2026), und lokal landen sonst
  // Umgebungswerte im Cache. `next dev` behält seinen Cache.
  experimental: {
    turbopackFileSystemCacheForBuild: false,
  },
};

export default nextConfig;
