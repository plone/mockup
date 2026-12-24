import { vocabularyTitle } from "../api/querystring.js";
import { _t } from "./i18n.ts";

export async function deletionSummary(items, reports, contents) {
    const byUrl = new Map(reports.map((report) => [report["@id"], report]));
    const types = new Map();
    function addType(token, fallback) {
        const title = vocabularyTitle(contents.querystring, "portal_type", token) || fallback || token;
        if (title) types.set(title, (types.get(title) ?? 0) + 1);
    }

    let descendants = 0;
    for (const item of items) {
        const report = byUrl.get(item.url);
        addType(item.portalType || report?.["@type"], report?.type_title);
        if (report?.items_total === 0 || (!report && !item.isFolderish)) continue;
        const children = await contents.fetchDescendants(item.url);
        for (const child of children) addType(child.portal_type || child["@type"], child.type_title);
        descendants += Math.max(children.length, report?.items_total ?? 0);
    }
    const count = items.length + descendants;
    const names = [...types].map(([type, n]) => `${type} × ${n}`).join(", ");
    const title = items.length === 1 ? items[0].title : "";
    const details = [names, title].filter(Boolean).join(": ");
    if (count === 1) return `${_t("Delete")} ${details}?`;
    const warning = descendants
        ? _t("Delete ${count} items (including ${subItemsTotal} subitems)? This cannot be undone.", { count, subItemsTotal: descendants })
        : _t("Delete ${count} items? This cannot be undone.", { count });
    return [warning, details].filter(Boolean).join("\n");
}
