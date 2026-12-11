import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetPagesQueryRequestModel, PageResponseModel } from "@udx-node/ms-content-connector";
import { TransformNumberUtility, TransformUtility } from "@udx-node/transform-decorators";
import { TridionPageNodeResponseModel } from "@udx-node/tridion-connector";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { PageResourceTypeEnum } from "../../enums/page-resource-type.enum";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { InvalidResortAreaCodeError } from "../../errors";
import { logger } from "../../logger";
import { PageLogicModel, TridionFlattenedFieldsLogicModel, TridionPageResponseLogicModel } from "../../models/logic/";
import { ResolvedUrlLookupLogicModel } from "../../models/logic/resolved-url-lookup.logic.model";
import { TridionPageGraphQlResponseLogicModel } from "../../models/logic/tridion-page-graph-ql-response.logic.model";
import { ContentResortAreaCodeUtility } from "../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../utilities/microsite-resolution.utility";
import { PageResourceUtility } from "../../utilities/page-resource.utility";
import { ResolvedUrlUtility } from "../../utilities/resolved-url.utility";
import { SiteUrlUtility } from "../../utilities/site-url.utility";
import { TridionRawPageUtility } from "../../utilities/tridion-raw-page.utility";
import { RetrievePublicationIdService } from "../content-crud/retrieve-publication-id.service";

