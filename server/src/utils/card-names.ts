export const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ');

/** "Neo  Mastercard " and "neo mastercard" are the same card. */
export const cardKey = (name: string) => cleanName(name).toLowerCase();
