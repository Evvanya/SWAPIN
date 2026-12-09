export const SWAPIN_ADMIN_EMAIL = 'kaptenswapin@gmail.com';

export function isSwapinAdminEmail(email: string | null | undefined) {
  return email?.trim().toLowerCase() === SWAPIN_ADMIN_EMAIL;
}
