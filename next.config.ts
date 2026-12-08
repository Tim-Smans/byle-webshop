import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The invoice PDF reads its logo from disk; invoices are rendered from
  // several routes and server actions, so include it everywhere
  outputFileTracingIncludes: {
    "/*": ["./lib/invoicing/assets/**/*"],
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com"
      },
      {
        protocol: "https",
        hostname: "pxnluogtowkuizaejxsj.supabase.co"
      },
      {
        protocol: "https",
        hostname: "xvdgiwhezfvzwmhqitaz.supabase.co"
      },
      {
        protocol: "https",
        hostname: "i.imgur.com",
      },
    ]
  }
};

export default nextConfig;
