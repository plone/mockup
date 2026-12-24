import Cookies from "js-cookie";
import utils from "../../../../core/utils";

export function shareClipboard(contents, path = "/") {
    return async (op, items) => {
        if (!op) {
            Cookies.remove("__cp", { path });
            contents.refreshToolbar();
            return;
        }
        const action = op === "cut" ? "fc-cut" : "fc-copy";
        const folder = contents.contextUrl.slice(contents.config.portalUrl.length);
        const body = new URLSearchParams({
            _authenticator: utils.getAuthenticator(),
            folder: decodeURIComponent(folder),
            selection: JSON.stringify(items.map((item) => item.uid)),
            op,
        });
        const response = await fetch(`${contents.contextUrl}/@@${action}`, {
            method: "POST",
            mode: "same-origin",
            body,
        });
        if (!response.ok) throw new Error(response.statusText);
        const result = await response.json();
        contents.refreshToolbar();
        if (result.status !== "success") throw new Error(result.msg);
    };
}
