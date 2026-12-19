# Toolbar

The Classic UI toolbar keeps dropdowns visible in a scrollable edit bar and updates its actions when the folder changes.

## Actions menu

```html
<nav id="edit-zone" class="pat-toolbar" aria-label="Edit">
    <div class="plone-toolbar-main dropdown">
        <button class="btn btn-dark dropdown-toggle" data-bs-toggle="dropdown">Actions</button>
        <ul class="dropdown-menu">
            <li><a href="#contents" class="dropdown-item">Contents</a></li>
            <li><a href="#edit" class="dropdown-item">Edit</a></li>
        </ul>
    </div>
</nav>
```
