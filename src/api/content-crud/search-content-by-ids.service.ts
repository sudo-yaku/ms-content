import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetContentQueryRequestModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { MobileCollectionsSchemaEnum } from "../../enums/mobile-collections-schema.enum";
import { PublicationTypeEnum } from "../../enums/publication-type.enum";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { InvalidResortAreaCodeError } from "../../errors";
import { logger } from "../../logger";
import { ContentGraphQlLogicModel } from "../../models/logic/content-graph-ql.logic.model";
import { ContentLogicModel } from "../../models/logic/content.logic.model";
import { ResolvedUrlLookupLogicModel } from "../../models/logic/resolved-url-lookup.logic.model";
import { ContentResortAreaCodeUtility } from "../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../utilities/microsite-resolution.utility";
import { MobileCollectionConfigResolutionUtility } from "../../utilities/mobile-collection-config-resolution.utility";
import { MobileCollectionUtility } from "../../utilities/mobile-collection.utility";
import { ResolvedUrlUtility } from "../../utilities/resolved-url.utility";
import { SiteUrlUtility } from "../../utilities/site-url.utility";
import { TridionRawContentUtility } from "../../utilities/tridion-raw-content.utility";
import { UrlReplaceUtility } from "../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "./retrieve-publication-id.service";

