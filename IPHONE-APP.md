# Building Cold Fuse as an iPhone and iPad app

The whole game is inside this folder: code, 3D engine and fonts. It runs with no internet connection and collects no data.

## What you need

- A Mac with Xcode 26 or later (free in the Mac App Store)
- Node.js 22 or later (nodejs.org)
- An Apple Developer Program membership to publish (you can test on your own iPhone before paying)

## Build it

1. Open `capacitor.config.json` and change `com.yourname.coldfuse` to an ID of your own. Do this first. It is permanent once the app is on the App Store.
2. In Terminal, go to this folder and run:

       npm install
       npm run ios

   This bundles the game, creates the Xcode project with its icon and launch screen, and opens Xcode.
3. In Xcode, click **App** in the left column, then **Signing & Capabilities**, and choose your team.
4. Plug in your iPhone, pick it at the top of the window, and press the Play button.

## Send it to Apple

1. At appstoreconnect.apple.com, open **Apps**, press **+**, and create a new app with the same ID.
2. In Xcode, choose **Any iOS Device** at the top, then **Product > Archive**, then **Distribute App > App Store Connect**.
3. When the build finishes processing, install it through **TestFlight** and play it on a few phones.
4. Fill in the store page (screenshots, description, age rating, privacy policy link, support link), attach the build, and submit.

Suggested privacy answer: **Data Not Collected**. Progress is saved only on the device.

## Change the game later

Edit the files in `src/`, raise the version and build number in Xcode, run `npm run sync`, then archive again.

## Credits

three.js (MIT), Capacitor (MIT), Michroma and Saira Semi Condensed fonts (SIL Open Font License).
