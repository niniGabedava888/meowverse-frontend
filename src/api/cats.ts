import { http } from "./http";
import type { Cat, CatInput } from "@/types/cat";

export const listMyCats = () => http<Cat[]>("/cats/my-cats");

export const getCat = (id: number) => http<Cat>(`/cats/${id}`);

export const createCat = (input: CatInput) =>
  http<Cat>("/cats", { method: "POST", body: JSON.stringify(input) });

export const updateCat = (id: number, input: CatInput) =>
  http<Cat>(`/cats/${id}`, { method: "PATCH", body: JSON.stringify(input) });

export const deleteCat = (id: number) =>
  http<Cat>(`/cats/${id}`, { method: "DELETE" });
