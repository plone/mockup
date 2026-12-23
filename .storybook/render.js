import "./preview.css";

export function documentation(html) {
    const article = document.createElement("article");
    article.className = "documentation";
    article.innerHTML = html;
    for (const table of article.querySelectorAll("table")) {
        const headers = table.tHead.rows[0].cells;
        for (const cell of table.querySelectorAll("td")) {
            cell.dataset.label = headers[cell.cellIndex].textContent.trim();
        }
    }
    article.insertAdjacentHTML(
        "beforeend",
        `<footer>For patterns outside Mockup, see the <a href="https://patternslib.com/" target="_blank" rel="noopener">PatternsLib documentation</a>.</footer>`,
    );
    return article;
}

export function example(pattern, markup) {
    return ({ useFixtures = true, extraOptions, additionalInjections, ...args }) => {
        const template = document.createElement("template");
        template.innerHTML = markup;
        const attribute = `data-pat-${pattern}`;
        const options = Object.fromEntries(
            Object.entries({ ...args, ...extraOptions }).filter(
                ([, value]) => value !== undefined,
            ),
        );
        if (Object.keys(options).length || additionalInjections?.length) {
            const config = additionalInjections?.length
                ? [options, ...additionalInjections]
                : options;
            for (const element of template.content.querySelectorAll(
                `.pat-${pattern}, [${attribute}]`,
            )) {
                element.setAttribute(attribute, JSON.stringify(config));
            }
        }
        const view = document.createElement("div");
        view.className = "example";
        view.innerHTML = `<details><summary>HTML</summary><pre><code></code></pre></details>`;
        const source = template.innerHTML.replace(
            /data-pat-([\w-]+)="([^"]*)"/g,
            (_, key, value) =>
                `data-pat-${key}='${value.replaceAll("'", "&#39;").replaceAll("&quot;", '"')}'`,
        );
        view.querySelector("code").textContent = source;
        if (["filemanager", "contentbrowser"].includes(pattern)) {
            const status = document.createElement("span");
            status.textContent = useFixtures
                ? "Temporary catalog"
                : "Live Plone · changes are saved";
            view.querySelector("summary").append(status);
        }
        // A fresh document also resets global handlers, overlays and history on args changes.
        const frame = document.createElement("iframe");
        frame.title = `pat-${pattern}`;
        frame.src = "./example.html";
        frame.example = template.innerHTML;
        frame.useFixtures = useFixtures;
        view.append(frame);
        return view;
    };
}
