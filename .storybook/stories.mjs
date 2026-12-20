import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import MarkdownIt from "markdown-it";

const output = ".storybook/generated";
const patterns = [
    "formautofocus",
    "formunloadalert",
    "preventdoublesubmit",
    "sortable",
    "toggle",
];
const md = new MarkdownIt({ html: true });
md.renderer.rules.html_inline = () => "";

function controls(html) {
    const types = {};
    for (const table of JSDOM.fragment(html).querySelectorAll("table")) {
        if (table.rows[0]?.cells[0]?.textContent.trim() !== "Option") continue;
        for (const row of table.tBodies[0].rows) {
            const [key, , value, description] = [...row.cells].map((cell) =>
                cell.textContent.trim(),
            );
            types[key] = {
                control: "text",
                description,
                table: { defaultValue: { summary: value } },
            };
        }
    }
    return types;
}

function argumentsFor(markup, pattern) {
    const attribute = `data-pat-${pattern}`;
    const value = JSDOM.fragment(markup)
        .querySelector(`[${attribute}]`)
        ?.getAttribute(attribute);
    if (!value) return {};
    return Object.fromEntries(
        value
            .split(";")
            .filter((part) => part.includes(":"))
            .map((part) => {
                const colon = part.indexOf(":");
                return [part.slice(0, colon).trim(), part.slice(colon + 1).trim()];
            }),
    );
}

function storyFile(pattern, markdown) {
    const tokens = md.parse(markdown.replace(/^---\n[\s\S]*?\n---\n/, ""), {});
    // Eleventy READMEs also contain an unfenced copy of each live example.
    const html = md.renderer.render(
        tokens.filter((token) => token.type !== "html_block"),
        md.options,
    );
    const lines = [
        'import { example, documentation } from "../render.js";',
        `export default { title: "Mockup/pat-${pattern}", argTypes: ${JSON.stringify(controls(html))} };`,
    ];
    let heading = "Default";
    let count = 0;
    for (const [index, token] of tokens.entries()) {
        if (token.type === "heading_open") heading = tokens[index + 1].content;
        if (token.type !== "fence" || token.info.trim() !== "html") continue;
        const markup = token.content.trim();
        const story = ++count === 1 ? "Default" : `Example${count}`;
        lines.push(`export const ${story} = {
            name: ${JSON.stringify(heading)},
            args: ${JSON.stringify(argumentsFor(markup, pattern))},
            render: example(${JSON.stringify(pattern)}, ${JSON.stringify(markup)}),
        };`);
    }
    if (!count) throw new Error(`Missing example for ${pattern}`);
    lines.push(
        `export const Documentation = { render: () => documentation(${JSON.stringify(html)}) };`,
    );
    return lines.join("\n");
}

export function generate() {
    mkdirSync(output, { recursive: true });
    return patterns.map((pattern) => {
        const markdown = readFileSync(`src/pat/${pattern}/README.md`, "utf8");
        const code = storyFile(pattern, markdown);
        const filename = `Mockup-${pattern}.stories.js`;
        const file = `${output}/${filename}`;
        if (!existsSync(file) || readFileSync(file, "utf8") !== code)
            writeFileSync(file, code);
        return `./generated/${filename}`;
    });
}
