import { flushPromises, mount, RouterLinkStub } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getSittingRequest, updateSittingRequest } from "@/api/sittingRequests";
import type { SittingRequest } from "@/types/sittingRequest";
import RequestFormView from "../RequestFormView.vue";

const push = vi.fn();
vi.mock("vue-router", () => ({
  useRoute: () => ({ name: "request-edit", params: { id: "7" }, query: {} }),
  useRouter: () => ({ push }),
}));
vi.mock("@/api/cats", () => ({
  listMyCats: vi.fn().mockResolvedValue([{ id: 3, name: "Miso" }]),
}));
vi.mock("@/api/sittingRequests", () => ({
  createSittingRequest: vi.fn(),
  getSittingRequest: vi.fn(),
  updateSittingRequest: vi.fn(),
}));

const request: SittingRequest = {
  id: 7,
  ownerId: 1,
  catId: 3,
  startDate: "2099-01-12",
  endDate: "2099-01-15",
  visitsPerDay: 3,
  pricePerDay: 25,
  city: "Tbilisi",
  address: "Chavchavadze Ave 1",
  latitude: null,
  longitude: null,
  timeWindows: [],
  notes: "Door code 1234",
  status: "OPEN",
  pendingApplications: 0,
  cat: { id: 3, name: "Miso", photoUrl: null },
};

async function open(overrides: Partial<SittingRequest> = {}) {
  vi.mocked(getSittingRequest).mockResolvedValue({ ...request, ...overrides });
  const wrapper = mount(RequestFormView, {
    global: { stubs: { RouterLink: RouterLinkStub } },
  });
  await flushPromises();
  return wrapper;
}

const value = (wrapper: Awaited<ReturnType<typeof open>>, id: string) =>
  wrapper.get<HTMLInputElement>(`#${id}`).element.value;

describe("RequestFormView when editing", () => {
  beforeEach(() => vi.clearAllMocks());

  it("fills the form with the existing request", async () => {
    const wrapper = await open();
    expect(getSittingRequest).toHaveBeenCalledWith(7);
    expect(value(wrapper, "catId")).toBe("3");
    expect(value(wrapper, "startDate")).toBe("2099-01-12");
    expect(value(wrapper, "visitsPerDay")).toBe("3");
    expect(value(wrapper, "pricePerDay")).toBe("25");
    expect(value(wrapper, "notes")).toBe("Door code 1234");
  });

  it("saves only what changed", async () => {
    const wrapper = await open();
    await wrapper.get("#city").setValue("Batumi");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(updateSittingRequest).toHaveBeenCalledWith(7, { city: "Batumi" });
    expect(push).toHaveBeenCalledWith({ name: "requests" });
  });

  it("allows only the address and notes once a sitter is accepted", async () => {
    const wrapper = await open({ status: "MATCHED" });
    for (const id of ["startDate", "pricePerDay", "city"]) {
      expect(wrapper.get(`#${id}`).attributes("disabled")).toBeDefined();
    }
    await wrapper.get("#address").setValue("New Street 5");
    await wrapper.get("form").trigger("submit");
    await flushPromises();
    expect(updateSittingRequest).toHaveBeenCalledWith(7, { address: "New Street 5" });
  });

  it("locks the terms while sitters are waiting", async () => {
    const wrapper = await open({ pendingApplications: 1 });
    expect(wrapper.get("#pricePerDay").attributes("disabled")).toBeDefined();
    expect(wrapper.get("#city").attributes("disabled")).toBeUndefined();
  });
});
