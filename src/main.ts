import { createApp } from "vue";
import { createPinia } from "pinia";
import "./assets/main.css";

import App from "./App.vue";
import router from "./router";
import { setSessionExpiredHandler } from "./api/http";
import { useAuthStore } from "./stores/auth-store";

// Runs only after the app is up, so Pinia is already installed by then.
setSessionExpiredHandler(() => {
  useAuthStore().clearSession();
  void router.push({ name: "login" });
});

const app = createApp(App);

app.use(createPinia());
app.use(router);

app.mount("#app");
