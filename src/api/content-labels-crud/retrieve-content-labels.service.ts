import { ErrorHandlingUtility } from "@udx-node/error-handling";
import { ContentResortAreaCodeEnum, GetContentLabelsQueryRequestModel } from "@udx-node/ms-content-connector";
import { TransformUtility } from "@udx-node/transform-decorators";
import { ContentTridionAdapter } from "../../adapters/tridion/content.tridion.adapter";
import { TransformGroupEnum } from "../../enums/transform-group.enum";
import {
    ContentNotFoundError,
    InvalidResortAreaCodeError,
    LanguagesTooLargeError
} from "../../errors";
import { logger } from "../../logger";
import { ContentLabelLogicModel, TridionFlattenedFieldsLogicModel } from "../../models/logic";
import { ContentResortAreaCodeUtility } from "../../utilities/content-resort-area-code.utility";
import { LanguageUtility } from "../../utilities/language.utility";
import { MicrositeResolutionUtility } from "../../utilities/microsite-resolution.utility";
import { SiteUrlUtility } from "../../utilities/site-url.utility";
import { TridionRawContentLabelUtility } from "../../utilities/tridion-raw-content-label.utility";
import { UrlReplaceUtility } from "../../utilities/url-replace.utility";
import { RetrievePublicationIdService } from "../content-crud/retrieve-publication-id.service";

