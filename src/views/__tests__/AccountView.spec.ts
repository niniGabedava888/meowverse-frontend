import { flushPromises, mount, RouterLinkStub } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";
import { updateMe } from "@/api/users";
import { useAuthStore } from "@/stores/auth-store";
import AccountView from "../AccountView.vue";

const user = vi.hoisted(() => ({
  id: 1,
  email: "nino@example.com",
  name: "Nino",
  surname: "B",
  phone: null,
  profilePhotoUrl: null,
}));
vi.mock("@/api/users", () => ({
  getMe: vi.fn().mockResolvedValue(user),
  updateMe: vi.fn(),
}));

describe("AccountView", () => {
  it("shows who you are, saves changes and updates the header's user", async () => {
    setActivePinia(createPinia());
    vi.mocked(updateMe).mockResolvedValue({ ...user, name: "Nina" });
    const wrapper = mount(AccountView, { global: { stubs: { RouterLink: RouterLinkStub } } });
    await flushPromises();
    expect(wrapper.text()).toContain("nino@example.com");

    await wrapper.get("#name").setValue("Nina");
    await wrapper.get("form").trigger("submit");
    await flushPromises();

    expect(updateMe).toHaveBeenCalledWith({ name: "Nina", surname: "B", phone: null });
    expect(useAuthStore().user?.name).toBe("Nina");
  });
});
