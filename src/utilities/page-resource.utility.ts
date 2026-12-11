import { logger } from "../logger";
import { FormattedSitesLogicModel, SiteAttributeLogicModel } from "../models/logic";

/**
 * Utility for formatting page resource content, specifically converting XML sites data to JSON.
 * Handles parsing XML content and transforming it into structured JSON objects.
 */
export class PageResourceUtility {

    /**
     * Formats sites XML content into a structured JSON object.
     * Parses the XML string and converts site attributes to JSON format with @ prefixes.
     *
     * @param xmlContent the XML string containing sites data
     * @returns formatted sites response object with proper structure and typing
     * @throws error if XML content is invalid or parsing fails
     */
    public static formatSites(xmlContent: string): FormattedSitesLogicModel {
        const operationId = "PageResourceUtility.formatSites";
        logger.info(`${operationId}: Entered`, { xmlContent }, operationId);

        if (!xmlContent || typeof xmlContent !== "string") {
            logger.warn(`${operationId}: Exited`, { xmlContent }, operationId);
            return {
                sites: {
                    "@lastUpdated": "",
                    "site": []
                }
            };
        }

        // Extract the sites element using regex
        const sitesMatch = xmlContent.match(/<sites[^>]*>([\s\S]*?)<\/sites>/);
        if (!sitesMatch) {
            logger.warn(`${operationId}: Exited`, { xmlContent }, operationId);
            return {
                sites: {
                    "@lastUpdated": "",
                    "site": []
                }
            };
        }

        // Extract lastUpdated attribute from sites element
        const lastUpdatedMatch = xmlContent.match(/lastUpdated="([^"]*)"/);
        const lastUpdated = lastUpdatedMatch ? lastUpdatedMatch[1] : "";

        // Extract all site elements
        const siteMatches = [...xmlContent.matchAll(/<site[^>]*>/g)];
        const sites: SiteAttributeLogicModel[] = [];

        for (const match of siteMatches) {
            const siteElement = match[0];

            // Extract id, title, and url attributes
            const idMatch = siteElement.match(/id="([^"]*)"/);
            const titleMatch = siteElement.match(/title="([^"]*)"/);
            const urlMatch = siteElement.match(/url="([^"]*)"/);

            if (idMatch && titleMatch && urlMatch) {
                sites.push({
                    "@id": idMatch[1],
                    "@title": titleMatch[1],
                    "@url": urlMatch[1]
                });
            }
        }

        logger.debug(`${operationId}: Exited`, {
            siteCount: sites.length,
            lastUpdated
        }, operationId);

        return {
            sites: {
                "@lastUpdated": lastUpdated,
                "site": sites
            }
        };
    }
}
