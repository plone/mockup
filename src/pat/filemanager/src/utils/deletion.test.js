import { deletionSummary } from "./deletion.js";

const page = { url: "/guide", title: "Guide" };
const report = { "@id": page.url, "@type": "Article", type_title: "Page", items_total: 9 };

it("counts the selected page and its descendants, not additional breach targets", async () => {
    const child = { ...report, "@id": "/guide/child", items_total: 5 };
    const contents = { fetchDescendants: async () => Array(9).fill({ portal_type: "Image" }) };
    const text = await deletionSummary([page], [report, child], contents);
    expect(text).toContain("Delete 10 items (including 9 subitems)");
    expect(text).toContain("Page × 1, Image × 9: Guide");
});

it("uses translated type names and singular copy for a leaf", async () => {
    const config = { indexes: { portal_type: { values: { Article: { title: "Seite" } } } } };
    const text = await deletionSummary([page], [{ ...report, items_total: 0 }], { querystring: config });
    expect(text).toContain("Seite");
    expect(text).not.toContain("1 items");
});
