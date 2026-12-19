import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const { entries } = JSON.parse(readFileSync("_site/index.json", "utf8"));
const file = {
    name: "minutes.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Minutes"),
};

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
        if (id.endsWith("--reference")) continue;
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

test("TinyMCE's link dialog opens the contentbrowser", async ({ page }) => {
    const demo = await open(page, "mockup-pat-tinymce--default");
    await demo.getByRole("button", { name: "Insert/edit link" }).click();
    await demo.getByText("Select or Upload").click();
    await expect(demo.getByText("About Plone", { exact: true })).toBeVisible();
});

test("Controls remount the filemanager and update the HTML", async ({ page }) => {
    await page.goto("?path=/story/mockup-pat-filemanager--default");
    const canvas = page.frameLocator("#storybook-preview-iframe");
    const demo = canvas.frameLocator(".example iframe");
    await expect(demo.locator("[data-fm-item]")).toHaveCount(10);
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
    await demo.locator('input[type="file"]').setInputFiles(file);
    await demo.getByText("Upload", { exact: true }).click();
    await expect(demo.locator(".selected-item")).toHaveCount(2);
    await expect(demo.locator(".pat-contentbrowser")).toHaveValue(/demo-\d+,demo-\d+/);
});

test("the reference contains the README, including the example source", async ({
    page,
}) => {
    await page.goto("iframe.html?viewMode=story&id=mockup-pat-filemanager--reference");
    await expect(
        page.getByRole("heading", { name: "Configuration", exact: true }),
    ).toBeVisible();
    await expect(page.locator(".reference pre").first()).toContainText(
        "data-pat-filemanager",
    );
});

test("a plain HTML example responds to clicks", async ({ page }) => {
    const demo = await open(page, "mockup-pat-toggle--default");
    const button = demo.getByRole("button");
    await button.click();
    await expect(button).toHaveClass(/btn-lg/);
    await button.click();
    await expect(button).not.toHaveClass(/btn-lg/);
});
