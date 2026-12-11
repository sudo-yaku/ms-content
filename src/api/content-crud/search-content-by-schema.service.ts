import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetContentByTypeQueryRequestModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { TridionComponentPresentationEdgeResponseModel } from "@udx-node/tridion-connector";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { ContentNotFoundError } from "../../errors";
import { logger } from "../../logger";
import { ContentLogicModel } from "../../models/logic/content.logic.model";
import { ResolvedUrlLookupLogicModel } from "../../models/logic/resolved-url-lookup.logic.model";
import { ResortAreaCodeConfigLogicModel } from "../../models/logic/resort-area-code-config.logic.model";
import { SchemaContentResultLogicModel } from "../../models/logic/schema-content-result.logic.model";
import { ContentResortAreaCodeUtility } from "../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../utilities/microsite-resolution.utility";
import { ResolvedUrlUtility } from "../../utilities/resolved-url.utility";
import { SiteUrlUtility } from "../../utilities/site-url.utility";
import { TridionRawContentUtility } from "../../utilities/tridion-raw-content.utility";
import { UrlReplaceUtility } from "../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "./retrieve-publication-id.service";

export class SearchContentBySchemaService {
    /**
     * Retrieves GraphQL content matching the requested schema titles.
     *
     * @param resortAreaCodeConfig the resort area code config
     * @param languages the langauges resolved for the request
     * @param queryParams the query params
     * @returns the flattened content data items, and the resolved language, for the first
     * content found across the candidate languages
     */
    public static async getContentBySchema(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        languages: string[],
        queryParams: GetContentByTypeQueryRequestModel
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentBySchemaService.getContentBySchema";
        const commonLogFields = { resortAreaCodeConfig, languages, queryParams };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        const schemaTitles = queryParams.lookup_values;
        if (!schemaTitles?.length) {
            throw new ContentNotFoundError(`/resort-areas/${resortAreaCodeConfig.resortAreaCode}/content-type`, "lookup_values");
        }
        const resolveMultimedia = queryParams.resolvemultimedia ?? false;

        let hasSuccessfulAttempt = false;
        let lastError: unknown;

        for (const language of languages) {
            try {
                const content = await this.retrieveContent(resortAreaCodeConfig, language, schemaTitles, queryParams);

                hasSuccessfulAttempt = true;

                if (!content.length) {
                    logger.warn(
                        "No component presentations are published for the requested schemas and attempted language",
                        { resortAreaCodeConfig, language, schemaTitles, outcome: "unpublished" },
                        operationId
                    );
                    continue;
                }

                logger.info(
                    "Built the schema content",
                    { resortAreaCodeConfig, language, schemaTitles, contentCount: content.length, outcome: "success" },
                    operationId
                );

                const finalized = this.finalizeContent(resortAreaCodeConfig, content, language, resolveMultimedia);

                return [TransformUtility.createModel(
                    SchemaContentResultLogicModel,
                    {
                        id: "schema",
                        schema: schemaTitles,
                        data: finalized.map((item) => item.data as Record<string, unknown>),
                        language: finalized[0]?.language
                    },
                    { groups: [TransformGroupEnum.FROM_TRIDION] }
                )];
            } catch (error) {
                lastError = ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to build the schema content from Tridion",
                    operationId,
                    { additionalFields: { resortAreaCodeConfig, language, schemaTitles, outcome: "failed" } }
                );
            }
        }

        // Guard against a false-positive error: with zero language candidates, the loop never ran and
        // lastError was never set, so resolving to empty content (and a 404) is correct, not an error.
        if (languages.length && !hasSuccessfulAttempt) {
            throw lastError;
        }

        logger.warn(
            "No schema content resolved for any language candidate",
            { ...commonLogFields, schemaTitles, outcome: "empty" },
            operationId
        );

