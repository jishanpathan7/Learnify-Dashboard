import { createRouteHandler } from "uploadthing/next";

import { ourFileRouter } from "./core";

// Export routes for Next App Router
export const { GET, POST } = createRouteHandler({
  router: ourFileRouter,
  config: {
    // Set callback URL - will be auto-detected if not provided
    // For local dev, ensure UPLOADTHING_URL is set in .env
    ...(process.env.UPLOADTHING_URL && { callbackUrl: process.env.UPLOADTHING_URL }),
  },
});
