describe("webpack.config.js dev server overlay", () => {
    let original_node_env;

    beforeEach(() => {
        original_node_env = process.env.NODE_ENV;
        process.env.NODE_ENV = "development";
        jest.resetModules();
    });

    afterEach(() => {
        process.env.NODE_ENV = original_node_env;
    });

    // The dev server sends the filter to the browser as source text, which
    // the client turns back into a function. Do the same here, so a filter
    // that uses outer variables fails like it would in the browser.
    function browser_filter() {
        const config = require("../webpack.config.js")();
        const source = config.devServer.client.overlay.runtimeErrors.toString();
        return new Function(
            "message",
            `var callback = ${source}\nreturn callback(message)`,
        );
    }

    it("moves the ResizeObserver loop notifications to the console", () => {
        const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
        const filter = browser_filter();
        expect(
            filter(
                new Error(
                    "ResizeObserver loop completed with undelivered notifications.",
                ),
            ),
        ).toBe(false);
        expect(filter(new Error("ResizeObserver loop limit exceeded"))).toBe(false);
        expect(warn.mock.calls).toEqual([
            ["ResizeObserver loop completed with undelivered notifications."],
            ["ResizeObserver loop limit exceeded"],
        ]);
        warn.mockRestore();
    });

    it("keeps the other dev server client settings", () => {
        jest.doMock("@patternslib/dev/webpack/webpack.config", () => {
            const actual = jest.requireActual("@patternslib/dev/webpack/webpack.config");
            return {
                ...actual,
                config: (...args) => {
                    const config = actual.config(...args);
                    config.devServer.client = { logging: "warn" };
                    return config;
                },
            };
        });
        const config = require("../webpack.config.js")();
        expect(config.devServer.client.logging).toBe("warn");
    });

    it("shows any other runtime error", () => {
        const filter = browser_filter();
        expect(filter(new Error("Cannot read properties of undefined"))).toBe(true);
        expect(filter(undefined)).toBe(true);
    });
});
