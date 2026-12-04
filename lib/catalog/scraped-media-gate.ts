/**
 * Logos and product photos imported from supplier websites have no recorded
 * display permission. They stay off the public site unless this flag is set
 * after rights are confirmed (or the assets are replaced with licensed ones).
 */
export const SCRAPED_SUPPLIER_MEDIA_ENABLED = process.env.HV_SCRAPED_SUPPLIER_MEDIA === '1';
