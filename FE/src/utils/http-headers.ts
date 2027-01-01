export const ifMatch = (version: number) => ({ "If-Match": `"${version}"` });

export const idempotencyKey = (key: string) => ({ "Idempotency-Key": key });

export const createIdempotencyKey = () => crypto.randomUUID();
