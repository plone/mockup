import { generate } from "./stories.mjs";

export default {
    framework: "@storybook/html-vite",
    stories: generate(),
    features: { sidebarOnboardingChecklist: false },
    staticDirs: [
        "./public",
        { from: "../dist", to: "/mockup" },
        { from: "../node_modules/bootstrap/dist/css", to: "/bootstrap" },
    ],
    async viteFinal(config) {
        config.plugins.push({
            name: "mockup-readmes",
            handleHotUpdate({ file }) {
                if (file.endsWith("/README.md")) generate();
            },
        });
        return config;
    },
};
