import {
    Get,
    HeaderParam,
    JsonController,
    PathParam,
    QueryParams,
    ResponseHeaders,
    ResponseHeadersContainer
} from "@udx-node/base-server";
import {
    ContentResortAreaCodeEnum,
    ContentResponseModel,
    GetContentByTypeQueryRequestModel,
    GetContentQueryRequestModel
} from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { isString, maxLength } from "class-validator";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { env } from "../../env";
import { ContentNotFoundError, EmptyIdsError } from "../../errors";
import { logger } from "../../logger";
import { LanguageUtility } from "../../utilities/language.utility";
import { SearchContentByContentTypeService } from "./search-content-by-content-type.service";
import { SearchContentByIdsService } from "./search-content-by-ids.service";

/**
 * Controller class for handling requests for content crud.
 */
@JsonController("/resort-areas/:resortAreaCode")
export class ContentCrudController {

    /**
     * Retrieves a list of content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content
     */
    @Get(200, "/content")
    public async searchContentByIds(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: true, validate: true }) queryParams: GetContentQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<ContentResponseModel[]> {
        const operationId = "content_search";
        const useGraphQl = env.featureFlag.useGraphQl.contentById;

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams, useGraphQl }, operationId);

        const ids = queryParams.ids ?? [];
        const validIds = ids.filter((id) => typeof id === "string" && id.trim());
        if (!validIds.length) {
            throw new EmptyIdsError(`/resort-areas/${resortAreaCode}/content`);
        }

        const content = useGraphQl
            ? await SearchContentByIdsService.searchContentGraphQl(
                resortAreaCode,
                acceptLanguage,
                { ...queryParams, ids: validIds }
            )
            : await SearchContentByIdsService.searchContent(
                resortAreaCode,
                acceptLanguage,
                { ...queryParams, ids: validIds }
            );

        if (!content?.length) {
            let field = "ids";
            if (!["web", "mobile"].includes(queryParams.publication_type ?? "")) {
                field = "publication_type";
            }
            throw new ContentNotFoundError(
                `/resort-areas/${resortAreaCode}/content`,
                field
            );
        }

        const response = TransformUtility.createModel(ContentResponseModel, content, { groups: [TransformGroupEnum.FROM_LOGIC] });

        const language = content[0]?.language ?? acceptLanguage;

        if (language) {
            responseHeaders.setHeader(
                "Content-Language",
                LanguageUtility.toLanguageCode(language)
            );
        }

        return response;
    }

    /**
     * Retrieves a list of content for a list of content identifiers using the Tridion GraphQL flow.
     * GET /resort-areas/{resort-area-code}/content-graph-ql
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content
     */
    @Get(200, "/content-graph-ql")
    public async searchContentByIdsGraphQl(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: true, validate: true }) queryParams: GetContentQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<ContentResponseModel[]> {
        const operationId = "content_search_graph_ql";

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const ids = queryParams.ids ?? [];
        const validIds = ids.filter((id) => typeof id === "string" && id.trim());
        if (!validIds.length) {
            throw new EmptyIdsError(`/resort-areas/${resortAreaCode}/content-graph-ql`);
        }

        const content = await SearchContentByIdsService.searchContentGraphQl(
            resortAreaCode,
            acceptLanguage,
            { ...queryParams, ids: validIds }
        );

        if (!content?.length) {
            let field = "ids";
            if (!["web", "mobile"].includes(queryParams.publication_type ?? "")) {
                field = "publication_type";
            }
            throw new ContentNotFoundError(
                `/resort-areas/${resortAreaCode}/content-graph-ql`,
                field
            );
        }

        const response = TransformUtility.createModel(ContentResponseModel, content, { groups: [TransformGroupEnum.FROM_LOGIC] });

        const language = content[0]?.language ?? acceptLanguage;

        if (language) {
            responseHeaders.setHeader(
                "Content-Language",
                LanguageUtility.toLanguageCode(language)
            );
        }

        return response;
    }

    /**
     * Retrieves a list of content for a content type identifier.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content
     */
    @Get(200, "/content-type")
    public async searchContentByContentType(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: true, validate: true }) queryParams: GetContentByTypeQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<ContentResponseModel[]> {
        const operationId = "content_search_by_content_type";
        const useGraphQl = env.featureFlag.useGraphQl.contentType;

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams, useGraphQl }, operationId);

        const content = useGraphQl
            ? await SearchContentByContentTypeService.searchContentGraphQl(
                resortAreaCode,
                acceptLanguage,
                queryParams
            )
            : await SearchContentByContentTypeService.searchContent(
                resortAreaCode,
                acceptLanguage,
                queryParams
            );

        const response = TransformUtility.createModel(ContentResponseModel, content, { groups: [TransformGroupEnum.FROM_LOGIC] });

        const language = content[0]?.language ?? acceptLanguage;

        if (language) {
            responseHeaders.setHeader(
                "Content-Language",
                LanguageUtility.toLanguageCode(language)
            );
        }

        return response;
    }

    /**
     * Retrieves a list of content for a content type identifier.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content
     */
    @Get(200, "/content-type-graph-ql")
    public async searchContentByContentTypeGraphQl(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: true, validate: true }) queryParams: GetContentByTypeQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<ContentResponseModel[]> {
        const operationId = "content_search_by_content_type_graph_ql";

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const content = await SearchContentByContentTypeService.searchContentGraphQl(
            resortAreaCode,
            acceptLanguage,
            queryParams
        );

        const response = TransformUtility.createModel(ContentResponseModel, content, { groups: [TransformGroupEnum.FROM_LOGIC] });

        const language = content[0]?.language ?? acceptLanguage;

        if (language) {
            responseHeaders.setHeader(
                "Content-Language",
                LanguageUtility.toLanguageCode(language)
            );
        }

        return response;
    }

}
