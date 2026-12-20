/** @type {import('next').NextConfig} */
const nextConfig = {
  // Muster A (n8n-Webhook) braucht keine Rewrites — das Frontend ruft den Webhook direkt.
  // Für Muster B (FastAPI-Proxy) hier einkommentieren:
  // async rewrites() {
  //   const backend = process.env.BACKEND_URL || "http://127.0.0.1:8080";
  //   return [{ source: "/api/:path*", destination: `${backend}/:path*` }];
  // },

  // Bildoptimierer (/_next/image) standardmäßig aus: Er holt Bilder über den eigenen Server nach, folgt
  // dabei auch Rewrites (Muster B) und war in Next.js schon mehrfach Ort von Sicherheitslücken. Bilder über
  // next/image erscheinen dann unverändert. Einschalten nur bei Bedarf: IMAGE_OPTIMIZER_ENABLED=true beim
  // Bauen UND beim Start setzen (Grund und Risiko im Skill frontend-build).
  images: {
    unoptimized: process.env.IMAGE_OPTIMIZER_ENABLED !== "true",
  },

  // Kein Turbopack-Cache für `next build`: Der Bau-Server behält `.next/cache` von Bau zu Bau. Mit Cache kam
  // ein einmal gecachter Fehler auch nach der Reparatur wieder (03.12.2026), und lokal landen sonst
  // Umgebungswerte im Cache. `next dev` behält seinen Cache.
  experimental: {
    turbopackFileSystemCacheForBuild: false,
  },
};

export default nextConfig;
