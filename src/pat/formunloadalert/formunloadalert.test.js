import Pattern from "./formunloadalert";
import $ from "jquery";
import events from "@patternslib/patternslib/src/core/events";
import utils from "@patternslib/patternslib/src/core/utils";

const default_message =
    "Discard changes? If you click OK, any changes you have made will be lost.";

function dispatch_beforeunload() {
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    return event;
}

describe("FormUnloadAlert", function () {
    let form;

    beforeEach(function () {
        document.body.innerHTML = `
            <form class="pat-formunloadalert">
              <select name="aselect">
                <option value="1">1</option>
                <option value="2">2</option>
              </select>
              <input id="b1" type="submit" value="Submit" />
              <a href="patterns.html">Click here to go somewhere else</a>
            </form>
        `;
        form = document.querySelector(".pat-formunloadalert");
    });

    afterEach(function () {
        document.body.innerHTML = "";
    });

    async function init_pattern(el = form, options = {}) {
        const pattern = new Pattern(el, options);
        await events.await_pattern_init(pattern);
        return pattern;
    }

    it("prevents unload of a form with changes", async function () {
        const pattern = await init_pattern();
        expect(pattern._changed).toEqual(false);

        $("select", form).trigger("change");
        expect(pattern._changed).toEqual(true);

        const spy_handle_msg = jest.spyOn(pattern, "_handleMsg");
        const event = dispatch_beforeunload();
        expect(event.defaultPrevented).toBe(true);
        expect(spy_handle_msg).toHaveBeenCalledWith(event, default_message);
    });

    it("does not prevent unload of a form without changes", async function () {
        await init_pattern();
        expect(dispatch_beforeunload().defaultPrevented).toBe(false);
    });

    it("notices native change events", async function () {
        const pattern = await init_pattern();
        form.querySelector("select").dispatchEvent(
            new Event("change", { bubbles: true }),
        );
        expect(pattern._changed).toEqual(true);
    });

    it("notices changes of fields added after initialization", async function () {
        const pattern = await init_pattern();
        const input = document.createElement("input");
        form.appendChild(input);
        input.dispatchEvent(new Event("keyup", { bubbles: true }));
        expect(pattern._changed).toEqual(true);
    });

    it("does not show the message if submitting", async function () {
        const pattern = await init_pattern();
        $("select", form).trigger("change");
        // The modal submits forms via jQuery.
        $(form).on("submit", (e) => e.preventDefault());
        $(form).trigger("submit");
        expect(pattern._handleUnload()).toBeUndefined();
    });

    it("uses options from the data attribute", async function () {
        form.setAttribute(
            "data-pat-formunloadalert",
            "message: Really?; changingEvents: input",
        );
        const pattern = await init_pattern();
        expect(pattern.options.message).toBe("Really?");
        expect(pattern.options.changingFields).toBe("input,select,textarea,fileupload");

        $("select", form).trigger("change");
        expect(pattern._changed).toEqual(false);
        $("select", form).trigger("input");
        expect(pattern._changed).toEqual(true);
        const spy_handle_msg = jest.spyOn(pattern, "_handleMsg");
        const event = dispatch_beforeunload();
        expect(spy_handle_msg).toHaveBeenCalledWith(event, "Really?");
    });

    it("doesn't interfere if there's no form", async function () {
        document.body.innerHTML = `
            <div class="pat-formunloadalert">
              <select name="aselect">
                <option value="1">1</option>
              </select>
            </div>
        `;
        const el = document.querySelector(".pat-formunloadalert");
        const pattern = await init_pattern(el);
        $("select", el).trigger("change");
        expect(pattern._changed).toEqual(false);
        expect(dispatch_beforeunload().defaultPrevented).toBe(false);
    });

    describe("destroy", function () {
        it("stops guarding the page", async function () {
            const pattern = await init_pattern();
            $("select", form).trigger("change");
            pattern.destroy();
            expect(dispatch_beforeunload().defaultPrevented).toBe(false);
        });

        it("stops listening for changes", async function () {
            const pattern = await init_pattern();
            pattern.destroy();
            $("select", form).trigger("change");
            form.querySelector("select").dispatchEvent(
                new Event("change", { bubbles: true }),
            );
            expect(pattern._changed).toEqual(false);
        });

        it("happens when the form is removed from the document", async function () {
            const pattern = await init_pattern();
            $("select", form).trigger("change");
            form.remove();
            // The lifecycle MutationObserver destroys the pattern asynchronously.
            await utils.timeout(1);
            expect(pattern.destroyed).toBe(true);
            expect(dispatch_beforeunload().defaultPrevented).toBe(false);
        });

        it("stops asking before its modal is closed", async function () {
            document.body.innerHTML = `
                <div class="modal">
                    <form class="pat-formunloadalert"><input name="a" /></form>
                </div>
            `;
            const modal = document.querySelector(".modal");
            const pattern = await init_pattern(document.querySelector("form"));
            $("input", modal).trigger("change");
            const confirm_spy = jest.spyOn(window, "confirm").mockReturnValue(false);

            const before_destroy = new Event("plone-modal-before-hide", {
                cancelable: true,
            });
            modal.dispatchEvent(before_destroy);
            expect(before_destroy.defaultPrevented).toBe(true);

            pattern.destroy();
            const after_destroy = new Event("plone-modal-before-hide", {
                cancelable: true,
            });
            modal.dispatchEvent(after_destroy);
            expect(after_destroy.defaultPrevented).toBe(false);
            expect(confirm_spy).toHaveBeenCalledTimes(1);
            confirm_spy.mockRestore();
        });
    });
});
