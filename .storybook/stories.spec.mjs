import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const { entries } = JSON.parse(readFileSync("_site/index.json", "utf8"));
const file = {
    name: "minutes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Minutes"),
};

async function expectPattern(element, name) {
    await expect
        .poll(() => element.evaluate((el, key) => Boolean(el[key]), `pattern-${name}`))
        .toBe(true);
}

async function open(page, id) {
    await page.goto(`iframe.html?viewMode=story&id=${id}`);
    const example = page.frameLocator(".example iframe");
    await expect
        .poll(() =>
            example
                .locator("body")
                .evaluate(() => window.__patternslib_registry_initialized),
        )
        .toBe(true);
    return example;
}

test("every demo loads the real bundle under the Pages prefix", async ({ page }) => {
    test.setTimeout(180000);
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("response", (response) => {
        if (response.status() >= 400) failures.push(response.url());
    });
    const registered = new Set();
    const documented = new Set();
    for (const { id, title } of Object.values(entries)) {
        if (id.endsWith("--documentation")) {
            expect(entries[id.replace(/--documentation$/, "--default")]).toBeDefined();
            continue;
        }
        await test.step(id, async () => {
            const demo = await open(page, id);
            const names = await demo.locator("body").evaluate(() =>
                Object.entries(window.__patternslib_registry)
                    .filter(([, pattern]) => !pattern.trigger?.endsWith("-dummy"))
                    .map(([name]) => name),
            );
            names.forEach((name) => registered.add(name));
            documented.add(title.split("/pat-")[1]);
            expect(failures).toEqual([]);
        });
    }
    expect(registered.size).toBeGreaterThan(0);
    // TinyMCE creates this dialog with its editor instance, not via a standalone HTML trigger.
    registered.delete("linkmodal");
    expect(documented).toEqual(registered);
});

test("PatternsLib controls cover every registered parser argument", async ({ page }) => {
    test.setTimeout(90000);
    const stories = Object.values(entries).filter(({ title }) =>
        title.startsWith("PatternsLib/"),
    );
    for (const { id, title } of stories.filter(({ id }) => id.endsWith("--default"))) {
        expect(
            stories.some(
                (story) => story.title === title && story.id.endsWith("--example-2"),
            ),
        ).toBe(true);
        await page.goto(`?path=/story/${id}`);
        const demo = page
            .frameLocator("#storybook-preview-iframe")
            .frameLocator(".example iframe");
        const body = demo.locator("body");
        await expect
            .poll(() => body.evaluate(() => window.__patternslib_registry_initialized))
            .toBe(true);
        const names = await body.evaluate(async (_, name) => {
            const pattern = window.__patternslib_registry[name];
            const implementation = pattern.lazy ? await pattern.load() : pattern;
            return Object.keys(implementation.parser?.parameters ?? {});
        }, title.split("/pat-")[1]);
        if (!names.length) continue;
        await page.getByRole("tab", { name: /Controls/ }).click();
        const rows = page.locator("tbody tr td:first-child");
        await expect
            .poll(() => rows.allTextContents(), { message: title })
            .toEqual(expect.arrayContaining(names));
    }
});

test("inject controls change the live trigger and HTML", async ({ page }) => {
    await page.goto("?path=/story/patternslib-pat-inject--default");
    const canvas = page.frameLocator("#storybook-preview-iframe");
    const result = canvas.frameLocator(".example iframe").locator("#result");
    await expect(result).toHaveText("Original text");
    await expect(page.locator("#control-trigger option:enabled")).toHaveText([
        "default",
        "autoload",
        "autoload-visible",
        "idle",
    ]);
    await page.locator("#control-trigger").selectOption("autoload");
    await expect(result).toHaveText("Content loaded from fragment.html.");
    await canvas.locator(".example summary").click();
    await expect(canvas.locator(".example code")).toContainText('"trigger":"autoload"');
});

test("inject diagrams load under the Pages prefix on narrow screens", async ({
    page,
}) => {
    await page.setViewportSize({ width: 393, height: 800 });
    await page.goto(
        "iframe.html?viewMode=story&id=patternslib-pat-inject--documentation",
    );
    const diagrams = page.locator("article img");
    await expect(diagrams).toHaveCount(3);
    for (const diagram of await diagrams.all()) {
        await expect
            .poll(() => diagram.evaluate((image) => image.naturalWidth))
            .toBeGreaterThan(0);
        await expect(diagram).toBeVisible();
    }
    expect(
        await page
            .locator("article")
            .evaluate((article) => article.scrollWidth <= article.clientWidth),
    ).toBe(true);
});

test("inject keeps both mappings, submits forms and restores history", async ({
    page,
}) => {
    const multiple = await open(page, "patternslib-pat-inject--example-4");
    await multiple.getByRole("link").click();
    await expect(multiple.locator("#title")).toHaveText("Latest update");
    await expect(multiple.locator("#news")).toHaveText(
        "Content loaded from fragment.html.",
    );

    const form = await open(page, "patternslib-pat-inject--example-7");
    await form.getByLabel("Name").fill("Grace & Ada");
    await form.getByRole("button").click();
    await expect(form.locator("#result")).toHaveText("Hello, Grace & Ada!");

    const history = await open(page, "patternslib-pat-inject--example-8");
    await history.getByRole("link").click();
    await expect(history.locator("#result")).toHaveText(
        "Content loaded from fragment.html.",
    );
    await history.getByRole("button", { name: "Back" }).click();
    await expect(history.locator("#result")).toContainText("Use Back");
});

