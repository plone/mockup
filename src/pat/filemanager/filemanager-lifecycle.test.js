import Pattern from "./filemanager";
import mockup_utils from "../../core/utils";
import { mount, unmount } from "svelte";
import events from "@patternslib/patternslib/src/core/events";
import utils from "@patternslib/patternslib/src/core/utils";

// init() imports the svelte runtime and the app lazily. Stand in for them.
jest.mock("svelte", () => ({ mount: jest.fn(() => ({})), unmount: jest.fn() }));
jest.mock("./src/App.svelte", () => ({ __esModule: true, default: () => {} }));

describe("pat-filemanager lifecycle", () => {
    let el;

    function during_init(action) {
        // Run the action within init(), before the lazy imports. init() calls
        // generateId, because the element has no id.
        const generate_id = mockup_utils.generateId.bind(mockup_utils);
        jest.spyOn(mockup_utils, "generateId").mockImplementationOnce((...args) => {
            action();
            return generate_id(...args);
        });
    }

    beforeEach(() => {
        document.body.innerHTML = `<div class="pat-filemanager"></div>`;
        el = document.querySelector(".pat-filemanager");
        mount.mockClear();
        unmount.mockClear();
    });

    afterEach(() => {
        jest.restoreAllMocks();
        document.body.innerHTML = "";
        document.getElementById("pat-filemanager-critical-css")?.remove();
    });

    it("mounts the app into its element", async () => {
        const pattern = new Pattern(el);
        await events.await_pattern_init(pattern);
        expect(mount).toHaveBeenCalledTimes(1);
        expect(mount.mock.calls[0][1].target).toBe(el);
    });

    it("unmounts the app once on destroy", async () => {
        const pattern = new Pattern(el);
        await events.await_pattern_init(pattern);
        const component = mount.mock.results[0].value;
        pattern.destroy();
        pattern.destroy();
        expect(unmount).toHaveBeenCalledTimes(1);
        expect(unmount).toHaveBeenCalledWith(component);
        expect(el["pattern-filemanager"]).toBeUndefined();
    });

    it("unmounts the app when its element is removed from the document", async () => {
        const pattern = new Pattern(el);
        await events.await_pattern_init(pattern);
        const component = mount.mock.results[0].value;
        el.remove();
        // The lifecycle MutationObserver destroys the pattern asynchronously.
        await utils.timeout(1);
        expect(pattern.destroyed).toBe(true);
        expect(unmount).toHaveBeenCalledWith(component);
    });

    it("does not mount an app destroyed while it loads", async () => {
        let pattern;
        during_init(() => pattern.destroy());
        pattern = new Pattern(el);
        await events.await_pattern_init(pattern);
        expect(mount).not.toHaveBeenCalled();
        expect(el["pattern-filemanager"]).toBeUndefined();
    });
});
