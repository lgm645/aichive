// Adjustable implementation security defaults; no product eligibility policy.
export const proofPolicy = { bucket: 'verification-proofs', maxBytes: 10 * 1024 * 1024,
  mimeTypes: ['image/jpeg','image/png','application/pdf'] as readonly string[], signedSeconds: 60 };
