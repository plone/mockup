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
import { loadParsers, parserControls, patternExamples } from "./patternslib.mjs";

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
        const headers = [...table.querySelectorAll("thead th")].map((cell) =>
            cell.textContent.trim().toLowerCase(),
        );
        if (!["option", "property", "field"].includes(headers[0])) continue;
        for (const row of table.tBodies[0].rows) {
            const column = (name) =>
                row.cells[headers.indexOf(name)]?.textContent.trim();
            const key = column(headers[0]).replace(/ \(or behaviour\)$/, "");
            const type = column("type");
            const value = column("default") ?? column("default value");
            const description = column("description");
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
    const html = md.renderer.render(
        tokens.filter((token) => token.type !== "html_block"),
        md.options,
    );
    return { html, examples, argTypes: controls(html) };
}

function storyFile(title, pattern, { html, examples, argTypes }) {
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
    lines.push(`const controls = ${JSON.stringify(argTypes)};`);
    for (const [index, example] of examples.entries()) {
        const { name, markup, args = argumentsFor(markup, pattern) } = example;
        const storyControls = {};
        if (hasCatalog) args.useFixtures = true;
        if (markup.includes(`pat-${pattern}`)) {
            storyControls.extraOptions = {
                control: "object",
                description: "Additional data attribute options as JSON.",
                table: { category: "Storybook" },
            };
        }
        const story = index ? `Example${index + 1}` : "Default";
        if (args.additionalInjections) {
            storyControls.additionalInjections = {
                control: "object",
                description:
                    "Additional source and target mappings for the same request.",
            };
        }
        lines.push(`export const ${story} = {
            name: ${JSON.stringify(name)},
            args: ${JSON.stringify(args)},
            argTypes: { ...controls, ...${JSON.stringify(storyControls)} },
            render: example(${JSON.stringify(pattern)}, ${JSON.stringify(markup)}),
        };`);
    }
    lines.push(
        `export const Documentation = { render: () => documentation(${JSON.stringify(html)}) };`,
    );
    return { code: lines.join("\n"), count: examples.length };
}

export async function generate() {
    mkdirSync(`${output}/assets`, { recursive: true });
    for (const file of [
        "docs/favicon.ico",
        "node_modules/bootstrap/dist/css/bootstrap.min.css",
        "node_modules/nise/nise.js",
        "node_modules/zxcvbn/dist/zxcvbn.js",
        "src/pat/querystring/test-querystringcriteria.json",
        "src/iconmap.json",
        ...globSync(
            "node_modules/@patternslib/patternslib/src/pat/inject/injection-*.svg",
        ),
    ])
        copyFileSync(file, `${output}/assets/${basename(file)}`);

    const stale = new Set(
        readdirSync(output).filter((file) => file.endsWith(".stories.js")),
    );
    function add(group, pattern, readme) {
        const { code, count } = storyFile(`${group}/pat-${pattern}`, pattern, readme);
        if (!count) throw new Error(`Missing example for ${pattern}`);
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
        add(panel ? "Control panels" : "Mockup", pattern, parseReadme(read(file)));
    }

    const patterns = globSync(".storybook/patternslib/*.html").map((file) =>
        basename(file, ".html"),
    );
    const parsers = await loadParsers(patterns);
    for (const pattern of patterns) {
        const demo = `.storybook/patternslib/${pattern}.html`;
        const installed =
            pattern === "code-editor"
                ? "node_modules/@patternslib/pat-code-editor/README.md"
                : `node_modules/@patternslib/patternslib/src/pat/${pattern}/documentation.md`;
        const file = existsSync(installed) ? installed : demo.replace(/\.html$/, ".md");
        const parser = parsers[pattern];
        const { html, argTypes } = parseReadme(read(file));
        add("PatternsLib", pattern, {
            html: html.replaceAll('src="/src/pat/inject/', 'src="./'),
            examples: patternExamples(read(demo), parser),
            argTypes: parserControls(pattern, parser, argTypes),
        });
    }
    for (const filename of stale) unlinkSync(`${output}/${filename}`);
}
