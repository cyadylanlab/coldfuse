# Putting Cold Fuse on a Wix page

1. In the Wix Editor, add **Embed Code > Embed a Site** and use the address where the game is hosted, for example `https://cyadylanlab.github.io/coldfuse/`.
2. Desktop size: 980 x 600 or larger. Wider and taller is fine.
3. Mobile size: 320 wide x 540 tall. Wix phone pages are 320 wide, so this fills the screen and still fits between the browser bars.

What the game does inside a frame:

- Shows a light cover picture first. The 5 MB game file only loads when someone presses Play.
- Lets the page scroll while the cover or menu is showing, and holds the page still during play.
- Pauses when it is scrolled out of view or when the player clicks somewhere else on the page.
- Picks a picture quality to suit the device and adjusts it during play.

## Full screen on iPhone

iPhones do not let a web page put a game in full screen. Without any extra code, the Full screen button opens the game in its own tab there. To keep people on your page, add the code in `wix-iphone-fullscreen.txt` under **Settings > Custom Code**, on the page with the game, at the **end of the body**. Custom Code needs a Wix plan with a connected domain.

If you host the game somewhere else, change the `home` address in that code.
