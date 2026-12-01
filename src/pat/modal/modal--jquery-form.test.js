import $ from "jquery";
import Modal from "./modal--implementation";

// Unlike modal--implementation.test.js, this test does not mock jquery-form:
// it checks that the real plugin works with the jQuery 4 of mockup and
// submits the form of a modal with $.ajax.
//
// Jest loads the CommonJS build (`main`), which exports a factory instead of
// registering the plugin. webpack loads the ES module build (`module`),
// which registers on the imported jQuery by itself.
describe("modal form submit with jquery-form", function () {
    let $el;
    let ajax;

    beforeAll(async function () {
        (await import("jquery-form")).default(window, $);
    });

    const html = `
        <div>
          <h1>Rename</h1>
          <div id="content">
            <form action="/rename" method="post">
              <input type="text" name="title" value="New title" />
              <div class="formControls">
                <button type="submit" name="form.button.Save" value="Save">Save</button>
              </div>
            </form>
          </div>
        </div>`;

    beforeEach(function () {
        $el = $("<div/>").appendTo("body");
        ajax = jest.spyOn($, "ajax").mockImplementation(function (options) {
            const xhr = $.Deferred();
            options.success("<html><body><div id='content'>Saved</div></body></html>", "success", xhr);
            return xhr;
        });
    });

    afterEach(function () {
        ajax.mockRestore();
        $(".modal-wrapper, .modal-backdrop").remove();
        $el.remove();
    });

    it("registers $.fn.ajaxSubmit on jQuery 4", function () {
        expect($.fn.jquery).toMatch(/^4\./);
        expect(typeof $.fn.ajaxSubmit).toBe("function");
        expect(typeof $.fn.ajaxForm).toBe("function");
    });

    it("submits the fields and the clicked button", async function () {
        const modal = new Modal($el, { html: html });
        modal.show();
        $(".pattern-modal-buttons button", modal.$modal).trigger("click");
        // handleFormAction awaits the dynamic import of jquery-form.
        for (let i = 0; i < 100 && ajax.mock.calls.length === 0; i++) {
            await new Promise((resolve) => setTimeout(resolve, 0));
        }
        expect(ajax).toHaveBeenCalledTimes(1);
        const options = ajax.mock.calls[0][0];
        expect(options.url).toBe("/rename");
        expect(options.type.toUpperCase()).toBe("POST");
        expect(options.timeout).toBe(5000);
        const data = new URLSearchParams(options.data);
        expect(data.get("title")).toBe("New title");
        expect(data.get("form.button.Save")).toBe("Save");
    });
});
