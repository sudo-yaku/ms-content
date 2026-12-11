import {
    Get,
    HeaderParam,
    JsonController,
    PathParam,
    QueryParams,
    ResponseHeaders,
    ResponseHeadersContainer
} from "@udx-node/base-server";
import { ContentResortAreaCodeEnum, GetTmContentQueryRequestModel, TmContentResponseModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { isString, maxLength } from "class-validator";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { ContentNotFoundError, EmptyIdsError } from "../../errors";
import { logger } from "../../logger";
import { LanguageUtility } from "../../utilities/language.utility";
import { SearchTmContentByIdsService } from "./search-tm-content-by-ids.service";

/**
 * Controller class for handling requests for Team Member content crud.
 */
@JsonController("/resort-areas/:resortAreaCode")
export class TmContentCrudController {

    /**
     * Retrieves a list of Team Member content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content
     */
    @Get(200, "/tm-content")
    public async searchTmContentByIds(
        @PathParam("resortAreaCode", { required: true }) resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: true, validate: true }) queryParams: GetTmContentQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<TmContentResponseModel[]> {
        const operationId = "tm_content_search";

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const ids = queryParams.ids ?? [];
        const validIds = ids.filter((id) => typeof id === "string" && id.trim());
        if (!validIds.length) {
            throw new EmptyIdsError(`/resort-areas/${resortAreaCode}/tm-content`);
        }

        const content = await SearchTmContentByIdsService.searchTmContent(
            resortAreaCode,
            acceptLanguage,
            { ...queryParams, ids: validIds }
        );

        if (!content?.length) {
            throw new ContentNotFoundError(`/resort-areas/${resortAreaCode}/tm-content`);
        }

        const response = TransformUtility.createModel(TmContentResponseModel, content, { groups: [TransformGroupEnum.FROM_LOGIC] });

        const language = content[0]?.language ?? acceptLanguage;

        if (language) {
            responseHeaders.setHeader(
                "Content-Language",
                LanguageUtility.toLanguageCode(language)
            );
        }

        logger.info(`${operationId}: Exited`, { resortAreaCode, contentCount: response.length }, operationId);

        return response;
    }
}
