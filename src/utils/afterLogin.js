// src/utils/afterLogin.js
// Where a member lands after logging in or registering. A family invite link opened before
// logging in is remembered here and shown first.
export const PENDING_INVITE = "mtx-family-invite";

export const pendingInvite = () => {
  try {
    return localStorage.getItem(PENDING_INVITE) || "";
  } catch {
    return "";
  }
};

export function afterAuthPath(user) {
  const invite = pendingInvite();
  if (invite) return `/family/join/${invite}`;
  if (user?.mentor) return "/mentorship";
  if (user?.accountType === "business") return "/dashboard/mentorship/apply";
  if (user?.accountType === "family") return "/dashboard/family";
  return "/home";
}
