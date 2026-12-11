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
    ContentLabelResponseModel,
    ContentResortAreaCodeEnum,
    GetContentLabelsQueryRequestModel
} from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { isString, maxLength } from "class-validator";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { env } from "../../env";
import { logger } from "../../logger";
import { LanguageUtility } from "../../utilities/language.utility";
import { RetrieveContentLabelsService } from "./retrieve-content-labels.service";

/**
 * Controller class for handling requests for content label crud.
 */
@JsonController("/resort-areas/:resortAreaCode")
export class ContentLabelsCrudController {

    /**
     * Retrieves a(n) Content Labels by its identifier (id)
     *
     * @param resortAreaCode the resort area code
     * @param contentLabelsId a uniquely identifying value for this content created by the CMS.
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content labels
     */
    @Get(200, "/content-labels/:contentLabelsId")
    public async retrieveContentLabels(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @PathParam("contentLabelsId") contentLabelsId: string,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: false, validate: true }) queryParams: GetContentLabelsQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<ContentLabelResponseModel> {
        const operationId = "retrieve_content_labels";
        const useGraphQl = env.featureFlag.useGraphQl.labels;

        logger.info(`${operationId}: Entered`, { resortAreaCode, acceptLanguage, queryParams, useGraphQl }, operationId);

        const labels = useGraphQl
            ? await RetrieveContentLabelsService.getContentLabelsGraphQl(
                resortAreaCode,
                contentLabelsId,
                acceptLanguage,
                queryParams
            )
            : await RetrieveContentLabelsService.getContentLabels(
                resortAreaCode,
                contentLabelsId,
                acceptLanguage,
                queryParams
            );

        const contentLanguage = LanguageUtility.toLanguageCode(labels.language ?? acceptLanguage);
        responseHeaders.setHeader(
            "Content-Language",
            contentLanguage
        );

        const elementsWithLanguage = {
            ...(labels.elements || {}),
            language: contentLanguage
        };

        return TransformUtility.createModel(
            ContentLabelResponseModel,
            {
                id: contentLabelsId,
                elements: elementsWithLanguage
            },
            { groups: [TransformGroupEnum.FROM_LOGIC] }
        );
    }

    /**
     * Retrieves Content Labels data by its identifier (id) using the Tridion GraphQL flow.
     *
     * @param resortAreaCode the resort area code
     * @param contentLabelsId a uniquely identifying value for this content created by the CMS.
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @param responseHeaders the response headers container
     * @returns the found content labels
     */
    @Get(200, "/content-labels-graph-ql/:contentLabelsId")
    public async retrieveContentLabelsGraphQl(
        @PathParam("resortAreaCode") resortAreaCode: ContentResortAreaCodeEnum,
        @PathParam("contentLabelsId") contentLabelsId: string,
        @HeaderParam("Accept-Language", {
            validate: true, validators: [isString, (value): boolean => maxLength(value, 100)]
        }) acceptLanguage: string,
        @QueryParams({ required: false, validate: true }) queryParams: GetContentLabelsQueryRequestModel,
        @ResponseHeaders() responseHeaders: ResponseHeadersContainer
    ): Promise<ContentLabelResponseModel> {
        const operationId = "retrieve_content_labels_graph_ql";

        logger.info(`${operationId}: Entered`, { resortAreaCode, contentLabelsId, acceptLanguage, queryParams }, operationId);

        const labels = await RetrieveContentLabelsService.getContentLabelsGraphQl(
            resortAreaCode,
            contentLabelsId,
            acceptLanguage,
            queryParams
        );

        const contentLanguage = LanguageUtility.toLanguageCode(labels.language ?? acceptLanguage);
        responseHeaders.setHeader(
            "Content-Language",
            contentLanguage
        );

        const elementsWithLanguage = {
            ...(labels.elements || {}),
            language: contentLanguage
        };

        return TransformUtility.createModel(
            ContentLabelResponseModel,
            {
                id: contentLabelsId,
                elements: elementsWithLanguage
            },
            { groups: [TransformGroupEnum.FROM_LOGIC] }
        );
    }
}