export class SearchContentByIdsService {
    /**
     * Retrieves a list of content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found content
     */
    public static async searchContent(
        resortAreaCode: ContentResortAreaCodeEnum,
        acceptLanguage: string,
        queryParams: GetContentQueryRequestModel
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentByIdsService.searchContent";
        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const contentIds = queryParams.ids;
        const extendCl = queryParams.extendcl ?? false;
        const resolveMultimedia = queryParams.resolvemultimedia ?? false;
        const publicationType = (queryParams.publication_type as PublicationTypeEnum) ?? PublicationTypeEnum.web;

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/content`),
                "The provided resort area code is not valid for the requested content",
                operationId
            );
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);

        // Iterate the languages until tridion content is successfully returned
        let retryCount = 0;
        let selectedLanguage: string;
        let content: ContentLogicModel[] = [];
        do {
            selectedLanguage = languages[retryCount];
            try {
                const tridionContent = await ContentTridionAdapter.getContentByIds(
                    resortAreaCodeConfig.resortAreaCode,
                    publicationType,
                    selectedLanguage,
                    contentIds,
                    extendCl
                );

                content = TransformUtility.createModel(ContentLogicModel, tridionContent, { groups: [TransformGroupEnum.FROM_TRIDION] });
                break;
            } catch (error) {
                // no language available. Retry
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get content from Tridion",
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

        // If no content found, return nothing
        if (!content?.length) {
            return [];
        }

        // Adjust the tridion url schemas
        if (ContentResortAreaCodeUtility.containsSchemaToReplace(resortAreaCode, content)) {
            const adjustedLanguage = LanguageUtility.toLanguageCode(selectedLanguage);
            content = UrlReplaceUtility.updateTridionUrls(resortAreaCodeConfig, content, adjustedLanguage);
        }

        // Adjust the multimedia urls
        if (resolveMultimedia) {
            content = UrlReplaceUtility.updateContentMultimediaUrls(resortAreaCodeConfig, content);
        }

        if (Array.isArray(content)) {
            content.forEach((item) => {
                item.language = selectedLanguage;
            });
        }

        return content;
    }

    /**
     * Retrieves a list of GraphQL content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found GraphQL content
     */
    public static async searchContentGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        acceptLanguage: string,
        queryParams: GetContentQueryRequestModel
    ): Promise<ContentGraphQlLogicModel[]> {
        const operationId = "SearchContentByIdsService.searchContentGraphQl";
        const commonLogFields: Record<string, unknown> = { resortAreaCode, acceptLanguage, queryParams };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        const contentIds = queryParams.ids;
        const extendCl = queryParams.extendcl ?? false;
        const resolveMultimedia = queryParams.resolvemultimedia ?? false;
        const publicationType = queryParams.publication_type ?? "web";

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/content-graph-ql`),
                "The provided resort area code is not valid for the requested content",
                operationId,
                { additionalFields: commonLogFields }
            );
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);

        commonLogFields.languages = languages;

        // Iterate the languages until tridion content is successfully returned
        const languagesNotFound: string[] = [];
        let retryCount = 0;
        let selectedLanguage: string;
        let content: ContentGraphQlLogicModel[] = [];
        do {
            selectedLanguage = languages[retryCount];
            try {
                // Tridion connector migration: the GraphQL flow requires (siteUrl, namespaceId, publicationId).
                //   - siteUrl is derived from the resort-area web domain + selected language.
                //   - namespaceId is the shared constant used by the site-url utility.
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

                if (!["web", "mobile"].includes(publicationType)) {
                    micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                        resortAreaCodeConfig,
                        publicationType,
                        resortPublicationId,
                        selectedLanguage,
                        `/resort-areas/${resortAreaCode}/content-graph-ql`
                    );
                }

                const publicationId = micrositePublicationId ?? resortPublicationId;

                const tridionContent = await ContentTridionAdapter.getContentByIdsGraphQl(
                    resortAreaCodeConfig.resortAreaCode,
                    contentIds,
                    siteUrl,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationId,
                    publicationType
                );

                // Resolve dynamic component links up front so ResolvedUrl can be injected during flatten.
                //   The GraphQL flow does not return ResolvedUrl inline
                //   so, fetch a tcmId → url lookup and pass it to the utility.
                const resolvedUrlByTcmId = await this.getResolvedUrl(
                    resortAreaCodeConfig.resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationId,
                    tridionContent?.edges ?? [],
                    publicationType
                );

                // Flatten the GraphQL component-presentation connection
                //   edges → node → rawContent → data (Component/Schema/Fields/MetadataFields)
                // Keep the latest published edge for each of the requested content IDs.
                const latestEdges = TridionRawContentUtility.pickLatestEdges(tridionContent?.edges);
                const flattenedItems = latestEdges
                    .map((edge) => TridionRawContentUtility.flatten(
                        edge?.node?.rawContent?.data,
                        resolvedUrlByTcmId,
                        true,
                        extendCl,
                        true
                    ))
                    .filter((item): item is ContentGraphQlLogicModel => item !== undefined);

                const hasMobileCollectionItem = flattenedItems.some((flattenedItem) =>
                    flattenedItem.schema === MobileCollectionsSchemaEnum.mobileLayoutCollection.toString() ||
                    flattenedItem.schema === MobileCollectionsSchemaEnum.mobileSetCollection.toString() ||
                    flattenedItem.schema === MobileCollectionsSchemaEnum.mobileCollection.toString()
                );

                const contentConfig = hasMobileCollectionItem
                    ? await MobileCollectionConfigResolutionUtility.getMobileCollectionConfigs(
                        resortAreaCode,
                        siteUrl,
                        publicationId,
                        `/resort-areas/${resortAreaCode}/content-graph-ql`,
                        publicationType
                    )
                    : undefined;

                await Promise.all(
                    flattenedItems.map(async (flattenedItem) => {
                        if (contentConfig && (flattenedItem.schema === MobileCollectionsSchemaEnum.mobileLayoutCollection.toString() ||
                            flattenedItem.schema === MobileCollectionsSchemaEnum.mobileSetCollection.toString())) {
                            await MobileCollectionUtility.processMobileSetLayoutCollectionResultSet(
                                flattenedItem,
                                contentConfig,
                                publicationId,
                                SiteUrlUtility.NAMESPACE_ID,
                                resortAreaCode,
                                publicationType,
                                extendCl
                            );
                        }

                        if (contentConfig && flattenedItem.schema === MobileCollectionsSchemaEnum.mobileCollection.toString()) {
                            await MobileCollectionUtility.processMobileCollectionResultSet(
                                flattenedItem,
                                contentConfig,
                                publicationId,
                                SiteUrlUtility.NAMESPACE_ID,
                                resortAreaCode,
                                publicationType,
                                extendCl
                            );
                        }
                    })
                );

                content = TransformUtility.createModel(
                    ContentGraphQlLogicModel,
                    flattenedItems,
                    { groups: [TransformGroupEnum.FROM_TRIDION] }
                );
                break;
            } catch (error) {
                // no language available. Retry
                languagesNotFound.push(selectedLanguage);

                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get content from Tridion",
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

        // If no content found, return nothing
        if (!content?.length) {
            logger.info("No content found in any language", commonLogFields, operationId);

            return [];
        }

        logger.info("Found content by IDs", {
            ...commonLogFields,
            retryCount,
            languagesNotFound,
            firstLanguageFoundWithContent: selectedLanguage
        }, operationId);

        // Adjust the tridion url schemas
        if (ContentResortAreaCodeUtility.containsSchemaToReplace(resortAreaCode, content)) {
            const adjustedLanguage = LanguageUtility.toLanguageCode(selectedLanguage);
            content = UrlReplaceUtility.updateTridionUrls(resortAreaCodeConfig, content, adjustedLanguage);
        }

        // Adjust the multimedia urls
        if (resolveMultimedia) {
            content = UrlReplaceUtility.updateContentMultimediaUrls(resortAreaCodeConfig, content, true);
        }

        if (Array.isArray(content)) {
            content.forEach((item) => {
                item.language = selectedLanguage;
            });
        }

        return content;
    }

    /**
     * Resolves URLs for every Tridion component referenced by the raw envelope and returns a lookup
     * keyed by full Tridion component tcm id (e.g. "tcm:1-2-16").
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param edges the raw component-presentation edges returned from Tridion
     * @param publicationType the publication type for the request
     * @returns a flattened lookup where each key is a tcm id string and each value is the resolved URL
     */
    private static async getResolvedUrl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        edges: TridionComponentPresentationEdgeResponseModel[],
        publicationType: string
    ): Promise<ResolvedUrlLookupLogicModel | undefined> {
        const operationId = "SearchContentByIdsService.getResolvedUrl";

        // Collect a mapping from itemId (string form) -> full tcm id so we can map the aliased response back later.
        const itemIdToTcmId = ResolvedUrlUtility.collectItemIdToTcmId(edges);
        const numericItemIds = ResolvedUrlUtility.collectLinkedItemIds(itemIdToTcmId);

        if (numericItemIds.length === 0) {
            return undefined;
        }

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
                "Failed to resolve Tridion dynamic component links; proceeding without pre-resolved URLs",
                operationId,
                {
                    additionalFields: {
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        tcmIds: numericItemIds.map((key) => itemIdToTcmId[key])
                    }
                }
            );
        }
    }
}
