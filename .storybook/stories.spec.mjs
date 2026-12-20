import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

const { entries } = JSON.parse(readFileSync("storybook-static/index.json", "utf8"));

async function expectPattern(element, name) {
    await expect
        .poll(() => element.evaluate((el, key) => Boolean(el[key]), `pattern-${name}`))
        .toBe(true);
}

test("README examples load the real patterns under the Pages prefix", async ({
    page,
}) => {
    const failures = [];
    page.on("pageerror", (error) => failures.push(error.message));
    page.on("response", (response) => {
        if (response.status() >= 400) failures.push(response.url());
    });
    for (const { id, title } of Object.values(entries)) {
        await test.step(id, async () => {
            await page.goto(`iframe.html?viewMode=story&id=${id}`);
            if (id.endsWith("--documentation")) {
                await expect(page.locator("article pre").first()).toBeVisible();
                return;
            }
            const demo = page.frameLocator(".example iframe");
            const name = title.split("/pat-")[1];
            await expectPattern(demo.locator(`.pat-${name}`).first(), name);
            expect(failures).toEqual([]);
        });
    }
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