        return [TransformUtility.createModel(
            SchemaContentResultLogicModel,
            { id: "schema", schema: schemaTitles, data: [] },
            { groups: [TransformGroupEnum.FROM_TRIDION] }
        )];
    }

    /**
     * Retrieves and transforms schema content for one language candidate.
     *
     * @param resortAreaCodeConfig the resolved resort area code config
     * @param language the language being attempted
     * @param schemaTitles the schema titles to retrieve
     * @param queryParams the query parameters to allow for microsite support
     * @returns the transformed content
     */
    private static async retrieveContent(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        language: string,
        schemaTitles: string[],
        queryParams: GetContentByTypeQueryRequestModel
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchContentBySchemaService.retrieveContent";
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

        if (!["web", "mobile"].includes(publicationType)) {
            micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                resortAreaCodeConfig,
                publicationType,
                resortPublicationId,
                language,
                `/resort-areas/${resortAreaCode}/content-graph-ql`
            );
        }

        const publicationId = micrositePublicationId ?? resortPublicationId;

        logger.info(
            "Retrieving component presentations by schema",
            { resortAreaCode, language, siteUrl, namespaceId: SiteUrlUtility.NAMESPACE_ID, publicationId, schemaTitles },
            operationId
        );

        const componentPresentations = await ContentTridionAdapter.getContentBySchemaGraphQl(
            resortAreaCode,
            SiteUrlUtility.NAMESPACE_ID,
            publicationId,
            schemaTitles,
            publicationType
        );
        const edges = componentPresentations.edges ?? [];
        const resolvedUrlByTcmId = await this.getResolvedUrl(resortAreaCode, publicationId, edges, publicationType);
        const flattenedItems: Array<{ contentId: string; schemaRootName: string; data: unknown }> = [];

        for (const edge of edges) {
            // Content-by-schema does not byte-match the REST response's double-space
            // namespace artifact; strip rich-text namespaces cleanly instead.
            const item = TridionRawContentUtility.flatten(
                edge?.node?.rawContent?.data,
                resolvedUrlByTcmId,
                false
            );

            if (item) {
                flattenedItems.push({
                    contentId: item.id,
                    schemaRootName: item.schema,
                    data: item.data
                });
            }
        }
        return TransformUtility.createModel(
            ContentLogicModel,
            flattenedItems,
            { groups: [TransformGroupEnum.FROM_TRIDION] }
        );
    }

    /**
     * Resolves dynamic component URLs for the raw component presentations.
     *
     * @param resortAreaCode the resort area code
     * @param publicationId the Tridion GraphQL publication identifier
     * @param edges the raw component-presentation edges returned from Tridion
     * @param publicationType the type of publication for the request
     * @returns the resolved URL lookup, or undefined when no URLs can be resolved
     */
    private static async getResolvedUrl(
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationId: number,
        edges: TridionComponentPresentationEdgeResponseModel[],
        publicationType: string
    ): Promise<ResolvedUrlLookupLogicModel | undefined> {
        const operationId = "SearchContentBySchemaService.getResolvedUrl";
        const itemIdToTcmId = ResolvedUrlUtility.collectItemIdToTcmId(edges);
        const linkedItemIds = ResolvedUrlUtility.collectLinkedItemIds(itemIdToTcmId);

        if (!linkedItemIds.length) {
            return undefined;
        }

        try {
            const response = await ContentTridionAdapter.getDynamicComponentLinks(
                resortAreaCode,
                SiteUrlUtility.NAMESPACE_ID,
                publicationId,
                linkedItemIds,
                publicationType
            );

            return ResolvedUrlUtility.buildLookupFromLinks(itemIdToTcmId, response);
        } catch (error) {
            ErrorHandlingUtility.logUdxError(
                error,
                "Failed to resolve Tridion dynamic component links; proceeding without pre-resolved URLs",
                operationId,
                { additionalFields: { resortAreaCode, publicationId, linkedItemIds } }
            );
        }
    }

    /**
     * Applies URL post-processing and stamps the selected language.
     *
     * @param resortAreaCodeConfig the resolved resort area code config
     * @param content the content to post-process
     * @param language the selected language
     * @param resolveMultimedia whether to resolve multimedia URLs
     * @returns the finalized content
     */
    private static finalizeContent(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        content: ContentLogicModel[],
        language: string,
        resolveMultimedia: boolean
    ): ContentLogicModel[] {
        let finalized = content;

        if (ContentResortAreaCodeUtility.containsSchemaToReplace(resortAreaCodeConfig.resortAreaCode, finalized)) {
            finalized = UrlReplaceUtility.updateTridionUrls(
                resortAreaCodeConfig,
                finalized,
                LanguageUtility.toLanguageCode(language)
            );
        }

        if (resolveMultimedia) {
            finalized = UrlReplaceUtility.updateContentMultimediaUrls(resortAreaCodeConfig, finalized, true);
        }

        finalized.forEach((item) => {
            item.language = language;
        });

        return finalized;
    }
}
