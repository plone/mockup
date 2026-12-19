# Ajax

Add `pat-ajax` to a link or form to request its destination without leaving the page. Listen for `pat-ajax-success` or `pat-ajax-error` on the element. The example displays the response as text.

| Option | Type | Default | Description |
| --- | --- | --- | --- |
| url | string | href or action | URL to request. |
| accept | string | text/html | Value of the Accept header. |
| browser-cache | string | no-cache | Set to `cache` to allow cached responses. |
