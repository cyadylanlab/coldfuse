# Putting the town on a Wix page

1. In the Wix Editor, add **Embed Code > Embed a Site** and use the address where these files are hosted, for example `https://cyadylanlab.github.io/coldfuse/`.
2. In the mobile editor, make the frame **320 wide and 540 tall or more**.
3. In **Settings > Custom Code**, add this line to the page with the frame, at the **end of the body**:

   `<script src="https://cyadylanlab.github.io/coldfuse/wix.js"></script>`

   Custom Code needs a Wix plan with a connected domain.

## What the line in step 3 does

iPhones do not let a framed page fill the screen by itself. With that line on the page, pressing Play makes the town cover the whole phone screen, holds the page behind it still so two thumbs cannot zoom it, and keeps Life mode progress on your site. "Leave the town" in the Menu puts the page back the way it was.

Without it, the town still plays inside its frame, and the cover shows a link that opens it in a tab of its own.
