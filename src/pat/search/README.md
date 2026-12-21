# Search

Plone's extended search updates the result list without reloading the page.

## Filter results

```html
<form id="searchform" class="pat-search searchPage">
    <input id="advanced-search-input" type="hidden" />
    <div id="search-filter">
        <label>Search <input class="form-control" name="SearchableText" type="search" /></label>
        <button type="submit" class="btn btn-primary">Search</button>
        <button id="search-filter-toggle" type="button" class="btn btn-link">Types</button>
        <label><input id="pt_toggle" type="checkbox" /> All types</label>
        <div class="search-type-options">
            <label><input name="portal_type" value="Document" type="checkbox" /> Page</label>
            <label><input name="portal_type" value="Image" type="checkbox" /> Image</label>
        </div>
    </div>
    <div id="search-results">Enter a search term, for example News.</div>
</form>
<style>#search-filter:not(.activated) :is(.search-type-options, label:has(#pt_toggle)) { display: none; }</style>
```
