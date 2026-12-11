import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, PublicationTypeEnum } from "@udx-node/ms-content-connector";
import { RedisTokenAuthenticator } from "@udx-node/redis-token-authenticator";
import { TransformUtility } from "@udx-node/transform-decorators";
import {
    TridionCategoriesConnectionGraphQlResponseModel,
    TridionComponentLinkQueryResponseModel,
    TridionComponentPresentationConnectionResponseModel,
    TridionComponentPresentationResponseModel,
    TridionConnector,
    TridionContentLabelResponseModel,
    TridionContentResponseModel,
    TridionDynamicCategoriesQueryResponseModel,
    TridionDynamicComponentPresentationQueryResponseModel,
    TridionInputComponentPresentationFilterRequestModel,
    TridionItemsQueryResponseModel,
    TridionPageNodeResponseModel,
    TridionPublicationMappingResponseModel
} from "@udx-node/tridion-connector";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import { env } from "../../env";
import { logger } from "../../logger";
import { TridionComponentPresentationLogicModel } from "../../models/logic/tridion-component-presentation.logic.model";
import { TridionPageResponseLogicModel } from "../../models/logic/tridion-page-response.logic.model";
import { TridionPageLogicModel } from "../../models/logic/tridion-page.logic.model";

export class ContentTridionAdapter {

    public static readonly RESOURCES_PAGE_SUFFIX = "/system/resources.html";

    private static readonly TOKEN_KEY_PREFIX = `${env.redis.tridion.tokenKeyPrefix}:`
        .replaceAll(/:+/g, ":")
        .replace(/^:/, "");

