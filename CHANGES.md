# Changelog

## [5.7.0-alpha.4](https://github.com/plone/mockup/compare/5.7.0-alpha.3...5.7.0-alpha.4) (2026-12-02)

### Features

- **pat-contentbrowser:** show the workflow state of an item as a colored dot ([11f90a7](https://github.com/plone/mockup/commit/11f90a7778623fe5ea073c416f30bd90df4646dc))

    Items which are not published get a dot in the color of their workflow state.
    In the item list the dot is at the end of the row, in the preview and on the
    selected items it is in front of the text. The tooltip and the accessible
    name of the dot contain the translated id of the state.

    The color comes from the theme variable `--plone-state-<review_state>`.
    States without such a variable get a neutral ring. Items also get the CSS
    class `state-<review_state>`.

    The new option `unmarkedReviewStates` lists the states without a dot. The
    default is `["published", "external"]`.

    Refs #1664

    closes [#1664](https://github.com/plone/mockup/issues/1664)

### Bug Fixes

- **bundle:** let Svelte inject the component styles for reproducible builds ([66f80b6](https://github.com/plone/mockup/commit/66f80b610d2ff1095520fd29c2598cc4d819e6c4))

    With emitCss, svelte-loader imports the styles of a component as a
    virtual module which is named after the absolute path of the file and
    a counter in compile order. Both end up in the ids of the content
    browser chunks, so the bundle differed between machines and even
    between two builds in the same directory.

    Svelte now injects the styles itself, as the development build already
    does. The style elements are appended to the head instead of inserted
    at its beginning, the computed styles of the content browser stay the
    same.

- **bundle:** use relative config.entry path to ensure reproducable builds on different machines. ([c5813ab](https://github.com/plone/mockup/commit/c5813ab436443f2bd29e5bc3fb54e3ddd5dbb6fb))
- **core:** don't use error pages as icons and retry failed icon loads ([ff5e30f](https://github.com/plone/mockup/commit/ff5e30fa28117b9532e717210473acb8a9799b49))

    resolveIcon used any answer of @@iconresolver as the icon, also the body
    of an error or login page. An icon now needs a successful response with
    SVG markup.

    A network error, timeout or server error was cached as an empty icon
    for the rest of the page. Such an icon is now loaded again by the next
    call. Icons which are found or do not exist stay cached.

- **jest:** Invalidate the Svelte transformer cache on compiler updates. ([aafe4fc](https://github.com/plone/mockup/commit/aafe4fcbb012d2ccbdb556d5982500d0851624a8))

    The cache keys of the Jest Svelte transformers only included the source
    and file name. After updating Svelte, Jest kept serving components
    compiled by the old compiler, which failed against the new runtime with
    errors like "Cannot read properties of undefined (reading 'call')".

    The cache keys now also include the Svelte and Babel versions, the
    transformer code and the Jest config.

- **pat-backdrop:** do not add listeners on repeated init, add destroy ([92c7622](https://github.com/plone/mockup/commit/92c7622162a9df82fc951f0a3327d4348ecfbb0f))

    Every init() call added another document keydown and backdrop click
    handler. The modal creates a new backdrop on every show, and
    utils.Loading called init() again on every show(), so the handlers
    piled up. The handlers now use a per-instance event namespace and are
    replaced on init(). The new destroy() removes them.

    utils.Loading.show() no longer re-initializes the backdrop. It set
    closeOnClick and closeOnEsc as properties on the backdrop instance,
    which nothing read. The closable argument stays and still has no effect.

- **pat-contentbrowser:** browse and upload on physical paths only ([21a47b4](https://github.com/plone/mockup/commit/21a47b4d0dccef1ffc63435138a5656663ab3492))

    The current path was a physical path on the home level and a path
    relative to the navigation root of the vocabulary after a click. Every
    place which needed it had to guess which of the two it got: the upload
    URL named the site twice on the home level and ended in a 404, and a
    folder with the id of the site could not be opened.

    The browser now keeps physical paths only. Every vocabulary request asks
    for getPath, which plone.app.content delivers next to the relative path.
    The upload goes to the URL the vocabulary tells for the folder which is
    shown; rootUrl with the path below rootPath is the fallback. So a
    rootPath below the site uploads into the right folder too.

    Vocabularies which do not deliver getPath keep the former guess, now in
    one place.

- **pat-contentbrowser:** clean up on destroy and guard against a removed target ([5e35b63](https://github.com/plone/mockup/commit/5e35b631602ae081604056eb8b98912d0de34dee))

    When a JS framework host unmounts the content browser after a selection, the
    Svelte app kept running and writing selection state into an input that had
    already been removed.

    - destroy() now unmounts the Svelte app (so its reactive effects stop) and
      removes the browser node
    - setNodeValue() bails out when the target input node is gone

- **pat-contentbrowser:** destroy Sortable on unmount ([768a72a](https://github.com/plone/mockup/commit/768a72ae12ecdb8ae41517a649cc9515594126ea))

    Adds tests for the dragged order of the selection.

- **pat-contentbrowser:** do not duplicate the search results ([51b3b87](https://github.com/plone/mockup/commit/51b3b87decfacf11b1caecb78433102ca2ecab2d))

    In search mode the items were listed twice after the browser was closed
    and opened again, and once more with each further time. The store
    appended every result with the same search term as the next batch, also
    the first page loaded again.

    The first page now always replaces the list, and only the batch which
    follows the loaded ones is appended. Closing the browser no longer loads
    the search results again, and a search for the unchanged term does not
    ask the server.

    Fixes #1683

    closes [#1683](https://github.com/plone/mockup/issues/1683)

- **pat-contentbrowser:** don't fire change while rendering the initial selection ([2ae9d77](https://github.com/plone/mockup/commit/2ae9d77675dd595566ea14c021b83a56afd4d096))

    The selected-items effect wrote the initial value back to the input on mount
    and dispatched a change event for it, so pat-formunloadalert marked every
    untouched form with a content browser field as edited and warned when
    leaving the page.

    Only write and dispatch when the value actually differs.

- **pat-contentbrowser:** don't mount a widget destroyed or removed while it loads ([2369eab](https://github.com/plone/mockup/commit/2369eabd302cf61bddf490dcd4d35b9b374c1fad))

    A JS framework host can unmount a reference widget while its pattern
    still awaits the lazy imports, or while the selected items still load.
    init() then mounted the app beside an input that was gone, and the
    selected items wrote into a destroyed component.

    - init() stops after the imports when the pattern was destroyed or its
      input is no longer in the document
    - init() releases the input when the pattern was destroyed before init()
      ran, or when its input was removed while it loads, so that a new
      instance can mount on it
    - SelectedItems stops after loading the selection when it was destroyed
      meanwhile, and unmounts the item components it mounted
    - destroy() shows the input again

- **pat-contentbrowser:** fit the browser into a narrow window ([ebfb976](https://github.com/plone/mockup/commit/ebfb976eafc6824a1b726fbda82805e5d06647b7))

    The sheet kept a minimum width of 450px and the upload form one of 540px,
    so a phone clipped their left part: the search field, the item icons and
    the start of each title. The sheet now ends at the window's bottom edge
    instead of at 100vh, which reaches below a phone browser's toolbar.

- **pat-contentbrowser:** keep a dragged order when items are added or removed ([0618053](https://github.com/plone/mockup/commit/06180530d9c5320fb76c81cdfcfbb1e801d04ed0))

    Dragging a selected item only moved its node and wrote the new order to
    the input; the selectedItems store kept the old one. The next add or
    remove wrote the store's order back, so the reorder was lost while the
    list still showed it.

    Put the dragged node back and reorder the store instead, and let Svelte
    move it. Create the Sortable instance once instead of on every change.

- **pat-contentbrowser:** keep unresolved icons from widening a column ([cfa41a7](https://github.com/plone/mockup/commit/cfa41a78f1a42a5949ea4a1e725205656d54b3b0))

    Opening a folder on an iPhone scrolled the columns past their end: the
    sheet looked empty until you swiped back.

    An icon which is not resolved yet is an empty <svg> of 300x150px. In the
    toolbar of a new column it sticks out of the 320px column, and the
    browser scrolls to the end just then. Measured in Safari on an iPhone 17
    simulator, the scroll width is 976 instead of 639 at that moment. Safari
    scrolls to 576 and stays there when the icons arrive and the maximum
    drops to 239. Chromium ends at the maximum.

    Unresolved icons now have a size of 1em. Resolved icons carry a viewBox
    and are not touched.

- **pat-contentbrowser:** make the browser usable from the keyboard ([daf1464](https://github.com/plone/mockup/commit/daf14641797d21c7777e6fdac815e9a69b49bf72))

    - A content item swallowed every key, Tab included, so the focus could
      not leave the list. It now only answers the keys it handles.
    - Each column is one tab stop, its current or first item, instead of a
      positive tabindex per item.
    - The upload and home buttons fired on any keydown, Tab included. They
      act on activation only.
    - Opening the upload form moves the focus to its Browse button.
    - Escape closes the browser from anywhere inside it, and the closed
      browser hands the focus back to the button that opened it.

- **pat-contentbrowser:** replace a single selection with an upload in one change ([57d9550](https://github.com/plone/mockup/commit/57d9550934d2f312fec3f014ebd8a552b4f96429))

    With maximumSelectionSize 1 an upload emptied the selection first, which
    fired a change without a value: a host read it as the item being removed.
    The upload now replaces the selection in a single change.

- **pat-contentbrowser:** scroll to the preview once it is rendered ([1d3b446](https://github.com/plone/mockup/commit/1d3b446f0b084c61b30dee261183f03b75093ee2))

    Clicking an item scrolled to the right before its preview column existed,
    so with the columns filling the window - on a phone from the first folder
    on - the preview and its select button stayed past the window edge.

- **pat-contentbrowser:** scroll to the upload form once it is rendered ([3050396](https://github.com/plone/mockup/commit/305039633edda75d492b42794e0a648be6abdcd1))

    upload() scrolled to the right before the upload column existed, so in
    deep folders the column stayed clipped past the window edge.

- **pat-filemanager:** Unmount the app when the pattern is destroyed. ([391ca4b](https://github.com/plone/mockup/commit/391ca4b839a6da2964b7f523476601942dd6d0a4))

    The pattern had no destroy method, so its Svelte app kept running after the
    pattern was destroyed, e.g. automatically by BasePattern when the element
    is removed from the document. Unmount it on destroy, and do not mount it
    if the pattern was destroyed while the app was loading.

- **pat-formunloadalert:** ask again after a failed submit in a modal ([dec2fd4](https://github.com/plone/mockup/commit/dec2fd4c6c8adcf339e4e54a55ed712691c9706e))

    A submit sets the form as saved, so that the following page change or
    modal close does not ask. When the submit in a modal failed, nothing
    was saved, but closing the modal discarded the changes without asking.

    pat-plone-modal now dispatches a plone-modal-submit-failed event on the
    form when the submit fails, and pat-formunloadalert guards the form
    again.

    Ref: ADR 0007

- **pat-formunloadalert:** ask before closing a modal with unsaved changes ([ff92164](https://github.com/plone/mockup/commit/ff92164b4083092ae52eaf1111db44759b79ba3c))

    The pattern looked for a parent .plone-modal, which pat-plone-modal no
    longer renders. So it never asked when a modal with a changed form was
    closed. Its beforeunload handler also stayed after the modal was
    closed, and leaving the page still asked to discard the changes.

    pat-plone-modal now dispatches a cancelable plone-modal-before-hide
    event on the modal element before it hides. pat-formunloadalert listens
    to it and keeps the modal open if the user does not confirm. Its
    beforeunload handler removes itself once the form is not in the
    document anymore.

    Ref: ADR 0007

- **pat-modal:** do not use the buttons of a multi widget on enter ([dd00698](https://github.com/plone/mockup/commit/dd006988b5a4cc12cb724e056dfc162bf2986b84))

    On enter in a form field, the modal clicks the first submit button of
    the form. In a form with a multi widget, like the edit form of a
    registry record with a list or dict value, that was the add button of
    the multi widget, which comes before the buttons of the form. Enter
    added a row instead of saving the form.

    Enter now clicks the first submit button outside of the buttons of a
    multi widget. If the form has no other submit button, it still clicks
    the first one of the multi widget.

- **pat-modal:** only place submit buttons in the footer ([b988a2f](https://github.com/plone/mockup/commit/b988a2f17b488528798ad82e7d29bc18a2a10b3e))

    The default of the buttons option selected all buttons of the
    formControls, also those of the type button or reset. The modal moved
    them to its footer and submitted the form on a click, which closed the
    modal.

    Only submit buttons are selected now: input[type="submit"] and buttons
    which are not of the type button or reset. pat-registry, which sets its
    own buttons selector, uses the same restriction.

    Ref: ADR 0004

- **pat-modal:** submit with a submit button on enter ([a93c7cd](https://github.com/plone/mockup/commit/a93c7cdac5fa917e5b5d0fda120c9b3947f149f0))

    On enter in a form field, the modal clicks the first submit button of
    the form. The selector for buttons without a type was button:not(type),
    which matches all buttons, as no button is a "type" element. Enter
    clicked the first button of the form, also one of the type button or
    reset.

    The selector is now button:not([type]).

- **pat-navigationmarker:** Update every instance on navigation and remove the listener on destroy. ([5ec3d77](https://github.com/plone/mockup/commit/5ec3d7759acf48461c1184e6d7e132b40233a5a7))

    All instances registered the navigate listener under the same id, so each
    one replaced the listener of the previous one. Only the last instance on a
    page updated its marks after an ajax or history navigation. The listener
    was also never removed.

    Register the listener with the instance scoped add_event_listener from
    BasePattern, which also removes it when the pattern is destroyed.

- **pat-plone-modal:** accept window function names for onTimeout and onError ([609ac65](https://github.com/plone/mockup/commit/609ac650aa587c562b6fbe8e2eda007b922f36a3))

    The README documents that onError can be the name of a function at
    window level, which is the only way to set it in a JSON configuration.
    That worked only for a form submit. For loading a link or an ajax
    modal, and for onTimeout everywhere, a string was called directly and
    threw a TypeError, so neither the handler ran nor was the error event
    emitted.

    All of them go through callHandler now, which looks up a string at
    window level.

- **pat-plone-modal:** close only the topmost modal on ESC or backdrop click ([9d75878](https://github.com/plone/mockup/commit/9d758786ff9faefdafbdf0e759871c7619baf356))

    With stacked modals on the same backdrop element, one ESC or one
    backdrop click closed all of them. All modals listened to the hidden
    event of the shared backdrop element.

    The modal now handles ESC and backdrop clicks itself and only closes
    the topmost open modal. Its backdrop only draws. The options
    backdropOptions.closeOnEsc and closeOnClick keep their meaning.

    The ESC and resize listeners are bound per modal when it is shown and
    removed when it is hidden, so opening and closing modals no longer
    adds listeners. The old ESC handler compared the key with "Esc" and
    never fired.

    pat-backdrop no longer uses jQuery for its listeners. Its ESC listener
    on the document is registered with Patternslib's add_event_listener
    and checks e.key === "Escape". Its click listener is a plain listener
    removed with an AbortController, so it does not keep the backdrop
    element alive. jQuery-triggered keydown events do not reach these
    listeners anymore.

    Ref: ADR 0006

- **pat-plone-modal:** close the modal when loading it fails ([1a5f26b](https://github.com/plone/mockup/commit/1a5f26b1132524cf2554185a5b35af91da7c187a))

    When an ajax modal failed to load and actionOptions.onError or onTimeout
    was set, the modal was never closed. It stayed on the list of open
    modals and its backdrop stayed visible until the page was reloaded.
    Now the modal is closed in every error case.

- **pat-plone-modal:** count a loading modal as open ([2391e36](https://github.com/plone/mockup/commit/2391e3675e575314c94ffba60abebde653ea50f8))

    When a modal opened a second, ajax-loaded modal, ESC during loading
    closed the modal below, and its hide removed the shared backdrop and
    the spinner of the loading modal. A modal now counts as open from the
    start of show(), so ESC does nothing while the topmost modal loads, and
    a modal below keeps the shared backdrop when it is hidden.

    The ESC and resize listeners on document and window are now registered
    with Patternslib's add_event_listener under per-instance ids instead of
    jQuery namespaces. Registering the same id replaces the old listener,
    so they are also bound only once if a modal is shown again without
    being hidden.

    Ref: ADR 0006

- **pat-plone-modal:** Do not close the modal on inside clicks with loadLinksWithinModal: false. ([395d596](https://github.com/plone/mockup/commit/395d59626264cff74d6890b44486e9cd25376bcb))

    Without loadLinksWithinModal, clicks inside the modal bubble up to the
    wrapper, whose close on click handler canceled them and closed the modal.
    Let the wrapper handler ignore clicks from within the modal - these are
    handled by the modal's own close on click handler.

    Ref: ADR 0002

- **pat-plone-modal:** Do not close the modal on jQuery triggered clicks from within it. ([be82ad6](https://github.com/plone/mockup/commit/be82ad633b173c76df18ee18fca1b69d7b9ab6a5))

    With loadLinksWithinModal: false, a click triggered via jQuery from inside
    the modal - e.g. by the Enter key handler on the first submit button of a
    form - bubbled up to the wrapper without an event path. The wrapper
    handler canceled the click and closed the modal. Now it checks if the
    modal contains the target for such clicks.

    Ref: ADR 0002

- **pat-plone-modal:** Do not close the modal when a drag ends outside of it. ([ed742c4](https://github.com/plone/mockup/commit/ed742c45b31027055be744c7768efbc89ff1e08c))

    When selecting text inside the modal and releasing the mouse button
    outside of it, the browser dispatches the click event on the common
    ancestor - the modal backdrop area or the wrapper - which closed the
    modal. Now the mousedown position is remembered and a click does not
    close the modal if the mousedown happened inside of it.

    Ref: ADR 0001

- **pat-plone-modal:** Do not close the modal when a drag starts outside and ends inside of it. ([9ef82fc](https://github.com/plone/mockup/commit/9ef82fc7fb3ca432dac09aa71c1532892d74b6ab))

    Also track mouseup inside the modal content, so that pressing the mouse
    button on the backdrop and releasing it inside the modal does not close
    the modal.

    Ref: ADR 0001

- **pat-plone-modal:** Do not register the close on click handler twice. ([99ea1a6](https://github.com/plone/mockup/commit/99ea1a635f0203c21b7027169f1459f63dae055f))

    activateFocusTrap already removed a previously registered keydown handler
    before adding a new one, but always added a new click handler. Calling it
    twice on the same modal element resulted in hide being called twice per
    click outside the modal. Store the click handler and remove it before
    registering it again, like it is done for the focus trap handler.

- **pat-plone-modal:** Do not run hide twice when closing the modal. ([f53fa34](https://github.com/plone/mockup/commit/f53fa34e77b4769fba5d73328d7f394215fb40c6))

    hide() hides the backdrop, whose "hidden" handler called hide() again
    because the removed modal still had the active class. This emitted the
    hide and hidden events twice and focused the trigger element twice.
    Remove the active class from the modal before hiding the backdrop.

- **pat-plone-modal:** hide backdrop if non visible modal is present ([a79861c](https://github.com/plone/mockup/commit/a79861c9c310a0d9c1379bdffffcf8c1f8e9a105))

    Before this commit, if there was a modal anywhere in the page, even if
    not shown, the backdrop would not be removed after the modal was
    closed. For example, a hidden Bootstrap modal kept the backdrop and
    the modal-open class on the body, which also prevented scrolling.

    Now only open modals - those with the active class, "show" by
    default - keep the backdrop.

- **pat-plone-modal:** hide the backdrop per backdrop element ([c0435d8](https://github.com/plone/mockup/commit/c0435d89d419a8b4cf0e784f8fa9ec8d256e1377))

    When a modal was closed while another modal was open, the backdrop was
    kept, even if the other modal used a different backdrop element. That
    backdrop then stayed visible after all modals were closed.

    Now a closed modal hides its backdrop unless another open modal uses
    the same backdrop element. The modal-open class on the body is still
    removed only when no modal is open anymore.

- **pat-plone-modal:** Improve close on click behavior. ([78991bd](https://github.com/plone/mockup/commit/78991bd7d65c9becbde3a95919cceafebb191f21))

    With the closeOnClick option activated (the default), a click outside the modal closes it. If a click was done on an element which is immediately replaced, the closeOnClick inside modal detection could fail. The new algorithm prevents that by searching within the node tree at the time, the element was clicked.

- **pat-plone-modal:** reset the hide confirmation also with other modals open ([6091afc](https://github.com/plone/mockup/commit/6091afc20f952c6aa4c75e604b6bb0d3f1700ba9))

    The confirmation message set by pat-formunloadalert was only reset when
    no other modal was open. With another modal open, the confirmed message
    stayed and the next close of the modal asked again, even without
    unsaved changes. Now it is reset as soon as the user confirmed.

- **pat-plone-modal:** show a failed submit as error, a timeout as warning ([6c8ba7c](https://github.com/plone/mockup/commit/6c8ba7c3b9935c6d1b70e9ba8d51d4197a701c68))

    After a timeout the request may still have been processed, so the
    modal shows a warning that asks the user to check this before
    submitting again. Other failures are shown as error, with the classes
    statusmessage-error and alert-danger:

    - an error response, with its HTTP status, e.g.
      "(500 Internal Server Error)". The response body is not shown.
    - no response at all, e.g. when the network is down.
    - a response which could not be read.

    An aborted request shows nothing, it was aborted on purpose. The
    message is placed in the prepend area of the modal, with the other
    portal messages.

    Ref: ADR 0005

- **pat-plone-modal:** show a warning when a form submit fails ([3645b8c](https://github.com/plone/mockup/commit/3645b8c2eb666a065e61afe6f995ff2fd270163b))

    When the server returned an error or did not respond within the
    timeout, the modal only logged "error happened ... do something" to
    the console. The user kept waiting on the form without any feedback,
    for example on the login form when the database is read-only.

    Without onError or onTimeout the modal now shows a warning above the
    form, one for a timeout and one for an error response. The form stays,
    so the user can try again; the next submit removes the warning.

    onTimeout is called with ($modal, xhr, errorStatus) now, as it is
    when loading a link or an ajax modal times out. Function.apply got
    them as separate arguments instead of an array, so it was called
    without any.

    The README documents timeout and onTimeout and has an example with a
    form submit that fails.

    Refs #1363

    closes [#1363](https://github.com/plone/mockup/issues/1363)

- **pat-plone-modal:** Track the pointer state in the capture phase. ([74b8ce9](https://github.com/plone/mockup/commit/74b8ce9bbe34d4eb7aca1155c0c221e2c15ac690))

    Controls within the modal which stop the propagation of mousedown or
    mouseup - like the tag remove button of select2 - hid these events from
    the wrapper's bubbling listeners. A drag from such a control to the
    backdrop area then closed the modal. Register the listeners natively in
    the capture phase instead.

    Ref: ADR 0001

- **pat-querystring:** keep the focus in the list when a criterion is removed ([cf5e792](https://github.com/plone/mockup/commit/cf5e792b7afc9c8aa998b85c54c8aaae9e1315be))

    The focused remove button went away with its row and the focus fell
    back to the body. It moves to the remove button of the row which takes
    the place of the removed one.

- **pat-querystring:** make the criterion's remove a button ([462d36e](https://github.com/plone/mockup/commit/462d36ee19623c4ad452c87cf9318a3a2e7e826d))

    - the remove was a div with a click handler: the keyboard could not
      reach it and a screen reader did not announce it
    - a button with the label "Remove criterion" takes the Tab key and
      Enter or Space
    - its focus outline is no longer switched off

- **pat-registry:** keep the modal open for the buttons of a multi widget ([3d3b4a3](https://github.com/plone/mockup/commit/3d3b4a36135ecc8d5c1bc967eca62600ca45d436))

    The edit form of a record with a list or dict value has the buttons of
    the multi widget (add, remove) in a formControls element. The modal took
    them for form actions like save: it moved them to its footer and closed
    after the answer, so a value could not be added in the modal.

    The buttons now stay in the form, and the answer to them is shown in the
    modal. The listing is only loaded again after save.

    The edit links no longer get the class pat-modal. The modal is created
    directly from the implementation of pat-plone-modal, the class named a
    pattern which is not used here.

- **pat-select2:** Also dispatch a bubbling focusout event on select2-blur. ([f0bd120](https://github.com/plone/mockup/commit/f0bd120a56c5468611a72e8e075e7ce3c9d00b5a))

    pat-validation now uses event delegation on the document and listens for
    focusout instead of blur. Keep dispatching blur for Patternslib <= 9.11.

- **pat-tinymce:** Enable the resize handle explicitly in the i18n test. ([c97ace6](https://github.com/plone/mockup/commit/c97ace6dd4815644cde5525468cff572ddb40259))

    TinyMCE 8.11 detects touch devices with matchMedia("(any-pointer:fine)"),
    which never matches in the jsDOM matchMedia mock. On touch devices
    TinyMCE disables the resize handle by default, whose translated label
    the test checks.

- **pat-tinymce:** upgrade TinyMCE to 8.9.3 ([3753896](https://github.com/plone/mockup/commit/37538965f200034de3055cebad0b5efbe2afb5b2))

    TinyMCE 8.9.3 fixes a stored XSS in the media plugin: elements crafted
    through the data-mce-object attribute were created before they were
    sanitized (GHSA-mf2p-h6hf-fcwm, CVE-2026-116675). The versions from
    8.5.1 up to 8.9.2 are affected, and Plone enables the media plugin by
    default.

    8.9.3 contains nothing but this fix. This closes Dependabot alert 374.

- **pat-upload:** keep the buttons on one line and hide empty queue controls ([e579274](https://github.com/plone/mockup/commit/e57927481df884761f2b5775e9b941429699ec25))

    - the Browse and Upload buttons take their intrinsic width, col-md-3 was
      too narrow for them in a small column and broke their labels
    - .upload-queue .controls no longer forces display: block, which
      out-specified the display: none that _showHideControls starts from, so
      the Upload button and progress bar showed with an empty queue
    - reduce the 4em gap above the previews to 1em

- **pat-upload:** keep the focus when the Browse button hides ([07d7acc](https://github.com/plone/mockup/commit/07d7acc873b204a1450432fe6ce27654c94360bd))

    With maxFiles reached the Browse row is hidden. A keyboard user who just
    chose a file there lost the focus to the page; it now moves on to the
    Upload button.

- **pat-upload:** line up the button rows and wrap in narrow containers ([621c04a](https://github.com/plone/mockup/commit/621c04a5ef3fe714b58e892fb68eea826a8a5af4))

    Shows the path selection before a file is queued again, breaks the
    preview row of a file cleanly and hides the queue controls in the
    template instead of the stylesheet.

### Technical Changes

- **core:** load the bootstrap-icons fallback from a CDN outside of Plone ([c003433](https://github.com/plone/mockup/commit/c003433855f3d3696ee2d64d5ca1e26c9098ee26))

    A Plone site keeps serving the fallback icons itself, from
    ++plone++bootstrap-icons. Without Plone, e.g. in the demo, they now come
    from jsdelivr, pinned to the installed bootstrap-icons version.

    This removes the copy of all 2078 icons from dist, which a Plone build
    would have shipped next to the icons Plone already serves.

- **core:** resolve the bootstrap-icons fallback via fetch ([44a9de2](https://github.com/plone/mockup/commit/44a9de281cd595d2f31231f875b4755c372504f9))

    core/utils.js resolved the icon fallback with a templated
    import(`bootstrap-icons/icons/${name}`), which webpack turned into a lazy
    context over all 2078 icons: ~65KB of filename→chunkid map inside the eager
    patterns chunk, ~60KB of the chunk→hash runtime map in bundle.min.js, and
    ~2000 tiny chunk files in dist — parsed on every page for a fallback that is
    almost never hit.

    Resolve the fallback by fetching the icon resource URL from iconmap.json
    instead (Plone already serves every bootstrap icon as a static resource),
    keeping the same return shape (SVG markup string) for callers. Removes the
    icon context entirely: the dist chunk count drops from ~3578 to ~1469 files
    and bundle.min.js shrinks by ~80KB.

- **pat-contentbrowser:** lazify the svelte runtime in pattern registration ([5f341ac](https://github.com/plone/mockup/commit/5f341ace6c296795c29aec4df67be8af3257e4fd))

    The registration module statically imported the svelte runtime
    (import { mount } from "svelte") and @plone/registry, even though the
    .svelte apps themselves are already loaded through dynamic imports. That
    pulled the whole runtime (~110KB min) into the eager patterns chunk, loaded
    on every page whether or not a content browser is on it.

    Move the svelte import into the dynamic-import path already present in
    init(), next to the existing await import("./src/App.svelte"), and the
    @plone/registry import into register_default_components().

- **pat-contentbrowser:** share test helpers and parametrise the scroll test ([b30b8ff](https://github.com/plone/mockup/commit/b30b8ffeba334c499414ef877b98ed689d57e111))

    The tests of the content browser each had their own item factory,
    vocabulary mock, waitFor and jsdom stubs. They live in test-helpers.js
    now, and the scroll tests for the preview and the upload form are one
    parametrised test.

- **pat-contentbrowser:** wait for the upload column with tick() ([cef8749](https://github.com/plone/mockup/commit/cef87493d1c2de14a3805851a9eb1f90e9549959))

    upload() waited with a timeout before it looked up the upload column. tick() is what scrollToRight() waits for as well.

- **pat-filemanager:** lazify the svelte runtime in pattern registration ([520123f](https://github.com/plone/mockup/commit/520123fa72a7335d5dfae2836e855b55fa38c037))

    Same as for pat-contentbrowser: the registration module statically imported
    the svelte runtime, putting it in the eager patterns chunk on every page.
    Move the import into the dynamic-import path already present in init(),
    next to the existing await import("./src/App.svelte").

- **tests:** Poll for results instead of fixed waits in relateditems tests. ([65a1f85](https://github.com/plone/mockup/commit/65a1f85bdace67a9b8842656c196e91d61158afd))

    The sinon fake server answers via timers, so a fixed 50ms wait before
    asserting the result count is fragile when the whole suite runs in
    parallel workers. Poll for the expected count instead; the assertions
    stay unchanged.

### Maintenance

- @patternslib/dev upgrade - ignore stats.json and stats.html. ([4c39bf5](https://github.com/plone/mockup/commit/4c39bf55226675c0829fb6c7979b4cdeee05c7cb))
- @patternslib/dev upgrade - remove build:stats script in favor of make stats.json. ([f208f6d](https://github.com/plone/mockup/commit/f208f6d3ded5d934541cfd001caba1ab79e18b07))
- Add docs/adr directory for future ADR / Architecture Decision Records. ([5ef57a9](https://github.com/plone/mockup/commit/5ef57a9cc1538959808ba44bbac0751030b43e2f))
- **bundle:** Add babel-loader as a direct devDependency. ([364aa17](https://github.com/plone/mockup/commit/364aa17ea9e4114264c444a5d3d4f9138c9e1aeb))

    The webpack configuration uses babel-loader for its own rules for TypeScript
    and Svelte modules. So far it was only available as a dependency of
    @patternslib/dev via the shamefully-hoist setting, which fails when
    @patternslib/dev is linked or not hoisted.

- **bundle:** update transitive dependencies with security fixes ([5f89ec2](https://github.com/plone/mockup/commit/5f89ec25f245e3f6de563f93c0d2198165605700))

    Refreshes the lockfile for transitive dependencies whose patched
    versions fit the ranges their parents declare. package.json does not
    change.

    - dompurify 3.4.15 to 3.4.18
    - devalue 5.9.2 to 5.9.4
    - shell-quote 1.10.0 to 1.12.0
    - markdown-it 14.3.2 to 14.3.3
    - launch-editor 2.14.1 to 2.14.2
    - source-map-js 1.2.1 to 1.2.2
    - qs 6.16.0 to 6.17.1
    - fast-uri 3.1.8 to 3.1.9
    - undici 7.29.0 to 7.30.1, through release-it 21.1.0 to 21.1.2, which
      pins it and brings newer @inquirer packages along

    All but dompurify and devalue are build, docs and release tooling.

    Together with the upgrade of @plone/registry this closes 36 of the 44
    open Dependabot alerts. The patched versions of the remaining ones do
    not fit the ranges of jest, eslint and release-it (glob, minimatch,
    basic-ftp), or there is none (showdown, deepmerge, select2 3.x).

- **bundle:** upgrade @plone/registry to 3.2.0 ([03f8a9d](https://github.com/plone/mockup/commit/03f8a9dcc3f36a60285f7f224495527d74b96675))

    The breaking changes of the new major version are in the add-on
    loaders for Volto, which mockup does not use. `registerComponent` and
    `getComponent`, as used by pat-contentbrowser, are unchanged.

    It depends on tmp 0.2.6 and glob 14, which have the fixes for the open
    security advisories of these two runtime dependencies.

    Add-on bundles share the registry as a module federation singleton.
    One which still requires 2.x gets this version and webpack logs a
    version warning for it.

- **docs:** Use the make targets of @patternslib/dev for the bundle analysis. ([42d90a5](https://github.com/plone/mockup/commit/42d90a5a8da69e47a53d36f0f0403d707566306e))

    The `build:stats` script was removed in favor of `make stats.json`.

- Let pnpm trust [@patternslib](https://github.com/patternslib) packages. ([062c6c8](https://github.com/plone/mockup/commit/062c6c8ef47cf2195c96971ddce2aafc884e5c4f))

    @patternslib projects are close to the Plone community and can be
    trusted. Often a fix in @patternslib/dev or @patternslib/patternslib is
    done to fix a Problem in Mockup, so we need up-to-date releases.

- **Makefile:** Add build, watch and serve-webpack targets and remove duplicated ones. ([b9c2294](https://github.com/plone/mockup/commit/b9c229410b2a60617d51f3166388106f7f68ef6f))

    - Add the targets build, watch, build-plone and serve-webpack, so that
      the package manager does not have to be called directly. bundle-plone
      stays as an alias of build-plone.

    - Remove install, check and serve, which the Makefile of
      @patternslib/dev already defines. This gets rid of the "overriding
      commands" warnings for them.

    - Add a rule for the included base Makefile. On a fresh checkout make
      creates it by installing the dependencies and starts over, so that
      every target works right away.

    - Let every target install the dependencies first and make install the
      default goal.

    - Declare watch-plone and bundle-plone as phony, the target names were
      missing.

    - Use the new targets and npx pnpm throughout the README, and add a
      section about the package manager with a note on how to disable
      corepack.

- **Makefile:** Print a help when make is called without a target. ([7792a1f](https://github.com/plone/mockup/commit/7792a1f0cee9e892fd15d18361a078a8e431b3eb))

    - Add a help target which lists the most important targets and make it
      the default goal. The list moves there from the comment at the top.

    - Do not install the dependencies on a fresh checkout when only the help
      is asked for.

    - Mention it in the README.

- **Makefile:** Use npx instead of corepack. ([99cd3e5](https://github.com/plone/mockup/commit/99cd3e547618bd7a937c8d3e47cd113c37a208c8))

    - corepack is installing it's managed dependencies globally. With npx,
      we keep the dependencies locally.

    - pnpm uses the pinned version from `packageManager` from the second
      run on, once npx has downloaded the initial version.

    - We now can use `pnpm self-update` to update the `packageManager`
      version pin.

- **Makefile:** Use pnpm unlink recursive intead of defining potential linked repositories. ([2780eca](https://github.com/plone/mockup/commit/2780eca25a6f57aef59e1ddb62c2442376642f6a))
- Only build the docs on merge to master. ([41d2d37](https://github.com/plone/mockup/commit/41d2d37b5689a4b0eb70ecf37a269284377c86f7))

    Previously rebases and fresh commits on a branch were invoking the docs
    build on the gh_docs_deploy branch. This led to a huge amount of
    commits. To reduce that, let's only build docs when a PR is merged to
    master.

    Ref: ADR 0003.

- **pat-contentbrowser:** Rely on BasePattern for the destroy lifecycle. ([a2dc248](https://github.com/plone/mockup/commit/a2dc248a531bae685b732ffa8f542d11da6d1d04))

    BasePattern now skips init() for a pattern destroyed before it ran and
    destroys a pattern whose element was removed from the document. Remove the
    own destroyed check in init() and call super.destroy() first, returning
    early if the pattern was already destroyed.

    Initialize the patterns in the lifecycle tests via the constructor and
    events.await_pattern_init instead of calling init() directly, and test that
    the pattern is destroyed when its input is removed from the document.

- **pat-contentbrowser:** take the default of unmarkedReviewStates from the pattern options ([5da0010](https://github.com/plone/mockup/commit/5da001094460cc0476f0b038302529273a95e2de))

    The default was a constant in the utils. It is now with the other option
    defaults in App.svelte, and reviewStateColor only gets the list from the
    pattern options.

    The default can not be set in the parser: for an argument with a dash in its
    name, a camelCase key in JSON options loses against the parser default.

    A comma separated string is converted to a list.

- **pat-contentbrowser:** test the upload URL at the site root ([78c060c](https://github.com/plone/mockup/commit/78c060c37efbf8926d318871cf413c4ad27ab421))

    rootUrl is the URL of rootPath. Joining it with the physical path named
    the site twice (/plone/plone/@@fileUpload), which only acquisition
    resolved, and not on a site whose id is also a view name, like "plone".

    The upload URL is built from the folder's own URL now, so only the test
    is left here. It covers a site whose id shows in its URL.

- **pat-formunloadalert:** Convert to a class based BasePattern. ([982a58a](https://github.com/plone/mockup/commit/982a58a173e014f58c0344174e1e17bf5df85c8b))

    The pattern is now destroyed automatically when its form is removed from the
    document, which removes all of its event listeners. This replaces the
    workaround of the beforeunload listener, which removed itself once the form
    was not connected anymore. The listener on a parent modal is now removed
    too.

    Change and submit handlers stay jQuery handlers, because other patterns
    trigger these events via jQuery, e.g. pat-plone-modal submits the form via
    jQuery. They are now delegated, so fields added later are watched too.

    Options are still parsed with the Mockup parser, so existing configurations
    keep working.

    The instance is now available as el["pattern-formunloadalert"] instead of
    via jQuery data.

- **pat-plone-modal:** Add ADRs for the close on click behavior. ([3ec584b](https://github.com/plone/mockup/commit/3ec584ba34c353bf1b533ad5b5358a19fc687bd7))
- **pat-plone-modal:** Exclude the ADRs from the docs build, fix the pattern name. ([cac81b5](https://github.com/plone/mockup/commit/cac81b5425c8fba7867c92fba124c61e535b6b70))

    - Add docs/adr to .eleventyignore. The ADRs are repository records and
      were built as pages of the published documentation.
    - Use pat-plone-modal instead of pat-modal in the ADRs, to not confuse it
      with the modal pattern from Patternslib.
    - ADR 0001: Document that an inside click which is stopped by another
      handler leaves the pointer state set.

- **pat-search:** Convert to a class based BasePattern. ([5bdc80b](https://github.com/plone/mockup/commit/5bdc80b60ffaa1856d63b5fc1095d33b5d3b9e80))

    All event listeners are now registered with the instance scoped
    add_event_listener and removed when the pattern is destroyed. This also
    happens automatically when the search form is removed from the document.
    Before, e.g. the popstate listener on the window stayed forever.

- Remove jest-dom, as it is unused. ([1e7f411](https://github.com/plone/mockup/commit/1e7f411265dc797d6ea3cf41d73f47ec6aebe984))
- **tests:** Replace sinon with nise and Jest built-ins. ([065e1d7](https://github.com/plone/mockup/commit/065e1d794d0fdc918cb7e08b09623b56a9f16d56))

    Sinon 22 dropped its fake XHR server (sinon.fakeServer), which the tests
    use to answer jQuery Ajax requests. Use the standalone nise library,
    where the fake server comes from, with the same API. Replace sinon's
    fake timers and stubs with jest.useFakeTimers and jest.spyOn.

    Remove the sinon and @types/sinon devDependencies.

- Trust all packages from [@plone](https://github.com/plone) and [@patternslib](https://github.com/patternslib), which we own ourselves or have direct access to. ([1f60a12](https://github.com/plone/mockup/commit/1f60a12c3d31f233278164b853d23db3ca612f47))
- Update @patternslib/patternslib to 9.12.0-alpha.5 ([a1deea2](https://github.com/plone/mockup/commit/a1deea2513fe6cdf26c857c487a567bb5755b5e4))
- Update CI dependencies. ([4319104](https://github.com/plone/mockup/commit/4319104ae70257c8566bff0001cae3d851e30fa6))
- Update dependencies. ([a6b29d1](https://github.com/plone/mockup/commit/a6b29d1c9f3ddea05c53211b27f22b1331498bcb))
- Update pnpm. ([95fb1aa](https://github.com/plone/mockup/commit/95fb1aa740fd752c7fcbf67ea5024cc7808716f8))
- Upgrade dependencies. ([f09c9a8](https://github.com/plone/mockup/commit/f09c9a8f8bf44b14c855bcaef00eb2a80085db0c))
- **webpack:** Keep ResizeObserver loop notifications out of the dev server overlay. ([4ef806c](https://github.com/plone/mockup/commit/4ef806c19516c0f3968b0bd8a7c671afb082cb3f))

    Chrome reports a ResizeObserver whose callback resizes an observed element
    as "ResizeObserver loop completed with undelivered notifications." and
    delivers the rest in the next frame. react-aria popovers trigger it when
    they first open, and the dev server overlay then covers the page for a
    notification that breaks nothing. Every other runtime error still shows.

    Chrome does not log these notifications to the console, so the overlay
    filter warns about them instead of dropping them silently. The client
    settings from @patternslib/dev are spread into the new object instead of
    being replaced.

- **webpack:** Strip TypeScript in Svelte components natively and drop typescript. ([1ce928f](https://github.com/plone/mockup/commit/1ce928f19ce69740c03e4d6f7275ffaf9ac69295))

    TypeScript 7 has no JavaScript API, which svelte-preprocess needs for
  <script lang="ts">. The Svelte 5 compiler strips type annotations
  itself, so svelte-preprocess runs with typescript: false and the
  typescript devDependency is removed.
  
  Ref: ADR 0008


## [5.7.0-alpha.3](https://github.com/plone/mockup/compare/5.7.0-alpha.2...5.7.0-alpha.3) (2026-09-17)

### Bug Fixes

- **pat-structure:** Prevent datatables alerts in specific column layouts. ([bbfff28](https://github.com/plone/mockup/commit/bbfff284cbbca0f9e1bea3e84e2c66f1f31daeda))

- **pat-structure:** Scan rows when attached. ([c11fb38](https://github.com/plone/mockup/commit/c11fb384d013700698b7490223ae274cd4384727))

    Do a Patternslib registry scan on rows when they are attached to the
    document and not when they are created. This allows the Patternslib
    parser to pick up parent Pattern configurations. A common way is to
    define global Pattern options on the document body.

### Technical Changes

- **core:** restrict the formatjs locale-data context to base languages ([3b8878b](https://github.com/plone/mockup/commit/3b8878b442269854154d3434678c44cce28249b8))

    core/intl-loader.js dynamically imports `locale-data/${baseLang}.js` from
    the ~766-file @formatjs/intl-datetimeformat/locale-data directory. Webpack
    turns that into a context and emits one lazy chunk per file (~110 MB of
    chunks plus ~220 MB of source maps), and the production build runs out
    of the default Node heap. baseLang never carries a region or script
    suffix, so the ~450 variant files were never requestable.
    See plone/mockup#1640.

    Constrain the context with webpackInclude to base-language files
    (de.js, pt.js, ...). Regional variants still resolve through the polyfill's
    own fallback (pt-BR -> pt, de-AT -> de), as they did before. The include is
    matched against the absolute file path, so it must not be anchored at "./".

    Move the polyfill-force import and the locale-data context into a separate
    lazy intl-polyfill.js, loaded only after feature detection fails, so the
    context map is not part of the pat-structure chunk.

    Measured on a production build, 3587 -> 3145 chunk files, 767 -> 324
    locale chunks, dist 380 MB -> 170 MB, bundle.min.js -13 KB (webpack's
    runtime chunk-hash map shrinks with the chunk count).

    closes [plone/mockup#1640](https://github.com/plone/mockup/issues/1640)

### Maintenance

- **bundle:** update @patternslib/dev to 4.2.0 and Babel to 8 ([acdfe34](https://github.com/plone/mockup/commit/acdfe34e4e11d36ca357ee5dfabd7b9398c34930))

    @patternslib/dev 4.2.0 ships the production source map setup this
    package needed (nosources-source-map, css/sass source maps off) and
    upgrades to Babel 8 targeting ES6+ browsers.

    Babel 8 removes the allowDeclareFields and allExtensions options of
    @babel/preset-typescript (both are now the default behaviour), so drop
    them from the babel config, the svelte runes-in-module webpack rule and
    the jest transformer. @babel/core is declared as a devDependency, as the
    babel config and the jest transformer require it directly, and pinned
    to 8 via a pnpm override: babel-jest otherwise resolves its @babel/core
    peer to a second 7.x instance, under which the Babel 8 presets do not
    strip TypeScript and the .ts test suites fail to parse.

## [5.7.0-alpha.2](https://github.com/plone/mockup/compare/5.7.0-alpha.1...5.7.0-alpha.2) (2026-09-16)

### Maintenance

- Update to @patternslib/patternslib 9.11.0 and @patternslib/dev 4.1.0. ([9069518](https://github.com/plone/mockup/commit/90695186043f9753e5758c3047305e867b22ced7))

## [5.7.0-alpha.1](https://github.com/plone/mockup/compare/5.7.0-alpha.0...5.7.0-alpha.1) (2026-09-14)

### Features

- **core:** getCriterias preserves non-ASCII terms raw (encode-exactly-once) ([d8f9bf4](https://github.com/plone/mockup/commit/d8f9bf44a7361cc5f03b0f2e41c6d6acbb3cadfb))

- **pat-contentbrowser:** Initialize patterns on selected items. ([99c9e70](https://github.com/plone/mockup/commit/99c9e70779f788e38ebdea07e26475c8da7706b2))

    Do a registry scan on the selected items template, so that
    customizations can use Patterns in their SelectedItems.svelte templates.

### Bug Fixes

- **bundle:** share the Svelte runtime with module federation remotes ([6c27e8f](https://github.com/plone/mockup/commit/6c27e8f3e0bfb619345611d482c463dc9cd4fe92))

    Svelte keeps its reactivity state (effect tree etc.) in module-level
    variables, so the host bundle and remote (add-on) bundles must use the
    very same runtime instance. Without sharing, a Svelte component
    registered by an add-on bundle (e.g. via @plone/registry for
    pat-contentbrowser's componentRegistryKeys) is compiled against the
    add-on's own runtime copy and crashes in the host's mount() with
    "TypeError: Cannot read properties of null (reading 'nodes')".

* Move svelte from devDependencies to dependencies — it is a runtime
  dependency and this way it becomes part of the generated module
  federation shared dependencies (also for add-ons which spread
  Mockup's dependencies into their shared config).
* Add an explicit "svelte" shared entry (singleton) and a "svelte/"
  prefix share which covers deep imports like "svelte/internal/client"
  used by compiled Svelte 5 components — an exact-match entry does not
  cover those.

- **ci:** deploy docs only on push to master ([831cb82](https://github.com/plone/mockup/commit/831cb820524c993096fce363ee978919e53ffdb9))

    The deploy step also ran on pull_request events and published the
    PR build to gh_docs_deploy. Since the branch got protected, the push
    is rejected and every PR fails the docs job. Skip the deploy for PR
    builds; they only need to verify that the docs build.

- **core:** remove unused variable in intl-loader catch block ([9c5107d](https://github.com/plone/mockup/commit/9c5107d2f654917ae6b8da7c99afaf4420d04b09))

- **core:** Resolve Webpack build errors by using relative paths for Intl locale data ([fbbdbf1](https://github.com/plone/mockup/commit/fbbdbf1e927048395145bfc5982c7287421302ca))

- **core:** Use Webpack alias for Intl locale data to avoid build warnings ([5a09b8c](https://github.com/plone/mockup/commit/5a09b8cf637974b2ce04e53667e45f27cbee9355))

- **modal:** title extraction method (jquery removed .context) ([733db87](https://github.com/plone/mockup/commit/733db8789d7c4d3d4d80ab803218d28a59cd0f69))

- **pat contentbrowser:** keep add-on components registered under the default key ([3f6c734](https://github.com/plone/mockup/commit/3f6c734e17d26ed783a55fea243c0df333cb1b8f))

    The pattern registered its default SelectedItem component in init(),
    on every widget initialization, and @plone/registry overwrites
    silently. An add-on that registered its own component under the
    default key "pat-contentbrowser.SelectedItem" was therefore reset by
    the next content browser that initialized, so replacing the component
    site-wide only worked via a custom key plus the componentRegistryKeys
    pattern option.

The default component is now only registered if nothing is registered
under that key yet. An add-on registration wins no matter whether the
add-on bundle initializes before or after the pattern.

- **pat-filemanager:** Add `displayValue` i18n support for column definitions and ensure proper translations ([5c2cde0](https://github.com/plone/mockup/commit/5c2cde03d01b25007affe2fb6c1c19036c81d167))

- **pat-filemanager:** Add error handling and fallback to formatDate ([78e511d](https://github.com/plone/mockup/commit/78e511d38faa1cf9ad347ac3f23c05114f276a19))

- **pat-filemanager:** suggestion merge issue ([d16233f](https://github.com/plone/mockup/commit/d16233faa742e21e6b615e76d48648105dad75ca))

- **pat-filemanager:** Use site language in formatDate ([bc08a48](https://github.com/plone/mockup/commit/bc08a4884e11c1c38c520b7174ae49012da86d1b))

- **pat-select2:** Show predefined value for single-select widgets. ([063bc09](https://github.com/plone/mockup/commit/063bc094285aad0385c74d01d1323a0da10c92b5))

    Single-select widgets did not show their predefined value.
    This is now fixed.

- **pat-structure:** keep table rows in collection order ([966a79a](https://github.com/plone/mockup/commit/966a79ad5052f1a83c22bdd77a664c412ca363b1))

    The table row rendering iterated the collection with an async callback
    (`collection.each(async ...)`) that appended each row only after awaiting
    `view.render()`. Row rendering is async (it awaits icon resolution), so
    rows were appended in the arbitrary order their render promises resolved
    rather than in collection order, corrupting the sort order of the folder
    contents.

This stayed hidden until 5.6.0: DataTables was initialized with
`order: [0, "asc"]`, which re-sorted the rows by the hidden `_sort`
column (the server order index) on every draw and thus masked the race.
Commit 57cd7dd ("Fix ordering logic.") changed this to `order: []`,
removing the safety net and exposing the underlying bug.

Fix the root cause: build the row views in collection order, render them
all in parallel via `Promise.all`, then append them in order. This
guarantees the DOM order matches the collection order regardless of the
DataTables ordering settings. The now-obsolete
`table_row_rendering_finished` event dance and its `events` import are
removed.

- **pat-tinymce:** construct the modal implementation for the link modal ([e72149a](https://github.com/plone/mockup/commit/e72149a9348aa6d62726e2083eee39b0385e4f78))

    The pat-plone-modal lazification left links.js creating its modal via
    registry.patterns["plone-modal"].init(...). That static initializer
    constructs the _registered_ pattern — now the thin registration module,
    whose methods (show/hide/...) only appear after an async graft — while
    LinkModal calls this.modal.show() synchronously right after construction.
    First click on Insert Link/Image threw and the modal stayed broken, which
    also failed every robot test funneling through it (tinymce, contentbrowser,
    linkintegrity).

Construct modal--implementation directly instead; mockupParser reproduces
the option parsing of the registry path. links.js is only reached via the
lazily-loaded tinymce implementation, so the modal body stays out of the
eager bundle. Add a regression test asserting the implementation exposes
its methods synchronously.

### Technical Changes

- **bundle:** export the patterns import as default for module federation ([b277a2d](https://github.com/plone/mockup/commit/b277a2d1c67d21025ec5fed62b0404f2f35a305a))

    @patternslib/dev 4.1 waits for the default export of a remote's main
    module if it is a promise, so that window.__patternslib_mf_initialized
    only resolves after the remote's patterns and components are
    registered. Export the dynamic import of ./patterns accordingly, like
    Patternslib 9.11 does in its own entry point.

- **core:** Integrate lazy Intl polyfills into multiple patterns ([f6521ba](https://github.com/plone/mockup/commit/f6521baf04acf14f33b84e7d63a0e8e873d332ab))

- **pat-modal:** lazify pattern, split registration from implementation ([74a7eb1](https://github.com/plone/mockup/commit/74a7eb18de4871a7e468070b54a7b63731afd333))

    Split the ~1000-line pat-modal implementation out of the every-page
    eager patterns chunk. modal.js becomes a thin registration module that
    loads modal--implementation.js on first .pat-plone-modal match; the
    implementation grafts onto the instance from the prototype, since
    imperative callers still do `new Modal()`.

jquery-form ($.fn.ajaxSubmit) moves from a top-level import to a lazy
`await import("jquery-form")` at its single call site in
handleFormAction, so it no longer loads on every page.

Imperative importers are repointed at modal--implementation:
controlpanels (registry / dexterity-types-listing / contentrule-elements)
and recurrence load it as part of their own lazy implementation chunks;
manageportlets is registered eagerly, so it loads the impl on demand
inside showEditPortlet. Side-effect registration imports (patterns.js,
tinymce links, structure actionmenu) keep pointing at the thin module.

Depends on the pat-recurrence lazification: recurrence is eagerly
registered, so its Modal import must live in recurrence--implementation
(a lazy chunk) for the modal body to actually leave the eager bundle.
Merge after the pat-recurrence PR.

- **pat-querystring:** lazify pattern, split registration from implementation ([8f166a1](https://github.com/plone/mockup/commit/8f166a1b2a74126dab0243ec2444a749e9c1f554))

    pat-querystring contributed ~33KB src to the eager patterns chunk on every
    page, though the widget only appears on Collection edit forms and the
    querystring criteria UI. It also statically imported the contentbrowser
    pattern, dragging an eager edge into pat-contentbrowser.

Split it into a thin registration module and querystring--implementation.js
(holding the widget and the contentbrowser import). The implementation is
grafted onto the single pattern instance in init(), so external consumers
that reach into instance state (pat-structure's textfilter reads
this.queryString.$sortOn/$sortOrder) keep working. Public options and
emitted markup are unchanged.

The implementation and its contentbrowser edge now load only on pages with a
.pat-querystring element.

- **pat-recurrence:** lazify pattern, split registration from implementation ([901d89c](https://github.com/plone/mockup/commit/901d89ce07114110c04bd7d718d3775a731ddb40))

    pat-recurrence was the single largest pattern in the eager patterns chunk
    (~52KB src, incl. three statically-imported XML templates and the Modal
    dependency), loaded on every page though the widget only appears on Event
    add/edit forms.

Split it into a thin registration module (trigger, parser, and an init()
that dynamically imports the implementation on first match) plus
recurrence--implementation.js holding the widget, the XML templates and the
Modal import. Follows the existing tinymce--implementation lazy-pattern
convention. Public options and markup contract are unchanged.

The implementation now loads only on pages with a .pat-recurrence element,
in its own chunk.

- **pat-select2:** lazify pattern, split registration from implementation ([b465752](https://github.com/plone/mockup/commit/b4657524afa147bf1303e521e851b62e956c5ba7))

    pat-select2 contributed ~13KB src to the eager patterns chunk on every page,
    plus a lazy select2_locale_* context map baked into the eager chunk, though
    select2 widgets only appear on forms. (The select2 library itself was already
    an async chunk; only the wrapper and the locale map were eager.)

Split it into a thin registration module and select2--implementation.js
holding the wrapper, the select2 library import and the select2_locale_*
context. The implementation is grafted onto the single pattern instance in
init(). Public options and emitted markup are unchanged.

pat-relateditems borrows select2's methods (Select2.prototype.* applied to
its own instance). To keep that working without pulling select2 back into the
eager chunk, relateditems now imports select2--implementation lazily in its
init() and calls the borrowed methods through it. This is the coordinated
change flagged between the select2 and relateditems lazification tickets.

The select2 wrapper and locale map now load only on pages with a .pat-select2
or .pat-relateditems element.

- **pat-upload:** lazify pattern, split registration from implementation ([4bf04d0](https://github.com/plone/mockup/commit/4bf04d09cef166ddc8d2d947d31427c86c1a0f66))

    pat-upload contributed ~17KB src to the eager patterns chunk on every page,
    though the upload UI only appears in folder contents and upload dialogs.

Split it into a thin registration module and upload--implementation.js
holding the jquery/underscore/i18n wiring and the lazily-loaded Dropzone
integration. The thin module keeps registering the .pat-upload trigger and
grafts the implementation prototype on first match. Public options and
emitted markup are unchanged.

pat-structure, pat-relateditems and the contentbrowser app construct upload
imperatively (new Upload(...)) and use the instance right away. The
implementation therefore stays a constructable Base.extend pattern and those
callers import it directly, so new Upload() yields a fully formed instance
synchronously. Registry.register is first-wins, so the eagerly imported thin
module remains the registered .pat-upload pattern; the implementation is
only reached via lazy chunks (the structure app view, the contentbrowser
component and the relateditems dynamic import).

Add a regression test asserting the implementation is constructable and
exposes its methods synchronously.

The implementation now loads only where a .pat-upload element exists.

- **tests:** increase jest.testTimeout ([c06df06](https://github.com/plone/mockup/commit/c06df063001f2ac38dd874617e433d903acd620e))

### Maintenance

- allow selecting the buildout.coredev branch for robot tests ([e3755ac](https://github.com/plone/mockup/commit/e3755ac92284b24beffac788289a515727bbcadf))

    /run-coredev-robottests keeps testing against the default branch;
    /run-coredev-6.1-robottests (or 6.2, 6.3, ...) checks out that
    buildout.coredev branch instead. Unknown branches get an error
    comment. Also run update-check with always() so the check run no
    longer stays in_progress when the tests fail.

- **bundle:** install @patternslib/patternslib=9.11.0-alpha.0 and @patternslib/dev=4.1.0-alpha.0 ([93ecc7d](https://github.com/plone/mockup/commit/93ecc7d75af475ee9671e950cdcaf22ca3599700))

- **bundle:** remove the unused resolutions block ([9986682](https://github.com/plone/mockup/commit/9986682e3ca26e804e9776bc378dc71deee8d5fc))

    The yarn-style resolutions field is not honored by pnpm >= 10, which
    reads overrides from pnpm-workspace.yaml instead. The block was left
    over from the pnpm 11 migration and no longer had any effect: the
    installed versions (patternslib 9.11.0-alpha.0, sass 1.101.0) already
    differ from the pinned ones, and every listed package resolves to a
    single version anyway. The sass pin dates from the Bootstrap 5.3.3
    era (declarations after nested rules), fixed in Bootstrap 5.3.4.

- **core:** Add functional tests for lazy Intl polyfill loading ([c377809](https://github.com/plone/mockup/commit/c3778098fd71db9f4870044b2a85534e80f59c67))

- **pat contentbrowser:** fix custom component documentation ([bfb9d26](https://github.com/plone/mockup/commit/bfb9d269e652bac26a70d156e502b1dc64e09d96))

    The option to use custom components from the @plone/registry component
    registry is named componentRegistryKeys with sub-key "selectedItem" —
    the README documented the outdated name customComponentKeys with
    sub-key "SelectedItem". Also fix the trailing commas in the JSON
    example (the pattern's JSON option parser would reject them), document
    the default component fallback and add a module federation shared
    config example for add-on bundles which register a custom Svelte
    component.

- **pat contentbrowser:** replace svelte-scrollto with native smooth scrolling ([e484d32](https://github.com/plone/mockup/commit/e484d3267a3e5de1976ec39d07d19cd68b85a48b))

    svelte-scrollto is unmaintained (last release 2019) and built for
    Svelte 3 — under pnpm it pulls in its own nested svelte@3 copy. With
    the Svelte runtime now shared via module federation ("svelte/" prefix
    share), those Svelte 3 modules (svelte/easing, svelte/internal) were
    provided unversioned into the share scope and caused build warnings.

The single usage — smoothly scrolling the miller columns to the right
— is covered by the native Element.scrollTo() with behavior "smooth",
which is supported by all targeted browsers.

- **pat-filemanager:** Use distinct locales (en/es) for formatDate tests ([a84f920](https://github.com/plone/mockup/commit/a84f920b3cd136e23eccb3a2cf85ec9421309515))

- **pat-select2:** Add test for predefined value for a select widget. ([a4b35d6](https://github.com/plone/mockup/commit/a4b35d6511eb8c99f99d4a1ab6c5c47f4779a08f))

## [5.7.0-alpha.0](https://github.com/plone/mockup/compare/5.6.6...5.7.0-alpha.0) (2026-06-08)

### Features

- **pat-filemanager:** add Svelte 5 folder-contents pattern ([1e3a5d0](https://github.com/plone/mockup/commit/1e3a5d0085085506cc4bded6996ed3ab54fb5c5e))

    A plone.restapi-only rewrite of pat-structure's folder contents, built on
    Svelte 5 runes. Table and photo-grid views; selection, clipboard
    (cut/copy/paste), delete with link-integrity check, drag-and-drop
    reordering and drag-into-folder; multi-upload via @tus-upload — including
    dropping a whole folder to recreate its tree behind a preview/approval
    step; in-app folder browsing with breadcrumbs and live header sync; column
    configuration, free-text and advanced querystring filtering; batch actions
    (workflow, tags, properties, rename); cookie persistence, i18n and
    accessibility. No Backbone, underscore, DataTables or custom Plone views.

## [5.6.6](https://github.com/plone/mockup/compare/5.6.5...5.6.6) (2026-06-08)

### Bug Fixes

- **pat querystring:** fix issue with the new select2 native events where `e.val` is undefined ([cb83396](https://github.com/plone/mockup/commit/cb833967047a1467360072f657eb9900aa7422ac))

## [5.6.5](https://github.com/plone/mockup/compare/5.6.4...5.6.5) (2026-06-08)

### Features

- **pat-select2:** Dispatch native blur event on select2 changes. ([3290a6f](https://github.com/plone/mockup/commit/3290a6f45a9404cae702d94a0d6213061b120a57))

    When Select2 looses focus a jQuery blur event is thrown. This is not
    catched by native JavaScript event handler. This is now fixed - a
    Select2 blur event also throws a native blur event on the original input
    or select element.

This aligns the behavior to pat-auto-suggest from @patternslib/patternslib.

- **pat-select2:** Dispatch native input event on select2 changes. ([6d88723](https://github.com/plone/mockup/commit/6d887230e69bd5442481df43f94abb66178fd88b))

    When a selection change was done in pat-select2, the Select2 library was
    only firing a jQuery change event which was never caught by native
    JavaScript event handlers. This is now fixed - on a Select2 change event
    a native JavaScript input event is fired. The input event is used as it
    is the better choice. The native change event has some limitations and
    is historically not fired on each value change.

This aligns the behavior to pat-auto-suggest from @patternslib/patternslib.

### Bug Fixes

- **pat contentbrowser:** fix implementation of maximumSelectionSize. ([80e8e2b](https://github.com/plone/mockup/commit/80e8e2b57ff5f59522fbd1a2635988ff23f3b8b4))

- **pat toolbar:** Fix hidden dropdowns when toolbar position top. ([3f294e0](https://github.com/plone/mockup/commit/3f294e094475ef9cc86c8dcb7f0d8653a82d1207))

- **pat-autodoc:** Fix missing selector for invalidation marker feedback . Extend selector list with `invalid-feedback` ([a5a397c](https://github.com/plone/mockup/commit/a5a397c709f68e48e6e18f03a228803d95704b03))

### Maintenance

- **bundle:** fix upgrade to pnpm 11 ([9209376](https://github.com/plone/mockup/commit/9209376d6d01496f6e2a6ecc02591af5088bf433))

- **bundle:** update config for pnpm 11 ([c359d99](https://github.com/plone/mockup/commit/c359d99df35505957e20369c556eb2ff95489c12))

- **bundle:** Upgrade dependencies: TinyMCE 8.6.0, @patternslib/patternslib 9.10.6 ([58e23cf](https://github.com/plone/mockup/commit/58e23cf5dae059f3ec6c44ba1c131c83215dcef8))

## [5.6.4](https://github.com/plone/mockup/compare/5.6.3...5.6.4) (2026-05-18)

### Maintenance

- **bundle:** Upgrade dependecies. ([949f8df](https://github.com/plone/mockup/commit/949f8df94dbfb545e9549e9204612128f49754ac))

## [5.6.3](https://github.com/plone/mockup/compare/5.6.2...5.6.3) (2026-05-05)

### Bug Fixes

- **pat toolbar:** enable vertical scrolling if toolbar height is too low. ([05678ee](https://github.com/plone/mockup/commit/05678eebbc2dd980a2a9484543372824ec736b67))

## [5.6.2](https://github.com/plone/mockup/compare/5.6.1...5.6.2) (2026-04-30)

### Bug Fixes

- **pat contentbrowser:** fixed contentstore and interection observer for batch loading after Svelte 5 migration. Fixed levelfilter toggle. ([dc19b7d](https://github.com/plone/mockup/commit/dc19b7dd485e880942c6709edbd23a374657c77c))

### Technical Changes

- **tests:** Fix tests after jest upgrade ([915d73c](https://github.com/plone/mockup/commit/915d73cc5426d0d9a9af4d821a1a801c413d7a56))

### Maintenance

- **build:** Upgrade packages ([64fb228](https://github.com/plone/mockup/commit/64fb22810ad2a13191023f16dafc15d8806eba73))

    update lockfile

- **bundle:** Fix eslint checks ([e6a0eea](https://github.com/plone/mockup/commit/e6a0eeab9e12521688615f53bec502bd019e1539))

- **bundle:** Fix Makefile after @patternslib/dev upgrade ([6914dec](https://github.com/plone/mockup/commit/6914decbc57ab180c443b21421f42e4db9cf1663))

## [5.6.1](https://github.com/plone/mockup/compare/5.6.0...5.6.1) (2026-03-24)

### Bug Fixes

- **pat contentbrowser:** add button icon and styling fix. ([4f5c4e5](https://github.com/plone/mockup/commit/4f5c4e5ee4741f6ca50de26fafc329fdc3d3ae39))

- **pat structure:** double icon in "select items" button. ([aa491bd](https://github.com/plone/mockup/commit/aa491bdc182762b28ef86d1d9b38581f7840a5ef))

- **pat structure:** fix for datatables v2 (column width and initial sort). ([fe25cce](https://github.com/plone/mockup/commit/fe25cce668aeade722b4d2fea5c8a415d5aaf5f2))

## [5.6.0](https://github.com/plone/mockup/compare/5.5.1...5.6.0) (2026-03-24)

### Features

- **pat contentbrowser:** Upgrade to Svelte 5 with runes support. ([c48cf54](https://github.com/plone/mockup/commit/c48cf545b7d9dd856020e9c886cea9fbf7887260))

- **pat datatables:** Upgrade datatables.net ([55984b0](https://github.com/plone/mockup/commit/55984b023dcf99334e2761119ec6cfb6dd2ba1ff))

- **pat-contentbrowser:** Show images in selected items without padding. ([10fef83](https://github.com/plone/mockup/commit/10fef83ece7268ab3dc25eced375d8f772533945))

- **pat-navigationmarker:** Add in-path-class and current-class parameters to customize the marker CSS classes. ([83f3339](https://github.com/plone/mockup/commit/83f3339defaf373b74b86fbf05a3c80397c20de6))

- **pat-navigationmarker:** Add support for navigate event. ([418b0c5](https://github.com/plone/mockup/commit/418b0c5b3755eec9e08132b13b65b19b52c2ee36))

    Re-mark the navigation items when a location URL change has been happened resp. a event was triggered.

- **pat-navigationmarker:** Also mark the anchor itself as current. ([8c1e1cb](https://github.com/plone/mockup/commit/8c1e1cba3ed6e231f1ad05f23a1da15cea6f163f))

- **pat-navigationmarker:** Make the nav item wrapper configurable. ([55060ba](https://github.com/plone/mockup/commit/55060bac794a55dd0a08af3ae62c07b188417678))

- **pat-navigationmarker:** Modernize: class based Pattern, add option portal-url, no jQuery. ([3fa4c88](https://github.com/plone/mockup/commit/3fa4c88cfd4206ac3833103829574e58537e5144))

- **pat-navigationmarker:** Rebase URLs to agains the portal URL. ([fcb4c9c](https://github.com/plone/mockup/commit/fcb4c9cc8f7c7c8aaaff0a92a1f456b1db226f3e))

    Closes: #1217
    closes [#1217](https://github.com/plone/mockup/issues/1217)

- **pat-recurrence:** Allow to enable/disable the feature to add additional dates. ([544b3e2](https://github.com/plone/mockup/commit/544b3e20a75d5bdc92ce707fa3618cdb98f6edd5))

    Ref: https://github.com/plone/plone.formwidget.recurrence/pull/66
    Fixes: https://github.com/plone/plone.formwidget.recurrence/issues/49

### Bug Fixes

- **pat search:** fix including URL parameters when batch/sort/filtering search page ([29d903f](https://github.com/plone/mockup/commit/29d903ffde3d18e9be35455b950a6835bcfce44e))

- **pat search:** remove jQuery ([f5dd5bf](https://github.com/plone/mockup/commit/f5dd5bf9e2ddbdc592f73f526b86d702227c7eb8))

- **pat select2:** Fix combined language codes for select2 translations. Fixes [#1501](https://github.com/plone/mockup/issues/1501) ([fe2abf2](https://github.com/plone/mockup/commit/fe2abf2afb57e5d60d69e9f1fd0d04918465c7f9))

- **pat-contentbrowser:** Add type='button' to prevent the button to be focused by default in a form ([56e4634](https://github.com/plone/mockup/commit/56e4634bd384497d386bcc5800729f99dac20085))

- **pat-plone-modal:** Evaluate focusable elements on each keypress. ([45e8d6a](https://github.com/plone/mockup/commit/45e8d6a1d1c85810464ec4175d1229350d6df5e8))

    Make modal focus trap dynamic: re-query visible focusable elements on
    each Tab press so that AJAX-loaded content (occurrence lists) and
    dynamically shown/hidden fields are always reachable via keyboard.

    Ref: plone/Products.CMFPlone#4272
    closes [plone/Products.CMFPlone#4272](https://github.com/plone/Products.CMFPlone/issues/4272)

- **pat-recurrence:** Fix the RRULE date format for additional RDATE dates. ([5d5e30f](https://github.com/plone/mockup/commit/5d5e30fd45bf634cb01cfe90642eebc2e3888dff))

    Fixes: https://github.com/plone/plone.formwidget.recurrence/issues/48

- **pat-recurrence:** In an error case when loading the occurrences preview, show a inline warning instead of a window alert. ([46a1a00](https://github.com/plone/mockup/commit/46a1a0097890c01793556dff39d9ff1a7521dc3b))

- **pat-recurrence:** Make widget navigatable via keyboard. ([d9b3ff3](https://github.com/plone/mockup/commit/d9b3ff34243cc6bce02ec5b9262cc0de320f2572))

    - Change occurrence action links (<a href="#">) to <button> elements
      for proper semantics and native keyboard support (Enter + Space).

* Change display widget "Add"/"Delete" links to <button> elements.
* Update all matching JS selectors and CSS rules.
* Add focus-visible outline styles for occurrence action buttons.
* Add tests verifying button elements are used.

    Fixes: plone/Products.CMFPlone#4272
    closes [plone/Products.CMFPlone#4272](https://github.com/plone/Products.CMFPlone/issues/4272)

- **pat-structure:** Fix ordering logic. ([57cd7dd](https://github.com/plone/mockup/commit/57cd7ddc88835f88525cbac0a7d7f692eaf8c2b3))

    The logic to set orderable columns in the structure pattern was quite
    wrong:

* The very first and second-to-last columns were set to no ordering.
  This PR fixes it to the very first (selection checkboxes) and very
  last column (actions column).

* The very first column was set for a default, ascending ordering. This
  went unnoticed, as the checkbox cells all have the same order
  information. This PR sets no initial ordering, as we want the order
  position in the container set as the default ordering.

    Fixes: #1551
    closes [#1551](https://github.com/plone/mockup/issues/1551)

- **upload:** make file list scrollable to keep Upload button visible (fixes [#1554](https://github.com/plone/mockup/issues/1554)) ([4b4f3a3](https://github.com/plone/mockup/commit/4b4f3a303ab16c26a4616c55d8c9dbad1b3b401a))

### Technical Changes

- **bundle:** add GHA which runs coredev robottests with compiled bundle. ([df2797a](https://github.com/plone/mockup/commit/df2797ac67b4649dfe80d93ba3dc40a5588e8303))

- **pat-navigationmarker:** Add tests for the navigationmarker. ([9a800a5](https://github.com/plone/mockup/commit/9a800a5f26e009293c2fae40387dec3d7f6d43ff))

- **pat-toolbar:** Add/Extend tests. ([83115e6](https://github.com/plone/mockup/commit/83115e6045089f589deae45d4bcbb5004d51b661))

### Maintenance

- **bundle:** switch package manager from yarn to pnpm ([a56f5b3](https://github.com/plone/mockup/commit/a56f5b3ab03fb77eac32faa6b418185e75c6da01))

- **pat-navigationmarker:** Add roundtrip test from [#1217](https://github.com/plone/mockup/issues/1217). ([40cd677](https://github.com/plone/mockup/commit/40cd67741eb56d5fc7257a7719dc2f176a136b4c))

    Closes: #1217

- **pat-navigationmarker:** Improve implementation. ([c4890d6](https://github.com/plone/mockup/commit/c4890d6d9534e1e661d0383309557b34ff610575))

    Simplify, clean up urls for better comparison, document functionality, etc.

    Closes: #1217
    closes [#1217](https://github.com/plone/mockup/issues/1217)

- **pat-navigationmarker:** Rework tests to use direct pattern initialization and await_pattern_init. ([f21ded8](https://github.com/plone/mockup/commit/f21ded87c45fa197547a1aeeed2d8b016a5cff40))

- Svelte minor upgrade 5.55.0 ([1114ea7](https://github.com/plone/mockup/commit/1114ea7d31d6562fb94bd8413160fd1fbcee9244))

- upgrade dependencies ([dbbbb66](https://github.com/plone/mockup/commit/dbbbb66f30aac792c1e5d6e7078c2e6002872614))

- Upgrade dependencies ([439e776](https://github.com/plone/mockup/commit/439e776634c9e4567291d057a72cc98fbb055f9f))

## [5.5.1](https://github.com/plone/mockup/compare/5.5.0...5.5.1) (2026-01-10)

### Maintenance

- update dependencies ([9eeb301](https://github.com/plone/mockup/commit/9eeb301bbb4322383eb04a1c3c4c081890a148e0))

## [5.5.0](https://github.com/plone/mockup/compare/5.4.5...5.5.0) (2025-12-18)

### Features

- **pat tinymce:** Upgrade TinyMCE v8 ([a7fe23a](https://github.com/plone/mockup/commit/a7fe23aaec31492117a7894aba67febbb9340936))

- **pat tinymce:** use license_key value from controlpanel. Fallback to 'gpl'. ([66d3d41](https://github.com/plone/mockup/commit/66d3d41c6e19c001d458df112ea6cd6326007db6))

### Maintenance

- dependency updates ([e976163](https://github.com/plone/mockup/commit/e976163a6f725db439b2fb90db31f9d987feecbd))

## [5.4.5](https://github.com/plone/mockup/compare/5.4.4...5.4.5) (2025-10-17)

### Features

- **pat contentbrowser:** add configurable sort index and order ([ba03b43](https://github.com/plone/mockup/commit/ba03b43644d89d43141eecf4a5cb0708b79f7764))

- **pat contentbrowser:** add new parameter 'upload-add-immediately: true' which directly adds uploads after success to the selected items field and closes the contentbrowser ([af38348](https://github.com/plone/mockup/commit/af38348a0896fc71566654b0f825612e81b6c1c4))

- **pat contentbrowser:** configurable accepted mimetypes for uploads. pat-tinymce uses this to ensure only 'image/*' mimetypes in image modal. ([f9d017a](https://github.com/plone/mockup/commit/f9d017aeab12e51201f89d91ef260cfc3a93247c))

### Bug Fixes

- **i18n:** update translations ([88c1ec5](https://github.com/plone/mockup/commit/88c1ec542b37b38efde77298416537100fc908b3))

- **pat contentbrowser:** show error when upload fails. ([5c5dcf8](https://github.com/plone/mockup/commit/5c5dcf8766524f46e68799782e5a4c790aa39f63))

- **pat tinymce:** cleanup tinymce link modal upload tab ([0990b2c](https://github.com/plone/mockup/commit/0990b2c17bc5b125b7829eb7581e877c6194ff14))

### Technical Changes

- **pat contentbrowser:** follow patternslib convention of parameter names ([f54c5b3](https://github.com/plone/mockup/commit/f54c5b3d9c1a512d0989183dcc58d419b6a74bc0))

### Maintenance

- dependency updates ([747b267](https://github.com/plone/mockup/commit/747b2677ba2c778032b96d6e2a6edca43d02d9bf))

## [5.4.4](https://github.com/plone/mockup/compare/5.4.3...5.4.4) (2025-10-02)

### Bug Fixes

- **pat contentbrowser:** Check browseable items automatically with "is_folderish" metadata. ([6e5c1bd](https://github.com/plone/mockup/commit/6e5c1bd265dc3bd04f109c2df32a8b9182b94dbb))

- **pat contentbrowser:** Correctly update item icons when searching or filtering. ([15a8ca0](https://github.com/plone/mockup/commit/15a8ca02e8a9df14388b580d42f1a040cb71ed27))

- **pat contentbrowser:** Use POST request for quering selected items in order to not get too long URIs when there are many items present. ([653484b](https://github.com/plone/mockup/commit/653484b34082ab9e31955ef3d8ebfde135b640c9))

### Maintenance

- **pat-tinymce:** Autoformat. Run prettier and eslint. ([db84db6](https://github.com/plone/mockup/commit/db84db69e201bd70eacc320bbe576641c1e91737))

- **pat-tinymce:** Minor code modernization. ([6c60eba](https://github.com/plone/mockup/commit/6c60eba7fdc1ae0263390f7d59bb205a6e48d8e4))

- Upgrade dependencies. ([c21c4ff](https://github.com/plone/mockup/commit/c21c4ff72fe3da6b83843e9ca07b0f1b52909025))

## [5.4.3](https://github.com/plone/mockup/compare/5.4.2...5.4.3) (2025-07-28)

### Bug Fixes

- **pat contentbrowser:** Fix physicalPath generation when a Plone site is in a sub folder structure. ([857ac3d](https://github.com/plone/mockup/commit/857ac3d042d52c7c6bd2bc6d7c0a5b589d0f6199))

### Maintenance

- upgrade dependencies ([5038437](https://github.com/plone/mockup/commit/50384375797b30dbcb2a686fdf8c61ac9a5e1b16))

## [5.4.2](https://github.com/plone/mockup/compare/5.4.1...5.4.2) (2025-06-24)

### Bug Fixes

- **pat autotoc:** Revert: make markup compatible with the bootstrap and cleanup custom styling. ([ad0cf17](https://github.com/plone/mockup/commit/ad0cf17de6ffba320edd5de43647382478762246))

## [5.4.1](https://github.com/plone/mockup/compare/5.4.0...5.4.1) (2025-06-23)

### Features

- **pat autotoc:** make markup compatible with the bootstrap and cleanup custom styling. ([ad0cf17](https://github.com/plone/mockup/commit/ad0cf17de6ffba320edd5de43647382478762246))

### Bug Fixes

- **pat tinymce:** init emoticons plugin with correct emojis definitions ([ec95477](https://github.com/plone/mockup/commit/ec95477179eefca83980153303b286aab0db0042))

- **pat tinymce:** init help plugin with correct language ([804bcf8](https://github.com/plone/mockup/commit/804bcf8311c63c7f2ec4ae8247d26541407f4556))

- **pat tinymce:** refactoring plugin initialization, move code to class function ([06a40c9](https://github.com/plone/mockup/commit/06a40c999b4cac39100522c816e63d1f49f897ee))

### Maintenance

- upgrade 11ty and documentation build script ([9224c39](https://github.com/plone/mockup/commit/9224c3935d8f0ffc4f1ff57fb590325cd6ca7feb))

- upgrade dependencies ([99a434c](https://github.com/plone/mockup/commit/99a434c17e7034e51141a94a560cc7bc9b4ee5ef))

## [5.4.0](https://github.com/plone/mockup/compare/5.4.0-beta.0...5.4.0) (2025-06-19)

### Maintenance

- upgrade dependencies ([45533f3](https://github.com/plone/mockup/commit/45533f31d58cfb47d3b01b55a6520f4978626082))

## [5.4.0-beta.0](https://github.com/plone/mockup/compare/5.3.7...5.4.0-beta.0) (2025-06-17)

### ⚠ BREAKING CHANGES

- **pat structure:** Rebuild widgets.po
- **pat structure:** Fix tests and some minor issues
- **pat structure:** Improve selection button and popover

### Features

- **pat structure:** Fix tests and some minor issues ([f283835](https://github.com/plone/mockup/commit/f283835fde5058d5de74daae777cf9cfc7520241))

    - remove select all context action

- fix count on selection button
- fix tests

- **pat structure:** Improve selection button and popover ([69ece05](https://github.com/plone/mockup/commit/69ece05f1375ba54763605545bfaf6376ee5d74a))

    The selection button shows now the number of selected and maximum number of items within the current folder.
    The corresponding popover offers the option to select all items, all visible items on the page and to cancel the selection.
    The previous popover to manage the selected items is gone.
    There are also some minor fixes, e.g. one to prevent degrading the breadcrumb to show only ids, but rather keep the titles.
    The upper-left checkbox in the table for selecting all the items has now a tooltip.

- **pat structure:** Rebuild widgets.po ([12f2127](https://github.com/plone/mockup/commit/12f2127668547b7e5ada471d947c68f80cfaceb6))

### Bug Fixes

- **pat structure:** Clear selection when changing path in structure pattern ([e0a78f6](https://github.com/plone/mockup/commit/e0a78f6fdc0110786bdd89f5def6468dfa7b7e44))

## [5.3.7](https://github.com/plone/mockup/compare/5.3.6...5.3.7) (2025-06-16)

### Maintenance

- **pat tinymce:** Update TinyMCE=7.9.1 ([c5add32](https://github.com/plone/mockup/commit/c5add32ec197a31804cc929952a98251bdf31cf1))

## [5.3.6](https://github.com/plone/mockup/compare/5.3.5...5.3.6) (2025-06-16)

### Bug Fixes

- **pat contentbrowser:** correctly select uploaded items. ([49f7020](https://github.com/plone/mockup/commit/49f702029a06f9f1fea8102bb7c6edcc9c083b40))

### Technical Changes

- **pat contentbrowser:** add new config value 'layout' ([5a89ef7](https://github.com/plone/mockup/commit/5a89ef7807ca85843a2607877e1a4c5f72977a39))

### Maintenance

- **pat contentbrowser:** reformat README ([b9d401e](https://github.com/plone/mockup/commit/b9d401e3a36adfc5c6a3290f62dd41938a906f61))

- Update the compatible node version to the current LTS version. ([de8a1a0](https://github.com/plone/mockup/commit/de8a1a09787b0c8a8e7a0e8e8bc3b97921ef934c))

## [5.3.5](https://github.com/plone/mockup/compare/5.3.4...5.3.5) (2025-05-15)

### Features

- **pat contentbrowser:** configurable searchIndex for filtering ([051438b](https://github.com/plone/mockup/commit/051438b1c976172d23e6299e6379a6f2b982b2ce))

- **pat-autotoc:** Set required and invalid classes on autotoc nav an… ([#1455](https://github.com/plone/mockup/issues/1455)) ([24b4570](https://github.com/plone/mockup/commit/24b45704d82ca238ba561212e754754cb356fbc1))

    - pat-autotoc: Reformat docs and remove fancy table-text-centering, which makes extending the docs more difficult than it should be.

- feat(pat-autotoc): Set required and invalid classes on form tabs if applicable.

- **pat-autotoc:** Set the required CSS class on the tab navigation for any forms, not only pat-validation ones. ([d822df5](https://github.com/plone/mockup/commit/d822df5ae16a6b4377a9e94379c52e2a89c6afe5))

### Bug Fixes

- **pat autotoc:** Show required indicator for tabs with reuqired multi-checkbox or radio button fields. ([50aeca0](https://github.com/plone/mockup/commit/50aeca0d8ba8b6e758df24c323465eb6b1d4bebe))

    A groupt of multiple required checkboxes for a single field are rendered
    in Plone currently without the required attribute. The same goes for radio
    buttons. Instead the label is marked as required.

This PR supports this situation and also marks the tab-navigation as
required, if a field label is marked as required.`

- **pat contentbrowser:** fix batching with levelFilter or searchTerm ([5146f4b](https://github.com/plone/mockup/commit/5146f4b0a1f2dc30363b9e6b1baa2b571c056ecf))

- **pat contentbrowser:** show id when there is no Title ([d89637c](https://github.com/plone/mockup/commit/d89637ccff21b7aa3d0484d5f2274fb80b0ae4c8))

- **pat tinymce:** fix value type of "menubar" setting. See plone.staticresources[#379](https://github.com/plone/mockup/issues/379) ([069eae0](https://github.com/plone/mockup/commit/069eae0acb444d9e7607443222f2bc9922155942))

- **pat tinymce:** set language code after underscore replacement in init options ([83922ea](https://github.com/plone/mockup/commit/83922ea361e11b49ea291c8fabeaf863f2f5e1c0))

### Maintenance

- **pat-autotocs:** Minor addition to tests. ([ef589e7](https://github.com/plone/mockup/commit/ef589e7d595922a46869a31a3bc84fc549f6b76b))

## [5.3.4](https://github.com/plone/mockup/compare/5.3.3...5.3.4) (2025-03-17)

### Bug Fixes

- **pat contentbrowser:** add multilanguage container types to browseableTypes. ([bc7c25a](https://github.com/plone/mockup/commit/bc7c25a141e64ead5e6344a1ce43ec1cfd79bbe1))

- **pat contentbrowser:** improve upload experience ([22dffe8](https://github.com/plone/mockup/commit/22dffe8f11b0c2455be80b05395c0bd6ae8889f8))

    Change strategy to "upload and add immediately" in order to avoid too many clicks when "upload" is activated in the options ... see TinyMCE's "add Image" dialog where you can upload images.

## [5.3.3](https://github.com/plone/mockup/compare/5.3.2...5.3.3) (2025-03-04)

### Bug Fixes

- **pat contentbrowser:** await custom registered SelectedItem components and fix unselect factory. ([0619eb6](https://github.com/plone/mockup/commit/0619eb6fabe1f8d34f937b1dc231a5265383d4c4))

- **pat tinymce:** Update TinyMCE 7.7.0 ([fdf3e84](https://github.com/plone/mockup/commit/fdf3e847afca1e0f3f7595f59367909a1c361117))

### Maintenance

- **bundle:** update dependencies ([e746402](https://github.com/plone/mockup/commit/e7464025c58e47980535fabd3063495e4e4b35f1))

- **documentation:** Fix "modal with buttons" example. ([e7a410d](https://github.com/plone/mockup/commit/e7a410df7e8e902d11e016834e2c0b646558039b))

## [5.3.2](https://github.com/plone/mockup/compare/5.3.1...5.3.2) (2025-02-21)

### Bug Fixes

- **pat contentbrowser:** Fix selecting current path when opening the contentbrowser initially ([5e45332](https://github.com/plone/mockup/commit/5e45332b1268db3a14e41e9b39f79c4afd18a4bf))

## [5.3.1](https://github.com/plone/mockup/compare/5.3.0...5.3.1) (2025-02-19)

### Bug Fixes

- **pat contentbrowser:** Fix 'inPath' check when path ids started with the same string ([fc88196](https://github.com/plone/mockup/commit/fc88196bae88821133a20b526030199d58d7fe02))

- **pat contentbrowser:** Fix browsing large folders with selectableTypes constraint activated ([da7f5f5](https://github.com/plone/mockup/commit/da7f5f5cdfe35f8b3c5a78b246d40e8cdac71bf8))

### Maintenance

- **bundle:** update dependencies ([9fe9527](https://github.com/plone/mockup/commit/9fe9527108c272ae6bf4f43de1d29b995bdabcc6))

- Upgrade to @patternslb/dev 3.7.2. ([#1434](https://github.com/plone/mockup/issues/1434)) ([afd8870](https://github.com/plone/mockup/commit/afd88700cdd02ce9e27cc1f8cad1fdf9ce14f688))

## [5.3.0](https://github.com/plone/mockup/compare/5.2.0...5.3.0) (2025-02-14)

### Features

- **pat contentbrowser:** global search, level filtering, focused column. ([d645c10](https://github.com/plone/mockup/commit/d645c104f1ed6be811d7901a897e8bf97c00a78f))

### Bug Fixes

- **pat contentbrowser:** Fix sorting and removing selected items. ([91419b3](https://github.com/plone/mockup/commit/91419b386749dbe5a8c26bad7e424d4671c81634))

- **pat select2:** add improvements from review ([84a5a1f](https://github.com/plone/mockup/commit/84a5a1f923e93706e17557cda68eb854cc890550))

- **pat select2:** fix language identifier for select2 language files ([f2631a7](https://github.com/plone/mockup/commit/f2631a7ee9e4de122d65d6724a6a4afb1413155f))

### Maintenance

- @patternslib/dev upgrade - Adapt Makefile. ([2efdb94](https://github.com/plone/mockup/commit/2efdb94d14b2ad018b5761dc52b6ebcbcb9a5e7d))

- @patternslib/dev upgrade - create eslint.config.js. ([5882f82](https://github.com/plone/mockup/commit/5882f82f16c1dccd7365bac7f24277d8a123576d))

- @patternslib/dev upgrade - remove .husky directory in favor of git hooks. ([d67a618](https://github.com/plone/mockup/commit/d67a61806636ea0e97bce7cba2469fdabe8a0c39))

- @patternslib/dev upgrade - remove old .eslintrc.js. ([15741f7](https://github.com/plone/mockup/commit/15741f72a32503491adfe08efd4a3c48635b08d0))

- Fix eslint errors. ([dcca49d](https://github.com/plone/mockup/commit/dcca49d47fa00aee5314cbbdc971957b8f60ea8f))

- Upgrade @patternslib/dev. ([863c255](https://github.com/plone/mockup/commit/863c255c006b07418dbbdf8f4c01c5401dc01f71))

- Upgrade to @patternslib/dev which fixes a broken changelog layout. ([61f76d4](https://github.com/plone/mockup/commit/61f76d468597c538af2cf448fef6b5b79847f8da))

## [5.2.0](https://github.com/plone/mockup/compare/5.2.0-beta.5...5.2.0) (2025-02-07)

### Bug Fixes

- **pat datatables:** provide simple intitialization test ([addbacf](https://github.com/plone/mockup/commit/addbacf0fb6eb5be2ecea7929c2ace5538f404d2))

- **pat structure:** Minor popover styling fixes. ([653766d](https://github.com/plone/mockup/commit/653766d89bc6fee6fa67161e3d095e2d9a4f6768))

### Maintenance

- **bundle:** downgrade patternslib. ([78c4163](https://github.com/plone/mockup/commit/78c41639a34adff20b2e958be052ff4600f573cd))

- **bundle:** upgrade packages ([154bf8b](https://github.com/plone/mockup/commit/154bf8b98c9e08c3b904bafccffc2cde249623d7))

- **bundle:** Use latest backbone. ([c4deddb](https://github.com/plone/mockup/commit/c4deddb5e2e9f059cb32aad08041d3e60230b219))

- **pat structure:** skip one very long lasting test for now. ([e3f7c0d](https://github.com/plone/mockup/commit/e3f7c0d3f3a2b843902a4dd7dcfe4fc98e6d98cd))

## [5.2.0-beta.5](https://github.com/plone/mockup/compare/5.2.0-beta.4...5.2.0-beta.5) (2025-01-28)

### Bug Fixes

- **pat contentbrowser:** do not shrink preview and upload column width. Add more metadata to preview item. ([d413842](https://github.com/plone/mockup/commit/d4138420ff5de68c927204d9198f23fac274f77d))

- **pat select2:** sanitize select2 CSS to match Bootstrap form controls. ([eb65930](https://github.com/plone/mockup/commit/eb65930f4841439a288ae02957ff592cdff5eba3))

## [5.2.0-beta.4](https://github.com/plone/mockup/compare/5.2.0-beta.3...5.2.0-beta.4) (2025-01-27)

### Bug Fixes

- **pat contentbrowser:** scroll columns horizontally when deeply nested folders. ([0e77a7d](https://github.com/plone/mockup/commit/0e77a7dec3637ba87663aff5a875f00df9e95d62))

- **pat contentbrowser:** use previewItem Titel for select button label and ID for tooltip ([77ad7d3](https://github.com/plone/mockup/commit/77ad7d347012b4ff09f155f71d4e2f241e4e3783))

- **pat tinymce:** latest version 7.6.1 ([ea329e2](https://github.com/plone/mockup/commit/ea329e2043aa47d55cc9da9a62bc47e7f6fa954d))

## [5.2.0-beta.3](https://github.com/plone/mockup/compare/5.2.0-beta.2...5.2.0-beta.3) (2024-12-27)

### Bug Fixes

- **pat tinymce:** Fix Link/Image modal when inline mode is activated. ([a69f890](https://github.com/plone/mockup/commit/a69f8905644453c38787cb20bfbcf6c677dca1f8))

## [5.2.0-beta.2](https://github.com/plone/mockup/compare/5.2.0-beta.1...5.2.0-beta.2) (2024-12-18)

### Features

- **pat contentbrowser:** Register components with "@plone/registry" ([572ccff](https://github.com/plone/mockup/commit/572ccff33bdd2a9e86fd4b4f477fefb506598b5e))

- **pat contentbrowser:** use title attribute of select button to display path info of selected object ([d2538d2](https://github.com/plone/mockup/commit/d2538d2a0f14aaa890b700494375f7763f02ee28))

### Bug Fixes

- **build:** Fix `i18n` script to find msgids inside `_t` methods with multiline mapping dictionaries as second parameter. ([9b67923](https://github.com/plone/mockup/commit/9b67923662ba1f0dd7db3f58ab9e5d585e859593))

- **pat contentbrowser:** fix text overflow of select buttons in toolbar ([8dd0e5c](https://github.com/plone/mockup/commit/8dd0e5c4d9828ed75d3505698a13ee0bf50824a5))

- **pat modal:** fix focus trap when form is reloaded with validation errors. ([d9bc32e](https://github.com/plone/mockup/commit/d9bc32ec9cdf3b49885c8096735059a66286a0ee))

    Code modernisation

- **pat-structure:** If there are no search results, do not show pagination text. ([826bafe](https://github.com/plone/mockup/commit/826bafe13880fcfedc2f6f894fa385273c4ef310))

    Fixes: plone/mockup#1412
    Fixes: plone/Products.CMFPlone#3591
    closes [plone/mockup#1412](https://github.com/plone/mockup/issues/1412) [plone/Products.CMFPlone#3591](https://github.com/plone/Products.CMFPlone/issues/3591)

### Maintenance

- upgrade dependencies ([f8501bd](https://github.com/plone/mockup/commit/f8501bd7a35aa53c3e1c00f05d6325927e57a394))

## [5.2.0-beta.1](https://github.com/plone/mockup/compare/5.2.0-beta.0...5.2.0-beta.1) (2024-11-08)

### Bug Fixes

- **pat contentbrowser:** fix wrong vocabularyUrl lookup when `@[@get](https://github.com/get)Source` view is used. ([c0d30d0](https://github.com/plone/mockup/commit/c0d30d0964b8f67d7732c046dc5895d94d21b702))

## [5.2.0-beta.0](https://github.com/plone/mockup/compare/5.2.0-alpha.16...5.2.0-beta.0) (2024-10-30)

### Bug Fixes

- **build:** Fix bug with npm-run-all and npx ([6d7d824](https://github.com/plone/mockup/commit/6d7d824cc0cafe0edd13f9dc74c2bdf43c6c4ffc))

    See https://github.com/mysticatea/npm-run-all/issues/209

## [5.2.0-alpha.16](https://github.com/plone/mockup/compare/5.2.0-alpha.15...5.2.0-alpha.16) (2024-10-23)

### Bug Fixes

- **pat contentbrowser:** Followup for path fix: set the rootPath if nothing is given. ([91a1a03](https://github.com/plone/mockup/commit/91a1a0314557c0c2791067532eacaa29803ae44e))

## [5.2.0-alpha.15](https://github.com/plone/mockup/compare/5.2.0-alpha.13...5.2.0-alpha.15) (2024-10-23)

### Bug Fixes

- **pat contentbrowser:** fix when no path (root, context) provided. ([b5dea84](https://github.com/plone/mockup/commit/b5dea84b11ab6c1230980cc8e2c1b3cfd63266a9))

## [5.2.0-alpha.13](https://github.com/plone/mockup/compare/5.2.0-alpha.12...5.2.0-alpha.13) (2024-10-23)

### Features

- **pat contentbrowser:** Implement rootPath option to restrict access to a subfolder of a site structure ([8d8c110](https://github.com/plone/mockup/commit/8d8c11050f364be0e2fa3e107f5d35b86e75564f))

### Bug Fixes

- **pat contentbrowser:** Click on empty selecteditems field opens contentbrowser. ([bc0330e](https://github.com/plone/mockup/commit/bc0330ea74da10a48866ff42bcdbf25de6807ec3))

- **pat contentbrowser:** Consistent active state of selected folderish item. ([d086d78](https://github.com/plone/mockup/commit/d086d78bf343422699e8c64498b41dbfc49fc982))

- **pat contentbrowser:** Fix saving form with ENTER key. ([5835ee4](https://github.com/plone/mockup/commit/5835ee45279d211b41b26cdea983eac58af40cd3))

### Maintenance

- **build:** add sass version resolution ([5677d05](https://github.com/plone/mockup/commit/5677d055487d609008dac10da4d295bf4be6a2e2))

## [5.2.0-alpha.12](https://github.com/plone/mockup/compare/5.2.0-alpha.11...5.2.0-alpha.12) (2024-09-30)

### Features

- **pat contentbrowser:** favorites as component ([4e5a393](https://github.com/plone/mockup/commit/4e5a39325aa3e979a6f85ae2800aecef56e43ec8))

- **pat contentbrowser:** recently used items as component. ([a52337d](https://github.com/plone/mockup/commit/a52337da8a79da75bc97223828a6891655c5b741))

### Bug Fixes

- **Build:** Silence SASS 1.79 deprecation warnings, until this is solved in Bootstrap upstream. ([6bc653a](https://github.com/plone/mockup/commit/6bc653a99c029a0183146681b672cd9b026a66de))

- Fix SASS 1.79 deprecation warnings. ([bbccb0c](https://github.com/plone/mockup/commit/bbccb0c0b93e9ddf1e721f961d9cd7f9c85efd85))

- **pat contentbrowser:** Add width parameter. ([f9af8a8](https://github.com/plone/mockup/commit/f9af8a896246c7891380a95692735158b521b5d7))

- **pat contentbrowser:** dispatch "change" event. ([596bc39](https://github.com/plone/mockup/commit/596bc39a86e8796677b21b6f869eb54c7a099f1b))

- **pat contentbrowser:** Skip multiselection when "maximumSelectionSize" is 1 ([85f2dc6](https://github.com/plone/mockup/commit/85f2dc627249ede983fe28084c71b2d6da1fe505))

- **pat querystring:** use contentbrowser for internal path selection. ([8ba6adc](https://github.com/plone/mockup/commit/8ba6adc10a9438225d30f86f831846d5414438e6))

- **pat structure:** Refactor -> do not import bootstrap resources but use css variables ([4d89dca](https://github.com/plone/mockup/commit/4d89dcad929332c4477d34759cc62a85389a3bab))

### Maintenance

- **build:** Update README, move pat-relateditems to deprecated patterns. ([d88c73d](https://github.com/plone/mockup/commit/d88c73de66f435039bc30fe3e73bd2626cc10fef))

## [5.2.0-alpha.11](https://github.com/plone/mockup/compare/5.2.0-alpha.10...5.2.0-alpha.11) (2024-09-18)

### Features

- add filter to contentbrowser ([5c1fd44](https://github.com/plone/mockup/commit/5c1fd44e79649ecbf2956936a19a734c7af4827d))

- add icon resolver/ resolveIcon action ([aa5097c](https://github.com/plone/mockup/commit/aa5097cae99ecb5a196b41c94317d2f26fa5e6b8))

- add upload pattern WIP ([3fe361b](https://github.com/plone/mockup/commit/3fe361bb53edfdea274b1c9eecc7252c40fb5d1e))

- **pat contentbrowser:** extend features and polishing. ([aa78589](https://github.com/plone/mockup/commit/aa785897b14b0318bb9b0bfaa5702581789dd8d4))

- WIP svelte content-browser ([da73b82](https://github.com/plone/mockup/commit/da73b821d18ad9b25e6b04821b450cabf798a359))

### Bug Fixes

- back to svelte3, fix selector in tinymce init of ContentBrwser ([c03f086](https://github.com/plone/mockup/commit/c03f0869563ea5ab5b9e31f1d84fb1de02ca60c4))

- clean up ([17a45c6](https://github.com/plone/mockup/commit/17a45c66087e83a3ccc8a09bddf7ed73e5b0421e))

- make inserting images working ([949644c](https://github.com/plone/mockup/commit/949644c970623ce396f78a14937636a04ed9dd06))

- **pat structureupdater:** re-enable pattern and cleanup README ([a3f3720](https://github.com/plone/mockup/commit/a3f3720d755ea01066de5726463bd2eae12ea3cc))

- pat-tinymce after rebase and svelte update 4.x ([fcb978c](https://github.com/plone/mockup/commit/fcb978c8452add2ba7c581e9ba96da475c609585))

- working image and link in Tinymce ([bcff710](https://github.com/plone/mockup/commit/bcff710e3b3317da8deabaefcdf106863fcf5404))

- working internal/external link ([0fa744c](https://github.com/plone/mockup/commit/0fa744c68900e2ca17362b8a73f44943b0b52b36))

## [5.2.0-alpha.10](https://github.com/plone/mockup/compare/5.2.0-alpha.9...5.2.0-alpha.10) (2024-08-26)

### Bug Fixes

- **pat tinymce:** Save value on 'change' event to fix validation. ([1a4bc14](https://github.com/plone/mockup/commit/1a4bc145926f0d56014460621fd83bcf85fbcf82))

## [5.2.0-alpha.9](https://github.com/plone/mockup/compare/5.2.0-alpha.8...5.2.0-alpha.9) (2024-08-20)

### Bug Fixes

- **pat modal:** Update `prependContent` selector to avoid duplicated messages in modal. ([020a943](https://github.com/plone/mockup/commit/020a94379a1219cb7ffbd7ea0a6ff56014df3f44))

- **pat structure:** Fix Sass compiler warnings ([9bbcf00](https://github.com/plone/mockup/commit/9bbcf00487eaaf67c8dc75d362ec406c49ab0dce))

### Maintenance

- dependency updates ([08fc178](https://github.com/plone/mockup/commit/08fc178ab29e2d9c2caee003ed8f650c3d9ab82d))

- upgrade dependencies and add tinymce 7.3.0 note (use 7.2.1 for now) ([05100b0](https://github.com/plone/mockup/commit/05100b05a7856940f37a4aef993f0c02b7e93600))

## [5.2.0-alpha.8](https://github.com/plone/mockup/compare/5.2.0-alpha.7...5.2.0-alpha.8) (2024-07-16)

### Bug Fixes

- **pat modal:** Translated close button label. ([7080868](https://github.com/plone/mockup/commit/7080868c8b1767ee484e6b3f0ca72ee88a1a76c6))

- **pat tinymce:** Backport open source `template` plugin from TinyMCE 6.x ([0211093](https://github.com/plone/mockup/commit/02110933143fd651f1c48adddad7d6279b773773))

### Maintenance

- dependency upgrades ([8ef97dd](https://github.com/plone/mockup/commit/8ef97ddb44a65749010ff84b4d09b932bfe76693))

- **pat tinymce:** upgrade to TinyMCE 7.1 and latest language pack ([279d4ea](https://github.com/plone/mockup/commit/279d4ea26c8811e7f8bc6aa999a64de4ed3d4268))

## [5.2.0-alpha.7](https://github.com/plone/mockup/compare/5.2.0-alpha.6...5.2.0-alpha.7) (2024-04-25)

### Features

- **pat tinymce:** TinyMCE 7 ([661a538](https://github.com/plone/mockup/commit/661a5386db0ba4f1d859be01f3915130aa631eae))

    Upgrade to TinyMCE 7 without any breaking changes in core Plone.
    If you have custom TinyMCE plugins, please check with https://www.tiny.cloud/docs/tinymce/latest/migration-from-6x/ if you need to upgrade your code.

### Bug Fixes

- **pat structure:** add test for order-support ([f3ffa0c](https://github.com/plone/mockup/commit/f3ffa0cde57cb07c098dee28bbe1805923039dcb))

- **pat structure:** enable and fix skiped tests ([018fa28](https://github.com/plone/mockup/commit/018fa286a7584b922a2361b30be7be2482afc0e6))

### Maintenance

- **docs:** Add a Pattern overview page. ([3b70681](https://github.com/plone/mockup/commit/3b706810f344ab9f3c497a924a4400e0d22fa227))

- **docs:** Add chapter about Mockup usage. ([f7988b2](https://github.com/plone/mockup/commit/f7988b261729c62a3324c899a3d042b956bf5988))

- **docs:** Improve the documentation. ([1226087](https://github.com/plone/mockup/commit/1226087462e1e7b66efb31d6bac7d3e0959970cb))

## [5.2.0-alpha.6](https://github.com/plone/mockup/compare/5.2.0-alpha.5...5.2.0-alpha.6) (2024-02-28)

### Maintenance

- explicit datatables.net* resolution versions ([e0a5ee9](https://github.com/plone/mockup/commit/e0a5ee902f3bbfebb872d9fac409ec189e5771f2))

## [5.2.0-alpha.5](https://github.com/plone/mockup/compare/5.2.0-alpha.4...5.2.0-alpha.5) (2024-02-27)

### Bug Fixes

- pat-tinymce: fix duplicating image node when updateing already inserted image. ([d7c1ae7](https://github.com/plone/mockup/commit/d7c1ae7f4992dd0874a64d11ef561f597b2f96db))

## [5.2.0-alpha.4](https://github.com/plone/mockup/compare/5.2.0-alpha.3...5.2.0-alpha.4) (2024-02-26)

### Bug Fixes

- calculate select2 results max-height correctly when they are opened as "dropup" ([4dfebfe](https://github.com/plone/mockup/commit/4dfebfeed08b9c8bc7ffd0c586f1a29c781dd70d))

- correct selector for current select2 results list for calculating max-height ([6a51881](https://github.com/plone/mockup/commit/6a51881f1866fbda68f7a4ed517ba6f03cefb63a))

### Maintenance

- upgrade dependencies ([005aa14](https://github.com/plone/mockup/commit/005aa1405f7b275c4c5123bab9bf0019efcef6c8))

## [5.2.0-alpha.3](https://github.com/plone/mockup/compare/5.2.0-alpha.2...5.2.0-alpha.3) (2023-12-12)

### Bug Fixes

- **pat structure:** do not close filter popover when selecting query criterias (firefox) ([40c6b9e](https://github.com/plone/mockup/commit/40c6b9e9fb6163c92c402e215957c8a0530b9641))

### Maintenance

- fix CI setup ([f47e612](https://github.com/plone/mockup/commit/f47e612f6d849bc8f2e5096d0b39ba4b346b7810))

- upgrade dependencies ([a2c6eaf](https://github.com/plone/mockup/commit/a2c6eaf109a027b6cf70dbc78872718cbe104431))

## [5.2.0-alpha.2](https://github.com/plone/mockup/compare/5.2.0-alpha.1...5.2.0-alpha.2) (2023-10-31)

### Bug Fixes

- **pat tinymce:** call link/image plugins on the correct tiny instance. ([9228721](https://github.com/plone/mockup/commit/9228721ccc8751804a4a852d05edeb3cf8faa4ce))

## [5.2.0-alpha.1](https://github.com/plone/mockup/compare/5.2.0-alpha.0...5.2.0-alpha.1) (2023-10-24)

### Bug Fixes

- **pat tinymce:** fix path to translations ([61adac7](https://github.com/plone/mockup/commit/61adac75e805e31d3ff842c51671435eb9e877b6))

## [5.2.0-alpha.0](https://github.com/plone/mockup/compare/5.1.5...5.2.0-alpha.0) (2023-10-20)

### Features

- **pat tinymce:** Update TinyMCE to version 6 ([9f22404](https://github.com/plone/mockup/commit/9f224048b2d1cb6de6f8818f84f18cb73724ea1a))

### Bug Fixes

- **pat relateditems:** Do not auto-close upload dropdown when clicking "browse" button. ([cd30774](https://github.com/plone/mockup/commit/cd30774e80b8262fa602e0af7486f22e96cbfa23))

- **pat relateditems:** Fix styling when inside a modal. ([e5d5aa9](https://github.com/plone/mockup/commit/e5d5aa9f495f36b03184e25b57838608a6edab31))

### Maintenance

- Update dependencies ([37d8675](https://github.com/plone/mockup/commit/37d8675a64e56718f1d9bcadff33646eb1e2411d))

## [5.1.5](https://github.com/plone/mockup/compare/a5801127a38c9c97e464e8918ed01e424ff28686...5.1.5) (2023-09-19)

### Bug Fixes

- **pat tinymce:** Properly await the select2 initialization when using it from the insert image or insert link dialogs ([#1342](https://github.com/plone/mockup/issues/1342)) ([a580112](https://github.com/plone/mockup/commit/a5801127a38c9c97e464e8918ed01e424ff28686))

### Maintenance

- `@patternslib/dev = 3.5.0` ([2d5140c](https://github.com/plone/mockup/commit/2d5140ccfe2a0db2e4a0e5082aa520c28e258b0b))

- Bootstrap 5.3.2 ([f82b469](https://github.com/plone/mockup/commit/f82b4690f474430262284f20466aa4721bbe012c))

## [5.1.4](https://github.com/plone/mockup/compare/5.1.3...5.1.4) (2023-08-09)

### Bug Fixes

- **pat structure:** Fix popover-structure-columns, use 2-column layout ([9fb499e](https://github.com/plone/mockup/commit/9fb499e41f47b19629163c3cb2bd9c69fd829881))

- **pat structure:** Fix sticky position when toolbar is on top ([2b20d9b](https://github.com/plone/mockup/commit/2b20d9b8f03f15c9be0f365aed80899d0f3f900a))

- **pat tinymce:** Fix image modal with selected image. ([da50ee3](https://github.com/plone/mockup/commit/da50ee3b9d13cd1290e68a15777b3ca2fd76b567))

### Maintenance

- **Docs:** fix table in modal. ([f2eb54a](https://github.com/plone/mockup/commit/f2eb54a09d7743d36622c63024244376a789e07e))

## [5.1.3](https://github.com/plone/mockup/compare/5.1.2...5.1.3) (2023-07-30)

### Maintenance

- Add sinon to in jest config. ([7aa8a9e](https://github.com/plone/mockup/commit/7aa8a9e56fc7e9eb75b157594d255c97d0ac5b44))

- **Dependencies:** Upgrade dependencies. ([b41d4ca](https://github.com/plone/mockup/commit/b41d4caf4aa83083119b6eca83896d7ee62e0365))

## [5.1.2](https://github.com/plone/mockup/compare/5.1.1...5.1.2) (2023-07-26)

### Bug Fixes

- **pat-upload:** Prevent duplicate initialization of the dropzone. ([5e15a78](https://github.com/plone/mockup/commit/5e15a78e62b1f8e9f73550555d63a5051ccbed3e))

    Fixes: https://github.com/plone/Products.CMFPlone/issues/3814

### Maintenance

- Upgrade Bootstrap to 5.3.1 ([ccb066a](https://github.com/plone/mockup/commit/ccb066abc086388ed6bd0c70609dc686e2da4aff))

## [5.1.1](https://github.com/plone/mockup/compare/5.1.0-alpha.5...5.1.1) (2023-05-31)

### Maintenance

- Bootstrap 5.3 final ([e9c7824](https://github.com/plone/mockup/commit/e9c78241b7b42e935f66086f1e572b98c1336fd1))

## [5.1.0-alpha.5](https://github.com/plone/mockup/compare/5.1.0-alpha.4...5.1.0-alpha.5) (2023-05-30)

### Maintenance

- Upgrade dependencies. ([83189bf](https://github.com/plone/mockup/commit/83189bfb082a711ee1e7c07957b00fbf7436a1a2))

    Also use @patternslib/dev 3.3.5 which fixes missing build files in the npm release.

## [5.1.0-alpha.4](https://github.com/plone/mockup/compare/5.1.0-alpha.3...5.1.0-alpha.4) (2023-05-17)

### Bug Fixes

- Get the remote bundle name from package.json. ([079c3c2](https://github.com/plone/mockup/commit/079c3c272af87fcdb87c796d5d0287598b3ad614))

- Include the select2 patch in the npm package. ([6b8d0fb](https://github.com/plone/mockup/commit/6b8d0fbc6ab0a04c4ed6e772473905c24793fb74))

- **pat reccurrence:** Fix default selected range option if there's no "repeat forever" button (which is default in the event behavior). ([06441b1](https://github.com/plone/mockup/commit/06441b1675d9b228fe1b50c2505a09ed228ad4d9))

- **pat tinymce:** Add urlconverter_callback and do not convert external links/images urls ([aca7201](https://github.com/plone/mockup/commit/aca72015d68c87cb32ee2d606b270fe1216d8485))

- **pat tinymce:** Do not remove current paragraph when inserting image. ([856b519](https://github.com/plone/mockup/commit/856b519c8f598aa93d629d1b786984c7b08e7db3))

### Maintenance

- update dependencies ([44c5a0b](https://github.com/plone/mockup/commit/44c5a0b1d6a5e9417f5cdd744df6e0c9fed27893))

## [5.1.0-alpha.3](https://github.com/plone/mockup/compare/5.1.0-alpha.2...5.1.0-alpha.3) (2023-04-22)

### Bug Fixes

- **pat textareamimetypeselector:** Async initialization of textareas. Fixes TinyMCE in modals not showing up (see mosaic) ([c6d359c](https://github.com/plone/mockup/commit/c6d359c3d0dcebbee8a99cae8ca78a3ebef14947))

### Maintenance

- **pat-contentloader:** Fix demo with loading an external page by loading itself. ([20f3b02](https://github.com/plone/mockup/commit/20f3b0273c40a2c50b4cd507b0da91101d8aadd8))

- Upgrade dependencies. ([0421f2a](https://github.com/plone/mockup/commit/0421f2a5bafd5e6d9740f17fbd877ad28f23a1e6))

## [5.1.0-alpha.2](https://github.com/plone/mockup/compare/5.1.0-alpha.1...5.1.0-alpha.2) (2023-04-17)

### Features

- Update Bootstrap Icons 1.10.4 ([9a2111a](https://github.com/plone/mockup/commit/9a2111a35e58e0949c2eecf930372a2d9dd25dbb))

- Upgrade bootstrap to 5.3.0-alpha3 ([4d1f63e](https://github.com/plone/mockup/commit/4d1f63e568fa94a6381cd65ed4247f1102f7eef1))

### Bug Fixes

- **pat recurrence:** Fixes for 'Repeat on' for Yearly and Monthly options ([d57d9c2](https://github.com/plone/mockup/commit/d57d9c2c196e1fb91b7a7c74932b1171cda8493b))

- **pat tinymce:** Do not add picture-variants classes and attributes to external images. ([a6e6161](https://github.com/plone/mockup/commit/a6e6161816e188c703b150c2f26e81f2d5de41e9))Fixes: https://github.com/plone/mockup/issues/1302

### Maintenance

- Version resolution for nwsapi ([877dfca](https://github.com/plone/mockup/commit/877dfcab2f6dcf80de3ccfc2e0940f82d5ab2dcc))

## [5.1.0-alpha.1](https://github.com/plone/mockup/compare/5.1.0-alpha.0...5.1.0-alpha.1) (2023-03-30)

### Features

- add `pat-checklist` ([a6d6ffc](https://github.com/plone/mockup/commit/a6d6ffc6567f888b9fb61cc7075bf3ed47c2db62))

- **pat select2:** update styles to more closely resemble styles of classic.demo.plone.org ([6cb0822](https://github.com/plone/mockup/commit/6cb0822fc6d6e131f986d3ccbba28cbd4ef88356))

- update bootstrap to 5.3.0-alpha2 ([7e9c832](https://github.com/plone/mockup/commit/7e9c8325f6401c8de1b9e5dbf69210c6ec2768e7))

### Bug Fixes

- **pat recurrence:** Various UI issues in recurrence modal. ([0c74143](https://github.com/plone/mockup/commit/0c74143253d06305fb44bdb885f5460596fab209))

## [5.1.0-alpha.0](https://github.com/plone/mockup/compare/5.0.5...5.1.0-alpha.0) (2023-03-04)

### Maintenance

- update dependencies ([f469155](https://github.com/plone/mockup/commit/f469155bc02855208aab8765774094cf76d56924))@patternslib/patternslib=9.8.1-alpha-0
  bootstrap=5.3.0-alpha1
  bootstrap-icons=1.10.3

## [5.0.5](https://github.com/plone/mockup/compare/5.0.4...5.0.5) (2023-02-15)

### Bug Fixes

- **pata-datatables:** Need to downgrade due to incompability. ([f5c156c](https://github.com/plone/mockup/commit/f5c156c7ba94bec402f9f5978444c8122a771fe7))

## [5.0.4](https://github.com/plone/mockup/compare/5.0.3...5.0.4) (2023-02-15)

### Bug Fixes

- **pat-datatables:** Downgrade datatables to 1.12 to fix import errors. ([585ea8a](https://github.com/plone/mockup/commit/585ea8a972cba364f52c5fcf7d3927e01b9d87a4))

- **pat-datatables:** Fix tests. ([9923015](https://github.com/plone/mockup/commit/9923015d6a366ae19b1895301dce1c00845cb587))Fix pat-structure test by requiring datatables from the test-setup
  beforehand loading the test files. This is a necessary step for
  datatables which wouldn't otherwise be attached to jQuery in tests.
  Also freshly wrap the element with jQuery in the Patterns init method
  after datatables was imported. A non-jQuery setup does not work at the
  moment.

### Maintenance

- **cleanup:** Replace deprecated API calls. ([14c36bc](https://github.com/plone/mockup/commit/14c36bc8ec5b17f60defe9c2aafc1a7e4270c91a))

- **pat-datatables:** Actually, include all the datatables libraries. ([67ad865](https://github.com/plone/mockup/commit/67ad865bbd659b5c2b5626ce120bcc3c278aac66))We're depending on them anyways, so let's import all.
  It's just a few kb of Bootstrap initialization code.

- Remove regenerator-runtime. This is not needed anymore. ([537219e](https://github.com/plone/mockup/commit/537219ec04bb0562d215409de8b08ee55935193a))

## [5.0.3](https://github.com/plone/mockup/compare/5.0.2...5.0.3) (2023-02-13)

### Bug Fixes

- **pat-relateditems:** Fix upload view. ([817d0e1](https://github.com/plone/mockup/commit/817d0e118d252b2409e0a065529a21cdc8ce80aa))

### Maintenance

- **Cleanup:** Autoformat with prettier. ([389b884](https://github.com/plone/mockup/commit/389b884cab5c9ce3a42f46a7e1fdb0741427e181))

- **Cleanup:** Fix eslint warnings. ([ff2def9](https://github.com/plone/mockup/commit/ff2def9b4ab0548b68f90633785772359d67dbf2))

- **Cleanup:** Fix more eslint warnings. ([e885446](https://github.com/plone/mockup/commit/e8854464552a07b8dd85608e458a0371282665cd))

- **Cleanup:** Fix remaining eslint warnings. ([38b9a85](https://github.com/plone/mockup/commit/38b9a851296c94540cc681af4458c240ec2b6a1b))

- **Cleanup:** Remove unused tests. ([f7a9bd3](https://github.com/plone/mockup/commit/f7a9bd35014063af9b09ff867c981393026895d0))

- **Cleanup:** Replace deprecated jquery API usage. ([3238565](https://github.com/plone/mockup/commit/323856592fbe58127ddbd156d2633b1aad8492a9))

- **Docs:** Update development information in the README. ([7a4a16f](https://github.com/plone/mockup/commit/7a4a16f7d0ea11b26f377a846b676f7d384908b2))

- Enable eslint and testing in GHA and the Makefile. ([014d872](https://github.com/plone/mockup/commit/014d87245f3487355532732acf4dc918c0ff4fbb))

## [5.0.2](https://github.com/plone/mockup/compare/5.0.1...5.0.2) (2023-02-13)

### Bug Fixes

- **pat recurrence:** Correct starttime of RDATE in recurrence. ([e70414f](https://github.com/plone/mockup/commit/e70414f0a0d0f73608e785fb27c6969e7e16fbe7))

## [5.0.1](https://github.com/plone/mockup/compare/5.0.0...5.0.1) (2023-02-10)

### Bug Fixes

- **pat-select2:** Do not replace multi select fields for pat-querystring. ([f096319](https://github.com/plone/mockup/commit/f096319ecb6c341558f0202e442772cb90cd11b2))A select[multiple] field without the multiple pattern option set is no longer
  replaced with a input[type=hidden].
  This fixes a problem in pat-querystring where switching from one
  criteria to another duplicated the Select2 fields.
  Select2 deals just fine with select[multiple] fields. The replacement
  part should be evaluated for validity and eventually removed for a future
  Mockup release.

## [5.0.0](https://github.com/plone/mockup/compare/5.0.0-beta.11...5.0.0) (2023-02-09)

### Features

- **pat-livesearch:** Make the timeout to hide the livesearch after focus was lost configurable. ([d939dd8](https://github.com/plone/mockup/commit/d939dd8c2a5e51bbb7fdde9502a8ba89e53f9968))

- **pat-relateditems:** Add ajaxTimeout option to configure the time to wait before ajax requests are done. ([44cdcc4](https://github.com/plone/mockup/commit/44cdcc410bfad66915eee8022823fd48af3b4afe))

- **pat-select2:** Add ajaxTimeout option to configure the time to wait before ajax requests are done. ([cd1d491](https://github.com/plone/mockup/commit/cd1d491a3430490128bb5f27e333c01dc83da65d))

### Bug Fixes

- **pat-relateditems:** Adapt to recent changes in pat-select2. ([1058ba8](https://github.com/plone/mockup/commit/1058ba8327820bc52b9e7d985c5422d697d1e62a))

- **pat-select2:** Do not load the english language translation files. English is the default language and no englich translation file exists. ([a4f6ad7](https://github.com/plone/mockup/commit/a4f6ad73f1c3f49f18a7184fd159d9b022dac3fe))

- **pat-select2:** Fix replacing the select with an input in multiple selection selects. ([9a27fd3](https://github.com/plone/mockup/commit/9a27fd39569e5ca0732826e1e1554be3557eea7f))

### Maintenance

- **pat structure:** fixing structure tests ([2b233c0](https://github.com/plone/mockup/commit/2b233c0ec89a7f9faee850eb3fdd3ccd383b96a9))

- **pat tinymce:** Uncomment and fix more tests ([6001867](https://github.com/plone/mockup/commit/6001867f933bc45192705d5dacda5550f1b22491))

- **pat-autotoc:** Remove test for jQuery plugin registration. That mode isn't supported anymore. ([391353e](https://github.com/plone/mockup/commit/391353e7d1d5fb416d17946323a58465364f6fad))

- **pat-livesearch:** Fix tests. ([69471b1](https://github.com/plone/mockup/commit/69471b128016b615ac44bcbe5bb5287b49c0506c))

- **pat-relateditems:** Fix tests. ([d917e4c](https://github.com/plone/mockup/commit/d917e4cb626f660ddf37cdf9f3b102f31e15897f))

- **pat-relateditems:** Modernize code. ([d8f2daa](https://github.com/plone/mockup/commit/d8f2daa9f45b6805dd9f35e791437e04bce47267))

- **pat-select2:** Fix tests. ([1ed3d6d](https://github.com/plone/mockup/commit/1ed3d6db8f9c8ab94de19f7c279f12b590da94c5))

- **pat-select2:** Fix tests. ([a8cf916](https://github.com/plone/mockup/commit/a8cf916904ae3b9746cab5d1cd1bd005a2b9ddbb))

- **pat-select2:** Modernize code. ([5588e96](https://github.com/plone/mockup/commit/5588e96ef1100e3a3522a719f7765eb53646de4a))

- **pat-sortable:** Fix tests. ([39efedd](https://github.com/plone/mockup/commit/39efedd5ccdb96cb23d955616673aa4ba649a71c))

- update iconmap.json ([41ba5e2](https://github.com/plone/mockup/commit/41ba5e22e296ec2402c1bc0fbdedc569d22f979f))

- Upgrade DataTables to 13. ([54f4d29](https://github.com/plone/mockup/commit/54f4d299ad4d80a77c3a50cfd651b31fced5e61b))

- Upgrade dependencies. ([8590f2b](https://github.com/plone/mockup/commit/8590f2b737eebbb69976a0394bdfb7dd57480de7))

## [5.0.0-beta.11](https://github.com/plone/mockup/compare/5.0.0-beta.10...5.0.0-beta.11) (2023-01-13)

### Bug Fixes

- **pat recurrence:** fix wrong month in BYENDDATE and RDATE when adding and occurrence ([76099ff](https://github.com/plone/mockup/commit/76099ffdee588d32e09d27147cdb5b400e7d544c))

## [5.0.0-beta.10](https://github.com/plone/mockup/compare/5.0.0-beta.9...5.0.0-beta.10) (2023-01-11)

### Bug Fixes

- **pat recurrence:** initial editing and correct time for additional RDATE values ([195ad31](https://github.com/plone/mockup/commit/195ad318492a77796193f5aa89abe35f4df4cbce))

## [5.0.0-beta.9](https://github.com/plone/mockup/compare/5.0.0-beta.8...5.0.0-beta.9) (2023-01-11)

### Maintenance

- update [@patternslib](https://github.com/patternslib) packages ([1439c02](https://github.com/plone/mockup/commit/1439c02b99bc4809ffcbe2d0640d428b1623603e))

## [5.0.0-beta.8](https://github.com/plone/mockup/compare/5.0.0-beta.7...5.0.0-beta.8) (2023-01-11)

### Bug Fixes

- **pat recurrence:** Fix recurrencewidget to initialize saved values correctly and fix RDATE and EXDATE editing ([f2f8336](https://github.com/plone/mockup/commit/f2f8336c8fa47f682728d2fc91d28d35995d9431))

### Maintenance

- **pat textareamimetypeselector:** Fix tests. ([99e646a](https://github.com/plone/mockup/commit/99e646a5548d622c265b42ac5ed44f64f21cb2e3))

## [5.0.0-beta.7](https://github.com/plone/mockup/compare/5.0.0-beta.6...5.0.0-beta.7) (2022-12-12)

### Bug Fixes

- **pat tinymce:** Add plonelink and ploneimage to valid_plugins always. ([9319689](https://github.com/plone/mockup/commit/9319689ccc3335f6fd592b5120c4023831c08f5a))

### Maintenance

- **pat tinymce:** Cleanup old code no longer needed. closes gh-1198 ([6e2803f](https://github.com/plone/mockup/commit/6e2803f66f15316a036f9e39604ad7883ebb3653))

## [5.0.0-beta.6](https://github.com/plone/mockup/compare/5.0.0-beta.5...5.0.0-beta.6) (2022-12-12)

### Bug Fixes

- Also include webpack.config.js in the build which is extended in plone.staticresources. ([ac4e717](https://github.com/plone/mockup/commit/ac4e7177939bf1e7027d8516e0d07438bca65c5c))

## [5.0.0-beta.5](https://github.com/plone/mockup/compare/5.0.0-beta.4...5.0.0-beta.5) (2022-12-12)

### Features

- **Build:** Include the build in the npm package. ([626a267](https://github.com/plone/mockup/commit/626a26713ae5cef0673add0c6e69cd82502aeea6))The compiled build is now included in npm packages by including the dist
  directory in .npmignore. To not increase the package size too much the
  JavaScript map files are not included. Now you can include Patternslib
  by using unpkg or jsDelivr like so:

https://unpkg.com/@patternslib/pat-code-editor@4.0.0/dist/bundle.min.js
or
https://cdn.jsdelivr.net/npm/@patternslib/pat-code-editor@4.0.0/dist/bundle.min.js

- **pat tinymce:** Improve tinymce async initialization. Proper fallback when specific languages are not found, and avoid errors for missing or not found plugins. fixes gh-1253 ([a4d4e78](https://github.com/plone/mockup/commit/a4d4e78d596a62a3166635423b8cb337bf79f73b))

### Bug Fixes

- **pat modal:** Fix close selector for default cancel buttons. ([4905251](https://github.com/plone/mockup/commit/490525106a04a1998ae0a699bd21a7442a04a073))

- **pat recurrence:** Update occurrences on every field change/blur. ([4bf7430](https://github.com/plone/mockup/commit/4bf7430d5452291f17548d89f7e8236e50964ba6))

- **pat registry:** Fix record editing modals. ([8a864cf](https://github.com/plone/mockup/commit/8a864cf512d3a1672aca24ca769de92d7b4774c3))

- **pat structure:** fix escaped HTML in crumb and rename title. ([88ec616](https://github.com/plone/mockup/commit/88ec616559ee556f14f61c0dc8c4e6f3fd96fa01))

- **pat-datatables:** Fix DataTables problem with new version. ([9081186](https://github.com/plone/mockup/commit/9081186f943572640fee760f3e7975d1541398ea))The 1.13.1 series of datatables-net introduced an import error.
  Fixing the version to the previous version which was known to work and exculde some imports with produce the same failure.

### Maintenance

- **Build:** Upgrade dependencies. ([7a46c8f](https://github.com/plone/mockup/commit/7a46c8fcba6d2b372d274ab83ce2fd4c8a988a14))

- define YARN in our Makefile. ([b589434](https://github.com/plone/mockup/commit/b589434397767240feda3f4bbf03f9332c1dfe53))

- Maintain own test setup config. ([238ff3b](https://github.com/plone/mockup/commit/238ff3b19b8da756285a306defadc00ae163b908))Don't extend from @patternslib/patternslib for setting up tests.
  The config files are not included in the npm package distributions anymore.

- **pat-texteditor:** Use class based extension of @patternslib/pat-code-editor. ([1557679](https://github.com/plone/mockup/commit/15576797e51338d4345a90e242ede190d861f6b1))

- **pat-validation:** Update customization of error-template which is now a method of the Validation class. ([70c8c6b](https://github.com/plone/mockup/commit/70c8c6b4c291526035966d28d015ea4e4fb55d66))

## [5.0.0-beta.4](https://github.com/plone/mockup/compare/5.0.0-beta.3...5.0.0-beta.4) (2022-11-30)

### Features

- **i18n:** export "plone" and "widgets" translation domains ([9a8858d](https://github.com/plone/mockup/commit/9a8858de3f0120e740281075c4c7902111e16164))

- **pat livesearch:** toggle d-none instead of using the style attribute to show/hide the results ([c17c87d](https://github.com/plone/mockup/commit/c17c87d1a0b16702c8e2c0a4ae4ff80dcb09c0a4))

- **pat structure:** define translatable columns and translate with `plone` domain. ([117e480](https://github.com/plone/mockup/commit/117e4804b0d10c944c458dfe8ecdc1e6e331ec75))

### Bug Fixes

- **pat structure:** Bring back state color to `review_state` column. ([e02fe26](https://github.com/plone/mockup/commit/e02fe2622e34027193348cbd094c7e42642d9627))

### Maintenance

- **build:** Update dependencies. ([2547019](https://github.com/plone/mockup/commit/2547019e61e24d76be7b6accc314dca09a489e5e))

## [5.0.0-beta.3](https://github.com/plone/mockup/compare/5.0.0-beta.2...5.0.0-beta.3) (2022-11-23)

### Maintenance

- Update Bootstrap -> 5.2.3 ([acd098e](https://github.com/plone/mockup/commit/acd098e338fd4ffcea20c7493551fed7edb114c1))

- Upgrade dependencies ([d530364](https://github.com/plone/mockup/commit/d53036498cf4ff6e228a25f932df55584df9f6b5))

## [5.0.0-beta.2](https://github.com/plone/mockup/compare/5.0.0-beta.1...5.0.0-beta.2) (2022-11-18)

### Maintenance

- Upgrade dependencies. ([06ea46c](https://github.com/plone/mockup/commit/06ea46c23d6f28cc8d9e3fa6449f041b0d5db46c))

## [5.0.0-beta.1](https://github.com/plone/mockup/compare/5.0.0-beta.0...5.0.0-beta.1) (2022-11-18)

### Bug Fixes

- **Build:** Temporarily disable linting as long we're in prerelease mode. ([8387ebf](https://github.com/plone/mockup/commit/8387ebfea709a7bb2a7dcff22a8639a09feb81bd))

- **Build:** Temporarily disable linting/testing as long we're in prerelease mode. ([b740390](https://github.com/plone/mockup/commit/b74039040610e7e68a925d1dd84757365efe95ab))

- **Build:** Use single-colon target for check to overwrite the original from @patternslib/dev. ([316a9eb](https://github.com/plone/mockup/commit/316a9ebbdead0ec3a1d2c8810ec9693840a2d4bd))

### Maintenance

- **Build:** Upgrade dependencies. ([cb3d465](https://github.com/plone/mockup/commit/cb3d46516a55b5682887c837b67cc9062407c9f2))

- **Bundle:** Upgrade dependencies. ([32f2d86](https://github.com/plone/mockup/commit/32f2d86b762d17ba5330f62c0d593418e2dd50d7))

## [5.0.0-beta.0](https://github.com/plone/mockup/compare/5.0.0-alpha.27...5.0.0-beta.0) (2022-11-18)

## [5.0.0-alpha.27](https://github.com/plone/mockup/compare/5.0.0-alpha.26...5.0.0-alpha.27) (2022-11-17)

### Bug Fixes

- **pat tinymce:** remove picture-variants defaults ([47a9d6a](https://github.com/plone/mockup/commit/47a9d6a41228d2ebd2f10071a5232318f54c4187))

- set correct max-height for select2-results area ([4152adc](https://github.com/plone/mockup/commit/4152adc20aa20b268331fbf27881ce79478a1dca))

### Maintenance

- Upgrade dependencies ([cad4b9a](https://github.com/plone/mockup/commit/cad4b9af6d665de7e08e8974874b0bc1ce30aef1))

## [5.0.0-alpha.26](https://github.com/plone/mockup/compare/5.0.0-alpha.25...5.0.0-alpha.26) (2022-11-14)

### Bug Fixes

- **Build:** Fix webpack cacheGroup optimization configuration. ([df853db](https://github.com/plone/mockup/commit/df853dbee2c6cf3eab9fa3e9a8e8f18dcbe24363))

## [5.0.0-alpha.25](https://github.com/plone/mockup/compare/5.0.0-alpha.24...5.0.0-alpha.25) (2022-11-07)

### Features

- **pat tinymce:** Only import plugins that are actually enabled ([85846e6](https://github.com/plone/mockup/commit/85846e69295cf1209c72a51d1a44bca193e6fa8b))

- Use webpack's `splitChunks` optimization for generating chunks ([6209520](https://github.com/plone/mockup/commit/62095201a66ffc5ae5c418f2a7ffe044b6bd75ac))

### Bug Fixes

- **core i18n:** fix tests ([65f0379](https://github.com/plone/mockup/commit/65f0379baa299f6612a0513b3c9ad18bd1b99a10))

- **pat markspeciallinks:** fix tests ([67e031d](https://github.com/plone/mockup/commit/67e031d4edd037cdc27300fd460cbf2f0cda1862))

- **pat recurrence:** Fix editing weekly weekdays. ([5d288c7](https://github.com/plone/mockup/commit/5d288c7fb9e25ee695a9bca0c35460f9259c4a7d))

- **pat recurrence:** Fix pagination of recurrence dates to not close overlay. ([a011ba2](https://github.com/plone/mockup/commit/a011ba26cdcd87244015b94d1253d70ffde5cb63))

### Maintenance

- **Build:** Update path to the webpack module federation config. ([bfdaf25](https://github.com/plone/mockup/commit/bfdaf25b038242e7870aa8f335e1f12a5a616ecb))

- **Build:** Upgrade to @patternslib/patternslib 9.7.0-alpha.2 and @patternslib/dev to 3.0.0. ([1fa9d49](https://github.com/plone/mockup/commit/1fa9d49a42f0ab40735b48d3b573b36ac915737c))

- Do not use `--env` for environment variables ([63a33ff](https://github.com/plone/mockup/commit/63a33fffc86a368215370479c436d75b6926e9ab))

- **pat modal:** Fix tests. ([aacd9fa](https://github.com/plone/mockup/commit/aacd9fac9da84833b72780ca2c3e66f1b3b442cd))

- **pat toggle:** Fix tests. ([fd8f5ea](https://github.com/plone/mockup/commit/fd8f5ea2711228e3a0032c9020c1a595e373b833))

- **pat-livesearch:** Fix tests. ([20e5876](https://github.com/plone/mockup/commit/20e5876731d08cd02ece2967adc4f86545476d5b))

- **Tests:** Extend the jest config from Patternslib which has important mocks in place. ([aca56b9](https://github.com/plone/mockup/commit/aca56b98103771b039487323612a3ffd40c13268))

- **Tests:** Remove unneeded test setup which comes already from @patternslib/patternslib. ([accf632](https://github.com/plone/mockup/commit/accf63286a3b625d0425d2990186f81cd49d2edc))

- **Tests:** Rename to setup-tests for consistency with Patternslib. ([a7d65ad](https://github.com/plone/mockup/commit/a7d65ad283aeafe42d9af18153c4bbd987f7cc7f))

- Upgrade dependencies. ([796804a](https://github.com/plone/mockup/commit/796804a5caba68fd433b3044869621918eff6732))

- Upgrade Patternslib to 9.7.0-alpha.5. ([4866f30](https://github.com/plone/mockup/commit/4866f309e4ac13f2e13ae5279ca41605d98fa867))

## [5.0.0-alpha.24](https://github.com/plone/mockup/compare/5.0.0-alpha.23...5.0.0-alpha.24) (2022-10-03)

### Features

- pat-tinymce: add table header by default ([c6e27bb](https://github.com/plone/mockup/commit/c6e27bbce44478bfb969314fa05b090c294a235a))

### Bug Fixes

- pat-tinymce: fix inserttable button tooltip ([663b7f5](https://github.com/plone/mockup/commit/663b7f5cf730bdc3e953b8d3871f311d5bf6cd26))

- pat-tinymce: Translate inserttable button tooltip. ([9878245](https://github.com/plone/mockup/commit/9878245580d5512377d844d05c86e4d4b304427d))

### Maintenance

- **Build:** Update Bootstrap 5.2.2 ([54c731f](https://github.com/plone/mockup/commit/54c731f0806934dcd3fc724a182c92e5a3255844))

## [5.0.0-alpha.23](https://github.com/plone/mockup/compare/5.0.0-alpha.22...5.0.0-alpha.23) (2022-10-03)

### Bug Fixes

- **Docs:** Fix eleventy documentation to include correct Prism theme. ([8394c6f](https://github.com/plone/mockup/commit/8394c6f8c7e5b0a8c91c78ea90fa789f8b0d0c50))

- **pat relateditems:** call .stopPropagation on events for breadcrumbs links. Fixes: gh-1221 ([3cdca38](https://github.com/plone/mockup/commit/3cdca38ec89b49c1780fbb16c39d1dd84b313db3))

### Maintenance

- **Build:** Unlink all eventually linked @Patternslib dependencies before building bundles. ([4501e3c](https://github.com/plone/mockup/commit/4501e3cef8b2577069f4ec7791cd63272701cabf))

- **Build:** Upgrade dependencies. ([b2e3184](https://github.com/plone/mockup/commit/b2e3184e9e14820cae63e17b2f9fbbf751d47b79))

## [5.0.0-alpha.22](https://github.com/plone/mockup/compare/5.0.0-alpha.21...5.0.0-alpha.22) (2022-09-21)

### Bug Fixes

- **pat relateditems:** Fix initialization of ordering for pre-populated items. Fixes: [#1205](https://github.com/plone/mockup/issues/1205). ([ae42f40](https://github.com/plone/mockup/commit/ae42f40a9758b884f4d4f652fc4e5b7ee3a47110))

- **pat select2:** Fix initialization of ordering for pre-populated items. Fixes: [#1205](https://github.com/plone/mockup/issues/1205). ([0ddcb5b](https://github.com/plone/mockup/commit/0ddcb5b9b4a89149228e59f82b791622663c5db1))

- **pat-select2:** load language files ([b172397](https://github.com/plone/mockup/commit/b17239731260388c0a093ca5bc4c709faa48576c))

- **pat-tinymce:** set the language in tiny options ([ba6e749](https://github.com/plone/mockup/commit/ba6e749f6e8000f6df210f9103d07aba69ff8885))

### Maintenance

- **Build:** upgrade Bootstrap to 5.2.1 ([73afbcc](https://github.com/plone/mockup/commit/73afbcc05dbf084ff392d3dcc7b3086bf27e5357))

## [5.0.0-alpha.21](https://github.com/plone/mockup/compare/5.0.0-alpha.20...5.0.0-alpha.21) (2022-08-11)

### Features

- **pat date-picker:** Add pat-date-picker from @patternslib/patternslib. ([0fa79a4](https://github.com/plone/mockup/commit/0fa79a45563fbf04d3fc996b7b74be4e3d8e3c44))

### Maintenance

- **Build:** Include bundle name and version in generated files (Feature of @patternslib/dev 2.4.0.) ([ffbc1c4](https://github.com/plone/mockup/commit/ffbc1c42a515ad0a7aac9aa885eeb922d3e1f61c))

- Upgrade dependencies. ([1025636](https://github.com/plone/mockup/commit/10256367741e8d2e46256c09eeace8d62957f271))

## [5.0.0-alpha.20](https://github.com/plone/mockup/compare/5.0.0-alpha.19...5.0.0-alpha.20) (2022-08-11)

### Bug Fixes

- **pat modal:** fix zIndex of pat-modal, tinymce uses 1300, so we have to be higher ([2f4fd88](https://github.com/plone/mockup/commit/2f4fd88a12304e23d8fb0a13853632463e67018c))

- **pat modal:** make it respect backdropOptions.zIndex if it is set ([50c1696](https://github.com/plone/mockup/commit/50c1696ef67a078f1fb20f18f707d18d6d9d1ce8))

- **pat tinymce:** fix zIndex for link modals in tinymce to be higher than 1300 ([2618a38](https://github.com/plone/mockup/commit/2618a38814a75a288a0f1f5bef5e8ee8b7345a68))

## [5.0.0-alpha.19](https://github.com/plone/mockup/compare/5.0.0-alpha.18...5.0.0-alpha.19) (2022-08-03)

### Features

- **pat textareamimetypeselector:** Initialize all textareas with the same name. ([ff206b9](https://github.com/plone/mockup/commit/ff206b9a02bf4e049c388bc09f240c3c755a7da3))

### Bug Fixes

- **pat querystring:** Do not close modal if querystring criteria is removed. ([d22bb0b](https://github.com/plone/mockup/commit/d22bb0b1890c520aa5ed28ce3bed6553fec1e2c8))

- **pat relateditems:** Minor CSS fixes for uploader dropdown. ([7c730eb](https://github.com/plone/mockup/commit/7c730eb8b9a92adc113a2327b82f9df53caf8777))

- **pat schemaeditor:** Fix adding fields to fieldsets, and drag and drops between fieldsets. Prevent adding fields to fieldsets from behaviors. fixes gh-1201 ([9c3ec96](https://github.com/plone/mockup/commit/9c3ec96d5b247a4d3c3ececc28938af61f02d3c7))

- **pat search:** Use core utils loader. ([a67f76e](https://github.com/plone/mockup/commit/a67f76eedc51eb16d54b5b7e415f75fe7178f330))

## [5.0.0-alpha.18](https://github.com/plone/mockup/compare/5.0.0-alpha.17...5.0.0-alpha.18) (2022-07-21)

### Maintenance

- **Build:** Update Boostrap to 5.2.0 and Boostrap Icons to 1.9.1 ([92b33cc](https://github.com/plone/mockup/commit/92b33cc270c433af6d05961c75eb17d2b5316c37))

## [5.0.0-alpha.17](https://github.com/plone/mockup/compare/5.0.0-alpha.16...5.0.0-alpha.17) (2022-07-18)

### Bug Fixes

- **pat relateditems:** Make templates customizeable again via patternoptions ([984a9a6](https://github.com/plone/mockup/commit/984a9a6fde0720c0220fb153d35834e999035a51))

## [5.0.0-alpha.16](https://github.com/plone/mockup/compare/5.0.0-alpha.15...5.0.0-alpha.16) (2022-07-12)

### Features

- **i18n:** Add i18n script for gettext extraction and document the use of it. ([93ddfd7](https://github.com/plone/mockup/commit/93ddfd7fb5fd3efd35ba0e22f5300eb9f33b1393))

- **pat depends:** Add pat-depends from @patternslib/patternslib to the build. ([f9acd2a](https://github.com/plone/mockup/commit/f9acd2a8bc1eef6fb4a3173b4f293e656f908c1d))This allows for optional form fields or other HTML‌ structure which depen on the value of form inputs.

### Bug Fixes

- **Build:** Fix Makefile and override make bundle target from @patternslib/dev. ([dbbca9d](https://github.com/plone/mockup/commit/dbbca9d8b973d399e8b3c0db098452965339aa97))

- **i18n:** Translatable strings need to be in one line. ([66e6358](https://github.com/plone/mockup/commit/66e6358e48ac77a1c692a16dce151779ac55f8e9))

- **pat tinymce:** Fix `linkType` mismatch in link/image modal ([12252a5](https://github.com/plone/mockup/commit/12252a535b5ac14a8a30890c6d0c2ede0ac6b749))

## [5.0.0-alpha.15](https://github.com/plone/mockup/compare/5.0.0-alpha.14...5.0.0-alpha.15) (2022-07-11)

## [5.0.0-alpha.14](https://github.com/plone/mockup/compare/5.0.0-alpha.13...5.0.0-alpha.14) (2022-07-08)

### Bug Fixes

- **pat modal:** Use jquery-form to be able to upload binary data via AJAX. ([7466336](https://github.com/plone/mockup/commit/74663368b364b596a4a6e139de6708318eef7c1d))

### Maintenance

- **Build:** Upgrade @patternslib/patternslib to 9.0.0-beta.1. ([cc97892](https://github.com/plone/mockup/commit/cc9789218e72b93646bf421924dd8e14981db1b9))

- **pat manageportlets:** Load jquery-form asynchronously. ([29145cf](https://github.com/plone/mockup/commit/29145cfc1aba30c58ccbf36c6dfadb44f2f480cd))

- **pat modal:** Fix eslint errors. ([e5506ee](https://github.com/plone/mockup/commit/e5506eeffaf636136b3d0a8ebc8157543617dde4))

## [5.0.0-alpha.13](https://github.com/plone/mockup/compare/5.0.0-alpha.12...5.0.0-alpha.13) (2022-07-08)

### Features

- Register jQuery and bootstrap globally with the main mockup bundle. ([a58eeab](https://github.com/plone/mockup/commit/a58eeabea00c014a00fb616885b277d15d60eb18))

### Bug Fixes

- Correct prettier config file name. ([545bd59](https://github.com/plone/mockup/commit/545bd59b38c676c94c38252c590590fd918e69c6))

### Maintenance

- Upgrade to @patternslib/dev 2.3.0. ([3c3dabb](https://github.com/plone/mockup/commit/3c3dabbd085e959354c80a26c98506910b539011))

### Breaking Changes

- Remove bootstrap bundle. ([4cd878e](https://github.com/plone/mockup/commit/4cd878ed86db4a11225474eb6c50813d9e08a8fe))

- Remove jquery bundle. ([7596a14](https://github.com/plone/mockup/commit/7596a14bfa1d7cbaf1ffeb37d6019f3b1ffe2cdd))

## [5.0.0-alpha.12](https://github.com/plone/mockup/compare/5.0.0-alpha.11...5.0.0-alpha.12) (2022-07-06)

### Maintenance

- Adapt to @patternslib/dev module federation changes. ([730ab0f](https://github.com/plone/mockup/commit/730ab0f4c4b214bd39a1e266ab0123578c4fb606))

- **Build:** Upgrade dependencies. ([b297ac4](https://github.com/plone/mockup/commit/b297ac46687130a45b72e89019b9fa43a78f2d3a))

- **Build:** Upgrade Patterns to 9.0.0-beta.0 and pat-code-editor to 3.0.0. ([d6996bf](https://github.com/plone/mockup/commit/d6996bf5bf1ea244f9e216ff071e62b7964655c7))

- **Cleanup:** prettier whole code base. ([e19f23e](https://github.com/plone/mockup/commit/e19f23e5ef79197810422f66e70127c77a0c7ec8))

- **Cleanup:** Remove dependency regenerator-runtime except from test setup. The async/await runtime handling is already built-in in current Babel. ([e848c13](https://github.com/plone/mockup/commit/e848c13a063bad6eea980bfaae90413f53159cfa))

- **Cleanup:** Remove unused dependencies. ([a5ef3f2](https://github.com/plone/mockup/commit/a5ef3f21f86cd58e7e19093f3a5d6abcbbe925d4))

- **Cleanup:** Remove unused imports and variables. ([9b79ce3](https://github.com/plone/mockup/commit/9b79ce3808ff68acd2e8411cd455981a6aeaa78c))

- **Cleanup:** Remove unused r.js file. ([e6322d3](https://github.com/plone/mockup/commit/e6322d3dd7d8f43220fdd5997d474a495b45e4cc))

- Depend on @patternslib/dev and extend from there. ([2f2ef5f](https://github.com/plone/mockup/commit/2f2ef5fe47406713340d044444d35fceeb3313ee))

- Extend babel config from @patternslib/dev. ([b702492](https://github.com/plone/mockup/commit/b702492f1b614b60c1e058b093ec1c818375ed11))

- Extend commitlint config from @patternslib/dev. ([4330cf7](https://github.com/plone/mockup/commit/4330cf7b99d91e22ae38d72bc7e982856162584c))

- Extend eslint config from @patternslib/dev. ([857f678](https://github.com/plone/mockup/commit/857f678f314e5d41eac182a676447a18402b1f77))

- Extend jest config from @patternslib/dev. ([5c43d43](https://github.com/plone/mockup/commit/5c43d43d5c39f6fc123f3dd900b00082ceb8cc24))

- Extend Makefile from @patternslib/dev. ([5da74f4](https://github.com/plone/mockup/commit/5da74f4e76fec1c66b6707be6479a61bfcecfc11))

- Extend prettier config from @patternslib/dev. ([08ce446](https://github.com/plone/mockup/commit/08ce4466d8594200df16ad4538fc67cc6adc3471))

- Extend release-it config from @patternslib/dev. ([ec69436](https://github.com/plone/mockup/commit/ec69436c837516cc654f11e4c8104b13bd7cbaf1))

- Extend webpack config from @patternslib/dev. ([811673a](https://github.com/plone/mockup/commit/811673a0db4e0133ea19adee2bd6b84cc04ddbda))

## [5.0.0-alpha.11](https://github.com/plone/mockup/compare/5.0.0-alpha.10...5.0.0-alpha.11) (2022-06-29)

### Bug Fixes

- **pat structure:** fix tablerow items without `exclude_from_nav` attribute. ([1de6ce5](https://github.com/plone/mockup/commit/1de6ce573ac1a8e8beba34dda1dd03a22cede58b))

## [5.0.0-alpha.10](https://github.com/plone/mockup/compare/5.0.0-alpha.9...5.0.0-alpha.10) (2022-06-20)

### Features

- **pat structure:** simplify badge styling and add new "exclude_from_nav" badge ([a0d3573](https://github.com/plone/mockup/commit/a0d35731d661292f0aec653c4e14542dfc6c2d83))

## [5.0.0-alpha.9](https://github.com/plone/mockup/compare/5.0.0-alpha.8...5.0.0-alpha.9) (2022-06-08)

### Bug Fixes

- **pat structure:** bootstrap popover fix ([6611570](https://github.com/plone/mockup/commit/661157061958ffbb58aa1c5d2295e14a7540a42e))

## [5.0.0-alpha.8](https://github.com/plone/mockup/compare/5.0.0-alpha.7...5.0.0-alpha.8) (2022-06-02)

### Bug Fixes

- **pat structure:** datatable sorting ([a3335ff](https://github.com/plone/mockup/commit/a3335ffb2f258c7b30490ab785d9fc1abd6f7c33))

- **pat structure:** default page marker position ([f0bb04c](https://github.com/plone/mockup/commit/f0bb04c0b84a4e8e266cc5e733c0bbc498670737))

- **pat structure:** row actions cut/copy/default_page ([179fb41](https://github.com/plone/mockup/commit/179fb41bd8cfd709eacde7778ab687374b39b9e1))

### Maintenance

- **Build:** update datatables.net ([a42f4a9](https://github.com/plone/mockup/commit/a42f4a9b2eb287d1207cd6706a932045b6d0fc02))

- **Bundle:** new underscore release ([eeafed0](https://github.com/plone/mockup/commit/eeafed0db3eab6aee0b26593c17bd5f730050db2))

## [5.0.0-alpha.7](https://github.com/plone/mockup/compare/5.0.0-alpha.6...5.0.0-alpha.7) (2022-06-01)

### Features

- **pat structure:** lead image position in title column ([5ea6653](https://github.com/plone/mockup/commit/5ea6653c69c0a8708f8dffb37ec321d6444e1f44))

### Bug Fixes

- **pat structure:** dataTable styles ([a8e7250](https://github.com/plone/mockup/commit/a8e7250fef79294472a1c8c4ab8b8249d2745bde))

### Breaking Changes

- **core utils:** Remove createElementFromHTML. Use create_from_string from Patternslib core dom instead. ([7033e97](https://github.com/plone/mockup/commit/7033e97c4519e575e7485bfa0372be2876f832f4))

- **core utils:** resolveIcon: Simplify method and remove as_node and css_class. ([0ecfb33](https://github.com/plone/mockup/commit/0ecfb33c6be1b10fa4f92e7ed5e02a411f504aea))
  These methods were used only in two places and can be substituted with create_from_string from Patternslib core dom.

### Maintenance

- Code formating. ([0486dcb](https://github.com/plone/mockup/commit/0486dcbcd6c06668651f5596465b81a5753a5dca))

- **core utils:** api doc for resolvIcon. ([14b1f9c](https://github.com/plone/mockup/commit/14b1f9c368f0fce531769add7376ba5dc78805d8))

- **core utils:** resolvIcon: Add a timeout for fetching icons remotely. Timeout is 5s. ([3a87d18](https://github.com/plone/mockup/commit/3a87d18994b07e56c19afef6a2ef1dd9a416bad0))

- **pat structure:** bootstrap classes for checkbox/select elements ([9bef30f](https://github.com/plone/mockup/commit/9bef30fc13db039696e26823de14965c7425f624))

- **pat structure:** Upgrade to backbone.paginator 2.x. ([e383de8](https://github.com/plone/mockup/commit/e383de87f7e89a50f91693d355f3cbce22684b22))

- Upgrade dependencies. ([b886321](https://github.com/plone/mockup/commit/b8863219fbefdcba75f583494f7c03972b3aa540))

## [5.0.0-alpha.6](https://github.com/plone/mockup/compare/5.0.0-alpha.5...5.0.0-alpha.6) (2022-05-23)

### Maintenance

- **Build:** Makefile: Do clean and install before releasing. ([51e9077](https://github.com/plone/mockup/commit/51e90776b572575d0367044cb8d5a84140c0b103))
  This avoids any node_modules subdirectories from linked dependencies to land in the build.

- **Build:** Makefile: Only do a build:webpack when make build. Also makes release faster, where we do not need to build the docs - yet. ([8837459](https://github.com/plone/mockup/commit/88374594fe2278965e71aa76340cf70eb0c0c7a0))

- **Bundle:** Move dependency backbone.paginator to devDependencies to avoid version conflicts. ([f40f64d](https://github.com/plone/mockup/commit/f40f64d17ae3207d90d59390b5430850f1d8b205))
  backbone.paginator is now in devDependencies as it requests outdated
  versions of Backbone and Underscore. Having this in normal dependencies
  field would eventually let backbone.paginator register itself in an
  outdated Backbone version and make it unavailable by those used in
  structure pattern.
  Having this in devDependencies avoids this, but also makes the structure
  pattern unavailable in add-on bundles unless this dependency is
  explicitly added.
  However, this should be fixed in a more sane way. But that's out of
  scope for now.

## [5.0.0-alpha.5](https://github.com/plone/mockup/compare/5.0.0-alpha.4...5.0.0-alpha.5) (2022-05-23)

### Bug Fixes

- **pat structure:** Also import backbone.paginator and avoid a import/initialization problem where Backbone wasn't available. ([7c2b37f](https://github.com/plone/mockup/commit/7c2b37fefca06724e748ecac986d6f512fce06a7))

### Breaking Changes

- **core router:** Remove unused backbone router module. ([64ef907](https://github.com/plone/mockup/commit/64ef907d8a330b6ec2c80adfd8bd2c9e533b57dc))

- **pat modal:** Remove untested and unused (core Plone) router option. ([79bcc81](https://github.com/plone/mockup/commit/79bcc8109beff43751c3d1ae5611359cd9f4dabd))

### Maintenance

- **Build:** Explicitly add underscore as dependency. ([26fdd0a](https://github.com/plone/mockup/commit/26fdd0a688fb355d1f634749217deeac275834fb))

- **Build:** Fix backbone and underscore dependencies. backbone.paginator requests outdated versions. ([f229b9a](https://github.com/plone/mockup/commit/f229b9afc481a7f6f18cc7e43d34476e5b439ebf))

- **Build:** Remove non interactive ci-mode from Makefile to allow for OTP prompt and two-factor auth on npm. Also remove dry-run as we're now asked for each step. ([7ba9ff8](https://github.com/plone/mockup/commit/7ba9ff8b39f4cd96e54a82059d83b75a53778cf5))

- **pat modal:** Code formatting. ([ab780b4](https://github.com/plone/mockup/commit/ab780b4354a6ab48f53530f573c198b285b8535c))

- **pat structure:** Don't depend on lodash. ([6f92a53](https://github.com/plone/mockup/commit/6f92a53cf748a6c0551e5151bff95a2b22b2d4d9))

- **pat structure:** Importing backbone.paginator in collections.result is enough. Document why we add Underscore and Backbone to the global namespace. ([068301f](https://github.com/plone/mockup/commit/068301f406729d8c4e60840665e9845dceda5b99))

## [5.0.0-alpha.4](https://github.com/plone/mockup/compare/5.0.0-alpha.3...5.0.0-alpha.4) (2022-05-19)

### Maintenance

- **Bundle:** expose-loader not needed anymore. ([0001ee0](https://github.com/plone/mockup/commit/0001ee0f5b3fe4f15bdc80ecec75194c4ca6f5be))

- **Bundle:** Upgrade to Patternslib 8.0.2. ([76c8421](https://github.com/plone/mockup/commit/76c842177edf88a558e4369984ecfecc8bdd6bae))

## [5.0.0-alpha.3](https://github.com/plone/mockup/compare/5.0.0-alpha.2...5.0.0-alpha.3) (2022-05-19)

### Maintenance

- **Bundle:** Upgrade to Bootstrap 5.2.0-beta1. ([0de73b2](https://github.com/plone/mockup/commit/0de73b2f2881406a3a63c6d58bcc796535f04101))

## [5.0.0-alpha.2](https://github.com/plone/mockup/compare/5.0.0-alpha.1...5.0.0-alpha.2) (2022-05-18)

### Features

- **Build:** Create jquery and bootstrap bundles with module federation support. ([32e00d4](https://github.com/plone/mockup/commit/32e00d447ba21d45bc608e7026e8312670bc080e))

### Maintenance

- **Build:** Fix Makefile - use github.preRelease switch for prerelease target. ([164a3a8](https://github.com/plone/mockup/commit/164a3a82f3360686668fe2412de489b048beb6ad))

- **Build:** Update GitHub workflows definition. ([1180bb5](https://github.com/plone/mockup/commit/1180bb5f746b76ff026f618450c579058bd7e5f3))

- **Build:** Upgrade Patternslib to 8.0.1. ([8103362](https://github.com/plone/mockup/commit/810336274bb1ccb08d0fbe6b37b32c4e00336a8e))

- **Bundle:** Upgrade dependencies. ([e87d935](https://github.com/plone/mockup/commit/e87d935d4897f27d4c9a0cb869f3fbd2ce7c630e))

## [5.0.0-alpha.1](https://github.com/plone/mockup/compare/5.0.0-alpha.0...5.0.0-alpha.1) (2022-05-18)

### Features

- **Build:** Use dynamic module federation. ([6aefc4b](https://github.com/plone/mockup/commit/6aefc4bd108b37aa2c292f6243e60a1005c8517f))

### Bug Fixes

- **Bundle:** Update new package name including [@plone](https://github.com/plone) scope. ([77bb86a](https://github.com/plone/mockup/commit/77bb86aa88dbb8c4189e8cf50e3650838b031cd8))

- **relateditems:** Move Select2 out of init. ([0a7c631](https://github.com/plone/mockup/commit/0a7c631d30553a43a43d616f3947ac0bc6232113))
  If it wasn't already registered, it would register and scan the document now.
  If there were previous relateditems already modifying the DOM structure
  and placing pat-select2 classes to some items, the import here would try
  to initialize them.
  But those pat-select2 items were meant to be initialized via the
  Patternslib API and not automatically and are missing some configuration
  needed by select2 (query attribute...).
  By moving the Select2 out of the init and importing it early fixes this
  problem.

Note: This happened in plone.app.mosaic with module federation.
pat-select2 was already directly imported by the main Mockup bundle.
But since we didn't have a global pattern registry, the pattern was
re-initialized where it wouldn't have to.
Since the change in Patternslib 8.0.0 with a global pattern registry
this fix might become obsolete.

However, we should have an eye on dynamic pattern imports immediately
registering and scanning the docment and possibly prevent that in some
way.

See: https://github.com/Patternslib/Patterns/issues/961

### Maintenance

- **Build:** Add build:webpack:dev:plone as package.json script to allow for a Plone development build. ([acf9839](https://github.com/plone/mockup/commit/acf9839ddf5b29c34068085ce3ac8a4d8a90f0c7))

- **Build:** Add prerelease target in Makefile. ([ea8d4e4](https://github.com/plone/mockup/commit/ea8d4e4fc2f87f1757ffd984be00926080f8795b))

- **Build:** Upgrade dependencies. ([2312ee5](https://github.com/plone/mockup/commit/2312ee55eb90340bc8fb35db102f7befd71b81d4))

- **Bundle:** Also upload a compiled bundle release for GitHub. ([2604397](https://github.com/plone/mockup/commit/2604397277a3048ee77594e29c48b67d1f378df7))

- **Cleanup:** Cleanup unused parameter in webpack config. ([f749505](https://github.com/plone/mockup/commit/f7495052f02f9fcbed0e56308359d9ad64b7a679))

- **Cleanup:** Remove pat-content-browser. ([abd58f7](https://github.com/plone/mockup/commit/abd58f77e0a8cc7ff5807ce6ea322a38fa7c5b28))
  This can be provided by an external bundle.

- **Makefile:** Add watch-plone and bundle-plone targets to Makefile. ([62332d1](https://github.com/plone/mockup/commit/62332d1914de6ea57829f2cf4e5f908cd7f69d98))

- **pat querystring:** Cleanup - direct import of Select2 is not necessary. ([13d0e0d](https://github.com/plone/mockup/commit/13d0e0d9535c958eaf662308477b985d1a6c9225))

## [5.0.0-alpha.0](https://github.com/plone/mockup/compare/3.2.2...5.0.0-alpha.0) (2022-05-17)

### Breaking Changes

- Upgrade to modern JavaScript (ES6+), define modules and use imports.

- Remove RequireJS.

- Depend on latest Patternslib.

- Remove Mockup's `pat-tooltip` and use Patternslib `pat-tooltip` instead.

- Remove Mockup's `pat-moment` and use Patternslib `pat-display-time` instead.

- Remove Mockup's `pat-eventedit`, which was unused. Instead use Patternslib' `pat-date-picker`, `pat-depends` and `pat-validation`.

- Restructure searchbox markup for mobile navigation as offcanvas sidebar.
