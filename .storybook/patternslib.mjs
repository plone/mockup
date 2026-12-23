import { pathToFileURL } from "node:url";
import { JSDOM } from "jsdom";

// Read the same registrations, lazy implementations and default overrides as the demos.
export async function loadParsers(names) {
    const bundle = pathToFileURL("dist/bundle.min.js");
    const { window } = new JSDOM(`<script src="${bundle}"></script>`, {
        url: "https://mockup.invalid/",
        resources: "usable",
        runScripts: "dangerously",
    });
    try {
        await new Promise((resolve) => window.addEventListener("load", resolve));
        const registry = window.__patternslib_registry;
        if (!registry) throw new Error("Build the Mockup bundle before Storybook");
        const parsers = {};
        for (const name of names) {
            const pattern = registry[name];
            if (!pattern) throw new Error(`Unknown PatternsLib pattern: ${name}`);
            parsers[name] = (pattern.lazy ? await pattern.load() : pattern).parser;
        }
        return parsers;
    } finally {
        window.close();
    }
}

const descriptions = {
    "datetime-picker": { format: "Input date format." },
    "inject": {
        "default-selector":
            "Selector to use for both source and target unless overridden.",
        "executing-class": "Class on the trigger while the request is in progress.",
        "executed-class": "Class on the trigger after injection.",
        "push-marker": "Repeat the injection when a push event matches this marker.",
    },
    "tooltip": {
        "arrow-padding":
            "Minimum distance in pixels from the arrow to the tooltip edge.",
        "url": "URL to load when the source is ajax. Defaults to the link target.",
    },
};

export function parserControls(pattern, parser, documented) {
    const controls = {};
    for (const spec of Object.values(parser?.parameters ?? {})) {
        const { name, value, choices, multiple, type } = spec;
        const doc =
            documented[name] ??
            (name === "preserve-ident" ? documented["preserve-indent"] : undefined);
        const fallback = doc?.table.defaultValue.summary || undefined;
        const summary =
            typeof value === "function" || value === undefined
                ? fallback
                : JSON.stringify(value);
        const control = ["boolean", "number"].includes(type)
            ? type
            : (doc?.control ?? "text");
        controls[name] = {
            control: choices ? (multiple ? "multi-select" : "select") : control,
            options: choices,
            description: doc?.description ?? descriptions[pattern]?.[name],
            table: { defaultValue: { summary } },
        };
    }
    return controls;
}

export function patternExamples(html, parser) {
    return [...JSDOM.fragment(html).querySelectorAll("template[title]")].map(
        (template) => {
            const element =
                parser && template.content.querySelector(`[${parser.attribute}]`);
            // Parse only explicit arguments, retaining attribute names and multiple mappings.
            const [args, ...additional] = element
                ? parser.parse(element, {}, true, false, false)
                : [{}];
            if (additional.length) args.additionalInjections = additional;
            return { name: template.title, markup: template.innerHTML.trim(), args };
        },
    );
}
