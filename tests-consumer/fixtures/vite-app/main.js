import {Dosiero} from "@zdenekgebauer/dosiero";

// a bundler moves the library away from dist/, so the theme base has to be stated
new Dosiero({
    mode: Dosiero.MODE_IFRAME,
    iframe: document.getElementById("fm"),
    endpoint: window.location.origin + "/endpoint",
    assetsUrl: import.meta.env.BASE_URL,
}).open();
