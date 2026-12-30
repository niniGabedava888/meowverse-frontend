import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCareDetails } from "@/api/applications";
import { HttpError } from "@/api/http";
import CareDetailsCard from "../CareDetailsCard.vue";

vi.mock("@/api/applications", () => ({ getCareDetails: vi.fn() }));

const empty = {
  feedingInstructions: null,
  medication: null,
  temperament: null,
  vetName: null,
  vetPhone: null,
};

async function open() {
  const wrapper = mount(CareDetailsCard, {
    props: { applicationId: 4, viewerRole: "SITTER", catName: "Miso" },
  });
  await flushPromises();
  return wrapper;
}

describe("CareDetailsCard", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the address and only the notes that were filled in", async () => {
    vi.mocked(getCareDetails).mockResolvedValue({
      address: "Chavchavadze Ave 1",
      notes: null,
      cat: { ...empty, medication: "Half a tablet" },
    });
    const wrapper = await open();
    expect(getCareDetails).toHaveBeenCalledWith(4);
    expect(wrapper.text()).toContain("Chavchavadze Ave 1");
    expect(wrapper.text()).toContain("Half a tablet");
    expect(wrapper.text()).not.toContain("Feeding");
    expect(wrapper.text()).not.toContain("Vet");
  });

  it("says so when access has ended", async () => {
    vi.mocked(getCareDetails).mockRejectedValue(new HttpError("Application does not exist", 404));
    const wrapper = await open();
    expect(wrapper.text()).toContain("no longer available");
  });
});
