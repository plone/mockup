import { defineConfig } from "@playwright/test";

export default defineConfig({
    testMatch: "stories.spec.mjs",
    use: {
        baseURL: "http://127.0.0.1:6106/mockup/",
        channel: process.env.PLAYWRIGHT_CHANNEL,
    },
    webServer: {
        command:
            "pnpm exec vite preview --base /mockup/ --outDir storybook-static --host 127.0.0.1 --port 6106 --strictPort",
        cwd: process.cwd(),
        url: "http://127.0.0.1:6106/mockup/",
    },
});
