import { createRouter, createWebHistory } from "vue-router";
import AppLayout from "@/layouts/AppLayout.vue";
import { useAuthStore } from "@/stores/auth-store";

declare module "vue-router" {
  interface RouteMeta {
    /** Only logged-in users may open this route. */
    requiresAuth?: boolean;
    /** Only logged-out users may open this route (login, register). */
    guestOnly?: boolean;
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      // Every page for logged-in users is a child of this one, so they all get the header.
      path: "/",
      component: AppLayout,
      meta: { requiresAuth: true },
      children: [
        {
          path: "",
          name: "home",
          component: () => import("@/views/HomeView.vue"),
        },
        {
          path: "cats",
          name: "cats",
          component: () => import("@/views/CatsView.vue"),
        },
        {
          path: "cats/new",
          name: "cat-new",
          component: () => import("@/views/CatFormView.vue"),
        },
        {
          path: "cats/:id(\\d+)/edit",
          name: "cat-edit",
          component: () => import("@/views/CatFormView.vue"),
        },
        {
          path: "browse",
          name: "browse",
          component: () => import("@/views/BrowseView.vue"),
        },
        {
          path: "browse/:id(\\d+)",
          name: "browse-detail",
          component: () => import("@/views/BrowseDetailView.vue"),
        },
        {
          path: "sitter-profile",
          name: "sitter-profile",
          component: () => import("@/views/SitterProfileView.vue"),
        },
        {
          path: "requests",
          name: "requests",
          component: () => import("@/views/RequestsView.vue"),
        },
        {
          path: "requests/new",
          name: "request-new",
          component: () => import("@/views/RequestFormView.vue"),
        },
        {
          path: "requests/:id(\\d+)/edit",
          name: "request-edit",
          component: () => import("@/views/RequestFormView.vue"),
        },
        {
          path: "requests/:id(\\d+)/applications",
          name: "request-applications",
          component: () => import("@/views/RequestApplicationsView.vue"),
        },
        {
          path: "account",
          name: "account",
          component: () => import("@/views/AccountView.vue"),
        },
        {
          path: "applications",
          name: "applications",
          component: () => import("@/views/ApplicationsView.vue"),
        },
        {
          path: "applications/:id(\\d+)",
          name: "application",
          component: () => import("@/views/ApplicationDetailView.vue"),
        },
      ],
    },
    {
      path: "/login",
      name: "login",
      component: () => import("@/views/LoginView.vue"),
      meta: { guestOnly: true },
    },
    {
      path: "/register",
      name: "register",
      component: () => import("@/views/RegisterView.vue"),
      meta: { guestOnly: true },
    },
    { path: "/:pathMatch(.*)*", redirect: { name: "home" } },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  // After a refresh the tokens are still there but the user is not: restore it before deciding.
  await auth.loadUser();

  if (to.meta.requiresAuth && !auth.isLoggedIn) return { name: "login" };
  if (to.meta.guestOnly && auth.isLoggedIn) return { name: "home" };
});

export default router;
