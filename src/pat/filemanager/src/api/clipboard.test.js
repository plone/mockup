import { shareClipboard } from "./clipboard.js";

const contents = {
    contextUrl: "http://nohost/plone/en/a%20folder",
    config: { portalUrl: "http://nohost/plone" },
    refreshToolbar: jest.fn(),
};

afterEach(() => {
    delete global.fetch;
    document.body.innerHTML = "";
    jest.clearAllMocks();
});

it.each(["copy", "cut"])("shares a %s in selection order", async (op) => {
    document.body.innerHTML = '<input name="_authenticator" value="test-token">';
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ status: "success" }) });
    await shareClipboard(contents)(op, [{ uid: "b" }, { uid: "a" }]);
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe(`${contents.contextUrl}/@@fc-${op}`);
    expect(options.body.get("selection")).toBe('["b","a"]');
    expect(options.body.get("folder")).toBe("/en/a folder");
    expect(options.body.get("_authenticator")).toBe("test-token");
    expect(contents.refreshToolbar).toHaveBeenCalled();
});

it("surfaces server errors instead of marking a partial selection", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({ status: "warning", msg: "Locked" }) });
    await expect(shareClipboard(contents)("cut", [{ uid: "a" }])).rejects.toThrow("Locked");
});

it("clears the Classic UI cookie after a successful move", async () => {
    document.cookie = "__cp=test; path=/";
    await shareClipboard(contents)(null, []);
    expect(document.cookie).not.toContain("__cp=");
    expect(contents.refreshToolbar).toHaveBeenCalled();
});
