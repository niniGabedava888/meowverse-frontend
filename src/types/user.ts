/** What GET /users/me returns. */
export interface CurrentUser {
  id: number;
  email: string;
  name: string;
  surname: string;
  phone: string | null;
  profilePhotoUrl: string | null;
}