test("Eleventy links open the right stories under the Pages prefix", async ({
    page,
}) => {
    for (const [path, story] of [
        ["pat/toggle/", "mockup-pat-toggle"],
        ["pat/contenbrowser/index.html", "mockup-pat-contentbrowser"],
        ["pat/portletmanager/", "mockup-pat-manage-portlets"],
        ["pat/texteditor/", "patternslib-pat-code-editor"],
        [
            "docs/external/@patternslib/patternslib/src/pat/inject/documentation/",
            "patternslib-pat-inject",
        ],
    ]) {
        await page.goto(path);
        await expect(page).toHaveURL(`?path=/story/${story}--default`);
        await expect(
            page.frameLocator("#storybook-preview-iframe").locator(".example iframe"),
        ).toBeVisible();
    }
});

test("TinyMCE's link dialog opens the contentbrowser", async ({ page }) => {
    const demo = await open(page, "mockup-pat-tinymce--default");
    await demo.getByRole("button", { name: "Insert/edit link" }).click();
    await demo.getByText("Select or Upload").click();
    await expect(demo.getByText("About Plone", { exact: true })).toBeVisible();
});

test("Controls appear on demos and update the filemanager and its HTML", async ({
    page,
}) => {
    await page.goto("?path=/story/mockup-pat-filemanager--documentation");
    const canvas = page.frameLocator("#storybook-preview-iframe");
    await expect(canvas.locator("article")).toBeVisible();
    await expect(page.getByRole("tab", { name: /Controls/ })).toBeHidden();
    await page.getByText("Default", { exact: true }).click();
    await expect(page.getByRole("tab", { name: /Controls/ })).toBeVisible();
    const demo = canvas.frameLocator(".example iframe");
    await expect(demo.locator("[data-fm-item]").first()).toBeVisible();
    await page.locator("#control-defaultView").selectOption({ label: "grid" });
    await expect(demo.locator(".filemanager-grid")).toBeVisible();
    await canvas.locator(".example summary").click();
    await expect(canvas.locator(".example code")).toContainText("grid");
});

test("browse, upload and filter a folder", async ({ page }) => {
    const demo = await open(page, "mockup-pat-filemanager--default");
    await demo.getByText("Photos", { exact: true }).click();
    await expect(demo.locator("[data-fm-item]")).toHaveCount(8);
    await expect(demo.getByRole("heading", { name: "Photos" })).toBeVisible();
    await demo.locator(".filemanager-file-input").setInputFiles(file);
    await expect(
        demo.locator("a.filemanager-title").filter({ hasText: file.name }),
    ).toBeVisible();
    await demo.locator(".filemanager-upload-dialog .filemanager-modal-close").click();
    await demo.locator(".filemanager-search").fill("minutes");
    await expect(demo.locator("[data-fm-item]")).toHaveCount(1);
});

test("select an item and upload another in the contentbrowser", async ({ page }) => {
    const demo = await open(page, "mockup-pat-contentbrowser--default");
    await demo.getByText("Select or Upload").click();
    await demo.getByText("About Plone", { exact: true }).click();
    await demo.getByRole("button", { name: "select About Plone" }).click();
    await expect(demo.locator(".selected-item")).toContainText("About Plone");
    await demo.getByText("Select or Upload").click();
    await demo.locator("button.upload").click();
    const chooser = page.waitForEvent("filechooser");
    await demo.getByRole("button", { name: "Browse", exact: true }).click();
    await (await chooser).setFiles(file);
    await demo.getByText("Upload", { exact: true }).click();
    await expect(demo.locator(".selected-item")).toHaveCount(2);
    await expect(demo.locator(".pat-contentbrowser")).toHaveValue(/demo-\d+,demo-\d+/);
});

test("documentation fits narrow screens without horizontal scrolling", async ({
    page,
}) => {
    await page.setViewportSize({ width: 393, height: 800 });
    await page.goto(
        "iframe.html?viewMode=story&id=mockup-pat-filemanager--documentation",
    );
    await expect(
        page.getByRole("heading", { name: "Configuration", exact: true }),
    ).toBeVisible();
    await expect(page.locator("article pre").first()).toContainText(
        "data-pat-filemanager",
    );
    await expect(page.locator("article td").first()).toHaveAttribute(
        "data-label",
        "Option",
    );
    await expect(
        page.getByRole("link", { name: "PatternsLib documentation" }),
    ).toHaveAttribute("href", "https://patternslib.com/");
    const wide = await page
        .locator("article, article table, article pre")
        .evaluateAll((elements) =>
            elements
                .filter((el) => el.scrollWidth > el.clientWidth)
                .map((el) => el.tagName),
        );
    expect(wide).toEqual([]);
});

test("Controls update the live toggle and the example HTML", async ({ page }) => {
    await page.goto("?path=/story/mockup-pat-toggle--default");
    const canvas = page.frameLocator("#storybook-preview-iframe");
    const button = canvas.frameLocator(".example iframe").getByRole("button");
    await expectPattern(button, "toggle");
    await button.click();
    await expect(button).toHaveClass(/btn-lg/);
    await page.locator("#control-value").fill("btn-sm");
    await canvas.locator(".example summary").click();
    await expect(canvas.locator(".example code")).toContainText("btn-sm");
    await expectPattern(button, "toggle");
    await button.click();
    await expect(button).toHaveClass(/btn-sm/);
});