export class SearchPagesService {
    /**
     * Retrieves the pages.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the content labels
     */
    public static async searchPages(
        resortAreaCode: ContentResortAreaCodeEnum,
        acceptLanguage: string,
        queryParams: GetPagesQueryRequestModel
    ): Promise<PageLogicModel[]> {
        const operationId = "SearchPagesService.searchPages";
        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const contentIds = queryParams.ids;

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);
        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/pages`),
                "The provided resort area code is not valid for the requested pages",
                operationId
            );
        }

        if (!contentIds?.length) {
            return [];
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);

        // Iterate the languages until tridion content is successfully returned
        let retryCount = 0;
        let selectedLanguage: string;
        let pages: PageLogicModel[] = [];

        do {
            selectedLanguage = languages[retryCount];
            const tridionPages: TridionPageResponseLogicModel[] = [];
            try {
                const uniqueContentIds: string[] = Array.from(new Set(contentIds));
                const promises = uniqueContentIds.map(
                    async (contentId) => await ContentTridionAdapter.getPage(
                        resortAreaCodeConfig.resortAreaCode,
                        selectedLanguage,
                        `${contentId.trim()}`
                    )
                );
                const promiseResults = await Promise.allSettled(promises);
                for (const result of promiseResults) {
                    if (result.status === "fulfilled") {
                        tridionPages.push(result.value);
                    } else {
                        throw result.reason;
                    }
                }

                pages = TransformUtility.createModel(PageLogicModel, tridionPages, { groups: [TransformGroupEnum.FROM_TRIDION] });
            } catch (error) {
                // no language available. Retry
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get pages from Tridion",
                    operationId,
                    {
                        additionalFields: {
                            language: selectedLanguage,
                            contentIds
                        }
                    }
                );
            }
            retryCount++;
        } while (retryCount < languages.length);

        if (!pages?.length) {
            return [];
        }
        return pages;
    }

    /**
     * Retrieves a list of GraphQL pages for a list of page identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found GraphQL pages
     */
    public static async searchPagesGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        acceptLanguage: string,
        queryParams: GetPagesQueryRequestModel
    ): Promise<PageLogicModel[]> {
        const operationId = "SearchPagesService.searchPagesGraphQl";
        const commonLogFields: TridionFlattenedFieldsLogicModel = { resortAreaCode, acceptLanguage, queryParams };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        const contentIds = queryParams.ids;
        const publicationType = queryParams.publication_type ?? "web";

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);
        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/pages-graph-ql`),
                "The provided resort area code is not valid for the requested pages",
                operationId,
                { additionalFields: commonLogFields }
            );
        }

        if (!contentIds?.length) {
            return [];
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);

        commonLogFields.languages = languages;

        // Iterate the languages until tridion content is successfully returned
        let retryCount = 0;
        let selectedLanguage: string;
        let pages: PageLogicModel[] = [];
        const languagesNotFound: string[] = [];
        const uniqueContentIds: string[] = Array.from(new Set(contentIds));

        do {
            selectedLanguage = languages[retryCount];
            const tridionPages: TridionPageGraphQlResponseLogicModel[] = [];
            try {
                const siteUrl = SiteUrlUtility.buildSiteUrl(
                    resortAreaCodeConfig.webDomain,
                    resortAreaCodeConfig.resortAreaCode,
                    selectedLanguage,
                    publicationType,
                    resortAreaCodeConfig.graphQlMobilePath
                );

                const resortPublicationId = await RetrievePublicationIdService.retrievePublicationId(
                    resortAreaCodeConfig.resortAreaCode,
                    siteUrl,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationType
                );

                let micrositePublicationId: number | undefined;
                let micrositeName: string | undefined;
                if (!["mobile", "web"].includes(publicationType)) {
                    micrositeName = publicationType;
                    micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                        resortAreaCodeConfig,
                        publicationType,
                        resortPublicationId,
                        selectedLanguage,
                        `/resort-areas/${resortAreaCode}/pages-graph-ql`
                    );
                }

                const publicationId = micrositePublicationId ?? resortPublicationId;

                const sitePath = new URL(siteUrl)
                    .pathname
                    .replace(/\/+$/, "")
                    .replace(
                        resortAreaCode.toLowerCase(),
                        micrositeName ?? resortAreaCode.toLowerCase()
                    );

                const promises = uniqueContentIds.map(
                    async (contentId) => {
                        const trimmedContentId = contentId.trim();

                        // Check if first ID is a resource URL
                        const resourceType = this.detectResourceType(contentId);

                        const fullUrl = resourceType === PageResourceTypeEnum.SITES ? `${sitePath}/system` : `${sitePath}`;
                        const pageIdentifier = this.resolveGraphQlPageIdentifier(trimmedContentId, fullUrl);

                        const pageContent = await ContentTridionAdapter.getPageGraphQl(
                            resortAreaCodeConfig.resortAreaCode,
                            SiteUrlUtility.NAMESPACE_ID,
                            publicationId,
                            pageIdentifier.value,
                            pageIdentifier.isPageId,
                            publicationType
                        );

                        // Route based on resource type
                        if (resourceType !== PageResourceTypeEnum.PAGE) {
                            return this.handleResourcePage(resortAreaCode, pageContent, resourceType, trimmedContentId);
                        }

                        let rawContentWithFields = pageContent.rawContent?.data;
                        const componentPresentationTargets = TridionRawPageUtility.getEmptyComponentPresentationFields(rawContentWithFields);
                        const componentPresentationResults = await Promise.allSettled(
                            componentPresentationTargets.map(
                                async (target) => await ContentTridionAdapter.getComponentPresentationGraphQl(
                                    resortAreaCodeConfig.resortAreaCode,
                                    SiteUrlUtility.NAMESPACE_ID,
                                    publicationId,
                                    target.componentId,
                                    target.templateId,
                                    publicationType
                                )
                            )
                        );

                        componentPresentationResults.forEach((result, index) => {
                            if (result.status === "fulfilled") {
                                rawContentWithFields = TridionRawPageUtility.mergeComponentPresentationTargetFields(
                                    rawContentWithFields,
                                    componentPresentationTargets[index],
                                    result.value
                                );
                            }
                        });

                        const itemIdToTcmId = ResolvedUrlUtility.collectTcmIds(
                            TridionRawPageUtility.extractRawContent(rawContentWithFields)
                        );
                        const resolvedUrlByTcmId = await this.getResolvedUrl(
                            resortAreaCodeConfig.resortAreaCode,
                            SiteUrlUtility.NAMESPACE_ID,
                            publicationId,
                            itemIdToTcmId,
                            publicationType
                        );

                        const currentPageUrl = pageIdentifier.isPageId ? undefined : String(pageIdentifier.value);

                        return TridionRawPageUtility.flatten(
                            rawContentWithFields,
                            trimmedContentId,
                            resolvedUrlByTcmId,
                            currentPageUrl,
                            ContentResortAreaCodeUtility.includesFullTridionPageMetadata(resortAreaCodeConfig.resortAreaCode)
                        );
                    }
                );
                const promiseResults = await Promise.allSettled(promises);
                for (const result of promiseResults) {
                    if (result.status === "fulfilled") {
                        if (result.value) {
                            tridionPages.push(result.value);
                        }
                    } else {
                        throw result.reason;
                    }
                }

                pages = TransformUtility.createModel(PageLogicModel, tridionPages, { groups: [TransformGroupEnum.FROM_TRIDION] });
                break;
            } catch (error) {
                // no language available. Retry
                languagesNotFound.push(selectedLanguage);

                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get pages from Tridion",
                    operationId,
                    {
                        additionalFields: {
                            ...commonLogFields,
                            language: selectedLanguage
                        }
                    }
                );
            }
            retryCount++;
        } while (retryCount < languages.length);

        if (!pages?.length) {
            return [];
        }

        logger.info("Found pages by IDs", {
            ...commonLogFields,
            retryCount,
            languagesNotFound,
            firstLanguageFoundWithContent: selectedLanguage
        }, operationId);
        return pages;
    }

    /**
     * Resolves the identifier passed to Tridion GraphQL and whether it is a numeric page ID.
     *
     * @param contentId requested content ID
     * @param sitePath site path to prefix for URL lookups
     * @returns Tridion GraphQL page lookup identifier
     */
    private static resolveGraphQlPageIdentifier(contentId: string, sitePath: string): { value: number | string; isPageId: boolean } {
        const pageItemId = this.extractGraphQlPageItemId(contentId);
        if (pageItemId !== undefined) {
            return {
                value: pageItemId,
                isPageId: true
            };
        }

        return {
            value: `${sitePath.replace(/\/+$/, "")}/${contentId.replace(/^\/+/, "")}`,
            isPageId: false
        };
    }

    /**
     * Extracts a numeric GraphQL page item ID from a page identifier.
     *
     * @param contentId requested content ID
     * @returns numeric page item ID or undefined for URL lookups
     */
    private static extractGraphQlPageItemId(contentId: string): number | undefined {
        // Normalize by removing leading slashes for ID type detection
        const normalizedId = contentId.replace(/^\/+/, "");

        if (/^\d+$/.test(normalizedId)) {
            return TransformNumberUtility.transform(normalizedId);
        }

        if (!/^tcm:\d+-\d+(?:-64)?$/i.test(normalizedId)) {
            return undefined;
        }

        const tcmItemId = ResolvedUrlUtility.parseItemIdFromTcmId(normalizedId);
        return TransformNumberUtility.transform(tcmItemId);
    }

    /**
     * Resolves dynamic component links from collected tcm ids.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion namespace ID
     * @param publicationId the Tridion publication ID
     * @param itemIdToTcmId collected tcm ids keyed by item id
     * @param publicationType the type of publication for the request
     * @returns resolved URLs keyed by tcm id
     */
    private static async getResolvedUrl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        itemIdToTcmId: ResolvedUrlLookupLogicModel,
        publicationType: string
    ): Promise<ResolvedUrlLookupLogicModel | undefined> {
        const operationId = "SearchPagesService.getResolvedUrl";
        const itemIdKeys = Object.keys(itemIdToTcmId);

        if (itemIdKeys.length === 0) {
            return undefined;
        }

        const numericItemIds = itemIdKeys
            .map((key) => TransformNumberUtility.transform(key))
            .filter((value): value is number => value !== undefined);

        try {
            const response = await ContentTridionAdapter.getDynamicComponentLinks(
                resortAreaCode,
                namespaceId,
                publicationId,
                numericItemIds,
                publicationType
            );

            return ResolvedUrlUtility.buildLookupFromLinks(itemIdToTcmId, response);
        } catch (error) {
            ErrorHandlingUtility.logUdxError(
                error,
                "Failed to resolve Tridion dynamic component links; using source URLs",
                operationId,
                {
                    additionalFields: {
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        tcmIds: itemIdKeys.map((key) => itemIdToTcmId[key])
                    }
                }
            );
        }
    }

    /**
     * Detects resource type from URL ID.
     *
     * @param contentId the content ID/URL to check
     * @returns the detected resource type or "page" for regular pages
     */
    private static detectResourceType(contentId: string): PageResourceTypeEnum {
        if (contentId.includes("breadcrumbs.html")) {
            return PageResourceTypeEnum.BREADCRUMBS;
        }
        if (contentId.includes("sitemap.html")) {
            return PageResourceTypeEnum.SITEMAP;
        }
        if (contentId.includes("sites.sitemap")) {
            return PageResourceTypeEnum.SITES;
        }
        return PageResourceTypeEnum.PAGE;
    }

    /**
     * Handles resource page requests (breadcrumbs, sitemap, sites).
     *
     * @param resortAreaCode the resort area code
     * @param pageContent the page content fetched by graphql
     * @param resourceType the detected resource type
     * @param contentId the page id for reporting
     * @returns the resource page as PageLogicModel array
     */
    private static handleResourcePage(
        resortAreaCode: ContentResortAreaCodeEnum,
        pageContent: TridionPageNodeResponseModel,
        resourceType: Exclude<PageResourceTypeEnum, "PAGE">,
        contentId: string
    ): PageResponseModel {
        const operationId = "SearchPagesService.handleResourcePage";
        const commonLogFields = { resortAreaCode, contentId, resourceType };

        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        let resourceData: unknown = null;
        try {
            const rawData = pageContent.rawContent;
            if (!rawData) {
                throw new Error(`No rawContent found for ${resourceType}`);
            }

            // Parse based on resource type
            if (resourceType === PageResourceTypeEnum.BREADCRUMBS) {
                resourceData = rawData.data; // Already keyed by TCM ID
            } else if (resourceType === PageResourceTypeEnum.SITEMAP) {
                resourceData = { sitemap: rawData.content }; // XML string
            } else if (resourceType === PageResourceTypeEnum.SITES) {
                const siteContent = rawData.content;
                resourceData = PageResourceUtility.formatSites(siteContent as string);
            }

        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                `Failed to get ${resourceType} from Tridion`,
                operationId,
                {
                    additionalFields: commonLogFields
                }
            );
        }
        // Return as PageLogicModel with data property (using original URL as ID)
        return {
            id: contentId,
            schema: "Pages",
            data: resourceData
        };
    }
}
