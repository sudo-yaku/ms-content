import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetContentByTypeQueryRequestModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { ContentTypeEnum } from "../../enums/content-type.enum";
import { PublicationTypeEnum } from "../../enums/publication-type.enum";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { ContentNotFoundError, ContentTypeNotFoundError, InvalidResortAreaCodeError } from "../../errors";
import { logger } from "../../logger";
import { ContentGraphQlLogicModel, ResolvedUrlLookupLogicModel } from "../../models/logic";
import { ContentLogicModel } from "../../models/logic/content.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../../models/logic/resort-area-code-config.logic.model";
import { TridionComponentPresentationLogicModel } from "../../models/logic/tridion-component-presentation.logic.model";
import { TridionPageLogicModel } from "../../models/logic/tridion-page.logic.model";
import { ContentResortAreaCodeUtility } from "../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../utilities/microsite-resolution.utility";
import { PageInfoUtility } from "../../utilities/page-info.utility";
import { ResolvedUrlUtility } from "../../utilities/resolved-url.utility";
import { SiteUrlUtility } from "../../utilities/site-url.utility";
import { TridionIceDataUtility } from "../../utilities/tridion-ice-data.utility";
import { TridionRawContentUtility } from "../../utilities/tridion-raw-content.utility";
import { UrlReplaceUtility } from "../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "./retrieve-publication-id.service";
import { SearchContentBySchemaService } from "./search-content-by-schema.service";
import { SearchKeywordsByCategoryKeyService } from "./search-keywords-by-category-key.service";

