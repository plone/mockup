import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const { entries } = JSON.parse(readFileSync("_site/index.json", "utf8"));

function redirect(path, target) {
    const directory = `_site/${path}`;
    mkdirSync(directory, { recursive: true });
    writeFileSync(
        `${directory}/index.html`,
        `<!doctype html>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0;url=${target}">
<title>Mockup documentation</title>
<a href="${target}">Mockup documentation</a>\n`,
    );
}

function story(path, pattern) {
    const id = `${pattern}--default`;
    if (!entries[id]) throw new Error(`Missing Storybook target for ${path}: ${id}`);
    const root = "../".repeat(path.split("/").length);
    redirect(path, `${root}?path=/story/${id}`);
}

redirect("docs", "../");
for (const id of Object.keys(entries)) {
    const match = id.match(/^mockup-pat-([\w-]+)--default$/);
    if (match) story(`pat/${match[1]}`, `mockup-pat-${match[1]}`);
}

// Keep the published Eleventy spellings, including the missing t in contenbrowser.
story("pat/contenbrowser", "mockup-pat-contentbrowser");
story("pat/miller-columns-browser", "mockup-pat-contentbrowser");
story("pat/modal", "mockup-pat-plone-modal");
story("pat/portletmanager", "mockup-pat-manage-portlets");
story("pat/structure-updater", "mockup-pat-structureupdater");
story("pat/texteditor", "patternslib-pat-code-editor");

const external = "docs/external/@patternslib";
story(`${external}/pat-code-editor/README`, "patternslib-pat-code-editor");

// These are historical URLs, independent of which patterns the installed version ships.
const legacyPatterns = `auto-scale auto-submit auto-suggest autofocus bumper calendar carousel
checklist clone collapsible colour-picker date-picker datetime-picker depends display-time
equaliser expandable-tree focus forward fullscreen gallery grid image-crop inject-history
inject markdown masonry menu minimalpattern modal navigation notification push scroll-box
scroll selectbox slides sortable stacks subform switch syntax-highlight tabs toggle tooltip
validation zoom`;
for (const name of legacyPatterns.split(/\s+/)) {
    const path = `${external}/patternslib/src/pat/${name}/documentation`;
    const pattern = name === "inject-history" ? "inject" : name;
    if (entries[`patternslib-pat-${pattern}--default`]) {
        story(path, `patternslib-pat-${pattern}`);
    } else {
        redirect(
            path,
            `https://github.com/Patternslib/Patterns/blob/master/src/pat/${pattern}/documentation.md`,
        );
    }
}
