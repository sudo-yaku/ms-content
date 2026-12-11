import {
    Get, HeaderParam,
    JsonController,
    PathParam,
    QueryParams
} from "@udx-node/base-server";
import {
    ContentResortAreaCodeEnum,
    GetPagesQueryRequestModel,
    PageResponseModel
} from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { isString, maxLength } from "class-validator";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { env } from "../../env";
import { ContentNotFoundError, EmptyIdsError } from "../../errors";
import { logger } from "../../logger";
import { SearchPagesService } from "./search-pages.service";

/**
 * Controller class for handling requests for pages crud.
 */
@JsonController("/resort-areas/:resortAreaCode")
export class PagesCrudController {

    /**
     * Retrieves a list of content for a list of content identifiers.
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found pages
     */
    @Get(200, "/pages")
    public async searchPages(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: false, validate: true }) queryParams: GetPagesQueryRequestModel
    ): Promise<PageResponseModel[]> {
        const operationId = "content_search_pages";
        const useGraphQl = env.featureFlag.useGraphQl.pages;

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams, useGraphQl }, operationId);

        const ids = queryParams?.ids ?? [];
        const validIds = ids.filter((id) => typeof id === "string" && id.trim());
        if (!validIds.length) {
            throw new EmptyIdsError(`/resort-areas/${resortAreaCode}/pages`);
        }

        const hasResourceType = validIds.some((id) =>
            id.includes("breadcrumbs.html") ||
            id.includes("sitemap.html") ||
            id.includes("sites.sitemap")
        );

        const shouldUseGraphQl = useGraphQl || hasResourceType;

        const foundPages = shouldUseGraphQl
            ? await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, { ...queryParams, ids: validIds })
            : await SearchPagesService.searchPages(resortAreaCode, acceptLanguage, { ...queryParams, ids: validIds });

        if (!foundPages?.length) {
            let field = "ids";
            if (!["web", "mobile"].includes(queryParams.publication_type ?? "")) {
                field = "publication_type";
            }
            throw new ContentNotFoundError(
                `/resort-areas/${resortAreaCode}/pages`,
                field
            );
        }

        return TransformUtility.createModel(PageResponseModel, foundPages, { groups: [TransformGroupEnum.FROM_LOGIC] });
    }

    /**
     * Retrieves a list of GraphQL pages for a list of content identifiers.
     * GET /resort-areas/{resort-area-code}/pages-graph-ql
     *
     * @param resortAreaCode the resort area code
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the found GraphQL pages
     */
    @Get(200, "/pages-graph-ql")
    public async searchPagesGraphQl(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: false, validate: true }) queryParams: GetPagesQueryRequestModel
    ): Promise<PageResponseModel[]> {
        const operationId = "pages_search_graph_ql";

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams }, operationId);

        const ids = queryParams?.ids ?? [];
        const validIds = ids.filter((id) => typeof id === "string" && id.trim());
        if (!validIds.length) {
            throw new EmptyIdsError(`/resort-areas/${resortAreaCode}/pages-graph-ql`);
        }

        const foundPages = await SearchPagesService.searchPagesGraphQl(resortAreaCode, acceptLanguage, { ...queryParams, ids: validIds });

        if (!foundPages?.length) {
            let field = "ids";
            if (!["web", "mobile"].includes(queryParams.publication_type ?? "")) {
                field = "publication_type";
            }
            throw new ContentNotFoundError(
                `/resort-areas/${resortAreaCode}/pages-graph-ql`,
                field
            );
        }

        return TransformUtility.createModel(PageResponseModel, foundPages, { groups: [TransformGroupEnum.FROM_LOGIC] });
    }
}
