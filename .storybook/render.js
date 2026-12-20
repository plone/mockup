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
    return (args) => {
        const template = document.createElement("template");
        template.innerHTML = markup;
        const attribute = `data-pat-${pattern}`;
        const options = Object.fromEntries(
            Object.entries(args).filter(([, value]) => value !== undefined),
        );
        if (Object.keys(options).length) {
            for (const element of template.content.querySelectorAll(
                `.pat-${pattern}, [${attribute}]`,
            )) {
                element.setAttribute(attribute, JSON.stringify(options));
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
        // A fresh document also resets global handlers, overlays and history on args changes.
        const frame = document.createElement("iframe");
        frame.title = `pat-${pattern}`;
        frame.src = "./example.html";
        frame.example = template.innerHTML;
        view.append(frame);
        return view;
    };
}
