MID VANILLA BACKGROUND CUSTOMIZER

1. Upload index.html, background.css and background.js to public/background/.
2. Upload dashboard-background.js to public/background/ also.
3. On your dashboard HTML, change the existing top-right Customize button into a link:
   <a class="background-customize-button" href="/background/">Customize</a>
   Keep its existing icon markup if present.
4. In the dashboard HTML before </body>, add:
   <script src="/background/dashboard-background.js?v=1" defer></script>
5. At the very end of your dashboard CSS, add:
   html.has-custom-dashboard-background body.dashboard-v2-page {
     background-image: var(--custom-dashboard-background);
     background-position: center top;
     background-size: cover;
     background-attachment: fixed;
     background-repeat: no-repeat;
   }
   html.has-custom-dashboard-background .v2-header {
     background-image: var(--custom-dashboard-background);
     background-position: center 25%;
     background-size: cover;
     background-repeat: no-repeat;
   }

The uploaded image is stored ONLY in the current browser/device using IndexedDB. No Firebase storage or server upload is involved. It does not transfer between browsers/devices or share with partners. Clearing site storage may remove it. For shared cross-device backgrounds, you'd need additional authenticated cloud storage and security rules.
