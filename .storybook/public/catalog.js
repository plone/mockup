const portal = "/Plone";
const origin = location.origin;
const icons = [
    "camera",
    "tree",
    "bicycle",
    "sun",
    "flower1",
    "train-front",
    "snow",
    "umbrella",
];
let sequence = 0;
let items = [];

function create(path, title, type = "Document", icon) {
    const date = new Date(Date.UTC(2026, 0, ++sequence)).toISOString();
    const item = {
        "UID": `demo-${sequence}`,
        path,
        "getPath": path,
        "id": path.split("/").at(-1),
        "@id": origin + path,
        "getURL": origin + path,
        "@type": type,
        "portal_type": type,
        title,
        "Title": title,
        "Description": `${type}: ${title}`,
        "is_folderish": type === "Folder",
        "review_state": sequence % 3 ? "published" : "private",
        "modified": date,
        "created": date,
        "ModificationDate": date,
        "CreationDate": date,
        "Subject": [],
        "getObjSize": "42 KB",
        "getIcon": null,
    };
    if (icon) {
        const download = new URL(`icons/${icon}.svg`, document.baseURI).href;
        item.image_scales = { image: [{ download }] };
        item.getIcon = icon;
        // Contentbrowser appends /@@images/image/{scale} to getURL.
        item.getURL = `${download}?scale=`;
    }
    items.push(item);
    return item;
}

create(portal, "Home", "Folder");
create("/Plone/photos", "Photos", "Folder");
create("/Plone/news", "News", "Folder");
create("/Plone/news/sprint", "Spring sprint", "News Item");
create("/Plone/news/conference", "Conference news");
create("/Plone/about", "About Plone");
create("/Plone/agenda", "Sprint agenda", "File");
for (const icon of icons) {
    const title = icon[0].toUpperCase() + icon.slice(1);
    create(`/Plone/photos/${icon}`, title, "Image", icon);
    create(`/Plone/${icon}`, title, "Image", icon);
}

function sortBy(list, key, order) {
    if (key && key !== "getObjPositionInParent") {
        if (key === "sortable_title") key = "Title";
        list.sort((a, b) =>
            String(a[key]).localeCompare(String(b[key]), "en", { numeric: true }),
        );
    }
    if (order === "descending") list.reverse();
}

export function search(options, start = 0, size = 25) {
    let matches = items.slice();
    for (const { i, v } of options.criteria || options.query || []) {
        if (i === "path") {
            const [root, depth] = v.split("::");
            const path = root === "/" ? portal : root;
            matches = matches.filter((item) => {
                if (depth === "0") return item.path === path;
                if (depth === "1")
                    return item.path.slice(0, item.path.lastIndexOf("/")) === path;
                return item.path.startsWith(`${path}/`);
            });
        } else if (Array.isArray(v)) {
            matches = matches.filter((item) => v.includes(item[i]));
        } else {
            matches = matches.filter((item) =>
                String(item[i] ?? item.Title)
                    .toLowerCase()
                    .includes(String(v).toLowerCase().replace(/\*$/, "")),
            );
        }
    }
    sortBy(matches, options.sort_on, options.sort_order);
    return { results: matches.slice(start, start + size), total: matches.length };
}

export function upload(folder, name, type) {
    const image = type?.startsWith("image/");
    return create(
        `${folder}/${sequence + 1}`,
        name,
        image ? "Image" : "File",
        image ? "image" : null,
    );
}

function relocate(item, path) {
    const old = item.path;
    for (const child of items.filter(
        (entry) => entry === item || entry.path.startsWith(`${old}/`),
    )) {
        child.path = child.getPath = path + child.path.slice(old.length);
        child["@id"] = child.getURL = origin + child.path;
        child.id = child.path.split("/").at(-1);
    }
}

