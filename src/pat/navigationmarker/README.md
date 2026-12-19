---
permalink: "pat/navigationmarker/"
title: Navigation marker
---

# Navigation marker pattern.

Add classes to the main navigation.

## Current page

```html
<nav class="pat-navigationmarker nav">
    <a class="nav-link" href="./">Home</a>
    <a class="nav-link" href="./example.html">Example</a>
</nav>
<style>.nav-link.current { font-weight: bold; text-decoration: underline; }</style>
```

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| portal-url | string | | Portal root. |
| current-class | string | current | Class for the current page. |
| in-path-class | string | inPath | Class for ancestors. |
| item-wrapper | string | | Selector for a wrapping element. |

This pattern adds `inPath` and `current` classes to the navigation to allow a different style on selected navigation items or navigation items which are in the current path.
This is done in JavaScript, so that the navigation pattern can be cached for the whole site.
