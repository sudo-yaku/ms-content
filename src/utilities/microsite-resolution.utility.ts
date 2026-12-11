import { TransformUtility } from "@udx-node/transform-decorators";
import { MicrositeConfiguratorRedisAdapter } from "../adapters/redis/microsite-configurator.redis.adapter";
import { ContentTridionAdapter } from "../adapters/tridion/content.tridion.adapter";
import { RetrievePublicationIdService } from "../api/content-crud/retrieve-publication-id.service";
import { TransformGroupEnum } from "../enums/transform-group.enum";
import { ContentNotFoundError } from "../errors";
import { logger } from "../logger";
import { TridionMicrositeConfigurationRedisModel } from "../models/adapters/redis/tridion-microsite-configuration.redis.model";
import { ContentGraphQlLogicModel, ResortAreaCodeConfigLogicModel } from "../models/logic";
import { SiteUrlUtility } from "./site-url.utility";
import { TridionRawContentUtility } from "./tridion-raw-content.utility";

export class MicrositeResolutionUtility {

    private static MICROSITE_CONFIGURATOR_CONTENT_ID = "upr-gds-microsite-configurator";

    /**
     * Utility to retrieve the microsites publication id for use
     *
     * @param resortAreaConfig the full resort area config object
     * @param micrositeName the name of the microsite to retireve
     * @param resortPublicationId the publicationId of the related resort
     * @param language the language the microsite publicationId should be retrieved for
     * @param sourcePath the source path for error reporting, to know what endpoint is using the utility
     *
     * @returns the publciationId for the microsite
     */
    public static async retrieveMicrositePublicationId(
        resortAreaConfig: ResortAreaCodeConfigLogicModel,
        micrositeName: string,
        resortPublicationId: number,
        language: string,
        sourcePath: string
    ): Promise<number> {
        const operationId = "MicrositeResolutionUtility.retrieveMicrositePublicationId";
        logger.info(`${operationId}: Entered`, { resortAreaConfig, micrositeName, resortPublicationId, language, sourcePath }, operationId);

        const micrositesForResort = await this.getResortAreaMicrosites(resortAreaConfig, resortPublicationId, sourcePath, micrositeName);

        const microsite = micrositesForResort.find((elem) => elem.site === micrositeName);

        if (!microsite) {
            throw new ContentNotFoundError(sourcePath, "publication_type");
        }

        const micrositeUrl = SiteUrlUtility.buildSiteUrl(
            microsite.domain,
            microsite.site,
            language,
            micrositeName,
            resortAreaConfig.graphQlMobilePath
        );

        const micrositePublicationId = await RetrievePublicationIdService.retrievePublicationId(
            resortAreaConfig.resortAreaCode,
            micrositeUrl,
            SiteUrlUtility.NAMESPACE_ID,
            micrositeName
        );

        return micrositePublicationId;
    }

    /**
     * Retrieve the microsites for the specified resort
     *
     * @param resortAreaConfig the full resort area config
     * @param resortPublicationId the language specific resort publicationId
     * @param sourcePath the source path for error reporting
     * @param publicationType the type of publicaiton for the request
     * @returns the microsites that are valid for the requested resort
     */
    private static async getResortAreaMicrosites(
        resortAreaConfig: ResortAreaCodeConfigLogicModel,
        resortPublicationId: number,
        sourcePath: string,
        publicationType: string
    ): Promise<TridionMicrositeConfigurationRedisModel[]> {
        const operationId = "MicrositeResolutionUtility.getResortAreaMicrosites";
        const commonLogFields = { resortAreaConfig, resortPublicationId, sourcePath };
        logger.info(`${operationId}: Entered`, commonLogFields, operationId);

        const micrositeConfigFromRedis = await MicrositeConfiguratorRedisAdapter.getMicrositeConfiguration(resortPublicationId);

        if (micrositeConfigFromRedis) {
            return micrositeConfigFromRedis;
        }
        logger.debug("No config found in redis. Querying Tridion", commonLogFields, operationId);

        const micrositesRawResponse = await ContentTridionAdapter.getContentByIdsGraphQl(
            resortAreaConfig.resortAreaCode,
            [this.MICROSITE_CONFIGURATOR_CONTENT_ID],
            resortAreaConfig.webDomain,
            SiteUrlUtility.NAMESPACE_ID,
            resortPublicationId,
            publicationType
        );

        if (!micrositesRawResponse.edges.length) {
            throw new ContentNotFoundError(sourcePath, "publication_type");
        }
        const micrositesFlattened: ContentGraphQlLogicModel[] = [];
        for (const edge of micrositesRawResponse.edges) {
            const flatMicrosite = TridionRawContentUtility.flatten(edge.node?.rawContent?.data);
            if (flatMicrosite) {
                micrositesFlattened.push(flatMicrosite);
            }
        }
        const micrositesForResort = [];
        for (const site of micrositesFlattened[0].data.sites) {
            micrositesForResort.push({
                site: site.site,
                domain: site.domain ?? resortAreaConfig.webDomain
            });
        }

        const micrositeConfig = TransformUtility.createModel(
            TridionMicrositeConfigurationRedisModel,
            micrositesForResort,
            {
                groups: [TransformGroupEnum.FROM_TRIDION]
            }
        );

        await MicrositeConfiguratorRedisAdapter.setMicrositeConfiguration(resortPublicationId, micrositeConfig);

        return micrositeConfig;
    }

}
