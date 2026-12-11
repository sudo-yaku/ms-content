import { NotFoundHttpError } from "@udx-node/base-connector";
import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetTmContentQueryRequestModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { PublicationTypeEnum } from "../../enums/publication-type.enum";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { ContentNotFoundError, InvalidResortAreaCodeError } from "../../errors";
import { logger } from "../../logger";
import { ContentLogicModel } from "../../models/logic/content.logic.model";
import { ContentResortAreaCodeUtility } from "../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../utilities/language.utility";
import { UrlReplaceUtility } from "../../utilities/url-replace.utility";

export class SearchTmContentByIdsService {
    /**
     * Retrieves a list of Team Member content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found content
     */
    public static async searchTmContent(
        resortAreaCode: ContentResortAreaCodeEnum,
        acceptLanguage: string,
        queryParams: GetTmContentQueryRequestModel
    ): Promise<ContentLogicModel[]> {
        const operationId = "SearchTmContentByIdsService.searchTmContent";
        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const contentIds = queryParams.ids;
        const extendCl = queryParams.extendcl ?? false;
        const resolveMultimedia = queryParams.resolvemultimedia ?? false;
        const publicationType = queryParams.publication_type ?? PublicationTypeEnum.web;

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/tm-content`),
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
                const tridionContent = await ContentTridionAdapter.getTMContentByIds(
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
                const normalizedError = ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get Team Member content from Tridion",
                    operationId,
                    {
                        additionalFields: {
                            language: selectedLanguage,
                            contentIds
                        }
                    }
                );

                // Try the next language if one remains; otherwise pass the error back instead of returning empty content.
                if (retryCount === languages.length - 1) {
                    if (ErrorHandlingUtility.isUdxError(normalizedError, NotFoundHttpError)) {
                        throw new ContentNotFoundError(`/resort-areas/${resortAreaCode}/tm-content`, "ids", normalizedError);
                    }

                    throw normalizedError;
                }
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
}
