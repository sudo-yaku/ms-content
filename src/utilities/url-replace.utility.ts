import { env } from "../env";
import { logger } from "../logger";
import { ContentLabelLogicModel } from "../models/logic/content-label.logic.model";
import { ContentLogicModel } from "../models/logic/content.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../models/logic/resort-area-code-config.logic.model";

export class UrlReplaceUtility {
    /**
     * The list of relative url extensions.
     */
    private static RELATIVE_URL_EXTENSIONS = [
        "jpg",
        "gif",
        "png",
        "pdf",
        "mp4",
        "svg",
        "json"
    ];

    /**
     * Recursively replaces placeholders in Tridion content URLs with actual domain, language,
     * and region values based on the resort area code and content's language setting.
     *
     * @param resortAreaCodeConfig Resort area code config
     * @param tridionContent The Tridion content object to be processed
     * @param attemptedLanguage the language being attempted
     * @returns The modified Tridion content object with updated URLs.
     */
    public static updateTridionUrls(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        tridionContent: ContentLogicModel[],
        attemptedLanguage: string
    ): ContentLogicModel[] {
        const operationId = "UrlReplaceUtility.updateTridionUrls";
        logger.info(`${operationId}: Entered`, { attemptedLanguage }, operationId);

        // Web domain and key suffixes config
        const webDomain = resortAreaCodeConfig.webDomain;
        const urlKeySuffixes: string[] = env.tridion.urlKeySuffixes;

        // Determine language and region
        const languageSplit = (attemptedLanguage || resortAreaCodeConfig.defaultLanguage).split("-");
        const language = languageSplit[0];
        const region = languageSplit[1]?.toLocaleLowerCase();

        // Crawl the data objects and perform the replacements
        for (const content of tridionContent) {
            const data = content.data;
            content.data = this.crawlTridionUrlData("", data, urlKeySuffixes, webDomain, language, region);
        }

        return tridionContent;
    }

    /**
     * Crawls the data and updates the multimedia urls for content.
     *
     * @param resortAreaCodeConfigs the resort area code configs
     * @param tridionContent the tridion content to crawl
     * @param isGraphQlCall if this method is being called from a tridion gql api
     * @returns the updated tridion content
     */
    public static updateContentMultimediaUrls(
        resortAreaCodeConfigs: ResortAreaCodeConfigLogicModel,
        tridionContent: ContentLogicModel[],
        isGraphQlCall?: boolean
    ): ContentLogicModel[] {
        const operationId = "UrlReplaceUtility.updateContentMultimediaUrls";
        logger.info(`${operationId}: Entered`, {}, operationId);

        const multimediaUrl = isGraphQlCall ? resortAreaCodeConfigs.graphQlMediaUrl : resortAreaCodeConfigs.mobileMultimediaUrl;

        // Crawl the data objects and perform the replacements
        for (const content of tridionContent) {
            const data = content.data;
            content.data = this.crawlMultimediaUrlData(data, multimediaUrl);
        }

        return tridionContent;
    }

    /**
     * Crawls the data and updates the multimedia urls for labels.
     *
     * @param resortAreaCodeConfigs the resort area code configs
     * @param tridionLabels the tridion labels to crawl
     * @returns the updated tridion labels
     */
    public static updateLabelsMultimediaUrls(
        resortAreaCodeConfigs: ResortAreaCodeConfigLogicModel,
        tridionLabels: ContentLabelLogicModel
    ): ContentLabelLogicModel {
        const operationId = "UrlReplaceUtility.updateLabelsMultimediaUrls";
        logger.info(`${operationId}: Entered`, {}, operationId);

        const multimediaUrl = resortAreaCodeConfigs.mobileMultimediaUrl;

        // Crawl the elements objects and perform the replacements
        tridionLabels.elements = this.crawlMultimediaUrlData(tridionLabels.elements, multimediaUrl);

        return tridionLabels;
    }