export class SearchContentByContentTypeService {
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
        queryParams: GetContentByTypeQueryRequestModel
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentByContentTypeService.searchContent";
        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const contentType = queryParams["content-type"];
        const extendCl = queryParams.extendcl ?? false;
        const resolveMultimedia = queryParams.resolvemultimedia ?? false;
        const publicationType = (queryParams.publication_type as PublicationTypeEnum) ?? PublicationTypeEnum.web;

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/content-type`),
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
                const tridionContent = await ContentTridionAdapter.getContentByTypes(
                    resortAreaCodeConfig.resortAreaCode,
                    publicationType,
                    selectedLanguage,
                    [contentType],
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
                            contentType
                        }
                    }
                );
            }
            retryCount++;
        } while (retryCount < languages.length);

        // If no content found, return nothing
        if (!content?.length) {
            throw new ContentTypeNotFoundError(`/resort-areas/${resortAreaCode}/content-type`);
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
     * Retrieves a list of content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found content
     */
    public static async searchContentGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        acceptLanguage: string,
        queryParams: GetContentByTypeQueryRequestModel
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentByContentTypeService.searchContentGraphQl";
        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const contentType = queryParams["content-type"];
        const resolveMultimedia = queryParams.resolvemultimedia ?? false;

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`),
                "The provided resort area code is not valid for the requested content",
                operationId
            );
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);
        switch (contentType) {
            case ContentTypeEnum.pageinfo:
                return this.searchPageInfoContent(resortAreaCodeConfig, queryParams, languages, resolveMultimedia);
            case ContentTypeEnum.icedata:
                return this.searchIceDataContent(
                    resortAreaCodeConfig,
                    queryParams,
                    languages,
                    resolveMultimedia
                );
            case ContentTypeEnum.keywordsbycategorykey:
                const categoryKey = queryParams.lookup_values?.[0];
                if (!categoryKey) {
                    throw new ContentNotFoundError(`/resort-areas/${resortAreaCode}/content-type`, "lookup_values");
                }
                return SearchKeywordsByCategoryKeyService.searchKeywords(
                    resortAreaCodeConfig,
                    languages,
                    categoryKey,
                    queryParams
                );
            case ContentTypeEnum.getcontentbyschema:
                return SearchContentBySchemaService.getContentBySchema(
                    resortAreaCodeConfig,
                    languages,
                    queryParams
                );
            default:
                return this.searchContentType(resortAreaCodeConfig, queryParams, languages, resolveMultimedia);

        }
    }

    /**
     * Retrieves content by Tridion keyword title using GraphQL component presentation search.
     *
     * @param resortAreaCodeConfig the resolved resort area code config
     * @param queryParams the query params
     * @param languages the ordered language candidates
     * @param resolveMultimedia the flag requesting absolute multimedia urls
     * @returns content matching the requested content type
     */
    private static async searchContentType(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        queryParams: GetContentByTypeQueryRequestModel,
        languages: string[],
        resolveMultimedia: boolean
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentByContentTypeService.searchContentType";

        const resortAreaCode = resortAreaCodeConfig.resortAreaCode;
        const contentType = queryParams["content-type"].toLowerCase();
        const publicationType = queryParams.publication_type ?? "web";
        const sourceType = queryParams.source_type;
        const overrideContentTypeValue = queryParams.override_content_type_value === true;
        const metadataKey = sourceType ?? "contentType";
        let metadataValue = contentType;

        const commonLogFields = {
            resortAreaCode,
            contentType,
            publicationType,
            sourceType,
            overrideContentTypeValue,
            metadataKey,
            metadataValue
        };

        for (const language of languages) {
            try {
                const siteUrl = SiteUrlUtility.buildSiteUrl(
                    resortAreaCodeConfig.webDomain,
                    resortAreaCode,
                    language,
                    publicationType,
                    resortAreaCodeConfig.graphQlMobilePath
                );
                const namespaceId = SiteUrlUtility.NAMESPACE_ID;

                const resortPublicationId = await RetrievePublicationIdService.retrievePublicationId(
                    resortAreaCode,
                    siteUrl,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationType
                );
                let micrositePublicationId: number | undefined;
                if (!["mobile", "web"].includes(publicationType)) {
                    micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                        resortAreaCodeConfig,
                        publicationType,
                        resortPublicationId,
                        language,
                        `resort-areas/${resortAreaCode}/content-type-graph-ql`
                    );
                }
                const publicationId = micrositePublicationId ?? resortPublicationId;
                if (overrideContentTypeValue) {
                    const categories = await ContentTridionAdapter.getCategoriesGraphQl(
                        resortAreaCode,
                        namespaceId,
                        publicationId,
                        publicationType
                    );

                    const itemIds = categories?.edges
                        ?.map((edge) => edge.node?.itemId)
                        .filter((id): id is number => id !== undefined) ?? [];

                    const dynamicCategoriesMapping =
                        await ContentTridionAdapter.getDynamicCategoriesGraphQl(
                            resortAreaCode,
                            namespaceId,
                            publicationId,
                            itemIds,
                            publicationType
                        );

                    const keywordTitle = Object.values(dynamicCategoriesMapping)
                        .flatMap((category) => category.children?.edges ?? [])
                        .find((edge) =>
                            edge.node?.key?.toLowerCase() ===
                            contentType
                        )?.node?.title;

                    if (!keywordTitle) {
                        throw new ContentTypeNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`);
                    }
                    metadataValue = keywordTitle;
                }

                logger.info("keywork title", { metadataKey, metadataValue, sourceType, contentType, overrideContentTypeValue });
                logger.info("sourceType", { sourceType });

                const componentPresentations = await ContentTridionAdapter.getComponentPresentationsGraphQl(
                    resortAreaCode,
                    namespaceId,
                    publicationId,
                    {
                        customMeta: {
                            key: metadataKey,
                            value: metadataValue
                        }
                    },
                    publicationType
                );

                if (componentPresentations.edges.length === 0) {
                    throw new ContentTypeNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`);
                }
                const resolvedUrlByTcmId = await this.getResolvedUrl(
                    resortAreaCodeConfig.resortAreaCode,
                    namespaceId,
                    publicationId,
                    componentPresentations.edges,
                    publicationType
                );

                const latestEdges = TridionRawContentUtility.pickLatestEdges(componentPresentations.edges);

                const flattenedItems = latestEdges
                    .map((edge) => TridionRawContentUtility.flatten(
                        edge?.node?.rawContent?.data,
                        resolvedUrlByTcmId,
                        true,
                        queryParams.extendcl
                    )).filter((item): item is ContentGraphQlLogicModel => item !== undefined);
                let content: ContentGraphQlLogicModel[] = [];

                content = TransformUtility.createModel(
                    ContentGraphQlLogicModel,
                    flattenedItems,
                    { groups: [TransformGroupEnum.FROM_TRIDION] }
                );

                if (!content.length) {
                    continue;
                }

                if (resolveMultimedia) {
                    content = UrlReplaceUtility.updateContentMultimediaUrls(resortAreaCodeConfig, content, true);
                }

                content.forEach((item) => {
                    item.language = language;
                });

                return content;
            } catch (error) {
                ErrorHandlingUtility.logUdxError(
                    error,
                    "No content found for language. Moving to next",
                    operationId,
                    {
                        additionalFields: { ...commonLogFields, language }
                    }
                );
            }
        }

        throw new ContentTypeNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`);
    }

    /**
     * Resolves URLs for every Tridion component referenced by the raw envelope and returns a lookup
     * keyed by full Tridion component tcm id (e.g. "tcm:1-2-16").
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param edges the raw component-presentation edges returned from Tridion
     * @param publicationType the type of publication for the request
     * @returns a flattened lookup where each key is a tcm id string and each value is the resolved URL
     */
    private static async getResolvedUrl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        edges: TridionComponentPresentationEdgeResponseModel[],
        publicationType: string
    ): Promise<ResolvedUrlLookupLogicModel | undefined> {
        const operationId = "SearchContentByContentTypeService.getResolvedUrl";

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

    /**
     * Runs the pageinfo GraphQL flow across the candidate languages.
     *
     * Each language attempt is atomic: an unpublished resources page marks the attempt unpublished
     * and moves on, while any upstream failure invalidates the whole attempt so a half-resolved
     * payload is never returned. Once the candidates are exhausted, a run that reached an
     * unpublished page yields the empty-map payload and a wholly failed run yields the null payload.
     *
     * @param resortAreaCodeConfig the resolved resort area code config
     * @param queryParams the query params
     * @param languages the ordered language candidates
     * @param resolveMultimedia the flag requesting absolute multimedia urls
     * @returns the single-element pageinfo content envelope
     */
    private static async searchPageInfoContent(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        queryParams: GetContentByTypeQueryRequestModel,
        languages: string[],
        resolveMultimedia: boolean
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentByContentTypeService.searchPageInfoContent";
        const resortAreaCode = resortAreaCodeConfig.resortAreaCode;

        this.warnUnsupportedPageInfoParams(queryParams, operationId);

        let unpublishedLanguage: string | undefined;

        for (const language of languages) {
            try {
                const resourceList = await this.retrievePageInfoResourceList(resortAreaCodeConfig, language, queryParams);

                if (!resourceList) {
                    unpublishedLanguage = language;
                    logger.warn(
                        "The pageinfo resources page is not published for the attempted language",
                        { resortAreaCode, language, outcome: "unpublished" },
                        operationId
                    );
                    continue;
                }

                logger.info(
                    "Built the pageinfo resource list",
                    {
                        resortAreaCode,
                        language,
                        resourceCount: Object.keys(resourceList).length,
                        outcome: "success"
                    },
                    operationId
                );

                return this.buildPageInfoContent(
                    resortAreaCodeConfig,
                    // AttractionLocationImages is descoped with K2; to be re-sourced from GDS.
                    { AttractionLocationImages: {}, ResourceList: resourceList },
                    language,
                    resolveMultimedia
                );
            } catch (error) {
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to build the pageinfo content from Tridion",
                    operationId,
                    {
                        additionalFields: {
                            resortAreaCode,
                            language,
                            outcome: "failed"
                        }
                    }
                );
            }
        }

        if (unpublishedLanguage) {
            logger.warn(
                "Every pageinfo language candidate is unpublished; returning the empty pageinfo maps",
                { resortAreaCode, languages, outcome: "unpublished" },
                operationId
            );

            throw new ContentTypeNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`);
        }

        logger.error(
            "Every pageinfo language attempt failed upstream; returning the legacy null pageinfo payload",
            { resortAreaCode, languages, outcome: "failed" },
            operationId
        );

        throw new ContentTypeNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`);
    }

    /**
     * Warns that query params which have no effect on the pageinfo flow were supplied.
     *
     * @param queryParams the query params
     * @param operationId the operation id to log with
     */
    private static warnUnsupportedPageInfoParams(
        queryParams: GetContentByTypeQueryRequestModel,
        operationId: string
    ): void {
        const cids = (queryParams as { cids?: unknown }).cids;

        if (!queryParams.extendcl && cids === undefined) {
            return;
        }

        logger.warn(
            "extendcl, and cids have no effect for content-type=pageinfo and are ignored",
            { extendCl: queryParams.extendcl, cids },
            operationId
        );
    }

    /**
     * Resolves the pageinfo `ResourceList` for a single language candidate.
     *
     * @param resortAreaCodeConfig the resolved resort area code config
     * @param language the language being attempted
     * @param queryParams the query parameters to be able to check if there is a microsite to resolve the content type for
     * @returns the resource list, or undefined when the resources page is not published
     */
    private static async retrievePageInfoResourceList(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        language: string,
        queryParams: GetContentByTypeQueryRequestModel
    ): Promise<Record<string, string | null> | undefined> {
        const operationId = "SearchContentByContentTypeService.retrievePageInfoResourceList";
        const resortAreaCode = resortAreaCodeConfig.resortAreaCode;
        const languageCode = LanguageUtility.toLanguageCode(language);
        const [languageSegment, country] = languageCode.toLowerCase().split("-");
        const sitePath = `/${resortAreaCode.toLowerCase()}/${languageSegment}/${country}`;
        const publicationType = queryParams.publication_type ?? "web";
        const siteUrl = SiteUrlUtility.buildSiteUrl(
            resortAreaCodeConfig.webDomain,
            resortAreaCode,
            language,
            publicationType,
            resortAreaCodeConfig.graphQlMobilePath
        );

        const resortPublicationId = await RetrievePublicationIdService.retrievePublicationId(
            resortAreaCode,
            siteUrl,
            SiteUrlUtility.NAMESPACE_ID,
            publicationType
        );
        let micrositePublicationId: number | undefined;
        if (!["mobile", "web"].includes(publicationType)) {
            micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                resortAreaCodeConfig,
                publicationType,
                resortPublicationId,
                language,
                `resort-areas/${resortAreaCode}/content-type-graph-ql`
            );
        }
        const publicationId = micrositePublicationId ?? resortPublicationId;

        logger.info(
            "Building pageinfo resources page",
            {
                resortAreaCode,
                language,
                siteUrl,
                sitePath,
                namespaceId: SiteUrlUtility.NAMESPACE_ID,
                publicationId
            },
            operationId
        );

        const resourcePage = micrositePublicationId ? siteUrl.replace(resortAreaCode.toLowerCase(), publicationType) : siteUrl;

        const parsedPage = await ContentTridionAdapter.getResourcesPage(
            resortAreaCode,
            SiteUrlUtility.NAMESPACE_ID,
            publicationId,
            `${new URL(resourcePage).pathname}${ContentTridionAdapter.RESOURCES_PAGE_SUFFIX}`,
            publicationType
        );

        if (!parsedPage) {
            return undefined;
        }

        return this.buildPageInfoResourceList(resortAreaCode, publicationId, parsedPage, publicationType);
    }

    /**
     * Builds the pageinfo `ResourceList` for a resources page, fetching every dynamic component
     * presentation and resolving every linked resource to its published URL.
     *
     * @param resortAreaCode the resort area code
     * @param publicationId the Tridion GraphQL publication identifier
     * @param parsedPage the parsed Tridion resources page
     * @param publicationType the type of publication for the request
     * @returns the flat resource key/value map in published page order
     */
    private static async buildPageInfoResourceList(
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationId: number,
        parsedPage: TridionPageLogicModel,
        publicationType: string
    ): Promise<Record<string, string | null>> {
        const operationId = "SearchContentByContentTypeService.buildPageInfoResourceList";
        const dynamicPresentations = PageInfoUtility.collectDynamicPresentations(parsedPage);

        const dynamicComponents: Record<string, TridionComponentPresentationLogicModel | undefined> = {};
        const fetchedComponents = await Promise.all(dynamicPresentations.map((presentation) =>
            ContentTridionAdapter.getDynamicComponentPresentation(
                resortAreaCode,
                SiteUrlUtility.NAMESPACE_ID,
                publicationId,
                presentation.componentId,
                presentation.templateId,
                publicationType
            )
        ));

        dynamicPresentations.forEach((presentation, index) => {
            dynamicComponents[presentation.componentTcmId] = fetchedComponents[index];
        });

        const entries = PageInfoUtility.extractResources(parsedPage, dynamicComponents);
        const linkedItemIds = PageInfoUtility.collectLinkedItemIds(entries);

        if (!linkedItemIds.length) {
            return PageInfoUtility.buildResourceList(entries);
        }

        const componentLinks = await ContentTridionAdapter.getDynamicComponentLinks(
            resortAreaCode,
            SiteUrlUtility.NAMESPACE_ID,
            publicationId,
            linkedItemIds,
            publicationType
        );

        const unresolvedLinkCount = linkedItemIds.filter((itemId) => !componentLinks[`component${itemId}`]?.url).length;
        if (unresolvedLinkCount) {
            logger.warn(
                "Some pageinfo component links resolved to no published url and are emitted as null",
                { resortAreaCode, publicationId, requestedLinkCount: linkedItemIds.length, unresolvedLinkCount },
                operationId
            );
        }

        return PageInfoUtility.buildResourceList(entries, componentLinks);
    }

    /**
     * Wraps a pageinfo payload in the single-element content envelope.
     *
     * The pageinfo schema is never part of the Tridion url placeholder replacement set, so only the
     * optional multimedia post-processing applies here.
     *
     * @param resortAreaCodeConfig the resolved resort area code config
     * @param data the pageinfo payload
     * @param language the selected language, or undefined when no language attempt succeeded
     * @param resolveMultimedia the flag requesting absolute multimedia urls
     * @returns the pageinfo content envelope
     */
    private static buildPageInfoContent(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        data: Record<string, unknown>,
        language: string | undefined,
        resolveMultimedia: boolean
    ): ContentLogicModel[] {
        let content = TransformUtility.createModel(
            ContentLogicModel,
            [{ contentId: "pageinfo", schemaRootName: "pageinfo", data }],
            { groups: [TransformGroupEnum.FROM_TRIDION] }
        );

        if (resolveMultimedia) {
            content = UrlReplaceUtility.updateContentMultimediaUrls(resortAreaCodeConfig, content, true);
        }

        if (language) {
            content.forEach((item) => {
                item.language = language;
            });
        }

        return content;
    }

    /**
     * A method for retrieving specifically the ice data content type
     *
     * @param resortAreaCodeConfig the resort area code config for the request
     * @param queryParams query parameters that came in through the controller
     * @param languages the languages that belong to the resort area and request
     * @param resolveMultimedia if multimedia urls should be expanded
     * @returns the content for ice data
     **/
    private static async searchIceDataContent(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        queryParams: GetContentByTypeQueryRequestModel,
        languages: string[],
        resolveMultimedia: boolean
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentByContentType.searchIceDataContent";
        for (const language of languages) {
            try {
                let data = await this.retrieveIceDataContent(resortAreaCodeConfig, queryParams, language);
                if (resolveMultimedia) {
                    data = UrlReplaceUtility.updateContentMultimediaUrls(
                        resortAreaCodeConfig,
                        data,
                        true
                    );
                }
                data.forEach((item) => {
                    item.language = language;
                });
                return data;
            } catch (error) {
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Error retrieving ice data. Trying next language",
                    operationId,
                    {
                        additionalFields: {
                            resortAreaCodeConfig,
                            queryParams,
                            language
                        }
                    }
                );
            }
        }
        throw new ContentNotFoundError(`/resort-areas/${resortAreaCodeConfig.resortAreaCode}/content-type-graph-ql`, "content-type");
    }

    /**
     * A sub method of getting the ice data that handles things on a per language basis
     *
     * @param resortAreaCodeConfig the resort area code configs
     * @param queryParams the query parameters for the request
     * @param language the language to currently test
     * @returns the parsed and formatted data
     */
    private static async retrieveIceDataContent(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        queryParams: GetContentByTypeQueryRequestModel,
        language: string
    ): Promise<ContentLogicModel[]> {
        const resortAreaCode = resortAreaCodeConfig.resortAreaCode;
        const publicationType = queryParams.publication_type ?? "web";
        const siteUrl = SiteUrlUtility.buildSiteUrl(
            resortAreaCodeConfig.webDomain,
            resortAreaCode,
            language,
            publicationType,
            resortAreaCodeConfig.graphQlMobilePath
        );

        const resortPublicationId = await RetrievePublicationIdService.retrievePublicationId(
            resortAreaCode,
            siteUrl,
            SiteUrlUtility.NAMESPACE_ID,
            publicationType
        );
        let micrositePublicationId: number | undefined;
        if (!["mobile", "web"].includes(publicationType)) {
            micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                resortAreaCodeConfig,
                publicationType,
                resortPublicationId,
                language,
                `resort-areas/${resortAreaCode}/content-type-graph-ql`
            );
        }
        const publicationId = micrositePublicationId ?? resortPublicationId;

        const allTemplateEdges = await ContentTridionAdapter.getItemsGraphQl(
            resortAreaCode,
            SiteUrlUtility.NAMESPACE_ID,
            publicationId,
            publicationType
        );

        if (!allTemplateEdges) {
            throw new ContentNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`, "content-type");
        }

        const iceDynamicComponentTemplateNode = allTemplateEdges.items.edges?.find((edge) => edge.node?.title === "ICE - Dynamic Component Presenation");

        const iceDynamicComponentTemplateId = iceDynamicComponentTemplateNode?.node?.itemId ?? 0;

        if (!iceDynamicComponentTemplateId) {
            throw new ContentNotFoundError(`/resort-areas/${resortAreaCode}/content-type-graph-ql`);
        }

        const rawIceData = await ContentTridionAdapter.getComponentPresentationsGraphQl(
            resortAreaCode,
            SiteUrlUtility.NAMESPACE_ID,
            publicationId,
            {
                // schema: { title: "ICE - Resource List" },
                template: {
                    id: iceDynamicComponentTemplateId
                }
            },
            publicationType
        );

        const parsedData = TridionIceDataUtility.parseIceDataEdges(TridionRawContentUtility.pickLatestEdges(rawIceData.edges));

        return TransformUtility.createModel(
            ContentLogicModel,
            [
                {
                    contentId: "icedata",
                    data: parsedData,
                    schemaRootName: "icedata"
                }
            ],
            { groups: [TransformGroupEnum.FROM_TRIDION] }
        );
    }

}
