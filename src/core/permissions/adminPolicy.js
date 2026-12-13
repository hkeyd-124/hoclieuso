export function normalizeEmail(email) {
  return typeof email === "string" ? email.trim().toLowerCase() : "";
}

export function isConfiguredAdminIdentity(identity, configuration) {
  if (!identity || !configuration?.adminUid || !configuration?.adminEmail) {
    return false;
  }

  return (
    identity.uid === configuration.adminUid &&
    normalizeEmail(identity.email) === normalizeEmail(configuration.adminEmail)
  );
}

export function hasAdminClaim(token) {
  return token?.admin === true;
}
