import type { NextConfig } from "next";

interface NormalModuleCreateData {
  request?: string;
  userRequest?: string;
  resource?: string;
}

interface NormalModuleFactory {
  hooks: {
    afterResolve: {
      tap: (name: string, fn: (resolveData: { createData?: NormalModuleCreateData }) => void) => void;
    };
  };
}

interface WebpackCompiler {
  hooks: {
    normalModuleFactory: {
      tap: (name: string, fn: (nmf: NormalModuleFactory) => void) => void;
    };
  };
}

function normalizeDriveLetter(value?: string): string | undefined {
  if (!value) return value;
  return value.replace(/([A-Z]):\\/g, (_, d: string) => `${d.toLowerCase()}:\\`);
}

const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
  webpack: (config) => {
    config.plugins = config.plugins ?? [];
    config.plugins.push({
      apply(compiler: WebpackCompiler) {
        compiler.hooks.normalModuleFactory.tap(
          "NormalizeWindowsDriveCasePlugin",
          (nmf) => {
            nmf.hooks.afterResolve.tap(
              "NormalizeWindowsDriveCasePlugin",
              (resolveData) => {
                if (resolveData?.createData) {
                  resolveData.createData.request = normalizeDriveLetter(
                    resolveData.createData.request,
                  );
                  resolveData.createData.userRequest = normalizeDriveLetter(
                    resolveData.createData.userRequest,
                  );
                  resolveData.createData.resource = normalizeDriveLetter(
                    resolveData.createData.resource,
                  );
                }
              },
            );
          },
        );
      },
    });
    return config;
  },
};

export default nextConfig;