export function rest(url, init, config) {
    const [path, service] = url.pathname.split("/@");
    const current = items.find((item) => item.path === path);
    const body = typeof init.body === "string" ? JSON.parse(init.body) : {};
    const json = Response.json.bind(Response);
    if (init.headers?.Accept === "text/html" && current) {
        const heading = document.createElement("h2");
        heading.textContent = current.Title;
        return new Response(
            `<main id="content"><header>${heading.outerHTML}</header></main>`,
        );
    }
    if (service === "querystring-search") {
        const { results, total } = search(body, body.b_start, body.b_size);
        return json({ items: results, items_total: total });
    }
    if (service === "querystring") return json(config);
    if (service === "breadcrumbs") {
        const trail = items.filter(
            (item) =>
                item.path !== portal &&
                (path === item.path || path.startsWith(`${item.path}/`)),
        );
        return json({ root: origin + portal, items: trail });
    }
    if (service === "linkintegrity") return json([]);
    if (service?.startsWith("vocabularies/")) {
        const tokens = service.includes("Languages")
            ? ["en", "de"]
            : ["publish", "retract"];
        return json({ items: tokens.map((token) => ({ token, title: token })) });
    }
    if (service === "workflow")
        return json({
            transitions: ["publish", "retract"].map((title) => ({
                title,
                "@id": `${url}/${title}`,
            })),
        });
    if (service?.startsWith("workflow/"))
        current.review_state = service === "workflow/publish" ? "published" : "private";
    if (service === "move" || service === "copy") {
        return json(
            body.source.map((source) => {
                const item = items.find(
                    (entry) =>
                        entry["@id"] === source ||
                        entry.UID === source ||
                        entry.path === source,
                );
                const target = `${path}/${item.id}`;
                if (service === "move") {
                    relocate(item, target);
                    return { source, target };
                }
                const copy = items.some((entry) => entry.path === target)
                    ? `${target}-copy-${sequence}`
                    : target;
                for (const child of items.filter(
                    (entry) => entry === item || entry.path.startsWith(`${item.path}/`),
                )) {
                    create(
                        copy + child.path.slice(item.path.length),
                        child.Title,
                        child.portal_type,
                        child.getIcon,
                    );
                }
                return { source, target: copy };
            }),
        );
    }
    if (service === "tus-upload") {
        const metadata = Object.fromEntries(
            init.headers["Upload-Metadata"].split(",").map((pair) => {
                const [key, value] = pair.split(" ");
                return [
                    key,
                    new TextDecoder().decode(
                        Uint8Array.from(atob(value), (char) => char.charCodeAt(0)),
                    ),
                ];
            }),
        );
        const item = upload(path, metadata.filename, metadata["content-type"]);
        return new Response(null, { status: 201, headers: { Location: item["@id"] } });
    }
    if (init.body instanceof Blob) {
        return new Response(null, {
            status: 204,
            headers: {
                "Location": url.href,
                "Upload-Offset": Number(init.headers["Upload-Offset"]) + init.body.size,
            },
        });
    }
    if (init.method === "DELETE") {
        items = items.filter(
            (item) => item !== current && !item.path.startsWith(`${path}/`),
        );
        return new Response(null, { status: 204 });
    }
    if (body["@type"])
        return json(
            create(
                `${path}/${encodeURIComponent(body.title)}`,
                body.title,
                body["@type"],
            ),
        );
    if (body.ordering) {
        const { obj_id, delta } = body.ordering;
        const siblings = items.filter(
            (item) => item.path.slice(0, item.path.lastIndexOf("/")) === path,
        );
        const index = siblings.findIndex((item) => item.id === obj_id);
        if (index >= 0) {
            const [item] = siblings.splice(index, 1);
            siblings.splice(
                delta === "top"
                    ? 0
                    : delta === "bottom"
                      ? siblings.length
                      : index + delta,
                0,
                item,
            );
            items = items.filter((entry) => !siblings.includes(entry)).concat(siblings);
        }
    } else if (body.sort) {
        sortBy(items, body.sort.on, body.sort.order);
    } else if (init.method === "PATCH" && current) {
        if (body.id)
            relocate(current, `${path.slice(0, path.lastIndexOf("/"))}/${body.id}`);
        Object.assign(current, body);
        if (body.title) current.Title = body.title;
        if (body.subjects) current.Subject = body.subjects;
    }
    return current
        ? json(current)
        : json({ message: "Unknown demo path" }, { status: 404 });
}
