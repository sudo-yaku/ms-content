import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { GetContentByTypeQueryRequestModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { PublicationTypeEnum } from "../../enums/publication-type.enum";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { ContentNotFoundError } from "../../errors";
import { logger } from "../../logger";
import { KeywordLogicModel, ResortAreaCodeConfigLogicModel } from "../../models/logic";
import { MicrositeResolutionUtility } from "../../utilities/microsite-resolution.utility";
import { SiteUrlUtility } from "../../utilities/site-url.utility";
import { RetrievePublicationIdService } from "./retrieve-publication-id.service";

export class SearchKeywordsByCategoryKeyService {
    /**
     * A method to retrieve the keywords by category name from tridion
     *
     * @param resortAreaCodeConfig the area code config for the request
     * @param languages the requested and resolved languages
     * @param categoryKey the category key to look up keywords for
     * @param queryParams the query parameters for the request
     * @returns the found keywords
     */
    public static async searchKeywords(
        resortAreaCodeConfig: ResortAreaCodeConfigLogicModel,
        languages: string[],
        categoryKey: string,
        queryParams: GetContentByTypeQueryRequestModel
    ): Promise<KeywordLogicModel[]> {
        const operationId = "SearchKeywordsByCategoryKeyService.searchKeywords";
        const commonLogFields = { resortAreaCodeConfig, languages, categoryKey, queryParams };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        const publicationType = (queryParams.publication_type as PublicationTypeEnum) ?? PublicationTypeEnum.web;

        for (const language of languages) {
            try {
                const siteUrl = SiteUrlUtility.buildSiteUrl(
                    resortAreaCodeConfig.webDomain,
                    resortAreaCodeConfig.resortAreaCode,
                    language,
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
                        language,
                        `/resort-areas/${resortAreaCodeConfig.resortAreaCode}/content-type-graph-ql`
                    );
                }

                const publicationId = micrositePublicationId ?? resortPublicationId;

                const categories = await ContentTridionAdapter.getCategoriesGraphQl(
                    resortAreaCodeConfig.resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationId,
                    publicationType
                );

                const foundCategory = categories.edges?.find(((edge) => edge?.node?.title === categoryKey));

                if (!foundCategory?.node) {
                    throw new ContentNotFoundError(`/resort-areas/${resortAreaCodeConfig.resortAreaCode}/content-type`, "lookup_values");
                }

                const categoryId = foundCategory.node.itemId;

                const categoryData = await ContentTridionAdapter.getDynamicCategoriesGraphQl(
                    resortAreaCodeConfig.resortAreaCode,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationId,
                    [categoryId],
                    publicationType
                );

                const rawCategory = categoryData[`category${categoryId}`];

                return [TransformUtility.createModel(
                    KeywordLogicModel,
                    {
                        id: "keywords-by-category-key",
                        data: rawCategory.children?.edges,
                        schema: "keywords-by-category-key",
                        language
                    },
                    { groups: [TransformGroupEnum.FROM_TRIDION, TransformGroupEnum.FROM_LOGIC] }
                )];

            } catch (error) {
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Category for requested language could not be found. Trying next.",
                    operationId,
                    {
                        additionalFields: { ...commonLogFields, language },
                        logLevelOverride: "WARN"
                    }
                );
            }
        }

        throw new ContentNotFoundError(`/resort-areas/${resortAreaCodeConfig.resortAreaCode}/content-type`, "lookup_values");
    }
}
