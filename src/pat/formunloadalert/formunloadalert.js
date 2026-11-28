import $ from "jquery";
import { BasePattern } from "@patternslib/patternslib/src/core/basepattern";
import mockup_parser from "@patternslib/patternslib/src/core/mockup-parser";
import registry from "@patternslib/patternslib/src/core/registry";
import _t from "../../core/i18n-wrapper";

const defaults = {
    message: _t("Discard changes? If you click OK, any changes you have made will be lost."), // prettier-ignore
    // events on which to check for changes
    changingEvents: "change keyup paste",
    // fields on which to check for changes
    changingFields: "input,select,textarea,fileupload",
};

// The Mockup parser keeps existing configurations working, e.g. camelCase
// keys in the ``key: value`` syntax.
export const parser = {
    parse(el, options) {
        return {
            ...defaults,
            ...mockup_parser.getOptions(el, "formunloadalert", options),
        };
    },
};

// Namespace for the jQuery event handlers.
const jquery_ns = ".pat-formunloadalert";

class Pattern extends BasePattern {
    static name = "formunloadalert";
    static trigger = ".pat-formunloadalert";
    static parser = parser;

    _changed = false; // whether a field was changed
    _suppressed = false; // whether or not warning should be suppressed

    init() {
        // if this is not a form just return
        if (this.el.tagName !== "FORM") {
            return;
        }

        // jQuery handlers, as other patterns trigger these events via jQuery,
        // which native event listeners do not receive. E.g. pat-plone-modal
        // submits the form via jQuery.
        const changing_events = this.options.changingEvents
            .split(/\s+/)
            .filter(Boolean)
            .map((event_type) => `${event_type}${jquery_ns}`)
            .join(" ");
        $(this.el).on(changing_events, this.options.changingFields, () => {
            this._changed = true;
        });
        $(this.el).on(`submit${jquery_ns}`, () => {
            this._suppressed = true;
        });

        // A failed submit in a pat-plone-modal saved nothing.
        this.add_event_listener(
            this.el,
            "plone-modal-submit-failed",
            "submit-failed",
            () => {
                this._suppressed = false;
            },
        );

        // Ask before a pat-plone-modal with this form is closed. See ADR 0007.
        const modal_el = this.el.closest(".modal");
        if (modal_el) {
            this.add_event_listener(
                modal_el,
                "plone-modal-before-hide",
                "modal-before-hide",
                (e) => {
                    const message = this._unsaved_message();
                    if (message && !window.confirm(message)) {
                        e.preventDefault();
                    }
                },
            );
        }

        // The window outlives the form. This listener is removed when the
        // pattern is destroyed, which happens automatically when the form is
        // removed from the document, e.g. after its modal closed.
        this.add_event_listener(window, "beforeunload", "beforeunload", (e) => {
            this._handleUnload(e);
        });
    }

    destroy() {
        if (this.destroyed) {
            return;
        }
        super.destroy();
        $(this.el).off(jquery_ns);
    }

    _unsaved_message() {
        // The message to warn with, or undefined. A submit suppresses the
        // warning once.
        if (this._suppressed) {
            this._suppressed = false;
            return undefined;
        }
        if (this._changed) {
            return this.options.message;
        }
    }

    _handleUnload(e) {
        const msg = this._unsaved_message();
        if (msg) {
            this._handleMsg(e, msg);
            $(window).trigger("messageset");
        }
        return msg;
    }

    _handleMsg(e, msg) {
        const event = e || window.event;
        // A native beforeunload listener must call preventDefault to make the
        // browser ask. returnValue is for older browsers.
        event?.preventDefault?.();
        if (event) {
            event.returnValue = msg;
        }
    }
}

registry.register(Pattern);

export default Pattern;
export { Pattern };
