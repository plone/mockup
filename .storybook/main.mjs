import { generate } from "./stories.mjs";

generate();

export default {
    framework: "@storybook/html-vite",
    stories: ["./generated/*.stories.js"],
    features: { sidebarOnboardingChecklist: false },
    storySorts: [
        {
            order: [
                "Mockup",
                ["pat-filemanager", "pat-contentbrowser"],
                "Control panels",
                "PatternsLib",
                "Reference",
            ],
        },
    ],
    staticDirs: [
        "./public",
        "./generated/assets",
        { from: "../dist", to: "/mockup" },
        { from: "../node_modules/bootstrap-icons/icons", to: "/icons" },
        { from: "../node_modules/tinymce/skins", to: "/mockup/chunks/skins" },
    ],
    async viteFinal(config) {
        config.plugins.push({
            name: "mockup-readmes",
            handleHotUpdate({ file }) {
                if (
                    file.endsWith(".md") ||
                    file.endsWith("/src/patterns.js") ||
                    file.includes("/.storybook/patternslib/")
                ) {
                    generate();
                }
            },
        });
        return config;
    },
};
