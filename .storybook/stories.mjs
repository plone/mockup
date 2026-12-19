import {
    copyFileSync,
    existsSync,
    globSync,
    mkdirSync,
    readFileSync,
    readdirSync,
    unlinkSync,
    writeFileSync,
} from "node:fs";
import { basename, dirname } from "node:path";
import { JSDOM } from "jsdom";
import MarkdownIt from "markdown-it";

const output = ".storybook/generated";
const read = (file) => readFileSync(file, "utf8");
const md = new MarkdownIt({ html: true });
md.renderer.rules.html_inline = () => "";
const choices = {
    defaultView: ["table", "grid"],
    layout: ["list", "grid"],
    sortOrder: ["ascending", "descending"],
};

function controls(html) {
    const types = {};
    for (const table of JSDOM.fragment(html).querySelectorAll("table")) {
        if (table.rows[0]?.cells[0]?.textContent.trim() !== "Option") continue;
        for (const row of table.tBodies[0].rows) {
            const [key, type, value, description] = [...row.cells].map((cell) =>
                cell.textContent.trim(),
            );
            const control = /boolean/i.test(type)
                ? "boolean"
                : /integer|number|float/i.test(type)
                  ? "number"
                  : /array|object|dict|json/i.test(type)
                    ? "object"
                    : "text";
            types[key] = {
                control,
                description,
                table: { defaultValue: { summary: value } },
            };
            if (Object.hasOwn(choices, key)) {
                Object.assign(types[key], { control: "select", options: choices[key] });
            }
        }
    }
    return types;
}

function literal(value) {
    try {
        return JSON.parse(value);
    } catch {
        return value;
    }
}

export function argumentsFor(markup, pattern) {
    const attribute = `data-pat-${pattern}`;
    const value = JSDOM.fragment(markup)
        .querySelector(`[${attribute}]`)
        ?.getAttribute(attribute)
        ?.trim();
    if (!value) return {};
    if (value.startsWith("{")) return JSON.parse(value);
    return Object.fromEntries(
        value
            .split(";")
            .filter((part) => part.includes(":"))
            .map((part) => {
                const colon = part.indexOf(":");
                return [
                    part.slice(0, colon).trim(),
                    literal(part.slice(colon + 1).trim()),
                ];
            }),
    );
}

export function parseReadme(markdown) {
    const tokens = md.parse(markdown.replace(/^---\n[\s\S]*?\n---\n/, ""), {});
    const examples = [];
    let heading = "Default";
    for (const [index, token] of tokens.entries()) {
        if (token.type === "heading_open") heading = tokens[index + 1].content;
        if (token.type === "fence" && token.info.trim() === "html") {
            examples.push({ name: heading, markup: token.content.trim() });
        }
    }
    // Eleventy READMEs also contain a second, unfenced copy of each example.
    const reference = md.renderer.render(
        tokens.filter((token) => token.type !== "html_block"),
        md.options,
    );
    return { reference, examples, argTypes: controls(reference) };
}

function storyFile(title, pattern, markdown, demo) {
    const { reference, examples, argTypes } = parseReadme(markdown);
    if (demo || title.startsWith("Reference/")) examples.length = 0;
    if (demo) examples.push({ name: "Default", markup: demo });
    const lines = [
        'import { example, documentation } from "../render.js";',
        `export default { title: ${JSON.stringify(title)} };`,
    ];
    if (pattern === "contentbrowser" || pattern === "relateditems") {
        argTypes.mode = {
            ...argTypes.mode,
            control: "select",
            options:
                pattern === "relateditems"
                    ? ["browse", "search", "auto"]
                    : ["browse", "search"],
        };
    }
    const hasCatalog = ["contentbrowser", "filemanager"].includes(pattern);
    if (hasCatalog) {
        argTypes.useFixtures = {
            control: "boolean",
            description:
                "Use a temporary catalog. Disable only with a disposable same-origin Plone site: edits will be saved there.",
            table: { category: "Storybook" },
        };
    }
    for (const [index, { name, markup }] of examples.entries()) {
        const args = argumentsFor(markup, pattern);
        if (hasCatalog) args.useFixtures = true;
        if (markup.includes(`pat-${pattern}`)) {
            argTypes.extraOptions = {
                control: "object",
                description: "Additional data attribute options as JSON.",
                table: { category: "Storybook" },
            };
        }
        const story = index ? `Example${index + 1}` : "Default";
        lines.push(`export const ${story} = {
            name: ${JSON.stringify(name)},
            args: ${JSON.stringify(args)},
            argTypes: ${JSON.stringify(argTypes)},
            render: example(${JSON.stringify(pattern)}, ${JSON.stringify(markup)}),
        };`);
    }
    lines.push(
        `export const Reference = { render: () => documentation(${JSON.stringify(reference)}) };`,
    );
    return { code: lines.join("\n"), count: examples.length };
}

export function generate() {
    mkdirSync(`${output}/assets`, { recursive: true });
    for (const file of [
        "docs/favicon.ico",
        "node_modules/bootstrap/dist/css/bootstrap.min.css",
        "node_modules/nise/nise.js",
        "node_modules/zxcvbn/dist/zxcvbn.js",
        "src/pat/querystring/test-querystringcriteria.json",
        "src/iconmap.json",
    ])
        copyFileSync(file, `${output}/assets/${basename(file)}`);

    const stale = new Set(
        readdirSync(output).filter((file) => file.endsWith(".stories.js")),
    );
    function add(group, pattern, markdown, demo) {
        const { code, count } = storyFile(
            `${group}/pat-${pattern}`,
            pattern,
            markdown,
            demo,
        );
        if (!count && group !== "Reference")
            throw new Error(`Missing example for ${pattern}`);
        const filename = `${group}-${pattern}.stories.js`;
        stale.delete(filename);
        const file = `${output}/${filename}`;
        if (!existsSync(file) || read(file) !== code) writeFileSync(file, code);
    }

    const bundle = read("src/patterns.js");
    for (const [, path] of bundle.matchAll(/^import\s+["']\.\/pat\/([^"']+)["']/gm)) {
        const source = read(`src/pat/${path.replace(/\.js$/, "")}.js`);
        const pattern = source.match(/\bname\s*[:=]\s*"([\w-]+)"/)[1];
        const panel = path.startsWith("controlpanels/");
        const file = panel ? `src/pat/${path}.md` : `src/pat/${dirname(path)}/README.md`;
        add(panel ? "Control panels" : "Mockup", pattern, read(file));
    }

    const external = "docs/external/@patternslib";
    const references = new Map();
    for (const file of globSync(`${external}/**/*.md`)) {
        const pattern = basename(dirname(file)).replace(/^pat-/, "");
        const installed = file.replace("docs/external", "node_modules");
        references.set(pattern, existsSync(installed) ? installed : file);
    }
    for (const demo of globSync(".storybook/patternslib/*.html")) {
        const pattern = basename(demo, ".html");
        const installed = `node_modules/@patternslib/patternslib/src/pat/${pattern}/documentation.md`;
        const file =
            references.get(pattern) ??
            (existsSync(installed) ? installed : demo.replace(/\.html$/, ".md"));
        add("PatternsLib", pattern, read(file), read(demo));
        references.delete(pattern);
    }
    for (const [pattern, file] of references) add("Reference", pattern, read(file));
    add("Reference", "texteditor", read("src/pat/texteditor/README.md"));
    for (const filename of stale) unlinkSync(`${output}/${filename}`);
}
