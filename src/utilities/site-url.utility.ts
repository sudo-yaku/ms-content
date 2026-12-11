import { PublicationTypeEnum } from "../enums/publication-type.enum";
import { logger } from "../logger";

/**
 * Utility for building site URLs from web domain, resort area code, and content language.
 */
export class SiteUrlUtility {
    /**
     * The Tridion GraphQL namespace identifier.
     */
    public static readonly NAMESPACE_ID = 1;

    /**
     * Builds a normalized site URL using the provided web domain, resort area code, and content language.
     *
     * When `publicationType` is "mobile", `mobilePath` replaces the resort area code path segment
     * since mobile publication-id lookups route through UOR's mobile path (e.g. "mobile", "mobileush").
     *
     * @param webDomain the base web domain
     * @param resortAreaCode the resort area code
     * @param contentLanguage the content language in "language/country" format
     * @param publicationType the publication type; "mobile" triggers the mobile path segment
     * @param mobilePath the configured mobile path segment for the resort area code (required when publicationType is "mobile")
     * @returns the fully-qualified normalized site URL string
     */
    public static buildSiteUrl(
        webDomain: string,
        resortAreaCode: string,
        contentLanguage: string,
        publicationType?: string,
        mobilePath?: string
    ): string {
        const operationId = "SiteUrlUtility.buildSiteUrl";
        logger.info(`${operationId}: Entered`, { webDomain, resortAreaCode, contentLanguage, publicationType, mobilePath }, operationId);

        const [language, country] = contentLanguage.split("/");
        const normalizedDomain = webDomain.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
        const isMobile = publicationType === PublicationTypeEnum.mobile;
        const normalizedResort = (isMobile && mobilePath ? mobilePath : resortAreaCode)
            .replace(/^\/+/, "")
            .toLowerCase();
        const normalizedLanguage = (language ?? "").toLowerCase();
        const normalizedCountry = (country ?? "").toLowerCase();

        const siteUrl = `https://${normalizedDomain}/${normalizedResort}/${normalizedLanguage}/${normalizedCountry}`;

        logger.debug("Generated site URL", {
            webDomain,
            resortAreaCode,
            contentLanguage,
            publicationType,
            mobilePath,
            language,
            country,
            normalizedDomain,
            normalizedResort,
            normalizedLanguage,
            normalizedCountry,
            siteUrl
        }, operationId);

        return siteUrl;
    }
}
