import { rest, search, upload } from "./catalog.js";

const base = new URL(".", location.href);
const portal = `${location.origin}/Plone`;
const asset = (file) => new URL(file, base);
const load = async (file) => (await fetch(asset(file))).json();

function listing(params) {
    const query = JSON.parse(params.get("query") || "{}");
    const { page = 1, size = 25 } = JSON.parse(params.get("batch") || "{}");
    return search(query, (page - 1) * size, size);
}

const tree = [{ label: "Site", children: [{ label: "Photos" }, { label: "News" }] }];

function xhrFixtures(config, fragment) {
    const server = window.nise.fakeServer.create({ autoRespond: true });
    server.respondWith((xhr) => {
        const url = new URL(xhr.url, base);
        const route = url.pathname.split("/").at(-1);
        const params = url.searchParams;
        const json = (data) =>
            xhr.respond(
                200,
                { "Content-Type": "application/json" },
                JSON.stringify(data),
            );
        const html = (text) => xhr.respond(200, { "Content-Type": "text/html" }, text);
        if (route === "test-querystringcriteria.json") return json(config);
        if (route === "fileTree.json") return json(tree);
        if (route === "context-info")
            return json({ object: { Title: "Home", path: "/Plone" }, addButtons: [] });
        if (route === "select2-test.json")
            return json({
                results: ["Red", "Green", "Blue"].map((text) => ({ id: text, text })),
                total: 3,
            });
        if (route.startsWith("relateditems-test")) return json(listing(params));
        if (route === "livesearch.json") {
            const { results, total } = search({
                criteria: [{ i: "Title", v: params.get("q") || "" }],
            });
            return json({
                total,
                items: results.map((item) => ({
                    title: item.Title,
                    state: item.review_state,
                    description: item.Description,
                    url: `#${item.id}`,
                    img_tag: "",
                })),
            });
        }
        if (route === "upload" || route === "@@fileUpload") {
            const file = [...xhr.requestBody.values()].find(
                (value) => value instanceof File,
            );
            return json(
                upload(
                    route === "upload" ? "/Plone" : url.pathname.split("/@@")[0],
                    file?.name || "Upload",
                    file?.type,
                ),
            );
        }
        if (route === "conditions")
            return html(
                '<div><fieldset id="configure-conditions">No conditions</fieldset></div>',
            );
        if (route === "registry") {
            const records = ["plone.site_title", "plone.email_from_name"].filter((key) =>
                key.includes(params.get("q") || ""),
            );
            return html(
                `<div><ul id="recordsTable">${records.map((key) => `<li>${key}</li>`).join("")}</ul></div>`,
            );
        }
        if (route === "edit-portlet")
            return html(
                '<html><body><main id="content"><h1>Edit portlet</h1><form><label>Title <input value="News" /></label></form></main></body></html>',
            );
        if (route === "fragment.html") return html(fragment);
        if (route === "greeting.html") {
            const result = document.createElement("p");
            result.id = "result";
            result.textContent = `Hello, ${params.get("name")}!`;
            return html(result.outerHTML);
        }
        if (route === "@@querybuildernumberofresults") return html("2");
        if (route === "@@querybuilder_html_results")
            return html("<ul><li>About Plone</li><li>Conference news</li></ul>");
        xhr.respond(404, {}, "Unknown demo route");
    });
}

export async function install(content) {
    document.body.dataset.portalUrl = portal;
    const manager = content.querySelector(".pat-filemanager");
    if (manager) {
        const options = JSON.parse(manager.dataset.patFilemanager);
        for (const key of ["portalUrl", "contextUrl"]) {
            const configured = String(options[key] || "");
            options[key] = configured.startsWith("https://example.org/Plone")
                ? configured.replace("https://example.org/Plone", portal)
                : portal;
        }
        manager.dataset.patFilemanager = JSON.stringify({ storageKey: "", ...options });
    }
    const browser = content.querySelector(".pat-contentbrowser");
    if (browser) {
        const options = JSON.parse(browser.dataset.patContentbrowser);
        browser.dataset.patContentbrowser = JSON.stringify({
            ...options,
            rootUrl: portal,
            vocabularyUrl: `${portal}/contentbrowser-test.json`,
        });
    }
    for (const editor of content.querySelectorAll(".pat-tinymce")) {
        const options = JSON.parse(editor.dataset.patTinymce || "{}");
        options.relatedItems = {
            rootPath: "/Plone",
            ...options.relatedItems,
            rootUrl: portal,
            vocabularyUrl: `${portal}/contentbrowser-test.json`,
        };
        editor.dataset.patTinymce = JSON.stringify(options);
    }
    const password = content.querySelector(".pat-passwordstrength");
    if (password && !password.dataset.patPasswordstrength)
        password.dataset.patPasswordstrength = "zxcvbn: ./zxcvbn.js";
    const [icons, config, fragment] = await Promise.all([
        load("iconmap.json"),
        load("test-querystringcriteria.json"),
        content.querySelector(".pat-inject, .pat-ajax") &&
            fetch(asset("fragment.html")).then((response) => response.text()),
    ]);
    const nativeFetch = window.fetch;
    window.fetch = async (input, init = {}) => {
        const url = new URL(input.url || input, base);
        if (url.pathname.endsWith("/fileTree.json")) return Response.json(tree);
        if (url.pathname.endsWith("/dist/test-querystringcriteria.json"))
            return Response.json(config);
        if (url.href.startsWith(`${portal}/@@iconresolver/`)) {
            const name = url.pathname.split("/@@iconresolver/")[1];
            const icon = icons[`plone.icon.${name}`]?.split("/").at(-1) || "file.svg";
            return nativeFetch(asset(`icons/${icon}`));
        }
        if (url.href.startsWith(`${portal}/contentbrowser-test`)) {
            return Response.json(
                listing(init.body ? new URLSearchParams(init.body) : url.searchParams),
            );
        }
        if (url.href === portal || url.href.startsWith(`${portal}/`))
            return rest(url, init, config);
        if (url.searchParams.has("ajax_load")) {
            const types = url.searchParams.getAll("portal_type");
            const criteria = [
                { i: "Title", v: url.searchParams.get("SearchableText") || "" },
            ];
            if (types.length) criteria.push({ i: "portal_type", v: types });
            const list = document.createElement("ul");
            list.id = "search-results";
            for (const item of search({ criteria }).results)
                list.appendChild(document.createElement("li")).textContent = item.Title;
            return new Response(list.outerHTML);
        }
        return nativeFetch(input, init);
    };
    xhrFixtures(config, fragment);
}
