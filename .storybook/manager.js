import { addons } from "storybook/manager-api";

addons.setConfig({
    layoutCustomisations: {
        showPanel: ({ storyId }, visible) =>
            storyId?.endsWith("--documentation") ? false : visible,
    },
});