    /**
     * Crawls the data and replaces the placeholders.
     *
     * @param objKey the name of the key being processed
     * @param data the data to crawl
     * @param urlKeySuffixes the url key suffixes to check against
     * @param webDomain the web domain to use
     * @param language the language to use
     * @param region the region to use
     * @returns the updated data
     */
    private static crawlTridionUrlData(
        objKey: string,
        data: unknown,
        urlKeySuffixes: string[],
        webDomain: string,
        language: string,
        region: string
    ): unknown {
        if (typeof data === "string") {
            let adjustedString = data;

            const isUrlKey = this.isUrlKey(objKey, urlKeySuffixes);
            if (isUrlKey) {
                adjustedString = this.replacePlaceholders(adjustedString, webDomain, language, region);
            }

            return adjustedString;
        } else if (typeof data === "object") {
            if (Array.isArray(data)) {
                for (let i = 0; i < data.length; i++) {
                    data[i] = this.crawlTridionUrlData("", data[i], urlKeySuffixes, webDomain, language, region);
                }
                return data;
            } else if (this.assertRecord(data)) {
                for (const key of Object.keys(data)) {
                    const value = data[key];
                    data[key] = this.crawlTridionUrlData(key, value, urlKeySuffixes, webDomain, language, region);
                }
                return data;
            }
        }
        return data;
    }

    /**
     * Crawls the data and replaces the multimedia urls.
     *
     * @param data the data to crawl
     * @param multimediaUrl the multimedia url, if applicable for the update
     * @returns the updated data
     */
    private static crawlMultimediaUrlData(
        data: unknown,
        multimediaUrl?: string
    ): unknown {
        if (typeof data === "string") {
            let adjustedString = data;

            if (this.isRelativeUrlWithExtension(adjustedString)) {
                adjustedString = `${multimediaUrl}${adjustedString}`;
            }

            return adjustedString;
        } else if (typeof data === "object") {
            if (Array.isArray(data)) {
                for (let i = 0; i < data.length; i++) {
                    data[i] = this.crawlMultimediaUrlData(data[i], multimediaUrl);
                }
                return data;
            } else if (this.assertRecord(data)) {
                for (const key of Object.keys(data)) {
                    const value = data[key];
                    data[key] = this.crawlMultimediaUrlData(value, multimediaUrl);
                }
                return data;
            }
        }
        return data;
    }

    /**
     * Replaces the placeholder values on provided string.
     *
     * @param toReplace the string to replace things on
     * @param webDomain the web domain to use
     * @param language the language to use
     * @param region the region to use
     * @returns the replaced string
     */
    private static replacePlaceholders(
        toReplace: string,
        webDomain: string,
        language: string,
        region: string
    ): string {
        return toReplace
            .replace("{domain}", webDomain)
            .replace("{lang}", language)
            .replace("{region}", region);
    }

    /**
     * Asserts that the unknown value is a Record with a string key.
     *
     * @param data the data to assert
     * @returns true if the data is a Record with a string key
     */
    private static assertRecord(data: unknown): data is Record<string, unknown> {
        return !!(data && typeof data === "object" && !Array.isArray(data));
    }

    /**
     * Checks if the given key is included in the url key suffixes array.
     *
     * @param key the key to check
     * @param urlKeySuffixes the suffixes to check
     * @returns true if the key is in the suffixes array
     */
    private static isUrlKey(key: string, urlKeySuffixes: string[]): boolean {
        return urlKeySuffixes.some((urlSuffix) => key?.toLowerCase().endsWith(urlSuffix));
    }

    /**
     * Checks if a given value represents a Tridion image url by comparing the ending with the relative url extensions
     *
     * @param value The value to check for the image
     * @returns true if the value ends with a multimedia extension
     */
    private static isRelativeUrlWithExtension(value: string): boolean {
        const lowerCaseValue = value.toLowerCase();
        return value.startsWith("/") && this.RELATIVE_URL_EXTENSIONS.some((ext) => lowerCaseValue.endsWith(`.${ext}`));
    }
}
