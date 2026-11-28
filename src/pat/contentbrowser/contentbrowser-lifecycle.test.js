import Pattern from "./contentbrowser";
import { mount, unmount } from "svelte";
import events from "@patternslib/patternslib/src/core/events";
import utils from "@patternslib/patternslib/src/core/utils";

// init() imports the svelte runtime and the components lazily; it stays
// pending until those imports resolve. Stand in for all of them.
jest.mock("svelte", () => ({ mount: jest.fn(() => ({})), unmount: jest.fn() }));
jest.mock("./src/App.svelte", () => ({ __esModule: true, default: () => {} }));
jest.mock("./src/SelectedItem.svelte", () => ({ __esModule: true, default: () => {} }));

describe("Content Browser lifecycle", () => {
    const options = { vocabularyUrl: "/contentbrowser-test.json" };
    let input;

    function during_init(action) {
        // Run the action after BasePattern registers the instance, while
        // Content Browser is still waiting for its dependencies.
        jest.spyOn(Pattern, "register_default_components").mockImplementationOnce(async () => {
            action();
        });
    }

    beforeEach(() => {
        document.body.innerHTML = '<div><input id="reference" style="display: inline"></div>';
        input = document.getElementById("reference");
        mount.mockClear();
        unmount.mockClear();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        document.body.innerHTML = "";
    });

    it("does not mount a widget destroyed while it loads", async () => {
        during_init(() => pattern.destroy());
        const pattern = new Pattern(input, options);
        await events.await_pattern_init(pattern);
        expect(mount).not.toHaveBeenCalled();
        expect(document.querySelector(".content-browser-wrapper")).toBeNull();
        expect(input["pattern-contentbrowser"]).toBeUndefined();
    });

    it("mounts a widget inserted while it loads", async () => {
        const parent = input.parentNode;
        input.remove();
        during_init(() => parent.appendChild(input));
        await events.await_pattern_init(new Pattern(input, options));
        expect(mount).toHaveBeenCalledTimes(1);
    });

    it("unmounts once, removes its wrapper and shows the input again", async () => {
        const pattern = new Pattern(input, options);
        await events.await_pattern_init(pattern);
        const component = mount.mock.results[0].value;
        pattern.destroy();
        pattern.destroy();
        expect(unmount).toHaveBeenCalledTimes(1);
        expect(unmount).toHaveBeenCalledWith(component);
        expect(document.querySelector(".content-browser-wrapper")).toBeNull();
        expect(input.style.display).toBe("inline");
    });

    it("is destroyed when its input is removed from the document", async () => {
        const pattern = new Pattern(input, options);
        await events.await_pattern_init(pattern);
        const component = mount.mock.results[0].value;
        input.remove();
        // The lifecycle MutationObserver destroys the pattern asynchronously.
        await utils.timeout(1);
        expect(pattern.destroyed).toBe(true);
        expect(unmount).toHaveBeenCalledTimes(1);
        expect(unmount).toHaveBeenCalledWith(component);
        expect(document.querySelector(".content-browser-wrapper")).toBeNull();
        expect(input["pattern-contentbrowser"]).toBeUndefined();
    });

    describe("instantiated again on the same input", () => {
        it("releases an input destroyed before init() ran", async () => {
            const pattern = new Pattern(input, options);
            pattern.destroy();
            await expect(events.await_pattern_init(pattern)).rejects.toThrow();
            expect(input.style.display).toBe("inline");
            expect(input["pattern-contentbrowser"]).toBeUndefined();

            await events.await_pattern_init(new Pattern(input, options));
            expect(mount).toHaveBeenCalledTimes(1);
        });

        it("mounts when its destroyed predecessor has not run init() yet", async () => {
            new Pattern(input, options).destroy();
            const successor = new Pattern(input, options);
            // Not events.await_pattern_init: the predecessor's not-init event
            // on the same element would reject it.
            // See: https://github.com/Patternslib/Patterns/issues/1311
            await new Promise((resolve) => successor.one("init", resolve));
            expect(mount).toHaveBeenCalledTimes(1);
            expect(input["pattern-contentbrowser"]).toBe(successor);
        });

        it("releases an input removed while it loads", async () => {
            const parent = input.parentNode;
            during_init(() => input.remove());
            await events.await_pattern_init(new Pattern(input, options));
            expect(mount).not.toHaveBeenCalled();
            expect(input.style.display).toBe("inline");
            expect(input["pattern-contentbrowser"]).toBeUndefined();

            parent.appendChild(input);
            await events.await_pattern_init(new Pattern(input, options));
            expect(mount).toHaveBeenCalledTimes(1);
        });
    });
});