export class RetrieveContentLabelsService {
    /**
     * Retrieves the content labels.
     *
     * @param resortAreaCode the resort area code
     * @param contentLabelsId a uniquely identifying value for this content created by the CMS.
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the content labels
     */
    public static async getContentLabels(
        resortAreaCode: ContentResortAreaCodeEnum,
        contentLabelsId: string,
        acceptLanguage: string,
        queryParams: GetContentLabelsQueryRequestModel
    ): Promise<ContentLabelLogicModel> {
        const operationId = "RetrieveContentLabelsService.getContentLabels";
        logger.info(`${operationId}: Entered`, { resortAreaCode, contentLabelsId, acceptLanguage, queryParams }, operationId);

        const resolveMultimedia = queryParams.resolvemultimedia ?? false;

        // Check for excessive languages length
        if (acceptLanguage && acceptLanguage.length > 100) {
            throw ErrorHandlingUtility.logUdxError(
                new LanguagesTooLargeError(`/resort-areas/${resortAreaCode}/content-labels/${contentLabelsId}`),
                "The provided languages array is too large",
                operationId
            );
        }

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        // Check for invalid resort area
        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/content-labels/${contentLabelsId}`),
                "The provided resort area code is not valid for the requested content labels",
                operationId
            );
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);

        // Iterate the languages until tridion content is successfully returned
        let retryCount = 0;
        let selectedLanguage: string;
        let labels: ContentLabelLogicModel | undefined;
        do {
            selectedLanguage = languages[retryCount];
            try {
                const tridionLabels = await ContentTridionAdapter.getContentLabels(
                    resortAreaCodeConfig.resortAreaCode,
                    selectedLanguage,
                    "shared.html"
                );

                if (contentLabelsId !== "shared") {
                    const tridionAppLabels = await ContentTridionAdapter.getContentLabels(
                        resortAreaCode,
                        selectedLanguage,
                        `${contentLabelsId}.html`
                    );
                    tridionLabels.data = { ...(tridionLabels.data as object), ...(tridionAppLabels.data as object) };
                }

                labels = TransformUtility.createModel(
                    ContentLabelLogicModel,
                    {
                        id: contentLabelsId,
                        ...tridionLabels
                    },
                    { groups: [TransformGroupEnum.FROM_TRIDION] }
                );
                break;
            } catch (error) {
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get content from Tridion",
                    operationId,
                    {
                        additionalFields: {
                            language: selectedLanguage,
                            contentLabelsId
                        }
                    }
                );
            }
            retryCount++;
        } while (retryCount < languages.length);

        // If no labels found, throw 404
        if (!labels || labels.elements?.length === 0) {
            throw ErrorHandlingUtility.logUdxError(
                new ContentNotFoundError(`/resort-areas/${resortAreaCode}/content-labels/${contentLabelsId}`),
                "Content labels not found for the given content-labels-id",
                operationId
            );
        }

        // Adjust the multimedia urls
        if (resolveMultimedia) {
            labels = UrlReplaceUtility.updateLabelsMultimediaUrls(resortAreaCodeConfig, labels);
        }

        labels.language = selectedLanguage;
        return labels;
    }

    /**
     * Retrieves the content labels.
     *
     * @param resortAreaCode the resort area code
     * @param contentLabelsId a uniquely identifying value for this content created by the CMS.
     * @param acceptLanguage the accept-language header
     * @param queryParams the query params
     * @returns the content labels
     */
    public static async getContentLabelsGraphQl(
        resortAreaCode: ContentResortAreaCodeEnum,
        contentLabelsId: string,
        acceptLanguage: string,
        queryParams: GetContentLabelsQueryRequestModel
    ): Promise<ContentLabelLogicModel> {
        const operationId = "RetrieveContentLabelsService.getContentLabelsGraphQl";
        logger.info(`${operationId}: Entered`, { resortAreaCode, contentLabelsId, acceptLanguage, queryParams }, operationId);

        const resolveMultimedia = queryParams?.resolvemultimedia ?? false;
        const publicationType = queryParams.publication_type ?? "web";

        // Check for excessive languages length
        if (acceptLanguage && acceptLanguage.length > 100) {
            throw ErrorHandlingUtility.logUdxError(
                new LanguagesTooLargeError(`/resort-areas/${resortAreaCode}/content-labels-graph-ql/${contentLabelsId}`),
                "The provided languages array is too large",
                operationId
            );
        }

        const resortAreaCodeConfig = ContentResortAreaCodeUtility.resolveResortAreaCodeConfigs(resortAreaCode);

        // Check for invalid resort area
        if (!resortAreaCodeConfig) {
            throw ErrorHandlingUtility.logUdxError(
                new InvalidResortAreaCodeError(`/resort-areas/${resortAreaCode}/content-labels-graph-ql/${contentLabelsId}`),
                "The provided resort area code is not valid for the requested content labels",
                operationId
            );
        }

        const languages = LanguageUtility.resolveContentLanguages(acceptLanguage, resortAreaCodeConfig.defaultLanguage);

        // Iterate the languages until tridion content is successfully returned
        let retryCount = 0;
        let selectedLanguage: string;
        let labels: ContentLabelLogicModel | undefined;
        do {
            selectedLanguage = languages[retryCount];
            try {
                // - siteUrl is derived from the resort-area web domain + selected language.
                // - namespaceId is the shared constant used by the site-url utility.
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

                if (!["mobile", "web"].includes(publicationType)) {
                    micrositePublicationId = await MicrositeResolutionUtility.retrieveMicrositePublicationId(
                        resortAreaCodeConfig,
                        publicationType,
                        resortPublicationId,
                        selectedLanguage,
                        `/resort-areas/${resortAreaCode}/label-graph-ql`
                    );
                }
                const publicationId = micrositePublicationId ?? resortPublicationId;

                const sharedConnection = await ContentTridionAdapter.getContentLabelsGraphQl(
                    resortAreaCodeConfig.resortAreaCode,
                    "shared",
                    siteUrl,
                    SiteUrlUtility.NAMESPACE_ID,
                    publicationId,
                    publicationType
                );
                // Walk shared edges once: collect flattened element sets and the newest publish date.
                const {
                    elementSets: sharedElementSets,
                    latestPublishDate: sharedLatestDate
                } = TridionRawContentLabelUtility.flattenEdges(sharedConnection?.edges);

                // Merge in the app-specific labels when contentLabelsId is not "shared"
                let appElementSets: TridionFlattenedFieldsLogicModel[] = [];
                let appLatestDate: string | undefined;
                if (contentLabelsId !== "shared") {
                    const appConnection = await ContentTridionAdapter.getContentLabelsGraphQl(
                        resortAreaCodeConfig.resortAreaCode,
                        contentLabelsId,
                        siteUrl,
                        SiteUrlUtility.NAMESPACE_ID,
                        publicationId,
                        publicationType
                    );
                    // Walk app edges once: collect flattened element sets and the newest publish date.
                    ({
                        elementSets: appElementSets,
                        latestPublishDate: appLatestDate
                    } = TridionRawContentLabelUtility.flattenEdges(appConnection?.edges));
                }

                // App entries override shared entries by merge order.
                let mergedElements: TridionFlattenedFieldsLogicModel = {};
                for (const elements of sharedElementSets) {
                    mergedElements = { ...mergedElements, ...elements };
                }
                if (contentLabelsId !== "shared" && appElementSets.length === 0) {
                    throw new ContentNotFoundError(`resort-areas/${resortAreaCode}/content-labels-graph-ql/${contentLabelsId}`);
                }
                for (const elements of appElementSets) {
                    mergedElements = { ...mergedElements, ...elements };
                }

                // Build a labels model when at least one shared or app label carried elements.
                // App publish date wins over shared when present; otherwise fall back to shared.
                const lastPublishedAt = appLatestDate ?? sharedLatestDate;
                if (lastPublishedAt !== undefined) {
                    mergedElements.LastPublishedAt = lastPublishedAt;
                }

                labels = TransformUtility.createModel(
                    ContentLabelLogicModel,
                    {
                        id: contentLabelsId,
                        LastPublishedAt: lastPublishedAt,
                        data: mergedElements
                    },
                    { groups: [TransformGroupEnum.FROM_TRIDION] }
                );
                break;
            } catch (error) {
                ErrorHandlingUtility.logUdxError(
                    error,
                    "Failed to get content from Tridion",
                    operationId,
                    {
                        additionalFields: {
                            language: selectedLanguage,
                            contentLabelsId
                        }
                    }
                );
            }
            retryCount++;
        } while (retryCount < languages.length);

        // If no labels found, throw 404
        if (!labels || labels.elements?.length === 0) {
            throw ErrorHandlingUtility.logUdxError(
                new ContentNotFoundError(`/resort-areas/${resortAreaCode}/content-labels-graph-ql/${contentLabelsId}`),
                "Content labels not found for the given content-labels-id",
                operationId
            );
        }

        // Adjust the multimedia URLs
        if (resolveMultimedia) {
            labels = UrlReplaceUtility.updateLabelsMultimediaUrls(resortAreaCodeConfig, labels);
        }

        labels.language = selectedLanguage;
        return labels;
    }
}

