# Aftermath Studios · React

Open **index.html** directly for an offline preview, or run the included server for saved enquiries. Preview.png shows the desktop composition. Nothing needs to be installed for the direct preview.

## React development

Double-click Start Aftermath.command on macOS with Node installed to run the prebuilt app. For source development run npm install, then npm run dev. Refresh the browser after edits. Run npm run build to regenerate js/react-app.js from src/App.jsx, src/Portfolio.jsx and src/experience.js using esbuild. The WebGL renderer, shaders and studio settings remain independent local scripts. The prebuilt bundle includes React and React DOM.

## Run with the enquiry inbox

Use Node.js 20.10 or newer. In Terminal, from this folder run

```sh
npm start
```

Visit http://127.0.0.1:4173. No production dependencies or build step are required. Stop with Ctrl+C.

- The included server validates JSON, rate limits submissions by IP and appends each successful enquiry to **~/.aftermath-studios/enquiries.ndjson**. One line is one submission. The server does not send email notifications. Keep this file private. Set AFTERMATH_INBOX to an absolute path outside the site directory to change it.
- When opened as a file, the form opens a draft in the visitor’s mail app. The visitor must send the draft.
- For an external form processor, set endpoint in brand.js to an HTTPS URL accepting JSON containing name, email, company, type and description. Enable CORS for your site and return a 2xx response on success. Keep credentials on your server.

## Edit content

Edit **brand.js** to change contact details, social URLs, the two-line name, colours, navigation captions, services, about text, project metadata and SEO. Keep the navigation keys unchanged. Maintain the static title and description in index.html for crawlers that skip JavaScript. The logo is the supplied PNG. The preloader and favicon use a separate A monogram.

The portfolio contains only material created for this experience. To add approved work, place files in assets/work and copy a project entry. Set a unique id, category, image and optional MP4 video. Use filter values film, motion, design or digital in an array. Set approved to true to publish. Empty categories stay out of the filter bar. Remove confidential assets from the deployment even when hidden.

## Controls

The camera descends for about four seconds. Skip or press Escape to finish immediately. Drag horizontally to steer and vertically to change speed. A/D or left/right steer, W/S or up/down accelerate or reverse. Enter the Experience hides the credits. Escape or Return to portfolio brings them back. Sound starts muted. Reduced motion starts at the final shot with automatic movement paused. WebGL 2 is required for live steering and weather. Without it the portfolio uses a still from the scene.

## Structure

- js/geometry.js, valley.js and traveler.js generate the meshes, textures, instancing and paddle animation. js/engine.js handles the camera, rendering, shadows, reflection pass and adaptation.
- shaders/world.js and river.js contain GLSL strings for offline loading. assets/sky.js embeds a generated alpine panorama. Water uses a reflected camera and a procedural approximation of shallow refraction. Snow cover is driven by surface slope and weather. The distant mountain range is a textured backdrop.
- js/audio.js synthesizes the ambience. src/App.jsx and src/Portfolio.jsx render the React UI. src/experience.js manages the Three.js lifecycle and controls.
- Three.js r185 is bundled locally under the MIT licence. Cormorant Garamond Light, Instrument Serif and Geist are bundled with their OFL notices. No runtime CDN, analytics or third-party audio.
- tests/capture.cjs --film and tests/title-film.cjs regenerate the stills and silent clips using Node, Playwright Chromium and FFmpeg. These scripts replace the corresponding assets.

## Deploy

On a Node host with persistent storage, deploy the directory, set HOST=0.0.0.0, PORT to the assigned port and AFTERMATH_INBOX to a persistent private file. Start with npm start. Terminate HTTPS at the host, check proxy rate limiting and verify a test enquiry reaches the file. Protect personal data and define retention before collecting real submissions. On static hosting set the external endpoint first, then upload index.html, brand.js, style.css, assets, js, shaders and vendor together. Verify video range requests and the contact processor in staging before switching the live domain.

## Verification

Run npm test for the server handler. For browser tests install development dependencies with npm install, then run npx playwright install chromium and npm run test:browser. Tests use temporary data and simulated submissions. Screenshots go to the system temporary directory or QA_DIR. Measure performance on target hardware before launch. The renderer adapts pixel density and vegetation and precipitation counts to frame time.