    private static readonly connectors: { [key in ContentResortAreaCodeEnum]: TridionConnector } = {
        [ContentResortAreaCodeEnum.UOR]: new TridionConnector({
            ...env.serviceConnectors.tridion.UOR,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UOR)
            })
        }),
        [ContentResortAreaCodeEnum.USH]: new TridionConnector({
            ...env.serviceConnectors.tridion.USH,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.USH)
            })
        }),
        [ContentResortAreaCodeEnum.USJ]: new TridionConnector({
            ...env.serviceConnectors.tridion.USJ,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.USJ)
            })
        }),
        [ContentResortAreaCodeEnum.UHULV]: new TridionConnector({
            ...env.serviceConnectors.tridion.UHULV,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UHULV)
            })
        }),
        [ContentResortAreaCodeEnum.UKRFR]: new TridionConnector({
            ...env.serviceConnectors.tridion.UKRFR,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UKRFR)
            })
        })
    };

    /** Connectors for handling publication_type=mobile requests through graphql */
    private static readonly mobileConnectors: { [key in ContentResortAreaCodeEnum]: TridionConnector } = {
        [ContentResortAreaCodeEnum.UOR]: new TridionConnector({
            ...env.serviceConnectors.tridion.UOR,
            graphQlHostname: env.serviceConnectors.tridion.UOR.graphQlMobileHostname,
            tokenHostname: env.serviceConnectors.tridion.UOR.tokenMobileHostname,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UOR, "mobile")
            })
        }),
        [ContentResortAreaCodeEnum.USH]: new TridionConnector({
            ...env.serviceConnectors.tridion.USH,
            graphQlHostname: env.serviceConnectors.tridion.USH.graphQlMobileHostname,
            tokenHostname: env.serviceConnectors.tridion.USH.tokenMobileHostname,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.USH, "mobile")
            })
        }),
        [ContentResortAreaCodeEnum.USJ]: new TridionConnector({
            ...env.serviceConnectors.tridion.USJ,
            graphQlHostname: env.serviceConnectors.tridion.USJ.graphQlMobileHostname,
            tokenHostname: env.serviceConnectors.tridion.USJ.tokenMobileHostname,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.USJ, "mobile")
            })
        }),
        [ContentResortAreaCodeEnum.UHULV]: new TridionConnector({
            ...env.serviceConnectors.tridion.UHULV,
            graphQlHostname: env.serviceConnectors.tridion.UHULV.graphQlMobileHostname,
            tokenHostname: env.serviceConnectors.tridion.UHULV.tokenMobileHostname,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UHULV, "mobile")
            })
        }),
        [ContentResortAreaCodeEnum.UKRFR]: new TridionConnector({
            ...env.serviceConnectors.tridion.UKRFR,
            graphQlHostname: env.serviceConnectors.tridion.UKRFR.graphQlMobileHostname,
            tokenHostname: env.serviceConnectors.tridion.UKRFR.tokenMobileHostname,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UKRFR, "mobile")
            })
        })
    };

    /** Connectors targeting the Team Member Tridion publications. */
    private static readonly tmConnectors: { [key in ContentResortAreaCodeEnum]: TridionConnector } = {
        [ContentResortAreaCodeEnum.UOR]: new TridionConnector({
            ...env.serviceConnectors.tridionTm.UOR,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UOR)
            })
        }),
        [ContentResortAreaCodeEnum.USH]: new TridionConnector({
            ...env.serviceConnectors.tridionTm.USH,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.USH)
            })
        }),
        [ContentResortAreaCodeEnum.USJ]: new TridionConnector({
            ...env.serviceConnectors.tridionTm.USJ,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.USJ)
            })
        }),
        [ContentResortAreaCodeEnum.UHULV]: new TridionConnector({
            ...env.serviceConnectors.tridionTm.UHULV,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UHULV)
            })
        }),
        [ContentResortAreaCodeEnum.UKRFR]: new TridionConnector({
            ...env.serviceConnectors.tridionTm.UKRFR,
            logger,
            tokenAuthenticator: new RedisTokenAuthenticator({
                ...env.redis.client,
                tokenKeyPrefix: this.generateResortSpecificTokenKeyPrefix(ContentResortAreaCodeEnum.UKRFR)
            })
        })
    };

    /**
     * Retrieves the content from tridion.
     *
     * @param resortAreaCode the resort area code
     * @param publicationType the publication type
     * @param language the language to use
     * @param ids the ids to use
     * @param extendCl the extend cl flag
     * @returns the content from tridion
     */
    public static async getContentByIds(
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: string,
        language: string,
        ids: string[],
        extendCl?: boolean
    ): Promise<TridionContentResponseModel[]> {
        const operationId = "ContentTridionAdapter.getContentByIds";
        logger.info(`${operationId}: Entered`, { resortAreaCode, publicationType, language, extendCl }, operationId);

        try {
            const response = await this.connectors[resortAreaCode].getContentByIds(
                language,
                ids,
                extendCl,
                publicationType
            );
            return response.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Content By Ids", operationId);
        }
    }

    /**
     * Retrieves the Team Member content from the Team Member Tridion publication.
     *
     * @param resortAreaCode the resort area code
     * @param publicationType the publication type
     * @param language the language to use
     * @param ids the ids to use
     * @param extendCl the extend cl flag
     * @returns the content from tridion
     */
    public static async getTMContentByIds(
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: PublicationTypeEnum,
        language: string,
        ids: string[],
        extendCl?: boolean
    ): Promise<TridionContentResponseModel[]> {
        const operationId = "ContentTridionAdapter.getTMContentByIds";
        logger.info(`${operationId}: Entered`, { resortAreaCode, publicationType, language, extendCl }, operationId);

        try {
            const response = await this.tmConnectors[resortAreaCode].getContentByIds(
                language,
                ids,
                extendCl,
                publicationType
            );
            logger.info(`${operationId}: Exited`, { resortAreaCode, publicationType, language, extendCl }, operationId);
            return response.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Team Member Content By Ids", operationId);
        }
    }

    /**
     * Retrieves the Tridion publication mapping.
     *
     * @param resortAreaCode the resort area code
     * @param siteUrl the Tridion site URL associated with the request
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationType the publication type for the request
     * @returns the Tridion publication mapping
     */
    public static async getPublication(
        resortAreaCode: ContentResortAreaCodeEnum,
        siteUrl: string,
        namespaceId: number,
        publicationType: string
    ): Promise<TridionPublicationMappingResponseModel> {
        const operationId = "ContentTridionAdapter.getPublication";
        logger.info(`${operationId}: Entered`, { resortAreaCode, siteUrl, namespaceId }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getPublicationIdGraphQl(
                namespaceId,
                siteUrl
            );
            return response.data.data.publicationMapping;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Publication Id", operationId);
        }
    }

    /**
     * Retrieves the content from tridion.
     *
     * @param resortAreaCode the resort area code
     * @param ids the ids to use
     * @param siteUrl the Tridion site URL associated with the request
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param publicationType the publicaiton type for the request
     * @returns the content from tridion
     */
    public static async getContentByIdsGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        ids: string[],
        siteUrl: string,
        namespaceId: number,
        publicationId: number,
        publicationType: string
    ): Promise<TridionComponentPresentationConnectionResponseModel> {
        const operationId = "ContentTridionAdapter.getContentByIdsGraphQl";
        logger.info(`${operationId}: Entered`, { resortAreaCode, siteUrl, namespaceId, publicationId }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getContentByIdsGraphQl(
                ids,
                siteUrl,
                namespaceId,
                publicationId
            );
            return response.data.data.componentPresentations;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Content By Ids", operationId);
        }
    }

    /**
     * Retrieves resolved URLs for a batch of Tridion component tcm ids via the dynamic componentLink GraphQL query.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param tcmIds the numeric component ids to resolve links for
     * @param publicationType the publicaiton type for the request
     * @returns the aliased componentLink response keyed by `component<tcmId>`
     */
    public static async getDynamicComponentLinks(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        tcmIds: number[],
        publicationType: string
    ): Promise<TridionComponentLinkQueryResponseModel> {
        const operationId = "ContentTridionAdapter.getDynamicComponentLinks";
        const logFields = { queryName: "componentLink", resortAreaCode, namespaceId, publicationId, linkCount: tcmIds.length };
        logger.info(`${operationId}: Entered`, { ...logFields, tcmIds }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getDynamicComponentLinkGraphQl(
                namespaceId,
                publicationId,
                tcmIds
            );

            logger.info(
                "Tridion GraphQL query completed",
                { ...logFields, outcome: "success" },
                operationId
            );
            return response.data.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Dynamic Component Links",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Gets a single component presentation from Tridion GraphQL.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion namespace ID
     * @param publicationId the Tridion publication ID
     * @param componentId the component item ID
     * @param templateId the template item ID
     * @param publicationType the publicaiton type for the request
     * @returns the component presentation
     */
    public static async getComponentPresentationGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        componentId: number,
        templateId: number,
        publicationType: string
    ): Promise<TridionComponentPresentationResponseModel> {
        const operationId = "ContentTridionAdapter.getComponentPresentationGraphQl";
        logger.info(`${operationId}: Entered`, { resortAreaCode, namespaceId, publicationId, componentId, templateId }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getComponentPresentationGraphQl(
                namespaceId,
                publicationId,
                componentId,
                templateId
            );
            return response.data.data.componentPresentation;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "Failed to get the Tridion component presentation", operationId);
        }
    }

    /**
     * Retrieves the content from tridion.
     *
     * @param resortAreaCode the resort area code
     * @param publicationType the publication type
     * @param language the language to use
     * @param types the types to use
     * @param extendCl the extend cl flag
     * @returns the content from tridion
     */
    public static async getContentByTypes(
        resortAreaCode: ContentResortAreaCodeEnum,
        publicationType: string,
        language: string,
        types: string[],
        extendCl?: boolean
    ): Promise<TridionContentResponseModel[]> {
        const operationId = "ContentTridionAdapter.getContentByTypes";
        logger.info(`${operationId}: Entered`, { resortAreaCode, publicationType, language, extendCl }, operationId);

        try {
            const response = await this.connectors[resortAreaCode].getContentByTypes(
                language,
                types,
                extendCl,
                publicationType
            );
            return response.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Content By Types", operationId);
        }
    }

    /**
     * Retrieves the pageinfo resources page from tridion via GraphQL.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace id
     * @param publicationId the Tridion GraphQL publication id
     * @param pageUrl the url of the resources page to retrieve
     * @param publicationType the publicaiton type for the request
     * @returns the parsed Tridion page content, or undefined if the page has no raw content
     */
    public static async getResourcesPage(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        pageUrl: string,
        publicationType: string
    ): Promise<TridionPageLogicModel | undefined> {
        const operationId = "ContentTridionAdapter.getResourcesPage";
        const logFields = { queryName: "page", resortAreaCode, namespaceId, publicationId, pageUrl };
        logger.info(`${operationId}: Entered`, logFields, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getPageGraphQl(
                namespaceId,
                publicationId,
                pageUrl,
                false
            );
            const rawData = response.data.data.page?.rawContent?.data;

            logger.info(
                "Tridion GraphQL query completed",
                { ...logFields, outcome: rawData ? "success" : "unpublished" },
                operationId
            );

            if (!rawData) {
                return undefined;
            }

            return TransformUtility.createModel(
                TridionPageLogicModel,
                this.parseRawContent(rawData),
                { groups: [TransformGroupEnum.FROM_TRIDION] }
            );
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Resources Page",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Retrieves a single dynamic component presentation from tridion via GraphQL.
     *
     * Dynamic presentations on the pageinfo resources page carry an empty `Fields` object at page
     * level, so their resources are only reachable through this follow-up query.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace id
     * @param publicationId the Tridion GraphQL publication id
     * @param componentId the numeric component id
     * @param templateId the numeric component-template id
     * @param publicationType the publicaiton type for the request
     * @returns the parsed Tridion component presentation content, or undefined if it has no raw content
     */
    public static async getDynamicComponentPresentation(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        componentId: number,
        templateId: number,
        publicationType: string
    ): Promise<TridionComponentPresentationLogicModel | undefined> {
        const operationId = "ContentTridionAdapter.getDynamicComponentPresentation";
        const logFields = { queryName: "componentPresentation", resortAreaCode, namespaceId, publicationId, componentId, templateId };
        logger.info(`${operationId}: Entered`, logFields, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getComponentPresentationGraphQl(
                namespaceId,
                publicationId,
                componentId,
                templateId
            );
            const rawData = response.data.data.componentPresentation?.rawContent?.data;

            logger.info(
                "Tridion GraphQL query completed",
                { ...logFields, outcome: rawData ? "success" : "unpublished" },
                operationId
            );

            if (!rawData) {
                return undefined;
            }

            return TransformUtility.createModel(
                TridionComponentPresentationLogicModel,
                this.parseRawContent(rawData),
                { groups: [TransformGroupEnum.FROM_TRIDION] }
            );
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Dynamic Component Presentation",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Retrieves every component presentation matching the given schema titles.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param schemaTitles the schema titles to filter on
     * @param publicationType the publicaiton type for the request
     * @returns the matching component presentation connection
     */
    public static async getContentBySchemaGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        schemaTitles: string[],
        publicationType: string
    ): Promise<TridionComponentPresentationConnectionResponseModel> {
        const operationId = "ContentTridionAdapter.getContentBySchemaGraphQl";
        const logFields = { queryName: "componentPresentations", resortAreaCode, namespaceId, publicationId, schemaTitles };
        logger.info(`${operationId}: Entered`, logFields, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const filter = schemaTitles.length === 1
                ? { schema: { title: schemaTitles[0] } }
                : { or: schemaTitles.map((title) => ({ schema: { title } })) };
            const response = await connector.getComponentPresentationsGraphQl(
                namespaceId,
                publicationId,
                filter
            );

            logger.info("Tridion GraphQL query completed", { ...logFields, outcome: "success" }, operationId);
            return response.data.data.componentPresentations;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Content By Schema",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Retrieves the content labels from tridion.
     *
     * @param resortAreaCode the resort area code
     * @param language the language to use
     * @param type the type to use
     * @param extendCl the extend cl flag
     * @returns the content labels from tridion
     */
    public static async getContentLabels(
        resortAreaCode: ContentResortAreaCodeEnum,
        language: string,
        type: string,
        extendCl?: boolean
    ): Promise<TridionContentLabelResponseModel> {
        const operationId = "ContentTridionAdapter.getContentLabels";
        logger.info(`${operationId}: Entered`, { resortAreaCode, language, type, extendCl }, operationId);

        try {
            const response = await this.connectors[resortAreaCode].getContentLabels(
                language,
                type,
                extendCl
            );
            return response.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Labels", operationId);
        }
    }

    /**
     * Retrieves the content labels from tridion.
     *
     * @param resortAreaCode the resort area code
     * @param contentLabelsId the content labels channel identifier
     * @param siteUrl the Tridion site URL associated with the request
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param publicationType the publicaiton type for the request
     * @returns the content labels from tridion
     */
    public static async getContentLabelsGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        contentLabelsId: string,
        siteUrl: string,
        namespaceId: number,
        publicationId: number,
        publicationType: string
    ): Promise<TridionComponentPresentationConnectionResponseModel> {
        const operationId = "ContentTridionAdapter.getContentLabelsGraphQl";
        logger.info(`${operationId}: Entered`, { resortAreaCode, contentLabelsId, siteUrl, namespaceId, publicationId }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getContentLabelsGraphQl(
                contentLabelsId,
                siteUrl,
                namespaceId,
                publicationId
            );
            return response.data.data.componentPresentations;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Labels", operationId);
        }
    }

    /**
     * Retrieves the page from tridion.
     *
     * @param resortAreaCode the resort area code
     * @param language the language to retrieve for
     * @param id the id of the page to retrieve
     * @returns the tridion page
     */
    public static async getPage(
        resortAreaCode: ContentResortAreaCodeEnum,
        language: string,
        id: string
    ): Promise<TridionPageResponseLogicModel> {
        const operationId = "ContentTridionAdapter.getPage";
        logger.info(`${operationId}: Entered`, { resortAreaCode, language, id }, operationId);

        try {
            const response = await this.connectors[resortAreaCode].getPage(
                language,
                id
            );
            const responseData = response.data;
            return TransformUtility.createModel(
                TridionPageResponseLogicModel,
                {
                    id,
                    ...responseData
                },
                { groups: [TransformGroupEnum.FROM_TRIDION] }
            );
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Page", operationId);
        }
    }

    /**
     * Retrieves a page from Tridion GraphQL.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param pageIdOrUrl the page ID or URL of the page to retrieve
     * @param isPageId whether to treat the page value as a page ID
     * @param publicationType the publicaiton type for the request
     * @returns the tridion page
     */
    public static async getPageGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        pageIdOrUrl: number | string,
        isPageId: boolean,
        publicationType: string
    ): Promise<TridionPageNodeResponseModel> {
        const operationId = "ContentTridionAdapter.getPageGraphQl";
        logger.info(`${operationId}: Entered`, { resortAreaCode, pageIdOrUrl, namespaceId, publicationId, isPageId }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getPageGraphQl(
                namespaceId,
                publicationId,
                pageIdOrUrl,
                isPageId
            );
            return response.data.data.page;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(error, "An error occurred while retrieving the Tridion Page", operationId);
        }
    }

    /**
     * Retrieves componentPresentation for a batch of Tridion component ids via the dynamic DynamicComponentPresentation GraphQL query.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param componentIds the numeric component ids to query for
     * @param templateId the template id used to render each component presentation
     * @param publicationType the publicaiton type for the request
     * @returns dynamic component-presentation response by alias
     */
    public static async getDynamicComponentPresentations(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        componentIds: number[],
        templateId: number,
        publicationType: string
    ): Promise<TridionDynamicComponentPresentationQueryResponseModel> {
        const operationId = "ContentTridionAdapter.getDynamicComponentPresentations";
        const logFields = { queryName: "componentLink", namespaceId, publicationId, componentIds, templateId };
        logger.info(`${operationId}: Entered`, { ...logFields, componentIds }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getDynamicComponentPresentationGraphQl(
                namespaceId,
                publicationId,
                componentIds,
                templateId
            );

            logger.info(
                "Tridion GraphQL query completed",
                { ...logFields, outcome: "success" },
                operationId
            );
            return response.data.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Dynamic Component Presentations",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Gets the categories for a given namespace and publication.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param publicationType the publicaiton type for the request
     * @returns the response contaning categories
     */
    public static async getCategoriesGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        publicationType: string
    ): Promise<TridionCategoriesConnectionGraphQlResponseModel> {
        const operationId = "ContentTridionAdapter.getCategoriesGraphQl";
        const logFields = { queryName: "GetCategories", namespaceId, publicationId };
        logger.info(`${operationId}: Entered`, { ...logFields }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getCategoriesGraphQl(
                namespaceId,
                publicationId
            );

            logger.info(
                "Tridion GraphQL query completed",
                { ...logFields, outcome: "success" },
                operationId
            );
            return response.data.data.categories;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the categories",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Gets the dynamic categories and their child keywords for the provided category ids.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param categoryIds an array of category ids to query for
     * @param publicationType the publicaiton type for the request
     * @returns the response contaning categories
     */
    public static async getDynamicCategoriesGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        categoryIds: number[],
        publicationType: string
    ): Promise<TridionDynamicCategoriesQueryResponseModel> {
        const operationId = "ContentTridionAdapter.getDynamicCategoriesGraphQl";
        const logFields = { queryName: "category", namespaceId, publicationId, categoryIds };
        logger.info(`${operationId}: Entered`, { ...logFields }, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getDynamicCategoriesGraphQl(
                namespaceId,
                publicationId,
                categoryIds
            );

            logger.info(
                "Tridion GraphQL query completed",
                { ...logFields, outcome: "success" },
                operationId
            );
            return response.data.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the dynamic categories data",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Retrieves every component presentation matching the given schema titles.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param filter the schema titles to filter on
     * @param publicationType the publicaiton type for the request
     * @returns the matching component presentation connection
     */
    public static async getComponentPresentationsGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        filter: TridionInputComponentPresentationFilterRequestModel,
        publicationType: string
    ): Promise<TridionComponentPresentationConnectionResponseModel> {
        const operationId = "ContentTridionAdapter.getComponentPresentationsGraphQl";
        const logFields = { queryName: "componentPresentations", resortAreaCode, namespaceId, publicationId, filter };
        logger.info(`${operationId}: Entered`, logFields, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const response = await connector.getComponentPresentationsGraphQl(
                namespaceId,
                publicationId,
                filter
            );

            logger.info("Tridion GraphQL query completed", { ...logFields, outcome: "success" }, operationId);
            return response.data.data.componentPresentations;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Content By Schema",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * Retrieves every item for the COMPONENT_TEMPLATE type.
     *
     * @param resortAreaCode the resort area code
     * @param namespaceId the Tridion GraphQL namespace identifier
     * @param publicationId the Tridion GraphQL publication identifier
     * @param publicationType the publicaiton type for the request
     * @returns the matching items for the namespace and publication id
     */
    public static async getItemsGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        namespaceId: number,
        publicationId: number,
        publicationType: string
    ): Promise<TridionItemsQueryResponseModel> {
        const operationId = "ContentTridionAdapter.getItemsGraphQl";
        const logFields = { queryName: "items", resortAreaCode, namespaceId, publicationId };
        logger.info(`${operationId}: Entered`, logFields, operationId);

        const connector = this.resolveGraphQlConnector(resortAreaCode, publicationType);

        try {
            const res = await connector.getItemGraphQl(
                namespaceId,
                publicationId
            );
            return res.data.data;
        } catch (error) {
            throw ErrorHandlingUtility.logUdxError(
                error,
                "An error occurred while retrieving the Tridion Items",
                operationId,
                { additionalFields: { ...logFields, outcome: "failed" } }
            );
        }
    }

    /**
     * A helper utility to get the specific mobile resort area code connector, specifically used for graphql calls
     *
     * @param resortAreaCode the resort area code for the connector
     * @param publicationType what the publication type is
     * @returns the connector to be used
     */
    private static resolveGraphQlConnector(resortAreaCode: ContentResortAreaCodeEnum, publicationType: string): TridionConnector {
        if (publicationType === "mobile") {
            return this.mobileConnectors[resortAreaCode];
        }
        return this.connectors[resortAreaCode];
    }

    /**
     * Reads a Tridion GraphQL `rawContent.data` value as the published Tridion shape it carries.
     *
     * The connector types `rawContent.data` as `unknown` because the schema declares it as an
     * untyped JSON scalar, and Tridion returns it either already deserialized or as a JSON string
     * depending on the query.
     *
     * @param rawData the raw content data returned by the connector
     * @returns the decoded Tridion content
     */
    private static parseRawContent(rawData: unknown): unknown {
        return typeof rawData === "string" ? JSON.parse(rawData) : rawData;
    }

    /**
     * Generates the resort-specific key prefix to be prepended to the
     * connector's `implementationConfig.tokenKeyName` for the Tridion token.
     *
     * @param resortAreaCode identifier for the resort area (e.g., UOR)
     * @param connectorType an identifier for the type of connector
     * @returns token-key prefix
     */
    private static generateResortSpecificTokenKeyPrefix(
        resortAreaCode: ContentResortAreaCodeEnum,
        connectorType: string = "web"
    ): string {
        const operationId = "ContentTridionAdapter.generateResortSpecificTokenKeyPrefix";
        const resortSpecificTokenKeyPrefix = `${this.TOKEN_KEY_PREFIX}authenticator-tokens:${resortAreaCode}:${connectorType}:`;

        logger.debug("Generated resort-specific prefix for token key", {
            resortAreaCode,
            resortSpecificTokenKeyPrefix,
            configuredTokenKeyPrefix: this.TOKEN_KEY_PREFIX
        }, operationId);

        return resortSpecificTokenKeyPrefix;
    }
}
