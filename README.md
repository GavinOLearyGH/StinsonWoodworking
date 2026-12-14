# Stinson Woodworks

A first-pass portfolio and Studio Admin preview using only imagery supplied by Dan.
The public preview has the selection of work, gallery, project detail pages, Dan’s Story and contact.
No biography details, contact address or videos have been invented.

## Test

Serve the repository root with `python3 -m http.server 8080` and visit
`http://localhost:8080/`. Studio Admin is at `/admin/`.
All links and assets are relative to the project base, including on GitHub Pages.

In the Admin, try adding a gallery project, uploading and reordering photos, saving a
draft, and publishing in this browser. Site imagery and story settings allow replacing
or removing the logo, homepage feature photo and maker photo, editing the story and
adding the public contact email. Workshop videos are published separately to the story page.

## Preview publishing

For GitHub Pages choose Settings → Pages → Deploy from a branch → main → / (root).
This is a no-build static site. The preview is not a private website. The noindex tag is
for search engines and does not restrict who can open the preview.

The admin is a prototype. It stores edits and media in IndexedDB for the current browser
and origin. There is no login or cross-device publishing. The public baseline is seeded
from `content.js`. Clearing this site’s browser data resets the preview. Do not use the
prototype as the only copy of site content or original media.

Before business launch, connect the editor to authenticated shared storage, move edits
away from browser-only storage, and test anonymous/public access separately from editing.
The gallery already separates publication state and availability so checkout can come later.
